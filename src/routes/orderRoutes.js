import { Router } from 'express';
import * as orderController from '../controllers/orderController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validationMiddleware.js';
import { ROLES } from '../utils/constants.js';
import {
  addPaymentRules,
  changeStatusRules,
  createOrderRules,
  listOrdersRules,
  orderIdRules,
  updateOrderRules,
} from '../utils/validation.js';

const router = Router();

// Every route here needs a logged in staff member or admin.
router.use(authenticate, authorize(ROLES.STAFF, ROLES.ADMIN));

router.post('/', validate(createOrderRules), orderController.createOrder);
router.get('/', validate(listOrdersRules), orderController.listOrders);
router.get('/:id', validate(orderIdRules), orderController.getOrder);
router.patch('/:id', validate(updateOrderRules), orderController.updateOrder);
router.post(
  '/:id/status',
  validate(changeStatusRules),
  orderController.changeStatus,
);
router.post(
  '/:id/payments',
  validate(addPaymentRules),
  orderController.addPayment,
);
router.get(
  '/:id/payments',
  validate(orderIdRules),
  orderController.listPayments,
);
router.post(
  '/:id/notify',
  validate(orderIdRules),
  orderController.resendNotification,
);

export default router;
