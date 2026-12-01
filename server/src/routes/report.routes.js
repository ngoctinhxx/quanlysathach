import { Router } from 'express';
import * as controller from '../controllers/report.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);
router.get('/overview', authorize('ADMIN', 'TRAINING_STAFF'), asyncHandler(controller.overview));
router.get('/:resource', authorize('ADMIN', 'TRAINING_STAFF', 'EXAMINER'), asyncHandler(controller.report));
export default router;
