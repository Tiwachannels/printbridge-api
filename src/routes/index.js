import { Router } from 'express';
import adminRoutes from './adminRoutes.js';
import aiRoutes from './aiRoutes.js';
import authRoutes from './authRoutes.js';
import customerRoutes from './customerRoutes.js';
import orderRoutes from './orderRoutes.js';
import vendorRoutes from './vendorRoutes.js';

/** Everything mounted here lives under /api/v1 (see app.js). */
const router = Router();

router.use('/auth', authRoutes);
router.use('/customers', customerRoutes);
router.use('/vendors', vendorRoutes);
router.use('/orders', orderRoutes);
router.use('/ai', aiRoutes);
router.use('/admin', adminRoutes);

export default router;
