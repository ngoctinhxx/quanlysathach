import { models } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

export async function registerCandidate(examId, enrollmentId) {
  const [exam, enrollment] = await Promise.all([models.Exam.findById(examId), models.Enrollment.findById(enrollmentId)]);
  if (!exam || exam.status !== 'OPEN' || !enrollment || enrollment.status !== 'COMPLETED') {
    throw new AppError(422, 'Học viên chưa đạt điều kiện hoàn thành khóa học để dự thi');
  }
  if (await models.ExamRegistration.exists({ examId: exam._id, studentId: enrollment.studentId })) throw new AppError(409, 'Học viên đã có trong danh sách kỳ sát hạch');
  return models.ExamRegistration.create({
    examId: exam._id, studentId: enrollment.studentId, enrollmentId: enrollment._id,
    eligibilitySnapshot: { eligible: true, note: 'Điều kiện cơ bản theo cấu hình minh họa', checkedAt: new Date() },
  });
}

export async function saveExamResult(examId, input, actorId) {
  const [exam, registration] = await Promise.all([
    models.Exam.findById(examId), models.ExamRegistration.findOne({ _id: input.examRegistrationId, examId }),
  ]);
  if (!exam || !registration) throw new AppError(404, 'Không tìm thấy kỳ thi hoặc thí sinh');
  if (exam.status === 'CANCELLED' || exam.status === 'DRAFT') throw new AppError(409, 'Kỳ sát hạch chưa mở để nhập kết quả');
  const existing = await models.ExamResult.findOne({ examRegistrationId: registration._id });
  if (existing?.confirmedAt) throw new AppError(409, 'Kết quả đã xác nhận và không thể sửa');
  const score = Number(input.score);
  if (!Number.isFinite(score) || score < 0 || score > exam.maxScore) throw new AppError(422, 'Điểm nằm ngoài thang điểm');
  return models.ExamResult.findOneAndUpdate(
    { examRegistrationId: registration._id },
    { $set: { score, passed: score >= exam.passScore, evaluatedAt: new Date(), enteredBy: actorId } },
    { upsert: true, new: true, runValidators: true },
  );
}

export async function confirmExamResult(examId, id) {
  const registrationIds = await models.ExamRegistration.find({ examId }).distinct('_id');
  const result = await models.ExamResult.findOneAndUpdate({ _id: id, examRegistrationId: { $in: registrationIds } }, { confirmedAt: new Date() }, { new: true });
  if (!result) throw new AppError(404, 'Không tìm thấy kết quả');
  return result;
}

export async function issueCertificate(examId, examResultId, actorId) {
  const result = await models.ExamResult.findById(examResultId).populate('examRegistrationId');
  if (!result?.passed || !result.confirmedAt || String(result.examRegistrationId?.examId) !== String(examId)) throw new AppError(422, 'Chỉ cấp chứng chỉ cho kết quả đạt đã xác nhận thuộc kỳ thi này');
  return models.Certificate.create({
    examResultId: result._id, studentId: result.examRegistrationId.studentId,
    certificateNumber: `CC-${Date.now()}`, issuedBy: actorId,
  });
}
