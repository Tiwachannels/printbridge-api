import * as vendorService from '../services/vendorService.js';
import { parsePagination } from '../utils/pagination.js';
import { sendSuccess } from '../utils/response.js';

export const createVendor = async (req, res) => {
  const { name, contactPerson, phone, address } = req.body;
  const vendor = await vendorService.createVendor({
    name,
    contactPerson,
    phone,
    address,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Vendor created',
    data: { vendor },
  });
};

export const listVendors = async (req, res) => {
  const { vendors, meta } = await vendorService.listVendors(
    parsePagination(req.query),
    { q: req.query.q },
  );
  return sendSuccess(res, { message: 'Vendors', data: { vendors }, meta });
};

export const getVendor = async (req, res) => {
  const vendor = await vendorService.getVendor(req.params.id);
  return sendSuccess(res, { message: 'Vendor details', data: { vendor } });
};

export const updateVendor = async (req, res) => {
  const { name, contactPerson, phone, address } = req.body;
  const vendor = await vendorService.updateVendor(req.params.id, {
    name,
    contactPerson,
    phone,
    address,
  });

  return sendSuccess(res, { message: 'Vendor updated', data: { vendor } });
};
