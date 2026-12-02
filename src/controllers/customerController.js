import * as customerService from '../services/customerService.js';
import { parsePagination } from '../utils/pagination.js';
import { sendSuccess } from '../utils/response.js';

export const createCustomer = async (req, res) => {
  const { name, phone, email, address } = req.body;
  const customer = await customerService.createCustomer({
    name,
    phone,
    email,
    address,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Customer created',
    data: { customer },
  });
};

export const listCustomers = async (req, res) => {
  const { customers, meta } = await customerService.listCustomers(
    parsePagination(req.query),
    { q: req.query.q },
  );
  return sendSuccess(res, { message: 'Customers', data: { customers }, meta });
};

export const getCustomer = async (req, res) => {
  const customer = await customerService.getCustomer(req.params.id);
  return sendSuccess(res, { message: 'Customer details', data: { customer } });
};

export const updateCustomer = async (req, res) => {
  const { name, phone, email, address } = req.body;
  const customer = await customerService.updateCustomer(req.params.id, {
    name,
    phone,
    email,
    address,
  });

  return sendSuccess(res, { message: 'Customer updated', data: { customer } });
};
