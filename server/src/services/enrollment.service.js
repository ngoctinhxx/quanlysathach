import { models } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

export async function listMyEnrollments(userId) {
  const student = await models.Student.findOne({ userId });
  if (!student) return [];
  return models.Enrollment.find({ studentId: student._id }).populate('courseId classId').sort({ registeredAt: -1 });
}

export async function createCenterEnrollment(studentId, courseId) {
  const [student, course] = await Promise.all([
    models.Student.findOne({ _id: studentId, status: 'ACTIVE' }),
    models.Course.findOne({ _id: courseId, status: { $in: ['OPEN', 'CLOSED'] } }),
  ]);
  if (!student) throw new AppError(404, 'Không tìm thấy hồ sơ học viên đang hoạt động');
  if (!course) throw new AppError(404, 'Không tìm thấy khóa đào tạo');
  const active = await models.Enrollment.exists({ studentId: student._id, courseId: course._id, status: { $in: ['PENDING', 'APPROVED', 'ENROLLED', 'COMPLETED'] } });
  if (active) throw new AppError(409, 'Học viên đã có hồ sơ đăng ký khóa đào tạo này');
  return models.Enrollment.create({ studentId: student._id, courseId: course._id, status: 'PENDING' });
}

export async function approveEnrollment(id, actorId) {
  const enrollment = await models.Enrollment.findById(id);
  if (!enrollment || enrollment.status !== 'PENDING') throw new AppError(409, 'Đăng ký không ở trạng thái chờ duyệt');
  enrollment.status = 'APPROVED';
  enrollment.approvedBy = actorId;
  enrollment.approvedAt = new Date();
  await enrollment.save();
  return enrollment;
}

export async function rejectEnrollment(id, reason) {
  const enrollment = await models.Enrollment.findById(id);
  if (!enrollment || enrollment.status !== 'PENDING') throw new AppError(409, 'Đăng ký không ở trạng thái chờ duyệt');
  if (!reason) throw new AppError(422, 'Cần ghi lý do từ chối');
  enrollment.status = 'REJECTED';
  enrollment.rejectionReason = String(reason).slice(0, 500);
  await enrollment.save();
  return enrollment;
}

export async function assignClass(enrollmentId, classId) {
  const [enrollment, trainingClass] = await Promise.all([
    models.Enrollment.findById(enrollmentId), models.Class.findById(classId),
  ]);
  if (!enrollment || enrollment.status !== 'APPROVED') throw new AppError(409, 'Chỉ xếp lớp cho đăng ký đã duyệt');
  if (!trainingClass || String(trainingClass.courseId) !== String(enrollment.courseId) || trainingClass.status !== 'OPEN') {
    throw new AppError(422, 'Lớp không mở hoặc không thuộc khóa học');
  }
  const count = await models.Enrollment.countDocuments({ classId: trainingClass._id, status: 'ENROLLED' });
  if (count >= trainingClass.capacity) throw new AppError(409, 'Lớp đã đủ sức chứa');
  enrollment.classId = trainingClass._id;
  enrollment.status = 'ENROLLED';
  await enrollment.save();
  return enrollment;
}
