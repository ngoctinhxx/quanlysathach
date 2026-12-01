import * as examService from '../services/exam.service.js';
import { success } from '../utils/apiResponse.js';
import { models } from '../models/index.js';

export async function registerCandidate(req, res) {
  const data = await examService.registerCandidate(req.params.id, req.body.enrollmentId);
  return success(res, data, 'Đã thêm thí sinh', 201);
}
export async function result(req, res) {
  const data = await examService.saveExamResult(req.params.id, req.body, req.user.id);
  return success(res, data, 'Đã lưu kết quả');
}
export async function confirmResult(req, res) {
  return success(res, await examService.confirmExamResult(req.params.id), 'Đã xác nhận kết quả');
}
export async function certificate(req, res) {
  return success(res, await examService.issueCertificate(req.body.examResultId, req.user.id), 'Đã cấp chứng chỉ', 201);
}
export async function examRegistrations(req, res) {
  const data = await models.ExamRegistration.find({ examId: req.params.id }).populate('studentId enrollmentId').sort({ createdAt: -1 });
  return success(res, data);
}
