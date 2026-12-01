import { failure } from '../utils/apiResponse.js';

export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return failure(res, 403, 'Bạn không có quyền thực hiện thao tác này');
  }
  return next();
};
