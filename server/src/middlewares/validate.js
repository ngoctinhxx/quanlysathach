import { failure } from '../utils/apiResponse.js';

export const validate = (validator) => (req, res, next) => {
  const result = validator(req);
  if (result !== true) return failure(res, 422, 'Dữ liệu không hợp lệ', result);
  return next();
};
