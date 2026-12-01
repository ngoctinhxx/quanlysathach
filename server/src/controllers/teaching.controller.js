import * as teachingService from '../services/teaching.service.js';
import { success } from '../utils/apiResponse.js';

export async function students(req, res) {
  return success(res, await teachingService.listClassStudents(req.params.id, req.user));
}
export async function createSession(req, res) {
  return success(res, await teachingService.createClassSession(req.params.id, req.user, req.body), 'Đã tạo buổi học', 201);
}
export async function attendance(req, res) {
  return success(res, await teachingService.markAttendance(req.params.id, req.user, req.body), 'Đã lưu điểm danh');
}
export async function grade(req, res) {
  return success(res, await teachingService.saveGrade(req.params.id, req.user, req.body), 'Đã lưu điểm');
}
