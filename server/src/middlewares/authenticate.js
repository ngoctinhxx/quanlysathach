import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { failure } from '../utils/apiResponse.js';

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return failure(res, 401, 'Vui lòng đăng nhập');
  try {
    req.user = jwt.verify(token, env.jwtSecret);
    return next();
  } catch {
    return failure(res, 401, 'Phiên đăng nhập hết hạn');
  }
}
