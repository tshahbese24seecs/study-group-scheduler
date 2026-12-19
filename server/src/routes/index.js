import { Router } from 'express';
import authRoutes from './auth.routes.js';
import coursesRoutes from './courses.routes.js';
import sessionsRoutes from './sessions.routes.js';
import statsRoutes from './stats.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/courses', coursesRoutes);
router.use('/sessions', sessionsRoutes);
router.use('/stats', statsRoutes);
router.use('/admin', adminRoutes);

export default router;
