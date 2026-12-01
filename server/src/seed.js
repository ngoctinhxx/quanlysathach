import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { User, Student, Course, TrainingClass, Enrollment, Exam } from './models/index.js';

const demoUsers = [
  ['admin', 'ADMIN', 'Quản trị hệ thống'],
  ['daotao', 'TRAINING_STAFF', 'Cán bộ đào tạo'],
  ['giangvien', 'TEACHER', 'Giảng viên'],
  ['sathach', 'EXAMINER', 'Cán bộ sát hạch'],
  ['hocvien', 'STUDENT', 'Học viên'],
];

async function seedUsers() {
  for (const [username, role, fullName] of demoUsers) {
    const passwordHash = await bcrypt.hash('Demo@12345', 12);
    await User.updateOne({ username }, { $setOnInsert: { username, fullName, role, passwordHash, status: 'ACTIVE' } }, { upsert: true });
  }
}

async function seedTrainingData() {
  const studentUser = await User.findOne({ username: 'hocvien' });
  const teacher = await User.findOne({ username: 'giangvien' });
  const examiner = await User.findOne({ username: 'sathach' });
  await Student.updateOne(
    { userId: studentUser._id },
    { $setOnInsert: { userId: studentUser._id, studentCode: 'HV-DEMO-001', fullName: studentUser.fullName, email: 'hocvien@example.local', status: 'ACTIVE' } },
    { upsert: true },
  );
  const student = await Student.findOne({ userId: studentUser._id });
  await Course.updateOne(
    { courseCode: 'KH-DEMO-01' },
    { $setOnInsert: { courseCode: 'KH-DEMO-01', name: 'Nghiệp vụ quản trị trung tâm', description: 'Khóa học minh họa quy trình đào tạo và đánh giá.', duration: 12, durationUnit: 'buổi', status: 'OPEN', gradingConfig: { maxScore: 100, passScore: 70, attendanceThreshold: 80, illustrative: true } } },
    { upsert: true },
  );
  const course = await Course.findOne({ courseCode: 'KH-DEMO-01' });
  await TrainingClass.updateOne(
    { classCode: 'L-DEMO-01' },
    { $setOnInsert: { classCode: 'L-DEMO-01', courseId: course._id, teacherUserId: teacher._id, startDate: new Date(), endDate: new Date(Date.now() + 45 * 86400000), capacity: 20, status: 'OPEN' } },
    { upsert: true },
  );
  await Enrollment.updateOne(
    { studentId: student._id, courseId: course._id },
    { $setOnInsert: { studentId: student._id, courseId: course._id, classId: null, status: 'PENDING', registeredAt: new Date() } },
    { upsert: true },
  );
  await Exam.updateOne(
    { examCode: 'SH-DEMO-01' },
    { $setOnInsert: { examCode: 'SH-DEMO-01', name: 'Kỳ sát hạch nghiệp vụ quản trị', examDate: new Date(Date.now() + 30 * 86400000), status: 'OPEN', passScore: 70, maxScore: 100, illustrative: true, createdBy: examiner._id } },
    { upsert: true },
  );
}

try {
  await connectDatabase();
  await seedUsers();
  await seedTrainingData();
  console.log('Đã seed dữ liệu demo vào database quanlysathach.');
} finally {
  await disconnectDatabase();
}
