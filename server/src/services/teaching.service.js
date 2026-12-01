import { models } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

async function refreshEnrollmentCompletion(enrollmentId) {
  const enrollment = await models.Enrollment.findById(enrollmentId).populate('courseId');
  if (!enrollment || !enrollment.classId || !['ENROLLED', 'COMPLETED'].includes(enrollment.status)) return;
  const sessionCount = await models.ClassSession.countDocuments({ classId: enrollment.classId });
  const attendance = await models.Attendance.find({ enrollmentId });
  const grades = await models.Grade.find({ enrollmentId });
  const attended = attendance.filter((item) => ['PRESENT', 'EXCUSED'].includes(item.status)).length;
  const attendanceRate = sessionCount ? attended * 100 / sessionCount : 0;
  const weightTotal = grades.reduce((sum, item) => sum + (Number(item.weight) || 1), 0);
  const finalScore = weightTotal ? grades.reduce((sum, item) => sum + (item.score / (item.maxScore || 100) * 100) * (Number(item.weight) || 1), 0) / weightTotal : 0;
  const rules = enrollment.courseId.gradingConfig || {};
  const passThresholdPercent = Number(rules.maxScore) > 0 ? (Number(rules.passScore ?? 70) / Number(rules.maxScore)) * 100 : 70;
  const completed = sessionCount > 0 && grades.length > 0
    && attendanceRate >= (rules.attendanceThreshold ?? 80)
    && finalScore >= passThresholdPercent;
  const nextStatus = completed ? 'COMPLETED' : 'ENROLLED';
  if (enrollment.status !== nextStatus) {
    enrollment.status = nextStatus;
    await enrollment.save();
  }
}

async function getAssignedClass(classId, user) {
  const trainingClass = await models.Class.findById(classId);
  if (!trainingClass) throw new AppError(404, 'Không tìm thấy lớp');
  if (user.role === 'TEACHER' && String(trainingClass.teacherUserId) !== user.id) throw new AppError(403, 'Bạn không phụ trách lớp này');
  return trainingClass;
}

export async function listClassStudents(classId, user) {
  await getAssignedClass(classId, user);
  const filter = { classId, status: 'ENROLLED' };
  if (user.role === 'STUDENT') {
    const student = await models.Student.findOne({ userId: user.id }).select('_id');
    filter.studentId = student?._id || null;
  }
  return models.Enrollment.find(filter).populate('studentId courseId');
}

export async function createClassSession(classId, user, input) {
  const trainingClass = await getAssignedClass(classId, user);
  return models.ClassSession.create({ ...input, classId: trainingClass._id });
}

export async function markAttendance(classId, user, input) {
  const trainingClass = await getAssignedClass(classId, user);
  const [session, enrollment] = await Promise.all([
    models.ClassSession.findOne({ _id: input.classSessionId, classId: trainingClass._id }),
    models.Enrollment.findOne({ _id: input.enrollmentId, classId: trainingClass._id, status: 'ENROLLED' }),
  ]);
  if (!session || !enrollment) throw new AppError(422, 'Buổi học hoặc học viên không thuộc lớp');
  const result = await models.Attendance.findOneAndUpdate(
    { enrollmentId: enrollment._id, classSessionId: session._id },
    { $set: { status: input.status, markedBy: user.id } },
    { upsert: true, new: true, runValidators: true },
  );
  await refreshEnrollmentCompletion(enrollment._id);
  return result;
}

export async function saveGrade(classId, user, input) {
  const classFilter = user.role === 'TEACHER' ? { _id: classId, teacherUserId: user.id } : { _id: classId };
  const trainingClass = await models.Class.findOne(classFilter).populate('courseId', 'gradingConfig');
  if (!trainingClass) throw new AppError(403, 'Bạn không phụ trách lớp này');
  const enrollment = await models.Enrollment.findOne({ _id: input.enrollmentId, classId: trainingClass._id, status: 'ENROLLED' });
  if (!enrollment) throw new AppError(422, 'Học viên không thuộc lớp');
  const maxScore = Number(trainingClass.courseId?.gradingConfig?.maxScore) || 100;
  const score = Number(input.score);
  if (!Number.isFinite(score) || score < 0 || score > maxScore) throw new AppError(422, 'Điểm nằm ngoài thang điểm');
  const result = await models.Grade.findOneAndUpdate(
    { enrollmentId: enrollment._id, gradeType: input.gradeType },
    { $set: { score, maxScore, weight: Number(input.weight) || 1, enteredBy: user.id } },
    { upsert: true, new: true, runValidators: true },
  );
  await refreshEnrollmentCompletion(enrollment._id);
  return result;
}
