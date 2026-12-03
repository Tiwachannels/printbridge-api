import * as orderService from '../services/orderService.js';
import { parsePagination } from '../utils/pagination.js';
import { sendSuccess } from '../utils/response.js';

export const createOrder = async (req, res) => {
  const order = await orderService.createOrder(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Order created',
    data: { order },
  });
};

export const listOrders = async (req, res) => {
  const { q, status } = req.query;
  const { orders, meta } = await orderService.listOrders(
    parsePagination(req.query),
    { q, status },
  );

  return sendSuccess(res, { message: 'Orders', data: { orders }, meta });
};

export const getOrder = async (req, res) => {
  const order = await orderService.getOrder(req.params.id);
  return sendSuccess(res, { message: 'Order details', data: { order } });
};

export const updateOrder = async (req, res) => {
  const { vendorId, vendorCost, dueDate } = req.body;
  const order = await orderService.updateOrder(req.params.id, {
    vendorId,
    vendorCost,
    dueDate,
  });

  return sendSuccess(res, { message: 'Order updated', data: { order } });
};

export const changeStatus = async (req, res) => {
  const { status, note } = req.body;
  const order = await orderService.changeStatus(
    req.user,
    req.params.id,
    status,
    note,
  );

  return sendSuccess(res, {
    message: `Order moved to ${order.status}`,
    data: { order },
  });
};

export const addPayment = async (req, res) => {
  const { type, amount, method } = req.body;
  const order = await orderService.addPayment(req.user, req.params.id, {
    type,
    amount,
    method,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Payment recorded',
    data: { order },
  });
};

export const listPayments = async (req, res) => {
  const result = await orderService.listPayments(req.params.id);
  return sendSuccess(res, { message: 'Payments', data: result });
};

export const resendNotification = async (req, res) => {
  const notification = await orderService.resendNotification(req.params.id);
  return sendSuccess(res, {
    message: 'Notification attempted',
    data: { notification },
  });
};
