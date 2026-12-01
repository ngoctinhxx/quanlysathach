import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { models, ROLES } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

export const resourceModels = {
  users: models.User, students: models.Student, courses: models.Course, classes: models.Class,
  enrollments: models.Enrollment, exams: models.Exam, certificates: models.Certificate,
};

const readRoles = {
  users: ['ADMIN'], students: ['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'EXAMINER'],
  courses: ROLES, classes: ['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'STUDENT'],
  enrollments: ROLES, exams: ['ADMIN', 'EXAMINER', 'STUDENT'], certificates: ['ADMIN', 'TRAINING_STAFF', 'EXAMINER', 'STUDENT'],
};
const writeRoles = {
  users: ['ADMIN'], students: ['ADMIN', 'TRAINING_STAFF'], courses: ['ADMIN', 'TRAINING_STAFF'],
  classes: ['ADMIN', 'TRAINING_STAFF'], enrollments: ['ADMIN', 'TRAINING_STAFF'],
  exams: ['ADMIN', 'EXAMINER'], certificates: ['ADMIN', 'EXAMINER'],
};

export function getResourceRoles(resource, action) {
  return (action === 'read' ? readRoles : writeRoles)[resource] || [];
}

async function buildOwnershipFilter(resource, user) {
  const filter = {};
  if (resource === 'classes' && user.role === 'TEACHER') filter.teacherUserId = user.id;
  if (resource === 'classes' && user.role === 'STUDENT') {
    const student = await models.Student.findOne({ userId: user.id });
    const enrollments = student ? await models.Enrollment.find({ studentId: student._id, status: 'ENROLLED' }).select('classId') : [];
    filter._id = { $in: enrollments.map((item) => item.classId).filter(Boolean) };
  }
  if (resource === 'enrollments' && user.role === 'STUDENT') {
    const student = await models.Student.findOne({ userId: user.id });
    filter.studentId = student?._id || null;
  }
  if (resource === 'enrollments' && user.role === 'TEACHER') {
    const classes = await models.Class.find({ teacherUserId: user.id }).select('_id');
    filter.classId = { $in: classes.map((item) => item._id) };
  }
  if (resource === 'enrollments' && user.role === 'EXAMINER') {
    const registrations = await models.ExamRegistration.find({}).select('studentId');
    filter.studentId = { $in: registrations.map((item) => item.studentId) };
  }
  if (resource === 'students' && user.role === 'TEACHER') {
    const classes = await models.Class.find({ teacherUserId: user.id }).select('_id');
    const enrollments = await models.Enrollment.find({ classId: { $in: classes.map((item) => item._id) } }).select('studentId');
    filter._id = { $in: enrollments.map((item) => item.studentId) };
  }
  if (resource === 'students' && user.role === 'EXAMINER') {
    const registrations = await models.ExamRegistration.find({}).select('studentId');
    filter._id = { $in: registrations.map((item) => item.studentId) };
  }
  if (resource === 'certificates' && user.role === 'STUDENT') {
    const student = await models.Student.findOne({ userId: user.id });
    filter.studentId = student?._id || null;
  }
  if (resource === 'courses' && user.role === 'STUDENT') filter.status = 'OPEN';
  if (resource === 'exams' && user.role === 'STUDENT') filter.status = 'OPEN';
  return filter;
}

export async function listResource(resource, user, query) {
  const Model = resourceModels[resource];
  if (!Model) throw new AppError(404, 'Không tìm thấy loại dữ liệu');
  const filter = await buildOwnershipFilter(resource, user);
  const validObjectId = (value) => mongoose.isValidObjectId(String(value || ''));
  const filterCourseId = validObjectId(query.courseId) ? new mongoose.Types.ObjectId(query.courseId) : null;
  const filterClassId = validObjectId(query.classId) ? new mongoose.Types.ObjectId(query.classId) : null;
  if (filterCourseId && ['classes', 'enrollments'].includes(resource)) filter.courseId = filterCourseId;
  if (filterClassId && resource === 'enrollments') filter.$and = [...(filter.$and || []), { classId: filterClassId }];
  if ((filterCourseId || filterClassId) && resource === 'students') {
    const enrollmentFilter = {};
    if (filterCourseId) enrollmentFilter.courseId = filterCourseId;
    if (filterClassId) enrollmentFilter.classId = filterClassId;
    const studentIds = await models.Enrollment.distinct('studentId', enrollmentFilter);
    filter.$and = [...(filter.$and || []), { _id: { $in: studentIds } }];
  }
  const dateField = ({ students: 'applicationDate', enrollments: 'registeredAt', classes: 'startDate', exams: 'examDate' })[resource];
  if (dateField && (query.fromDate || query.toDate)) {
    const from = query.fromDate ? new Date(`${query.fromDate}T00:00:00.000Z`) : null;
    const to = query.toDate ? new Date(`${query.toDate}T23:59:59.999Z`) : null;
    if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime())) || (from && to && from > to)) {
      throw new AppError(422, 'Khoảng ngày lọc không hợp lệ');
    }
    filter[dateField] = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  }
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  if (query.search) {
    const fields = resource === 'students' ? ['fullName', 'studentCode', 'nationalId', 'phone']
      : resource === 'courses' ? ['name', 'courseCode']
        : resource === 'classes' ? ['classCode']
          : resource === 'exams' ? ['name', 'examCode']
            : resource === 'certificates' ? ['certificateNumber'] : ['fullName', 'username'];
    const value = String(query.search).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (resource === 'enrollments') {
      const [students, courses] = await Promise.all([
        models.Student.find({ $or: [{ fullName: { $regex: value, $options: 'i' } }, { studentCode: { $regex: value, $options: 'i' } }] }).distinct('_id'),
        models.Course.find({ $or: [{ name: { $regex: value, $options: 'i' } }, { courseCode: { $regex: value, $options: 'i' } }] }).distinct('_id'),
      ]);
      filter.$and = [...(filter.$and || []), { $or: [{ studentId: { $in: students } }, { courseId: { $in: courses } }] }];
    } else filter.$or = fields.map((field) => ({ [field]: { $regex: value, $options: 'i' } }));
  }
  const allowedStatuses = {
    users: ['ACTIVE', 'LOCKED'], students: ['ACTIVE', 'INACTIVE'], courses: ['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED'],
    classes: ['PLANNED', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
    enrollments: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'ENROLLED', 'COMPLETED'],
    exams: ['DRAFT', 'OPEN', 'IN_PROGRESS', 'REVIEW', 'CONFIRMED', 'CANCELLED'], certificates: ['ACTIVE', 'REVOKED', 'REPLACED'],
  }[resource] || [];
  if (query.status && allowedStatuses.includes(query.status) && !(user.role === 'STUDENT' && ['courses', 'exams'].includes(resource))) filter.status = query.status;
  const [data, total] = await Promise.all([
    Model.find(filter).select('-passwordHash').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Model.countDocuments(filter),
  ]);
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getResourceById(resource, id, user) {
  const Model = resourceModels[resource];
  if (!Model) throw new AppError(404, 'Không tìm thấy loại dữ liệu');
  const ownership = await buildOwnershipFilter(resource, user);
  const record = await Model.findOne({ _id: id, ...ownership }).select('-passwordHash').lean();
  if (!record) throw new AppError(404, 'Không tìm thấy dữ liệu');
  return record;
}

