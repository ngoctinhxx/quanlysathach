import { Router } from 'express';
import * as controller from '../controllers/exam.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);
router.post('/exams/:id/registrations', authorize('EXAMINER'), asyncHandler(controller.registerCandidate));
router.get('/exams/:id/registrations', authorize('EXAMINER', 'TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.examRegistrations));
router.post('/exams/:id/results', authorize('EXAMINER'), asyncHandler(controller.result));
router.patch('/exam-results/:id/confirm', authorize('EXAMINER'), asyncHandler(controller.confirmResult));
router.post('/certificates', authorize('EXAMINER'), asyncHandler(controller.certificate));
export default router;
