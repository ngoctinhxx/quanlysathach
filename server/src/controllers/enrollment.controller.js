import * as enrollmentService from '../services/enrollment.service.js';
import { success } from '../utils/apiResponse.js';

export async function mine(req, res) {
  return success(res, await enrollmentService.listMyEnrollments(req.user.id));
}
export async function createByCenter(req, res) {
  return success(res, await enrollmentService.createCenterEnrollment(req.body.studentId, req.body.courseId), 'Đã ghi nhận hồ sơ học viên', 201);
}
export async function approve(req, res) {
  return success(res, await enrollmentService.approveEnrollment(req.params.id, req.user.id), 'Đã duyệt đăng ký');
}
export async function reject(req, res) {
  return success(res, await enrollmentService.rejectEnrollment(req.params.id, req.body.reason), 'Đã từ chối đăng ký');
}
export async function assignClass(req, res) {
  return success(res, await enrollmentService.assignClass(req.params.id, req.body.classId), 'Đã xếp lớp');
}
