import { Router } from 'express';
import * as vendorController from '../controllers/vendorController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validationMiddleware.js';
import { ROLES } from '../utils/constants.js';

import {
  createVendorRules,
  vendorIdRules,
  listVendorsRules,
  updateVendorRules,
} from '../utils/validation.js';

const router = Router();
router.use(authenticate, authorize(ROLES.STAFF, ROLES.ADMIN));

router.get('/', validate(listVendorsRules), vendorController.listVendors);
router.get('/:id', validate(vendorIdRules), vendorController.getVendor);
router.post(
  '/',
  authorize(ROLES.ADMIN),
  validate(createVendorRules),
  vendorController.createVendor,
);
router.patch(
  '/:id',
  authorize(ROLES.ADMIN),
  validate(updateVendorRules),
  vendorController.updateVendor,
);

export default router;
