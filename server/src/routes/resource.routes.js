import { Router } from 'express';
import * as controller from '../controllers/resource.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { validateCreateResource, validateStudentAccount } from '../validators/resource.validators.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getResourceRoles } from '../services/resource.service.js';

const router = Router();
router.use(authenticate);
router.get('/:resource', (req, res, next) => authorize(...getResourceRoles(req.params.resource, 'read'))(req, res, next), asyncHandler(controller.list));
router.post('/:resource', (req, res, next) => authorize(...getResourceRoles(req.params.resource, 'write'))(req, res, next), (req, res, next) => validate(validateCreateResource(req.params.resource))(req, res, next), asyncHandler(controller.create));
router.patch('/users/:id/role', authorize('ADMIN'), asyncHandler(controller.updateRole));
router.patch('/users/:id/status', authorize('ADMIN'), asyncHandler(controller.updateStatus));
router.post('/students/:id/account', authorize('TRAINING_STAFF', 'ADMIN'), validate(validateStudentAccount), asyncHandler(controller.createStudentAccount));
router.patch('/:resource/:id', (req, res, next) => authorize(...getResourceRoles(req.params.resource, 'write'))(req, res, next), asyncHandler(controller.update));
export default router;
