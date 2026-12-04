import { Op, UniqueConstraintError } from 'sequelize';
import { env } from '../config/env.js';
import {
  Customer,
  Order,
  Payment,
  StatusHistory,
  Vendor,
  sequelize,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import {
  MAX_REFERENCE_ATTEMPTS,
  ORDER_STATUS,
  ORDER_TRANSITIONS,
  PAYMENT_TYPES,
} from '../utils/constants.js';
import { logger } from '../utils/logger.js';
import { formatNaira } from '../utils/money.js';
import { buildPaginationMeta } from '../utils/pagination.js';
import { generateOrderReference } from '../utils/reference.js';
import { notifyCustomerOfStatus } from './notificationService.js';

const FINAL_STATUSES = [ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED];

/** Emails are sent in the background. A mail failure must never break the request. */
const sendInBackground = (promise, description, orderId) => {
  promise.catch((error) =>
    logger.error(`Failed to send ${description}`, {
      orderId,
      error: error.message,
    }),
  );
};

async function findOrder(id, options = {}) {
  const order = await Order.findByPk(id, options);
  if (!order) throw new AppError('Order not found', 404);
  return order;
}

/** Payments minus refunds. */
async function calculateAmountPaid(orderId, transaction) {
  const payments = await Payment.findAll({ where: { orderId }, transaction });
  return payments.reduce(
    (sum, p) => sum + (p.type === PAYMENT_TYPES.REFUND ? -p.amount : p.amount),
    0,
  );
}

const minimumDeposit = (order) =>
  Math.ceil((order.quoteAmount * env.business.minDepositPercent) / 100);

/** Adds the calculated fields the frontend needs, so it never has to copy our rules. */
const toOrderResponse = (order, amountPaid) => ({
  ...order.toJSON(),
  amountPaid,
  balanceDue: order.quoteAmount - amountPaid,
  allowedNextStatuses: ORDER_TRANSITIONS[order.status],
});

/**
 * Checks the workflow and the business rules, then writes the new status and its history.
 * Always call it inside a transaction, so the two writes succeed or fail together.
 */
async function applyStatusChange(order, newStatus, user, note, transaction) {
  if (!ORDER_TRANSITIONS[order.status].includes(newStatus)) {
    throw new AppError(
      `An order cannot move from ${order.status} to ${newStatus}`,
      422,
    );
  }

  const paid = await calculateAmountPaid(order.id, transaction);

  if (newStatus === ORDER_STATUS.DEPOSIT_PAID && paid < minimumDeposit(order)) {
    throw new AppError(
      `The minimum deposit of ${formatNaira(minimumDeposit(order))} has not been paid`,
      409,
    );
  }
  if (
    newStatus === ORDER_STATUS.SENT_TO_VENDOR &&
    (!order.vendorId || !order.vendorCost)
  ) {
    throw new AppError(
      'Set a vendor and a vendor cost before sending the job out',
      409,
    );
  }
  if (newStatus === ORDER_STATUS.COMPLETED && order.quoteAmount !== paid) {
    throw new AppError(
      `The balance of ${formatNaira(order.quoteAmount - paid)} must be paid first`,
      409,
    );
  }

  const previous = order.status;
  await order.update({ status: newStatus }, { transaction });
  await StatusHistory.create(
    {
      orderId: order.id,
      fromStatus: previous,
      toStatus: newStatus,
      changedBy: user.id,
      note,
    },
    { transaction },
  );
}

export async function createOrder(
  user,
  {
    customerId,
    vendorId,
    title,
    quantity,
    specs,
    quoteAmount,
    vendorCost,
    dueDate,
  },
) {
  if (!(await Customer.findByPk(customerId)))
    throw new AppError('Customer not found', 404);
  if (vendorId && !(await Vendor.findByPk(vendorId)))
    throw new AppError('Vendor not found', 404);

  const base = {
    customerId,
    vendorId,
    title,
    quantity,
    specs,
    quoteAmount,
    vendorCost,
    dueDate,
    createdBy: user.id,
  };

  let order;
  // The database enforces unique references, so we insert and retry instead of "check, then insert".
  for (
    let attempt = 1;
    attempt <= MAX_REFERENCE_ATTEMPTS && !order;
    attempt += 1
  ) {
    try {
      order = await Order.create({
        ...base,
        reference: generateOrderReference(),
        status: ORDER_STATUS.QUOTED,
      });
    } catch (error) {
      if (!(error instanceof UniqueConstraintError)) throw error;
      logger.warn('Generated order reference collided, retrying', { attempt });
    }
  }
  if (!order) {
    throw new AppError(
      'Could not generate a unique order reference. Please try again.',
      503,
    );
  }

  await StatusHistory.create({
    orderId: order.id,
    toStatus: ORDER_STATUS.QUOTED,
    changedBy: user.id,
    note: 'Order created',
  });
  return toOrderResponse(order, 0);
}

export async function listOrders({ page, limit, offset }, { q, status } = {}) {
  const where = {};

  if (status) where.status = status;
  if (q) {
    const pattern = `%${q}%`;
    where[Op.or] = [
      { reference: { [Op.like]: pattern } },
      { title: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await Order.findAndCountAll({
    where,
    include: [
      { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
      { model: Vendor, as: 'vendor', attributes: ['id', 'name'] },
    ],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  return { orders: rows, meta: buildPaginationMeta(count, page, limit) };
}

export async function getOrder(id) {
  const order = await findOrder(id, {
    include: [
      { model: Customer, as: 'customer' },
      { model: Vendor, as: 'vendor' },
      { model: Payment, as: 'payments' },
      { model: StatusHistory, as: 'history' },
    ],
  });
  return toOrderResponse(order, await calculateAmountPaid(order.id));
}

export async function updateOrder(id, { vendorId, vendorCost, dueDate }) {
  const order = await findOrder(id);
  if (FINAL_STATUSES.includes(order.status)) {
    throw new AppError('A completed or cancelled order cannot be changed', 409);
  }

  if (vendorId !== undefined) {
    if (!(await Vendor.findByPk(vendorId)))
      throw new AppError('Vendor not found', 404);
    order.vendorId = vendorId;
  }
  if (vendorCost !== undefined) order.vendorCost = vendorCost;
  // Sending dueDate: null removes the due date.
  if (dueDate !== undefined) order.dueDate = dueDate;

  await order.save();
  return toOrderResponse(order, await calculateAmountPaid(order.id));
}

export async function changeStatus(user, id, newStatus, note) {
  const order = await findOrder(id);
  await sequelize.transaction((transaction) =>
    applyStatusChange(order, newStatus, user, note, transaction),
  );

  // Not awaited on purpose: the response must not wait for the mail provider.
  sendInBackground(
    notifyCustomerOfStatus(order, newStatus),
    'order email',
    order.id,
  );
  return toOrderResponse(order, await calculateAmountPaid(order.id));
}

export async function addPayment(user, id, { type, amount, method }) {
  const order = await findOrder(id);
  if (FINAL_STATUSES.includes(order.status)) {
    throw new AppError(
      'Payments cannot be added to a completed or cancelled order',
      409,
    );
  }

  let confirmed = false;
  await sequelize.transaction(async (transaction) => {
    const paid = await calculateAmountPaid(order.id, transaction);

    if (type === PAYMENT_TYPES.REFUND) {
      if (amount > paid)
        throw new AppError('A refund cannot be more than the amount paid', 409);
    } else if (paid + amount > order.quoteAmount) {
      throw new AppError(
        `This payment is more than the balance of ${formatNaira(order.quoteAmount - paid)}`,
        409,
      );
    }

    await Payment.create(
      { orderId: order.id, type, amount, method, recordedBy: user.id },
      { transaction },
    );

    // The payment that reaches the minimum deposit confirms the order automatically.
    const newTotal = await calculateAmountPaid(order.id, transaction);
    if (
      order.status === ORDER_STATUS.QUOTED &&
      newTotal >= minimumDeposit(order)
    ) {
      await applyStatusChange(
        order,
        ORDER_STATUS.DEPOSIT_PAID,
        user,
        'Deposit received',
        transaction,
      );
      confirmed = true;
    }
  });

  if (confirmed)
    sendInBackground(
      notifyCustomerOfStatus(order, ORDER_STATUS.DEPOSIT_PAID),
      'order email',
      order.id,
    );
  return toOrderResponse(order, await calculateAmountPaid(order.id));
}

export async function listPayments(id) {
  const order = await findOrder(id);
  const payments = await Payment.findAll({
    where: { orderId: order.id },
    order: [['createdAt', 'ASC']],
  });
  const paid = await calculateAmountPaid(order.id);

  return { payments, amountPaid: paid, balanceDue: order.quoteAmount - paid };
}

export async function resendNotification(id) {
  const order = await findOrder(id);
  if (order.status !== ORDER_STATUS.READY_FOR_PICKUP) {
    throw new AppError(
      'Only an order that is ready for pickup can be notified',
      409,
    );
  }
  return notifyCustomerOfStatus(order, order.status);
}
