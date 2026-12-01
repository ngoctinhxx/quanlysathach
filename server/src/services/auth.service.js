import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export async function login({ username, password }) {
  const user = await User.findOne({ username: String(username || '').toLowerCase() }).select('+passwordHash');
  if (!user || user.status !== 'ACTIVE' || !await bcrypt.compare(password || '', user.passwordHash)) {
    throw new AppError(401, 'Tên đăng nhập hoặc mật khẩu không đúng');
  }
  user.lastLoginAt = new Date();
  await user.save();
  const token = jwt.sign({ id: user.id, role: user.role, name: user.fullName, mustChangePassword: user.mustChangePassword }, env.jwtSecret, { expiresIn: '8h' });
  return { token, user: { id: user.id, username: user.username, fullName: user.fullName, role: user.role, mustChangePassword: user.mustChangePassword } };
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError(404, 'Không tìm thấy tài khoản');
  if (!await bcrypt.compare(currentPassword || '', user.passwordHash)) throw new AppError(400, 'Mật khẩu hiện tại không đúng');
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.mustChangePassword = false;
  await user.save();
}
