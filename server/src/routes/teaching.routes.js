import { Router } from 'express';
import * as controller from '../controllers/teaching.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);
router.get('/classes/:id/students', authorize('TRAINING_STAFF', 'ADMIN', 'TEACHER'), asyncHandler(controller.students));
router.post('/classes/:id/sessions', authorize('TRAINING_STAFF', 'ADMIN', 'TEACHER'), asyncHandler(controller.createSession));
router.post('/classes/:id/attendance', authorize('TEACHER', 'TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.attendance));
router.post('/classes/:id/grades', authorize('TEACHER'), asyncHandler(controller.grade));
export default router;
