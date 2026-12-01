export function validateLogin({ body }) {
  const errors = [];
  if (!String(body?.username || '').trim()) errors.push({ field: 'username', message: 'Tên đăng nhập là bắt buộc' });
  if (!String(body?.password || '')) errors.push({ field: 'password', message: 'Mật khẩu là bắt buộc' });
  return errors.length ? errors : true;
}

export function validatePasswordChange({ body }) {
  const errors = [];
  if (!body?.currentPassword) errors.push({ field: 'currentPassword', message: 'Cần nhập mật khẩu hiện tại' });
  if (String(body?.newPassword || '').length < 8) errors.push({ field: 'newPassword', message: 'Mật khẩu mới cần ít nhất 8 ký tự' });
  return errors.length ? errors : true;
}
