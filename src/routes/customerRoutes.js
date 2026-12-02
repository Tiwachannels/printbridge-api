import { Router } from 'express';
import * as customerController from '../controllers/customerController.js';
import { validate } from '../middlewares/validationMiddleware.js';
import {
  createCustomerRules,
  customerIdRules,
  listCustomersRules,
  updateCustomerRules,
} from '../utils/validation.js';

const router = Router();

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
