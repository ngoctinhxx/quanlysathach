import jwt from 'jsonwebtoken';
import ExcelJS from 'exceljs';
import { Readable } from 'node:stream';
import { env } from '../config/env.js';
import { ROLES, models } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { login as loginService, changePassword as changePasswordService } from '../services/auth.service.js';
import { getResourceRoles, createResource, createStudentAccount, createStudentIntake, listResource, getResourceById, updateResource, updateUserStatus, updateUserRole } from '../services/resource.service.js';
import { createCenterEnrollment, approveEnrollment, rejectEnrollment, assignClass } from '../services/enrollment.service.js';
import { createClassSession, markAttendance, saveGrade } from '../services/teaching.service.js';
import { registerCandidate, saveExamResult, confirmExamResult, issueCertificate } from '../services/exam.service.js';
import { dashboardData, resourcePage, classDetail, examDetail, studentOverview, profile } from '../services/web.service.js';

const pageNames = { users: 'Tài khoản', students: 'Học viên', courses: 'Khóa đào tạo', classes: 'Lớp học', enrollments: 'Ghi danh và xếp lớp', exams: 'Kỳ sát hạch', certificates: 'Chứng chỉ' };
const roleMenu = [
  { label: 'Tổng quan', href: '/web/dashboard', icon: '⌂', roles: ROLES },
  { label: 'Học viên', href: '/web/students', icon: '♙', roles: ['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'EXAMINER'] },
  { label: 'Khóa học', href: '/web/courses', icon: '▤', roles: ROLES },
  { label: 'Lớp học', href: '/web/classes', icon: '▦', roles: ['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'STUDENT'] },
  { label: 'Ghi danh / xếp lớp', href: '/web/enrollments', icon: '☷', roles: ['ADMIN', 'TRAINING_STAFF'] },
  { label: 'Sát hạch', href: '/web/exams', icon: '✓', roles: ['ADMIN', 'EXAMINER', 'STUDENT'] },
  { label: 'Báo cáo thống kê', href: '/web/reports', icon: '▥', roles: ['ADMIN', 'TRAINING_STAFF'] },
  { label: 'Kết quả học tập', href: '/web/my/training', icon: '◷', roles: ['STUDENT'] },
  { label: 'Sát hạch của tôi', href: '/web/my/exams', icon: '✓', roles: ['STUDENT'] },
  { label: 'Tài khoản', href: '/web/users', icon: '⚙', roles: ['ADMIN'] },
];
const noticeMessages = {
  'change-password-required': 'Hãy đổi mật khẩu tạm trước khi tiếp tục sử dụng tài khoản.',
  created: 'Thông tin đã được tạo thành công.', updated: 'Thông tin đã được cập nhật.', status: 'Trạng thái tài khoản đã được cập nhật.', 'status-updated': 'Trạng thái tài khoản đã được cập nhật.', 'role-updated': 'Vai trò tài khoản đã được cập nhật.',
  enrolled: 'Hồ sơ học viên đã được ghi nhận.', approved: 'Hồ sơ ghi danh đã được duyệt.', 'account-created': 'Tài khoản học viên đã được tạo.',
  rejected: 'Đăng ký đã được từ chối.', assigned: 'Học viên đã được xếp vào lớp.',
  'session-created': 'Buổi học đã được tạo.', 'attendance-saved': 'Điểm danh đã được lưu.',
  'grade-saved': 'Điểm quá trình đã được lưu.', 'candidate-added': 'Thí sinh đã được thêm vào kỳ sát hạch.',
  'result-saved': 'Kết quả sát hạch đã được lưu.', 'result-confirmed': 'Kết quả đã được xác nhận.',
  'certificate-issued': 'Chứng chỉ đã được cấp.', 'password-updated': 'Mật khẩu đã được cập nhật.',
};
const resourceColumns = {
  users: [['username', 'Tên đăng nhập'], ['fullName', 'Họ và tên'], ['role', 'Vai trò'], ['status', 'Trạng thái']],
  students: [['studentCode', 'Mã học viên'], ['fullName', 'Họ và tên'], ['nationalId', 'Số định danh'], ['phone', 'Điện thoại'], ['email', 'Email'], ['userId.username', 'Tài khoản đăng nhập'], ['status', 'Trạng thái']],
  courses: [['courseCode', 'Mã khóa'], ['name', 'Tên khóa học'], ['duration', 'Thời lượng'], ['status', 'Trạng thái']],
  classes: [['classCode', 'Mã lớp'], ['courseId.name', 'Khóa học'], ['teacherUserId.fullName', 'Giảng viên'], ['startDate', 'Khai giảng'], ['capacity', 'Sức chứa'], ['status', 'Trạng thái']],
  enrollments: [['studentId.fullName', 'Học viên'], ['courseId.name', 'Khóa học'], ['classId.classCode', 'Lớp'], ['registeredAt', 'Ngày đăng ký'], ['status', 'Trạng thái']],
  exams: [['examCode', 'Mã kỳ thi'], ['name', 'Kỳ sát hạch'], ['examDate', 'Ngày thi'], ['passScore', 'Ngưỡng đạt'], ['status', 'Trạng thái']],
  certificates: [['certificateNumber', 'Số chứng chỉ'], ['studentId.fullName', 'Học viên'], ['issueDate', 'Ngày cấp'], ['status', 'Trạng thái']],
};

function viewContext(req, values = {}) {
  const user = req.user;
  return {
    ...values,
    user,
    navigation: roleMenu.filter((item) => item.roles.includes(user.role)),
    activePath: req.path,
    noticeText: noticeMessages[req.query.notice] || '',
    error: req.query.error || '',
    isStudent: user.role === 'STUDENT',
    canSearchStudents: ['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'EXAMINER'].includes(user.role),
    canTeach: user.role === 'TEACHER' || user.role === 'TRAINING_STAFF' || user.role === 'ADMIN',
    canEnterGrades: ['TEACHER', 'TRAINING_STAFF', 'ADMIN'].includes(user.role),
    canManageExam: user.role === 'EXAMINER',
    writeResources: Object.keys(pageNames).filter((resource) => getResourceRoles(resource, 'write').includes(user.role)),
    roles: ROLES,
  };
}

export function requireWebSession(req, res, next) {
  try {
    if (!req.cookies?.session) return res.redirect('/');
    req.user = jwt.verify(req.cookies.session, env.jwtSecret);
    if (req.user.mustChangePassword && !['/web/profile', '/web/profile/password', '/web/logout'].includes(req.originalUrl.split('?')[0])) {
      return res.redirect('/web/profile?notice=change-password-required');
    }
    return next();
  } catch {
    res.clearCookie('session');
    return res.redirect('/?expired=1');
  }
}

export function requireWebRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'Bạn không có quyền thực hiện thao tác này'));
    return next();
  };
}

export function loginPage(req, res) {
  try {
    if (req.cookies?.session) {
      jwt.verify(req.cookies.session, env.jwtSecret);
      return res.redirect('/web/dashboard');
    }
  } catch { res.clearCookie('session'); }
  return res.render('login', { layout: false, expired: req.query.expired === '1', error: '' });
}

export async function login(req, res) {
  try {
    const result = await loginService(req.body);
    res.cookie('session', result.token, { httpOnly: true, sameSite: 'lax', secure: env.nodeEnv === 'production', maxAge: 8 * 60 * 60 * 1000 });
    return res.redirect('/web/dashboard');
  } catch (error) {
    return res.status(error.statusCode || 401).render('login', { layout: false, expired: false, username: String(req.body.username || '').slice(0, 80), error: error.message || 'Không thể đăng nhập.' });
  }
}

export function logout(req, res) {
  res.clearCookie('session', { httpOnly: true, sameSite: 'lax', secure: env.nodeEnv === 'production' });
  return res.redirect('/');
}

export async function dashboard(req, res) {
  if (!['ADMIN', 'TRAINING_STAFF'].includes(req.user.role)) {
    if (req.user.role === 'STUDENT') return res.redirect('/web/my/training');
    if (req.user.role === 'TEACHER') return res.redirect('/web/classes');
    if (req.user.role === 'EXAMINER') return res.redirect('/web/exams');
  }
  return res.render('dashboard', viewContext(req, { pageTitle: 'Tổng quan hoạt động', overview: await dashboardData() }));
}

export async function reportsPage(req, res) {
  if (!['ADMIN', 'TRAINING_STAFF'].includes(req.user.role)) throw new AppError(403, 'Bạn không có quyền xem báo cáo');
  return res.render('report', viewContext(req, { pageTitle: 'Báo cáo thống kê', overview: await dashboardData() }));
}

export async function resourceList(req, res) {
  const resource = req.params.resource;
  if (resource === 'certificates') throw new AppError(404, 'Không tìm thấy trang');
  const roles = getResourceRoles(resource, 'read');
  if (!roles.length) throw new AppError(404, 'Không tìm thấy trang');
  if (!roles.includes(req.user.role)) throw new AppError(403, 'Bạn không có quyền xem trang này');
  const data = await resourcePage(resource, req.user, req.query);
  const canFilterByCourse = ['ADMIN', 'TRAINING_STAFF'].includes(req.user.role) && ['students', 'classes', 'enrollments'].includes(resource);
  const [filterCourses, filterClasses] = await Promise.all([
    canFilterByCourse ? models.Course.find().select('courseCode name').sort({ name: 1 }).lean() : [],
    resource === 'enrollments' && ['ADMIN', 'TRAINING_STAFF'].includes(req.user.role)
      ? models.Class.find().select('classCode courseId').sort({ startDate: -1 }).lean() : [],
  ]);
  const statusLabels = { ACTIVE: 'Đang hoạt động', LOCKED: 'Đã khóa', INACTIVE: 'Ngừng hoạt động', DRAFT: 'Bản nháp', OPEN: 'Đang mở', CLOSED: 'Đã đóng', ARCHIVED: 'Lưu trữ', PLANNED: 'Đã lên kế hoạch', IN_PROGRESS: 'Đang diễn ra', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy', PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối', ENROLLED: 'Đang học', REVOKED: 'Đã thu hồi', REPLACED: 'Đã thay thế', REVIEW: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận' };
  const statusValues = { users: ['ACTIVE', 'LOCKED'], students: ['ACTIVE', 'INACTIVE'], courses: ['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED'], classes: ['PLANNED', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'], enrollments: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'ENROLLED', 'COMPLETED'], exams: ['DRAFT', 'OPEN', 'IN_PROGRESS', 'REVIEW', 'CONFIRMED', 'CANCELLED'], certificates: ['ACTIVE', 'REVOKED', 'REPLACED'] };
  const columns = resourceColumns[resource] || [];
  const filterQuery = new URLSearchParams();
  for (const key of ['search', 'status', 'courseId', 'classId', 'fromDate', 'toDate']) {
    if (req.query[key]) filterQuery.set(key, String(req.query[key]));
  }
  const tableRows = data.data.map((row) => {
    const cells = columns.map(([key]) => {
      const value = key.split('.').reduce((current, part) => current?.[part], row);
      if (key === 'status') return { kind: 'status', value: ({ ACTIVE: 'Đang hoạt động', LOCKED: 'Đã khóa', OPEN: 'Đang mở', DRAFT: 'Bản nháp', PLANNED: 'Đã lên kế hoạch', IN_PROGRESS: 'Đang diễn ra', COMPLETED: 'Hoàn thành', PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối', ENROLLED: 'Đang học', CLOSED: 'Đã đóng', CANCELLED: 'Đã hủy' })[value] || value || '—', className: ({ ACTIVE: 'success', OPEN: 'success', APPROVED: 'success', COMPLETED: 'success', ENROLLED: 'info', PENDING: 'warning', DRAFT: 'neutral', PLANNED: 'neutral', IN_PROGRESS: 'info', REJECTED: 'danger', LOCKED: 'danger', CLOSED: 'neutral', CANCELLED: 'danger' })[value] || 'neutral' };
      if (key === 'role') return { value: ({ ADMIN: 'Quản trị viên', TRAINING_STAFF: 'Cán bộ đào tạo', TEACHER: 'Giáo viên hướng dẫn', EXAMINER: 'Cán bộ sát hạch', STUDENT: 'Học viên' })[value] || value };
      if (key.endsWith('Date') || key === 'registeredAt' || key === 'issueDate' || key === 'startDate') return { value: value ? new Date(value).toLocaleDateString('vi-VN') : '—' };
      if (key === 'duration') return { value: value ? `${value} ${row.durationUnit || 'buổi'}` : '—' };
      if (key === 'passScore') return { value: `${value ?? 70}/${row.maxScore ?? 100}` };
      return { value: value || '—', kind: ['fullName', 'studentId.fullName'].includes(key) ? 'person' : 'text' };
    });
    return {
      id: row._id,
      cells,
      detailHref: resource === 'classes' ? `/web/classes/${row._id}` : resource === 'exams' ? `/web/exams/${row._id}` : '',
      courseId: '',
      canReview: resource === 'enrollments' && ['ADMIN', 'TRAINING_STAFF'].includes(req.user.role) && row.status === 'PENDING',
      canAssign: resource === 'enrollments' && ['ADMIN', 'TRAINING_STAFF'].includes(req.user.role) && row.status === 'APPROVED',
      canCreateAccount: resource === 'students' && ['ADMIN', 'TRAINING_STAFF'].includes(req.user.role) && !row.userId,
      studentId: row.studentId?._id || row._id,
      canCancel: false,
      canToggle: resource === 'users' && req.user.role === 'ADMIN',
      canArchive: (['students', 'courses', 'classes', 'exams'].includes(resource) || (resource === 'certificates' && row.status === 'ACTIVE')) && getResourceRoles(resource, 'write').includes(req.user.role),
      canChangeRole: resource === 'users' && req.user.role === 'ADMIN',
      canEdit: ['users', 'students', 'courses', 'classes', 'exams'].includes(resource) && getResourceRoles(resource, 'write').includes(req.user.role),
      editHref: `/web/${resource}/${row._id}/edit`,
      role: row.role,
      statusUrl: `/web/users/${row._id}/status`,
      nextStatus: row.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED',
      statusActionLabel: row.status === 'LOCKED' ? 'Mở khóa' : 'Khóa',
      archiveUrl: `/web/${resource}/${row._id}/archive`,
      archiveLabel: ({ students: row.status === 'INACTIVE' ? 'Kích hoạt' : 'Ngừng', courses: row.status === 'ARCHIVED' ? 'Khôi phục' : 'Lưu trữ', classes: row.status === 'CANCELLED' ? 'Mở lại' : 'Hủy lớp', exams: row.status === 'CANCELLED' ? 'Mở lại' : 'Hủy kỳ thi', certificates: 'Thu hồi' })[resource],
      archiveNext: ({ students: row.status === 'INACTIVE' ? 'ACTIVE' : 'INACTIVE', courses: row.status === 'ARCHIVED' ? 'OPEN' : 'ARCHIVED', classes: row.status === 'CANCELLED' ? 'PLANNED' : 'CANCELLED', exams: row.status === 'CANCELLED' ? 'DRAFT' : 'CANCELLED', certificates: 'REVOKED' })[resource],
      assignableClasses: (data.openClasses || []).filter((item) => String(item.courseId?._id || item.courseId) === String(row.courseId?._id || row.courseId)),
    };
  });
  return res.render('resource-list', viewContext(req, {
    pageTitle: pageNames[resource] || resource,
    resource,
    rows: data.data,
    tableRows,
    columns: columns.map(([, label]) => ({ label })),
    meta: data.meta,
    search: req.query.search || '',
    searchPlaceholder: ({ students: 'Tên, mã, số định danh hoặc điện thoại...', enrollments: 'Tên/mã học viên hoặc khóa học...', courses: 'Mã hoặc tên khóa học...', classes: 'Mã lớp...', exams: 'Mã hoặc tên kỳ sát hạch...', users: 'Tên hoặc tài khoản...' })[resource] || 'Tìm kiếm...',
    status: req.query.status || '',
    courseId: req.query.courseId || '',
    classId: req.query.classId || '',
    fromDate: req.query.fromDate || '',
    toDate: req.query.toDate || '',
    filterQuery: filterQuery.toString(),
    courseFilterChoices: filterCourses.map((item) => ({ ...item, selected: String(item._id) === String(req.query.courseId || '') })),
    classFilterChoices: filterClasses.map((item) => ({ ...item, selected: String(item._id) === String(req.query.classId || '') })),
    supportsDateFilter: ['students', 'enrollments', 'classes', 'exams'].includes(resource),
    showFilterControls: canFilterByCourse || ['ADMIN', 'TRAINING_STAFF', 'EXAMINER'].includes(req.user.role) && resource === 'exams',
    statusChoices: (statusValues[resource] || []).map((value) => ({ value, label: statusLabels[value], selected: req.query.status === value })),
    openClasses: data.openClasses || [],
    createHref: getResourceRoles(resource, 'write').includes(req.user.role) ? `/web/${resource}/new` : '',
    importHref: resource === 'students' && ['ADMIN', 'TRAINING_STAFF'].includes(req.user.role) ? '/web/students/import' : '',
    createLabel: ({ users: 'Thêm tài khoản', students: 'Thêm hồ sơ học viên', courses: 'Tạo khóa đào tạo', classes: 'Mở lớp học', enrollments: 'Ghi danh học viên', exams: 'Tạo kỳ sát hạch' })[resource] || '',
    listDescription: ({ users: 'Quản lý tài khoản và phân quyền', students: 'Hồ sơ học viên và tài khoản đăng nhập', courses: 'Danh mục chương trình đào tạo', classes: 'Lớp học và phân công giáo viên hướng dẫn', enrollments: 'Ghi nhận học viên, duyệt hồ sơ và xếp lớp', exams: 'Lịch sát hạch và danh sách thí sinh', certificates: 'Tra cứu chứng chỉ đã cấp' })[resource] || '',
    emptyTitle: 'Chưa có dữ liệu', emptyDescription: 'Thêm thông tin mới hoặc điều chỉnh bộ lọc để xem kết quả.',
    shownCount: data.data.length,
    previousPage: data.meta.page > 1 ? data.meta.page - 1 : null,
    nextPage: data.meta.page < data.meta.totalPages ? data.meta.page + 1 : null,
  }));
}

const field = (name, label, type = 'text', extra = {}) => ({ name, label, type, ...extra });
const numericOr = (value, fallback) => value === undefined || value === null || value === '' ? fallback : Number(value);
export async function newResourceForm(req, res) {
  const resource = req.params.resource;
  if (!getResourceRoles(resource, 'write').includes(req.user.role)) throw new AppError(403, 'Bạn không có quyền tạo dữ liệu này');
  const fields = {
    users: [field('username', 'Tên đăng nhập', 'text', { required: true }), field('fullName', 'Họ và tên', 'text', { required: true }), field('email', 'Email', 'email'), field('password', 'Mật khẩu tạm', 'password', { required: true, minLength: 8 }), field('role', 'Vai trò', 'select', { required: true, choices: ROLES.map((value) => ({ value, label: ({ ADMIN: 'Quản trị viên', TRAINING_STAFF: 'Cán bộ đào tạo', TEACHER: 'Giáo viên hướng dẫn', EXAMINER: 'Cán bộ sát hạch', STUDENT: 'Học viên' })[value] })) })],
    students: [field('studentCode', 'Mã học viên (để trống để tự tạo)'), field('fullName', 'Họ và tên', 'text', { required: true }), field('nationalId', 'Số định danh cá nhân / CCCD / hộ chiếu', 'text', { required: true }), field('birthDate', 'Ngày sinh', 'date', { required: true }), field('gender', 'Giới tính', 'select', { required: true, choices: ['Nam', 'Nữ', 'Khác'].map((value) => ({ value, label: value })) }), field('nationality', 'Quốc tịch', 'text', { required: true, value: 'Việt Nam' }), field('address', 'Nơi thường trú', 'text', { required: true, wide: true }), field('phone', 'Số điện thoại liên hệ', 'tel'), field('email', 'Email', 'email'), field('courseId', 'Khóa đào tạo đăng ký', 'select', { required: true, choices: (await models.Course.find({ status: 'OPEN' }).sort({ name: 1 }).lean()).map((item) => ({ value: item._id, label: `${item.courseCode} · ${item.name}` })) })],
    courses: [field('courseCode', 'Mã khóa học', 'text', { required: true }), field('name', 'Tên khóa học', 'text', { required: true }), field('description', 'Mô tả', 'textarea'), field('duration', 'Thời lượng', 'number', { min: 1 }), field('durationUnit', 'Đơn vị thời lượng', 'text'), field('eligibilityRules', 'Điều kiện đăng ký', 'text'), field('gradeMaxScore', 'Thang điểm khóa học (minh họa)', 'number', { min: 1, value: 100 }), field('gradePassScore', 'Ngưỡng hoàn thành (minh họa)', 'number', { min: 0, value: 70 }), field('attendanceThreshold', 'Tỷ lệ chuyên cần tối thiểu (%)', 'number', { min: 0, value: 80 }), field('status', 'Trạng thái', 'select', { required: true, choices: ['DRAFT', 'OPEN', 'CLOSED'].map((value) => ({ value, label: ({ DRAFT: 'Bản nháp', OPEN: 'Đang mở', CLOSED: 'Đã đóng' })[value] })) })],
    classes: [field('classCode', 'Mã lớp', 'text', { required: true }), field('courseId', 'Khóa học', 'select', { required: true, choices: (await models.Course.find({ status: { $in: ['OPEN', 'DRAFT'] } }).sort({ name: 1 }).lean()).map((item) => ({ value: item._id, label: `${item.courseCode} · ${item.name}` })) }), field('teacherUserId', 'Giảng viên', 'select', { choices: [{ value: '', label: 'Chưa phân công' }, ...(await models.User.find({ role: 'TEACHER', status: 'ACTIVE' }).sort({ fullName: 1 }).lean()).map((item) => ({ value: item._id, label: item.fullName }))] }), field('startDate', 'Ngày bắt đầu', 'date'), field('endDate', 'Ngày kết thúc', 'date'), field('capacity', 'Sức chứa', 'number', { min: 1, value: 20 })],
    enrollments: [field('studentId', 'Học viên', 'select', { required: true, choices: (await models.Student.find({ status: 'ACTIVE' }).sort({ fullName: 1 }).lean()).map((item) => ({ value: item._id, label: `${item.studentCode} · ${item.fullName}` })) }), field('courseId', 'Khóa đào tạo', 'select', { required: true, choices: (await models.Course.find({ status: { $in: ['OPEN', 'CLOSED'] } }).sort({ name: 1 }).lean()).map((item) => ({ value: item._id, label: `${item.courseCode} · ${item.name}` })) })],
    exams: [field('examCode', 'Mã kỳ sát hạch', 'text', { required: true }), field('name', 'Tên kỳ sát hạch', 'text', { required: true }), field('examDate', 'Ngày tổ chức', 'datetime-local', { required: true }), field('maxScore', 'Thang điểm tối đa', 'number', { min: 1, value: 100 }), field('passScore', 'Ngưỡng đạt (minh họa)', 'number', { min: 0, value: 70 }), field('status', 'Trạng thái', 'select', { required: true, choices: ['DRAFT', 'OPEN'].map((value) => ({ value, label: value === 'OPEN' ? 'Đang mở' : 'Bản nháp' })) })],
  }[resource];
  if (!fields) throw new AppError(404, 'Không tìm thấy biểu mẫu');
  return res.render('resource-form', viewContext(req, { pageTitle: `Thêm ${pageNames[resource].toLowerCase()}`, resource, fields, actionUrl: `/web/${resource}`, submitLabel: 'Lưu thông tin', isEdit: false }));
}

export async function editResourceForm(req, res) {
  const { resource, id } = req.params;
  if (!getResourceRoles(resource, 'write').includes(req.user.role)) throw new AppError(403, 'Bạn không có quyền sửa dữ liệu này');
  const record = await getResourceById(resource, id, req.user);
  const selectedChoices = (values, selected) => values.map((item) => ({ ...item, selected: String(item.value) === String(selected) }));
  let fields = [];
  if (resource === 'users') {
    fields = [field('fullName', 'Họ và tên', 'text', { required: true, value: record.fullName }), field('email', 'Email', 'email', { value: record.email || '' })];
  } else if (resource === 'students') {
    fields = [field('studentCode', 'Mã học viên', 'text', { required: true, value: record.studentCode }), field('fullName', 'Họ và tên', 'text', { required: true, value: record.fullName }), field('nationalId', 'Số định danh cá nhân', 'text', { value: record.nationalId || '' }), field('birthDate', 'Ngày sinh', 'date', { value: record.birthDate ? new Date(record.birthDate).toISOString().slice(0, 10) : '' }), field('gender', 'Giới tính', 'select', { choices: selectedChoices(['Nam', 'Nữ', 'Khác'].map((value) => ({ value, label: value })), record.gender) }), field('nationality', 'Quốc tịch', 'text', { value: record.nationality || 'Việt Nam' }), field('courseCategory', 'Hạng đào tạo', 'text', { value: record.courseCategory || '' }), field('phone', 'Số điện thoại', 'tel', { value: record.phone || '' }), field('email', 'Email', 'email', { value: record.email || '' }), field('address', 'Nơi thường trú', 'text', { value: record.address || '' })];
  } else if (resource === 'courses') {
    fields = [field('courseCode', 'Mã khóa học', 'text', { required: true, value: record.courseCode }), field('name', 'Tên khóa học', 'text', { required: true, value: record.name }), field('description', 'Mô tả', 'textarea', { value: record.description || '' }), field('duration', 'Thời lượng', 'number', { min: 1, value: record.duration }), field('durationUnit', 'Đơn vị thời lượng', 'text', { value: record.durationUnit || 'buổi' }), field('eligibilityRules', 'Điều kiện đăng ký', 'text', { value: record.eligibilityRules || '' }), field('gradeMaxScore', 'Thang điểm khóa học (minh họa)', 'number', { min: 1, value: record.gradingConfig?.maxScore || 100 }), field('gradePassScore', 'Ngưỡng hoàn thành (minh họa)', 'number', { min: 0, value: record.gradingConfig?.passScore ?? 70 }), field('attendanceThreshold', 'Tỷ lệ chuyên cần tối thiểu (%)', 'number', { min: 0, value: record.gradingConfig?.attendanceThreshold ?? 80 }), field('status', 'Trạng thái', 'select', { required: true, choices: selectedChoices(['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED'].map((value) => ({ value, label: value })), record.status) })];
  } else if (resource === 'classes') {
    const [courses, teachers] = await Promise.all([models.Course.find().select('courseCode name').sort({ name: 1 }).lean(), models.User.find({ role: 'TEACHER', status: 'ACTIVE' }).select('fullName').sort({ fullName: 1 }).lean()]);
    fields = [field('classCode', 'Mã lớp', 'text', { required: true, value: record.classCode }), field('courseId', 'Khóa học', 'select', { required: true, choices: selectedChoices(courses.map((item) => ({ value: item._id, label: `${item.courseCode} · ${item.name}` })), record.courseId) }), field('teacherUserId', 'Giảng viên', 'select', { choices: selectedChoices([{ value: '', label: 'Chưa phân công' }, ...teachers.map((item) => ({ value: item._id, label: item.fullName }))], record.teacherUserId) }), field('startDate', 'Ngày bắt đầu', 'date', { value: record.startDate ? new Date(record.startDate).toISOString().slice(0, 10) : '' }), field('endDate', 'Ngày kết thúc', 'date', { value: record.endDate ? new Date(record.endDate).toISOString().slice(0, 10) : '' }), field('capacity', 'Sức chứa', 'number', { min: 1, value: record.capacity }), field('status', 'Trạng thái', 'select', { required: true, choices: selectedChoices(['PLANNED', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((value) => ({ value, label: value })), record.status) })];
  } else if (resource === 'exams') {
    fields = [field('examCode', 'Mã kỳ sát hạch', 'text', { required: true, value: record.examCode }), field('name', 'Tên kỳ sát hạch', 'text', { required: true, value: record.name }), field('examDate', 'Ngày tổ chức', 'datetime-local', { value: record.examDate ? new Date(record.examDate).toISOString().slice(0, 16) : '' }), field('maxScore', 'Thang điểm tối đa', 'number', { min: 1, value: record.maxScore || 100 }), field('passScore', 'Ngưỡng đạt (minh họa)', 'number', { min: 0, value: record.passScore ?? 70 }), field('status', 'Trạng thái', 'select', { required: true, choices: selectedChoices(['DRAFT', 'OPEN', 'IN_PROGRESS', 'REVIEW', 'CONFIRMED', 'CANCELLED'].map((value) => ({ value, label: value })), record.status) })];
  }
  if (!fields.length) throw new AppError(404, 'Không hỗ trợ chỉnh sửa dữ liệu này');
  return res.render('resource-form', viewContext(req, { pageTitle: `Chỉnh sửa ${pageNames[resource].toLowerCase()}`, resource, fields, actionUrl: `/web/${resource}/${id}/edit`, submitLabel: 'Lưu thay đổi', isEdit: true }));
}

export async function editResourceAction(req, res) {
  const { resource, id } = req.params;
  if (!getResourceRoles(resource, 'write').includes(req.user.role)) throw new AppError(403, 'Bạn không có quyền sửa dữ liệu này');
  await getResourceById(resource, id, req.user);
  const payload = { ...req.body };
  for (const key of ['duration', 'capacity', 'maxScore', 'passScore', 'gradeMaxScore', 'gradePassScore', 'attendanceThreshold']) {
    if (payload[key] !== undefined) payload[key] = payload[key] === '' ? undefined : Number(payload[key]);
  }
  for (const key of ['examDate', 'startDate', 'endDate', 'birthDate']) if (payload[key]) payload[key] = new Date(payload[key]);
  if (!payload.teacherUserId) delete payload.teacherUserId;
  if (resource === 'courses') {
    payload.gradingConfig = { maxScore: payload.gradeMaxScore || 100, passScore: payload.gradePassScore ?? 70, attendanceThreshold: payload.attendanceThreshold ?? 80, illustrative: true };
    delete payload.gradeMaxScore; delete payload.gradePassScore; delete payload.attendanceThreshold;
  }
  await updateResource(resource, id, payload);
  return res.redirect(`/web/${resource}?notice=updated`);
}

export async function createResourceAction(req, res) {
  const resource = req.params.resource;
  if (!getResourceRoles(resource, 'write').includes(req.user.role)) throw new AppError(403, 'Bạn không có quyền tạo dữ liệu này');
  const payload = { ...req.body };
  ['duration', 'capacity', 'maxScore', 'passScore'].forEach((key) => { if (payload[key] !== undefined && payload[key] !== '') payload[key] = Number(payload[key]); });
  if (payload.examDate) payload.examDate = new Date(payload.examDate);
  if (payload.startDate) payload.startDate = new Date(payload.startDate);
  if (payload.endDate) payload.endDate = new Date(payload.endDate);
  if (payload.birthDate) payload.birthDate = new Date(payload.birthDate);
  if (!payload.teacherUserId) delete payload.teacherUserId;
  if (!payload.userId) delete payload.userId;
  if (resource === 'users' && !payload.email) delete payload.email;
  if (payload.capacity === '') delete payload.capacity;
  if (resource === 'users') payload.role = String(payload.role || '');
  if (resource === 'courses') {
    payload.gradingConfig = { maxScore: numericOr(payload.gradeMaxScore, 100), passScore: numericOr(payload.gradePassScore, 70), attendanceThreshold: numericOr(payload.attendanceThreshold, 80), illustrative: true };
    delete payload.gradeMaxScore; delete payload.gradePassScore; delete payload.attendanceThreshold;
  }
  if (resource === 'students') {
    const created = await createStudentIntake(payload);
    res.set('Cache-Control', 'no-store');
    return res.render('intake-result', viewContext(req, { pageTitle: 'Tiếp nhận học viên thành công', successes: [created], errors: [], source: 'hồ sơ mới' }));
  }
  if (resource === 'enrollments') await createCenterEnrollment(payload.studentId, payload.courseId);
  else await createResource(resource, payload);
  return res.redirect(`/web/${resource}?notice=created`);
}

export async function studentImportForm(req, res) {
  const courses = await models.Course.find({ status: 'OPEN' }).select('courseCode name').sort({ name: 1 }).lean();
  return res.render('student-import', viewContext(req, { pageTitle: 'Nhập danh sách học viên', courses }));
}

export function studentImportTemplate(_req, res) {
  const content = '\uFEFFstudentCode,fullName,nationalId,birthDate,gender,nationality,address,phone,email,courseCategory\r\nHV20260001,Nguyen Van An,012345678901,2000-01-15,Nam,Viet Nam,"123 Duong ABC, Quan 1",0901234567,an@example.com,B\r\n';
  res.type('text/csv').set('Content-Disposition', 'attachment; filename="mau-danh-sach-hoc-vien.csv"').send(content);
}

export async function importStudents(req, res) {
  if (!req.file) throw new AppError(422, 'Chọn tệp CSV hoặc Excel để nhập');
  const workbook = new ExcelJS.Workbook();
  const extension = req.file.originalname.toLowerCase().split('.').pop();
  if (extension === 'csv') await workbook.csv.read(Readable.from([req.file.buffer]));
  else await workbook.xlsx.load(req.file.buffer);
  const sheet = workbook.worksheets[0];
  const headers = (sheet?.getRow(1).values || []).slice(1).map((value) => String(value || '').trim());
  const rawRows = [];
  if (sheet) for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const values = sheet.getRow(rowNumber).values.slice(1);
    if (values.some((value) => value !== null && value !== undefined && String(value).trim() !== '')) {
      rawRows.push({ rowNumber, data: Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])) });
    }
  }
  if (!rawRows.length) throw new AppError(422, 'Tệp không có dòng dữ liệu');
  const normalize = (value) => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const aliases = {
    studentCode: ['studentCode', 'maHocVien', 'maHV'], fullName: ['fullName', 'hoVaTen', 'hoTen', 'tenHocVien'],
    nationalId: ['nationalId', 'soDinhDanh', 'cccd', 'soCCCD', 'hoChieu'], birthDate: ['birthDate', 'ngaySinh'],
    gender: ['gender', 'gioiTinh'], nationality: ['nationality', 'quocTich'], address: ['address', 'noiThuongTru', 'diaChi'],
    phone: ['phone', 'soDienThoai', 'dienThoai'], email: ['email', 'thuDienTu'], courseCategory: ['courseCategory', 'hangDaoTao', 'hangGPLX'],
  };
  const fieldNames = Object.fromEntries(Object.entries(aliases).flatMap(([fieldName, names]) => names.map((name) => [normalize(name), fieldName])));
  const rows = rawRows.map(({ rowNumber, data }) => ({ rowNumber, ...Object.fromEntries(Object.entries(data).map(([key, value]) => [fieldNames[normalize(key)] || key, value])) }));
  const successes = [];
  const errors = [];
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    try {
      const { rowNumber, ...studentData } = row;
      const result = await createStudentIntake({ ...studentData, courseId: req.body.courseId || undefined });
      successes.push({ ...result, rowNumber });
    } catch (error) {
      errors.push({ rowNumber: row.rowNumber, fullName: row.fullName || '—', message: error.message || 'Không thể nhập dòng này' });
    }
  }
  res.set('Cache-Control', 'no-store');
  return res.render('intake-result', viewContext(req, { pageTitle: 'Kết quả nhập học viên', successes, errors, source: req.file.originalname }));
}

export async function studentAccountForm(req, res) {
  const student = await models.Student.findById(req.params.id).select('fullName studentCode userId').lean();
  if (!student) throw new AppError(404, 'Không tìm thấy hồ sơ học viên');
  if (student.userId) throw new AppError(409, 'Hồ sơ này đã có tài khoản đăng nhập');
  return res.render('resource-form', viewContext(req, {
    pageTitle: `Tạo tài khoản cho ${student.fullName}`,
    resource: 'students',
    fields: [field('username', 'Tên đăng nhập', 'text', { required: true }), field('password', 'Mật khẩu tạm (ít nhất 8 ký tự)', 'password', { required: true, minLength: 8 })],
    actionUrl: `/web/students/${student._id}/account`,
    submitLabel: 'Tạo tài khoản học viên',
    isEdit: false,
  }));
}

export async function createStudentAccountAction(req, res) {
  await createStudentAccount(req.params.id, req.body);
  return res.redirect('/web/enrollments?notice=account-created');
}

export async function changeUserStatus(req, res) {
  if (req.user.role !== 'ADMIN') throw new AppError(403, 'Bạn không có quyền thay đổi tài khoản');
  if (String(req.params.id) === req.user.id && req.body.status !== 'ACTIVE') throw new AppError(409, 'Không thể khóa tài khoản đang đăng nhập');
  await updateUserStatus(req.params.id, req.body.status);
  return res.redirect('/web/users?notice=status-updated');
}
export async function changeUserRole(req, res) {
  if (req.user.role !== 'ADMIN') throw new AppError(403, 'Bạn không có quyền thay đổi vai trò');
  if (String(req.params.id) === req.user.id && req.body.role !== 'ADMIN') throw new AppError(409, 'Không thể tự hạ quyền quản trị viên');
  await updateUserRole(req.params.id, req.body.role);
  return res.redirect('/web/users?notice=role-updated');
}

export async function archiveResourceAction(req, res) {
  const { resource, id } = req.params;
  const nextByResource = { students: ['ACTIVE', 'INACTIVE'], courses: ['OPEN', 'ARCHIVED'], classes: ['PLANNED', 'CANCELLED'], exams: ['DRAFT', 'CANCELLED'], certificates: ['REVOKED'] };
  if (!nextByResource[resource] || !getResourceRoles(resource, 'write').includes(req.user.role)) throw new AppError(403, 'Bạn không có quyền cập nhật dữ liệu này');
  await getResourceById(resource, id, req.user);
  if (!nextByResource[resource].includes(req.body.status)) throw new AppError(422, 'Trạng thái cập nhật không hợp lệ');
  await updateResource(resource, id, { status: req.body.status });
  return res.redirect(`/web/${resource}?notice=updated`);
}

export async function approve(req, res) { await approveEnrollment(req.params.id, req.user.id); return res.redirect('/web/enrollments?notice=approved'); }
export async function reject(req, res) { await rejectEnrollment(req.params.id, req.body.reason); return res.redirect('/web/enrollments?notice=rejected'); }
export async function assign(req, res) { await assignClass(req.params.id, req.body.classId); return res.redirect('/web/enrollments?notice=assigned'); }

export async function classPage(req, res) {
  const data = await classDetail(req.params.id, req.user);
  return res.render('class-detail', viewContext(req, { pageTitle: data.trainingClass.classCode, ...data }));
}
export async function createSession(req, res) {
  await createClassSession(req.params.id, req.user, { sessionNo: Number(req.body.sessionNo), startsAt: req.body.startsAt ? new Date(req.body.startsAt) : undefined, topic: req.body.topic });
  return res.redirect(`/web/classes/${req.params.id}?notice=session-created`);
}
export async function attendance(req, res) {
  await markAttendance(req.params.id, req.user, req.body);
  return res.redirect(`/web/classes/${req.params.id}?notice=attendance-saved`);
}
export async function grade(req, res) {
  await saveGrade(req.params.id, req.user, req.body);
  return res.redirect(`/web/classes/${req.params.id}?notice=grade-saved`);
}

export async function examPage(req, res) {
  if (!['EXAMINER', 'ADMIN', 'TRAINING_STAFF'].includes(req.user.role)) throw new AppError(403, 'Bạn không có quyền xem danh sách thí sinh của kỳ thi');
  const data = await examDetail(req.params.id);
  const candidates = await models.Enrollment.find({ status: 'COMPLETED' }).populate('studentId', 'fullName studentCode').populate('courseId', 'name').lean();
  return res.render('exam-detail', viewContext(req, { pageTitle: data.exam.name, ...data, candidates }));
}
export async function registerCandidateAction(req, res) { await registerCandidate(req.params.id, req.body.enrollmentId); return res.redirect(`/web/exams/${req.params.id}?notice=candidate-added`); }
export async function examResultAction(req, res) { await saveExamResult(req.params.id, req.body, req.user.id); return res.redirect(`/web/exams/${req.params.id}?notice=result-saved`); }
export async function confirmResultAction(req, res) { await confirmExamResult(req.params.id, req.params.resultId); return res.redirect(`/web/exams/${req.params.id}?notice=result-confirmed`); }
export async function issueCertificateAction(req, res) { await issueCertificate(req.params.id, req.body.examResultId, req.user.id); return res.redirect(`/web/exams/${req.params.id}?notice=certificate-issued`); }

export async function studentPage(req, res) {
  if (req.user.role !== 'STUDENT') throw new AppError(403, 'Trang này dành cho học viên');
  const data = await studentOverview(req.user.id);
  const page = req.params.section;
  const allowed = ['training', 'exams'];
  if (!allowed.includes(page)) throw new AppError(404, 'Không tìm thấy trang');
  return res.render('student-overview', viewContext(req, { pageTitle: ({ training: 'Kết quả học tập', exams: 'Kỳ sát hạch của tôi', certificates: 'Chứng chỉ của tôi' })[page], section: page, ...data }));
}

export async function profilePage(req, res) {
  return res.render('profile', viewContext(req, { pageTitle: 'Hồ sơ cá nhân', profile: await profile(req.user.id) }));
}
export async function changePasswordPage(req, res) {
  await changePasswordService(req.user.id, req.body);
  const token = jwt.sign({ id: req.user.id, role: req.user.role, name: req.user.name, mustChangePassword: false }, env.jwtSecret, { expiresIn: '8h' });
  res.cookie('session', token, { httpOnly: true, sameSite: 'lax', secure: env.nodeEnv === 'production', maxAge: 8 * 60 * 60 * 1000 });
  return res.redirect('/web/profile?notice=password-updated');
}
