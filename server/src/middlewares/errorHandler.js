import { env } from '../config/env.js';
import { failure } from '../utils/apiResponse.js';

export function notFound(req, res) {
  if (req.accepts('html') && !req.path.startsWith('/api/')) {
    return res.status(404).render('error', { layout: false, status: 404, pageTitle: 'Không tìm thấy trang', message: 'Đường dẫn bạn truy cập không tồn tại.' });
  }
  return failure(res, 404, `Không tìm thấy API ${req.method} ${req.path}`);
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const normalized = error.code === 11000 ? { status: 409, message: 'Dữ liệu bị trùng. Hãy kiểm tra mã định danh.' }
    : error.name === 'ValidationError' ? { status: 422, message: error.message }
      : error.name === 'CastError' ? { status: 400, message: 'Mã bản ghi không hợp lệ' }
        : { status: error.statusCode || 500, message: error.message };
  const status = normalized.status;
  const message = normalized.message;
  if (status >= 500) console.error(error.name, error.message);
  if (req.path.startsWith('/web') && req.accepts('html')) {
    return res.status(status).render('error', {
      layout: false,
      status,
      pageTitle: status === 403 ? 'Không có quyền truy cập' : status === 404 ? 'Không tìm thấy dữ liệu' : 'Không thể xử lý yêu cầu',
      message: status >= 500 && env.nodeEnv === 'production' ? 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.' : message,
    });
  }
  return failure(res, status, status >= 500 && env.nodeEnv === 'production' ? 'Đã có lỗi máy chủ' : message, error.details);
}
