import { Router } from 'express';
import { login, me, logout, changePassword } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { loginRateLimiter } from '../middlewares/rateLimiters.js';
import { validate } from '../middlewares/validate.js';
import { validateLogin, validatePasswordChange } from '../validators/auth.validators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.post('/login', loginRateLimiter, validate(validateLogin), asyncHandler(login));
router.get('/me', authenticate, asyncHandler(me));
router.post('/logout', authenticate, asyncHandler(logout));
router.patch('/change-password', authenticate, validate(validatePasswordChange), asyncHandler(changePassword));
export default router;