export async function createResource(resource, input) {
  const Model = resourceModels[resource];
  if (!Model) throw new AppError(404, 'Không tìm thấy loại dữ liệu');
  const body = { ...input };
  delete body._id;
  delete body.passwordHash;
  if (resource === 'users') {
    body.passwordHash = await bcrypt.hash(body.password, 12);
    delete body.password;
    if (!ROLES.includes(body.role)) throw new AppError(422, 'Vai trò không hợp lệ');
  }
  if (resource === 'students') {
    delete body.userId;
  }
  if (resource === 'classes') {
    if (!await models.Course.exists({ _id: body.courseId })) throw new AppError(422, 'Khóa học không tồn tại');
    if (body.teacherUserId && !await models.User.exists({ _id: body.teacherUserId, role: 'TEACHER' })) {
      throw new AppError(422, 'Tài khoản được chọn không phải giảng viên');
    }
  }
  const document = await Model.create(body);
  const result = document.toObject();
  delete result.passwordHash;
  return result;
}

export async function createStudentIntake(input) {
  const fullName = String(input.fullName || '').trim();
  const nationalId = String(input.nationalId || '').trim();
  const courseId = input.courseId;
  const birthDate = input.birthDate ? new Date(input.birthDate) : null;
  const address = String(input.address || '').trim();
  if (!fullName || !nationalId || !birthDate || Number.isNaN(birthDate.getTime()) || !address || !courseId) {
    throw new AppError(422, 'Cần nhập họ tên, số định danh, ngày sinh hợp lệ, nơi thường trú và khóa đào tạo');
  }
  const course = await models.Course.findOne({ _id: courseId, status: 'OPEN' });
  if (!course) throw new AppError(422, 'Khóa đào tạo không tồn tại hoặc chưa mở tiếp nhận');
  if (await models.Student.exists({ nationalId })) throw new AppError(409, `Số định danh ${nationalId} đã có hồ sơ`);

  const requestedStudentCode = String(input.studentCode || '').trim();
  const studentCode = requestedStudentCode || `HV${Date.now().toString().slice(-8)}${randomBytes(2).toString('hex').toUpperCase()}`;
  const username = studentCode.toLowerCase().replace(/[^a-z0-9._-]/g, '') || `hv${randomBytes(6).toString('hex')}`;
  const temporaryPassword = randomBytes(9).toString('base64url');
  let student;
  let user;
  let enrollment;
  try {
    student = await models.Student.create({
      studentCode, fullName, nationalId, birthDate,
      gender: input.gender || undefined, nationality: input.nationality || 'Việt Nam',
      phone: input.phone || undefined, email: input.email || undefined,
      address, courseCategory: input.courseCategory || course.courseCode,
      applicationDate: input.applicationDate || new Date(),
    });
    const accountEmail = input.email && !await models.User.exists({ email: String(input.email).toLowerCase() }) ? input.email : undefined;
    user = await models.User.create({
      username, passwordHash: await bcrypt.hash(temporaryPassword, 12),
      fullName, email: accountEmail, role: 'STUDENT', status: 'ACTIVE', mustChangePassword: true,
    });
    student.userId = user._id;
    await student.save();
    enrollment = await models.Enrollment.create({ studentId: student._id, courseId, status: 'PENDING' });
    return { studentCode, fullName, username, temporaryPassword, courseName: course.name, enrollmentId: enrollment._id };
  } catch (error) {
    if (enrollment) await models.Enrollment.deleteOne({ _id: enrollment._id });
    if (student) await models.Student.deleteOne({ _id: student._id });
    if (user) await models.User.deleteOne({ _id: user._id });
    if (error.code === 11000) throw new AppError(409, 'Mã học viên, số định danh, email hoặc tên đăng nhập đã tồn tại');
    throw error;
  }
}

