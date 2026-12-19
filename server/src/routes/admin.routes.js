import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as admin from '../controllers/admin.controller.js';

const router = Router();

router.post('/reset', requireAuth, requireRole('admin'), admin.reset);

export default router;
