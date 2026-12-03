import { Router } from 'express';
import * as customerController from '../controllers/customerController.js';
import { validate } from '../middlewares/validationMiddleware.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  createCustomerRules,
  customerIdRules,
  listCustomersRules,
  updateCustomerRules,
} from '../utils/validation.js';

const router = Router();
router.use(authenticate, authorize(ROLES.STAFF, ROLES.ADMIN));
router.post(
  '/',
  validate(createCustomerRules),
  customerController.createCustomer,
);
router.get('/', validate(listCustomersRules), customerController.listCustomers);
router.get('/:id', validate(customerIdRules), customerController.getCustomer);
router.patch(
  '/:id',
  validate(updateCustomerRules),
  customerController.updateCustomer,
);

export default router;
