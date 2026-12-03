import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authLimiter } from '../middlewares/rateLimiter.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validationMiddleware.js';
import { ROLES } from '../utils/constants.js';
import { loginRules, registerRules } from '../utils/validation.js';

const router = Router();

router.post('/login', authLimiter, validate(loginRules), authController.login);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.me);

// Only an admin can create accounts.
router.post(
  '/register',
  authenticate,
  authorize(ROLES.ADMIN),
  validate(registerRules),
  authController.register,
);

export default router;
