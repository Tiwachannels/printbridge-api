import { Op } from 'sequelize';
import { Vendor } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginationMeta } from '../utils/pagination.js';

async function findVendor(id) {
  const vendor = await Vendor.findByPk(id);
  if (!vendor) throw new AppError('Vendor not found', 404);
  return vendor;
}

export async function createVendor({ name, contactPerson, phone, address }) {
  return Vendor.create({ name, contactPerson, phone, address });
}

export async function listVendors({ page, limit, offset }, { q } = {}) {
  const where = {};

  if (q) {
    // LIKE ignores upper and lower case in SQLite. On PostgreSQL use Op.iLike instead.
    const pattern = `%${q}%`;
    where[Op.or] = [
      { name: { [Op.like]: pattern } },
      { phone: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await Vendor.findAndCountAll({
    where,
    order: [['name', 'ASC']],
    limit,
    offset,
  });

  return { vendors: rows, meta: buildPaginationMeta(count, page, limit) };
}

export const getVendor = (id) => findVendor(id);

export async function updateVendor(
  id,
  { name, contactPerson, phone, address },
) {
  const vendor = await findVendor(id);

  if (name !== undefined) vendor.name = name;
  if (contactPerson !== undefined) vendor.contactPerson = contactPerson;
  if (phone !== undefined) vendor.phone = phone;
  if (address !== undefined) vendor.address = address;

  await vendor.save();
  return vendor;
}
