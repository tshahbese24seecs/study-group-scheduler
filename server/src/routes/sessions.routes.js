import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import * as sessions from '../controllers/sessions.controller.js';

const router = Router();

router.get('/', sessions.list);
router.get('/:id', validateObjectId(), sessions.getOne);

router.post('/', requireAuth, sessions.create);
router.put('/:id', requireAuth, validateObjectId(), sessions.update);
router.delete('/:id', requireAuth, validateObjectId(), sessions.remove);

router.post('/:id/join', requireAuth, validateObjectId(), sessions.join);
router.post('/:id/leave', requireAuth, validateObjectId(), sessions.leave);
router.post('/:id/waitlist', requireAuth, validateObjectId(), sessions.joinWaitlist);
router.delete('/:id/waitlist', requireAuth, validateObjectId(), sessions.leaveWaitlist);

export default router;
