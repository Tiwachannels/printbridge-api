import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { aiLimiter } from '../middlewares/rateLimiter.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validationMiddleware.js';
import { ROLES } from '../utils/constants.js';
import { aiDraftRules } from '../utils/validation.js';

const router = Router();

router.use(authenticate, authorize(ROLES.STAFF, ROLES.ADMIN));

router.post(
  '/order-draft',
  aiLimiter,
  validate(aiDraftRules),
  aiController.draftOrder,
);

export default router;
