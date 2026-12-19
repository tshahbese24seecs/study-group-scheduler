import { Router } from 'express';
import * as courses from '../controllers/courses.controller.js';

const router = Router();

router.get('/', courses.list);

export default router;
