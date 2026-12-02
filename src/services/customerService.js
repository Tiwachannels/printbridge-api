import { Op } from 'sequelize';
import { Customer } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginationMeta } from '../utils/pagination.js';

async function findCustomer(id) {
  const customer = await Customer.findByPk(id);
  if (!customer) throw new AppError('Customer not found', 404);
  return customer;
}

export async function createCustomer({ name, phone, email, address }) {
  return Customer.create({ name, phone, email, address });
}

export async function listCustomers({ page, limit, offset }, { q } = {}) {
  const where = {};

  if (q) {
    // LIKE ignores upper and lower case in SQLite. On PostgreSQL use Op.iLike instead.
    const pattern = `%${q}%`;
    where[Op.or] = [
      { name: { [Op.like]: pattern } },
      { phone: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await Customer.findAndCountAll({
    where,
    order: [['name', 'ASC']],
    limit,
    offset,
  });

  return { customers: rows, meta: buildPaginationMeta(count, page, limit) };
}

export const getCustomer = (id) => findCustomer(id);

export async function updateCustomer(id, { name, phone, email, address }) {
  const customer = await findCustomer(id);

  if (name !== undefined) customer.name = name;
  if (phone !== undefined) customer.phone = phone;
  if (email !== undefined) customer.email = email;
  if (address !== undefined) customer.address = address;

  await customer.save();
  return customer;
}
