import { ROLES } from '../models/index.js';

export function validateCreateResource(resource) {
  return ({ body }) => {
    const requiredByResource = {
      users: ['username', 'fullName', 'role', 'password'],
      students: ['fullName', 'nationalId', 'birthDate', 'address', 'courseId'],
      courses: ['courseCode', 'name'],
      classes: ['classCode', 'courseId'],
      exams: ['examCode', 'name'],
    };
    const errors = (requiredByResource[resource] || []).filter((field) => !body?.[field])
      .map((field) => ({ field, message: `${field} là bắt buộc` }));
    if (resource === 'users' && body?.role && !ROLES.includes(body.role)) {
      errors.push({ field: 'role', message: 'Vai trò không hợp lệ' });
    }
    return errors.length ? errors : true;
  };
}

export function validateCenterEnrollment({ body }) {
  const errors = [];
  if (!body?.studentId) errors.push({ field: 'studentId', message: 'Học viên là bắt buộc' });
  if (!body?.courseId) errors.push({ field: 'courseId', message: 'Khóa đào tạo là bắt buộc' });
  return errors.length ? errors : true;
}

export function validateStudentAccount({ body }) {
  const errors = [];
  if (!body?.username) errors.push({ field: 'username', message: 'Tên đăng nhập là bắt buộc' });
  if (!body?.password || String(body.password).length < 8) errors.push({ field: 'password', message: 'Mật khẩu tạm phải có ít nhất 8 ký tự' });
  return errors.length ? errors : true;
}
