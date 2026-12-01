import { models } from '../models/index.js';
import { getOverview } from './report.service.js';
import { listResource } from './resource.service.js';
import { listClassStudents } from './teaching.service.js';
import { AppError } from '../utils/AppError.js';

export async function dashboardData() {
  return getOverview();
}

export async function resourcePage(resource, user, query) {
  const result = await listResource(resource, user, query);
  if (resource === 'students') await models.Student.populate(result.data, { path: 'userId', select: 'username status' });
  if (resource === 'classes') await models.Class.populate(result.data, [{ path: 'courseId', select: 'name courseCode' }, { path: 'teacherUserId', select: 'fullName' }]);
  if (resource === 'enrollments') await models.Enrollment.populate(result.data, [{ path: 'studentId', select: 'fullName studentCode userId' }, { path: 'courseId', select: 'name courseCode' }, { path: 'classId', select: 'classCode' }]);
  if (resource === 'certificates') await models.Certificate.populate(result.data, [{ path: 'studentId', select: 'fullName studentCode' }]);
  const extra = {};
  if (resource === 'enrollments') {
    extra.openClasses = await models.Class.find({ status: 'OPEN' }).populate('courseId', 'name courseCode').sort({ startDate: 1 }).lean();
  }
  if (resource === 'classes') {
    extra.courses = await models.Course.find({ status: { $in: ['OPEN', 'DRAFT'] } }).select('name courseCode').sort({ name: 1 }).lean();
    extra.teachers = await models.User.find({ role: 'TEACHER', status: 'ACTIVE' }).select('fullName').sort({ fullName: 1 }).lean();
  }
  if (resource === 'exams') {
    extra.enrollments = await models.Enrollment.find({ status: 'COMPLETED' }).populate('studentId', 'fullName studentCode').populate('courseId', 'name').lean();
  }
  return { ...result, ...extra };
}

export async function classDetail(classId, user) {
  const trainingClass = await models.Class.findById(classId).populate('courseId', 'name courseCode gradingConfig').populate('teacherUserId', 'fullName').lean();
  if (!trainingClass) throw new AppError(404, 'Không tìm thấy lớp');
  if (user.role === 'TEACHER' && String(trainingClass.teacherUserId?._id) !== user.id) throw new AppError(403, 'Bạn không phụ trách lớp này');
  if (user.role === 'STUDENT') {
    const student = await models.Student.findOne({ userId: user.id }).select('_id');
    if (!student || !await models.Enrollment.exists({ classId, studentId: student._id, status: 'ENROLLED' })) throw new AppError(403, 'Bạn không thuộc lớp này');
  }
  const [students, sessions] = await Promise.all([
    listClassStudents(classId, user),
    models.ClassSession.find({ classId }).sort({ sessionNo: 1 }).lean(),
  ]);
  const enrollmentIds = students.map((item) => item._id);
  const [attendance, grades] = await Promise.all([
    models.Attendance.find({ enrollmentId: { $in: enrollmentIds } }).populate('classSessionId', 'sessionNo startsAt').lean(),
    models.Grade.find({ enrollmentId: { $in: enrollmentIds } }).lean(),
  ]);
  return { trainingClass, students, sessions, attendance, grades };
}

export async function examDetail(examId) {
  const exam = await models.Exam.findById(examId).lean();
  if (!exam) throw new AppError(404, 'Không tìm thấy kỳ sát hạch');
  const registrations = await models.ExamRegistration.find({ examId }).populate('studentId', 'fullName studentCode').populate('enrollmentId', 'status').sort({ createdAt: -1 }).lean();
  const results = await models.ExamResult.find({ examRegistrationId: { $in: registrations.map((item) => item._id) } }).lean();
  const certificates = await models.Certificate.find({ examResultId: { $in: results.map((item) => item._id) } }).lean();
  const resultByRegistration = new Map(results.map((item) => [String(item.examRegistrationId), item]));
  const certificateByResult = new Map(certificates.map((item) => [String(item.examResultId), item]));
  return { exam, registrations: registrations.map((item) => {
    const result = resultByRegistration.get(String(item._id));
    return { ...item, result: result ? { ...result, certificate: certificateByResult.get(String(result._id)) } : undefined };
  }) };
}

export async function studentOverview(userId) {
  const student = await models.Student.findOne({ userId }).lean();
  if (!student) throw new AppError(404, 'Tài khoản chưa có hồ sơ học viên');
  const [enrollments, examRegistrations, certificates] = await Promise.all([
    models.Enrollment.find({ studentId: student._id }).populate('courseId classId').sort({ registeredAt: -1 }).lean(),
    models.ExamRegistration.find({ studentId: student._id }).populate('examId').sort({ createdAt: -1 }).lean(),
    models.Certificate.find({ studentId: student._id }).sort({ issueDate: -1 }).lean(),
  ]);
  const [grades, attendance, results] = await Promise.all([
    models.Grade.find({ enrollmentId: { $in: enrollments.map((item) => item._id) } }).lean(),
    models.Attendance.find({ enrollmentId: { $in: enrollments.map((item) => item._id) } }).populate('classSessionId').lean(),
    models.ExamResult.find({ examRegistrationId: { $in: examRegistrations.map((item) => item._id) }, confirmedAt: { $ne: null } }).lean(),
  ]);
  const resultMap = new Map(results.map((item) => [String(item.examRegistrationId), item]));
  return { student, enrollments, grades, attendance, exams: examRegistrations.map((item) => ({ ...item, result: resultMap.get(String(item._id)) })), certificates };
}

export async function profile(userId) {
  const user = await models.User.findById(userId).select('username email fullName role status lastLoginAt createdAt mustChangePassword').lean();
  if (!user) throw new AppError(404, 'Không tìm thấy tài khoản');
  return user;
}
