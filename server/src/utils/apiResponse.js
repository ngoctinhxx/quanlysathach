export function success(res, data, message = 'Thành công', status = 200, meta) {
  return res.status(status).json({ success: true, message, data, ...(meta ? { meta } : {}) });
}

export function failure(res, status, message, errors) {
  return res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
}