export async function updateResource(resource, id, input) {
  const Model = resourceModels[resource];
  const body = { ...input };
  ['_id', 'passwordHash', 'role', 'userId'].forEach((key) => delete body[key]);
  if (resource === 'classes') {
    if (body.courseId && !await models.Course.exists({ _id: body.courseId })) throw new AppError(422, 'Khóa học không tồn tại');
    if (body.teacherUserId && !await models.User.exists({ _id: body.teacherUserId, role: 'TEACHER' })) throw new AppError(422, 'Tài khoản được chọn không phải giảng viên');
  }
  const document = await Model.findByIdAndUpdate(id, { $set: body }, { new: true, runValidators: true }).select('-passwordHash');
  if (!document) throw new AppError(404, 'Không tìm thấy dữ liệu');
  return document;
}

export async function createStudentAccount(studentId, { username, password }) {
  const student = await models.Student.findById(studentId);
  if (!student) throw new AppError(404, 'Không tìm thấy hồ sơ học viên');
  if (student.userId) throw new AppError(409, 'Hồ sơ này đã có tài khoản đăng nhập');
  if (!username || !password || String(password).length < 8) throw new AppError(422, 'Tên đăng nhập và mật khẩu tạm tối thiểu 8 ký tự là bắt buộc');

  const user = await models.User.create({
    username: String(username).trim(),
    passwordHash: await bcrypt.hash(String(password), 12),
    fullName: student.fullName,
    email: student.email,
    role: 'STUDENT',
    status: 'ACTIVE',
    mustChangePassword: true,
  });
  try {
    student.userId = user._id;
    await student.save();
  } catch (error) {
    await models.User.deleteOne({ _id: user._id });
    throw error;
  }
  return { id: user._id, username: user.username, fullName: user.fullName, role: user.role };
}

export async function updateUserRole(id, role) {
  if (!ROLES.includes(role)) throw new AppError(422, 'Vai trò không hợp lệ');
  const user = await models.User.findByIdAndUpdate(id, { role }, { new: true }).select('-passwordHash');
  if (!user) throw new AppError(404, 'Không tìm thấy tài khoản');
  return user;
}

export async function updateUserStatus(id, status) {
  if (!['ACTIVE', 'LOCKED'].includes(status)) throw new AppError(422, 'Trạng thái không hợp lệ');
  const user = await models.User.findByIdAndUpdate(id, { status }, { new: true }).select('-passwordHash');
  if (!user) throw new AppError(404, 'Không tìm thấy tài khoản');
  return user;
}
