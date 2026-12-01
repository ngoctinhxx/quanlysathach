import { models } from '../models/index.js';

export async function getOverview() {
  const [students, courses, classes, enrollments, exams, certificates, passed, totalResults, pendingEnrollments, activeClasses, activeCourses, confirmedResults] = await Promise.all([
    models.Student.countDocuments(), models.Course.countDocuments(), models.Class.countDocuments(),
    models.Enrollment.countDocuments(), models.Exam.countDocuments(), models.Certificate.countDocuments(),
    models.ExamResult.countDocuments({ passed: true }), models.ExamResult.countDocuments(),
    models.Enrollment.countDocuments({ status: 'PENDING' }), models.Class.countDocuments({ status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
    models.Course.countDocuments({ status: 'OPEN' }), models.ExamResult.countDocuments({ confirmedAt: { $ne: null } }),
  ]);
  const recentEnrollments = await models.Enrollment.find().sort({ registeredAt: -1 }).limit(6).populate('studentId', 'fullName studentCode').populate('courseId', 'name courseCode').lean();
  const upcomingExams = await models.Exam.find({ status: 'OPEN', examDate: { $gte: new Date() } }).sort({ examDate: 1 }).limit(4).lean();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  monthStart.setMonth(monthStart.getMonth() - 5);
  const [studentCounts, enrollmentCounts] = await Promise.all([
    models.Student.aggregate([
      { $match: { createdAt: { $gte: monthStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
    models.Enrollment.aggregate([
      { $match: { registeredAt: { $gte: monthStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$registeredAt' } }, count: { $sum: 1 } } },
    ]),
  ]);
  const key = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const studentByMonth = new Map(studentCounts.map((item) => [item._id, item.count]));
  const enrollmentByMonth = new Map(enrollmentCounts.map((item) => [item._id, item.count]));
  const trend = Array.from({ length: 6 }, (_, index) => {
    const month = new Date(monthStart);
    month.setMonth(month.getMonth() + index);
    return { name: month.toLocaleDateString('vi-VN', { month: 'short' }), students: studentByMonth.get(key(month)) || 0, enrollments: enrollmentByMonth.get(key(month)) || 0 };
  });
  const maxTrend = Math.max(1, ...trend.flatMap((item) => [item.students, item.enrollments]));
  return {
    students, courses, classes, enrollments, exams, certificates,
    pendingEnrollments, activeClasses, activeCourses, confirmedResults,
    passRate: totalResults ? Math.round(passed * 100 / totalResults) : 0,
    recentEnrollments, upcomingExams, trend, maxTrend,
  };
}

export async function getReport(resource) {
  const Model = { enrollments: models.Enrollment, exams: models.Exam, certificates: models.Certificate }[resource];
  return Model.find().sort({ createdAt: -1 }).limit(200).lean();
}
