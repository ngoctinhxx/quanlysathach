import { Router } from 'express';
import * as controller from '../controllers/enrollment.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { validateCenterEnrollment } from '../validators/resource.validators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);
router.get('/my', authorize('STUDENT'), asyncHandler(controller.mine));
router.post('/', authorize('TRAINING_STAFF', 'ADMIN'), (req, res, next) => validate(validateCenterEnrollment)(req, res, next), asyncHandler(controller.createByCenter));
router.patch('/:id/approve', authorize('TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.approve));
router.patch('/:id/reject', authorize('TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.reject));
router.patch('/:id/assign-class', authorize('TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.assignClass));
export default router;
