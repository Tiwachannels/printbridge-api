import { Op } from 'sequelize';
import { Order, Payment, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { ORDER_STATUS, PAYMENT_TYPES } from '../utils/constants.js';
import { buildPaginationMeta } from '../utils/pagination.js';

async function findUser(id) {
  const user = await User.findByPk(id);
  if (!user) throw new AppError('User not found', 404);
  return user;
}

export async function listUsers({ page, limit, offset }, { q, role } = {}) {
  const where = {};

  if (role) where.role = role;
  if (q) {
    const pattern = `%${q}%`;
    where[Op.or] = [
      { name: { [Op.like]: pattern } },
      { email: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await User.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  return { users: rows, meta: buildPaginationMeta(count, page, limit) };
}

export async function updateUserRole(actor, id, role) {
  if (actor.id === id) {
    throw new AppError('You cannot change your own role', 400);
  }
  const user = await findUser(id);
  await user.update({ role });
  return user;
}

export async function setUserStatus(actor, id, isActive) {
  if (actor.id === id) {
    throw new AppError('You cannot change the status of your own account', 400);
  }
  const user = await findUser(id);
  await user.update({ isActive });
  return user;
}

export async function getShopStats() {
  const [orders, payments] = await Promise.all([
    Order.findAll(),
    Payment.findAll(),
  ]);

  const paidByOrder = {};
  for (const p of payments) {
    const signed = p.type === PAYMENT_TYPES.REFUND ? -p.amount : p.amount;
    paidByOrder[p.orderId] = (paidByOrder[p.orderId] || 0) + signed;
  }

  const byStatus = {};
  let outstandingBalance = 0;
  let profitOnCompletedOrders = 0;

  for (const order of orders) {
    byStatus[order.status] = (byStatus[order.status] || 0) + 1;

    const isOpen = ![ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED].includes(
      order.status,
    );
    if (isOpen)
      outstandingBalance += order.quoteAmount - (paidByOrder[order.id] || 0);
    if (order.status === ORDER_STATUS.COMPLETED)
      profitOnCompletedOrders += order.quoteAmount - (order.vendorCost || 0);
  }

  return {
    totalOrders: orders.length,
    byStatus,
    outstandingBalance,
    profitOnCompletedOrders,
  };
}
