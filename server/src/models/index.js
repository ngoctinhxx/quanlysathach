import mongoose from 'mongoose';

export const ROLES = Object.freeze(['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'EXAMINER', 'STUDENT']);
const { Schema } = mongoose;
const objectId = (ref, options = {}) => ({ type: Schema.Types.ObjectId, ref, ...options });

const definitions = {
  User: new Schema({
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    fullName: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true },
    status: { type: String, enum: ['ACTIVE', 'LOCKED'], default: 'ACTIVE' },
    mustChangePassword: { type: Boolean, default: false },
    lastLoginAt: Date,
  }, { timestamps: true }),
  Student: new Schema({
    userId: objectId('User', { unique: true, sparse: true }),
    studentCode: { type: String, required: true, unique: true },
    fullName: { type: String, required: true }, nationalId: { type: String, trim: true, index: true },
    birthDate: Date, gender: String, nationality: { type: String, default: 'Việt Nam' },
    phone: String, email: String, address: String, courseCategory: String,
    applicationDate: { type: Date, default: Date.now }, status: { type: String, default: 'ACTIVE' },
  }, { timestamps: true }),
  Course: new Schema({
    courseCode: { type: String, required: true, unique: true }, name: { type: String, required: true },
    description: String, duration: Number, durationUnit: { type: String, default: 'buổi' },
    status: { type: String, enum: ['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED'], default: 'OPEN' },
    eligibilityRules: { type: String, default: 'Giá trị minh họa — cần xác nhận' },
    gradingConfig: { maxScore: { type: Number, default: 100 }, passScore: { type: Number, default: 70 }, attendanceThreshold: { type: Number, default: 80 }, illustrative: { type: Boolean, default: true } },
  }, { timestamps: true }),
  Class: new Schema({
    classCode: { type: String, required: true, unique: true }, courseId: objectId('Course', { required: true }),
    teacherUserId: objectId('User'), startDate: Date, endDate: Date,
    capacity: { type: Number, default: 20, min: 1 },
    status: { type: String, enum: ['PLANNED', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'], default: 'OPEN' },
  }, { timestamps: true }),
  Enrollment: new Schema({
    studentId: objectId('Student', { required: true }), courseId: objectId('Course', { required: true }),
    classId: objectId('Class', { default: null }),
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'ENROLLED', 'COMPLETED'], default: 'PENDING' },
    registeredAt: { type: Date, default: Date.now }, approvedBy: objectId('User'), approvedAt: Date, rejectionReason: String,
  }, { timestamps: true }),
  ClassSession: new Schema({ classId: objectId('Class', { required: true }), sessionNo: Number, startsAt: Date, topic: String }, { timestamps: true }),
  Attendance: new Schema({
    enrollmentId: objectId('Enrollment', { required: true }), classSessionId: objectId('ClassSession', { required: true }),
    status: { type: String, enum: ['PRESENT', 'ABSENT', 'EXCUSED'], required: true }, markedBy: objectId('User'),
  }, { timestamps: true }),
  Grade: new Schema({
    enrollmentId: objectId('Enrollment', { required: true }), gradeType: String,
    score: { type: Number, min: 0 }, maxScore: { type: Number, default: 100 }, weight: { type: Number, default: 1 }, enteredBy: objectId('User'),
  }, { timestamps: true }),
  Exam: new Schema({
    examCode: { type: String, unique: true }, name: String, examDate: Date,
    status: { type: String, enum: ['DRAFT', 'OPEN', 'IN_PROGRESS', 'REVIEW', 'CONFIRMED', 'CANCELLED'], default: 'OPEN' },
    passScore: { type: Number, default: 70 }, maxScore: { type: Number, default: 100 },
    illustrative: { type: Boolean, default: true }, createdBy: objectId('User'),
  }, { timestamps: true }),
  ExamRegistration: new Schema({
    examId: objectId('Exam', { required: true }), studentId: objectId('Student', { required: true }),
    enrollmentId: objectId('Enrollment'), status: { type: String, default: 'REGISTERED' }, eligibilitySnapshot: Schema.Types.Mixed,
  }, { timestamps: true }),
  ExamResult: new Schema({
    examRegistrationId: objectId('ExamRegistration', { unique: true }), score: Number, passed: Boolean,
    evaluatedAt: Date, enteredBy: objectId('User'), confirmedAt: Date,
  }, { timestamps: true }),
  Certificate: new Schema({
    examResultId: objectId('ExamResult', { unique: true }), studentId: objectId('Student'),
    certificateNumber: { type: String, unique: true }, issueDate: { type: Date, default: Date.now },
    status: { type: String, default: 'ACTIVE' }, issuedBy: objectId('User'),
  }, { timestamps: true }),
};

definitions.Enrollment.index({ studentId: 1, courseId: 1, status: 1 });
definitions.ClassSession.index({ classId: 1, sessionNo: 1 }, { unique: true });
definitions.Attendance.index({ enrollmentId: 1, classSessionId: 1 }, { unique: true });
definitions.Grade.index({ enrollmentId: 1, gradeType: 1 }, { unique: true });
definitions.ExamRegistration.index({ examId: 1, studentId: 1 }, { unique: true });

const collectionNames = {
  User: 'users', Student: 'students', Course: 'courses', Class: 'classes', Enrollment: 'enrollments',
  ClassSession: 'class_sessions', Attendance: 'attendances', Grade: 'grades', Exam: 'exams',
  ExamRegistration: 'exam_registrations', ExamResult: 'exam_results', Certificate: 'certificates',
};

export const models = Object.fromEntries(Object.entries(definitions).map(([name, schema]) => [
  name,
  mongoose.models[name] || mongoose.model(name, schema, collectionNames[name]),
]));

export const { User, Student, Course, Class: TrainingClass, Enrollment, ClassSession, Attendance, Grade, Exam, ExamRegistration, ExamResult, Certificate } = models;
