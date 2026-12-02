import { Router } from 'express';
import * as vendorController from '../controllers/vendorController.js';
import { validate } from '../middlewares/validationMiddleware.js';
import {
  createVendorRules,
  vendorIdRules,
  listVendorsRules,
  updateVendorRules,
} from '../utils/validation.js';

const router = Router();

router.post('/', validate(createVendorRules), vendorController.createVendor);
router.get('/', validate(listVendorsRules), vendorController.listVendors);
router.get('/:id', validate(vendorIdRules), vendorController.getVendor);
router.patch(
  '/:id',
  validate(updateVendorRules),
  vendorController.updateVendor,
);

export default router;
