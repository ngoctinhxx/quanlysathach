import * as authService from '../services/auth.service.js';
import { success } from '../utils/apiResponse.js';

export async function login(req, res) {
  const result = await authService.login(req.body);
  return success(res, result, 'Đăng nhập thành công');
}

export async function me(req, res) {
  return success(res, { user: req.user });
}

export async function logout(req, res) {
  return success(res, null, 'Đã đăng xuất. Hãy xóa token phía trình duyệt');
}

export async function changePassword(req, res) {
  await authService.changePassword(req.user.id, req.body);
  return success(res, null, 'Đổi mật khẩu thành công');
}
