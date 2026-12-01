const bearer = [{ bearerAuth: [] }];
const secured = (roles, summary, method = 'get') => ({
  [method]: {
    summary,
    tags: ['API'],
    security: bearer,
    description: roles ? `Vai trò: ${roles.join(', ')}.` : 'Cần đăng nhập.',
    responses: { 200: { description: 'Thành công' }, 401: { description: 'Chưa đăng nhập hoặc token hết hạn' }, 403: { description: 'Không đủ quyền' } },
  },
});
const route = (method, summary, roles, extra = {}) => ({
  [method]: {
    summary,
    tags: [extra.tag || 'API'],
    ...(roles === 'public' ? {} : { security: bearer }),
    ...(roles && roles !== 'public' ? { description: `Vai trò: ${roles.join(', ')}.` } : {}),
    parameters: extra.params || [],
    requestBody: extra.body ? { required: true, content: { 'application/json': { schema: extra.body } } } : undefined,
    responses: { 200: { description: 'Thành công' }, 201: { description: 'Đã tạo' }, 400: { description: 'Dữ liệu không hợp lệ' }, 401: { description: 'Chưa đăng nhập hoặc token hết hạn' }, 403: { description: 'Không đủ quyền' }, 404: { description: 'Không tìm thấy dữ liệu' } },
  },
});
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const jsonBody = { type: 'object', additionalProperties: true };
const resourcePermissions = {
  users: { read: ['ADMIN'], write: ['ADMIN'] },
  students: { read: ['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'EXAMINER'], write: ['ADMIN', 'TRAINING_STAFF'] },
  courses: { read: ['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'EXAMINER', 'STUDENT'], write: ['ADMIN', 'TRAINING_STAFF'] },
  classes: { read: ['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'STUDENT'], write: ['ADMIN', 'TRAINING_STAFF'] },
  enrollments: { read: ['ADMIN', 'TRAINING_STAFF', 'TEACHER', 'EXAMINER', 'STUDENT'], write: ['ADMIN', 'TRAINING_STAFF'] },
  exams: { read: ['ADMIN', 'EXAMINER', 'STUDENT'], write: ['ADMIN', 'EXAMINER'] },
  certificates: { read: ['ADMIN', 'TRAINING_STAFF', 'EXAMINER', 'STUDENT'], write: ['ADMIN', 'EXAMINER'] },
};
const resourcePaths = Object.fromEntries(Object.entries(resourcePermissions).flatMap(([resource, roles]) => [
  [`/${resource}`, {
    get: { ...route('get', `Danh sách ${resource}; hỗ trợ page, limit, search, status`, roles.read, { tag: 'Resources' }).get, parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }, { name: 'search', in: 'query', schema: { type: 'string' } }, { name: 'status', in: 'query', schema: { type: 'string' } }] },
    post: route('post', `Tạo ${resource}`, roles.write, { tag: 'Resources', body: resource === 'students' ? { type: 'object', required: ['fullName', 'nationalId', 'birthDate', 'address', 'courseId'], properties: { studentCode: { type: 'string', description: 'Để trống để hệ thống tạo mã' }, fullName: { type: 'string' }, nationalId: { type: 'string' }, birthDate: { type: 'string', format: 'date' }, nationality: { type: 'string' }, gender: { type: 'string' }, phone: { type: 'string' }, email: { type: 'string', format: 'email' }, address: { type: 'string' }, courseId: { type: 'string' }, courseCategory: { type: 'string' } } } : resource === 'enrollments' ? { type: 'object', required: ['studentId', 'courseId'], properties: { studentId: { type: 'string' }, courseId: { type: 'string' } } } : jsonBody }).post,
  }],
  [`/${resource}/{id}`, { patch: { ...secured(roles.write, `Cập nhật ${resource}`), tags: ['Resources'], parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } } }],
]));

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Quản lý đào tạo và sát hạch API', version: '1.0.0', description: 'Tài liệu API đọc từ các route Express. API dùng JSON; các endpoint cần đăng nhập nhận JWT dạng Bearer.' },
  servers: [{ url: 'http://localhost:5000/api/v1', description: 'Máy local' }],
  tags: [
    { name: 'Health' }, { name: 'Auth' }, { name: 'Resources' }, { name: 'Enrollments' },
    { name: 'Teaching' }, { name: 'Exams' }, { name: 'Reports' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      LoginRequest: { type: 'object', required: ['username', 'password'], properties: { username: { type: 'string' }, password: { type: 'string', format: 'password' } } },
      ApiResponse: { type: 'object', properties: { success: { type: 'boolean' }, message: { type: 'string' }, data: {} } },
    },
  },
  paths: {
    ...resourcePaths,
    '/health': { get: { tags: ['Health'], summary: 'Kiểm tra API và trạng thái MongoDB', security: [], responses: { 200: { description: 'Trạng thái dịch vụ và tên database' } } } },
    '/auth/login': { post: route('post', 'Đăng nhập, nhận thông tin người dùng và JWT', 'public', { tag: 'Auth', body: { $ref: '#/components/schemas/LoginRequest' } }).post },
    '/auth/me': route('get', 'Lấy tài khoản đang đăng nhập', ['mọi tài khoản'], { tag: 'Auth' }),
    '/auth/logout': route('post', 'Đăng xuất phía client và xóa token', ['mọi tài khoản'], { tag: 'Auth' }),
    '/auth/change-password': route('patch', 'Đổi mật khẩu', ['mọi tài khoản'], { tag: 'Auth', body: jsonBody }),
    '/users/{id}/role': { patch: { ...secured(['ADMIN'], 'Đổi vai trò người dùng'), tags: ['Resources'], parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } } },
    '/users/{id}/status': { patch: { ...secured(['ADMIN'], 'Khóa hoặc mở khóa tài khoản'), tags: ['Resources'], parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } } },
    '/students/{id}/account': {
      post: {
        ...secured(['TRAINING_STAFF', 'ADMIN'], 'Tạo tài khoản STUDENT cho hồ sơ học viên đã tiếp nhận'),
        tags: ['Resources'],
        parameters: [idParam],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string' },
                  password: { type: 'string', format: 'password', minLength: 8 },
                },
              },
            },
          },
        },
      },
    },
    '/enrollments/my': route('get', 'Xem các khóa/lớp trung tâm đã ghi danh cho học viên hiện tại', ['STUDENT'], { tag: 'Enrollments' }),
    '/enrollments': { ...resourcePaths['/enrollments'], post: route('post', 'Trung tâm ghi nhận hồ sơ học viên vào khóa đào tạo', ['TRAINING_STAFF', 'ADMIN'], { tag: 'Enrollments', body: { type: 'object', required: ['studentId', 'courseId'], properties: { studentId: { type: 'string' }, courseId: { type: 'string' } } } }).post },
    '/enrollments/{id}/approve': { patch: { ...secured(['TRAINING_STAFF', 'ADMIN'], 'Duyệt đăng ký khóa học'), tags: ['Enrollments'], parameters: [idParam] } },
    '/enrollments/{id}/reject': { patch: { ...secured(['TRAINING_STAFF', 'ADMIN'], 'Từ chối đăng ký khóa học'), tags: ['Enrollments'], parameters: [idParam] } },
    '/enrollments/{id}/assign-class': { patch: { ...secured(['TRAINING_STAFF', 'ADMIN'], 'Xếp học viên vào lớp'), tags: ['Enrollments'], parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } } },
    '/classes/{id}/students': { get: { ...secured(['TRAINING_STAFF', 'ADMIN', 'TEACHER'], 'Xem danh sách học viên trong lớp'), tags: ['Teaching'], parameters: [idParam] } },
    '/classes/{id}/sessions': { post: { ...secured(['TRAINING_STAFF', 'ADMIN', 'TEACHER'], 'Tạo buổi học'), tags: ['Teaching'], parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } } },
    '/classes/{id}/attendance': { post: { ...secured(['TEACHER', 'TRAINING_STAFF', 'ADMIN'], 'Ghi nhận điểm danh'), tags: ['Teaching'], parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } } },
    '/classes/{id}/grades': { post: { ...secured(['TEACHER'], 'Nhập điểm quá trình'), tags: ['Teaching'], parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } } },
    '/exams/{id}/registrations': {
      post: { ...secured(['EXAMINER'], 'Thêm thí sinh vào kỳ sát hạch'), tags: ['Exams'], parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } },
      get: { ...secured(['EXAMINER', 'TRAINING_STAFF', 'ADMIN'], 'Xem danh sách thí sinh'), tags: ['Exams'], parameters: [idParam] },
    },
    '/exams/{id}/results': { post: { ...secured(['EXAMINER'], 'Nhập kết quả sát hạch'), tags: ['Exams'], parameters: [idParam], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } } },
    '/exam-results/{id}/confirm': { patch: { ...secured(['EXAMINER'], 'Xác nhận kết quả sát hạch'), tags: ['Exams'], parameters: [idParam] } },
    '/certificates': { post: { ...secured(['EXAMINER'], 'Cấp chứng chỉ cho thí sinh đủ điều kiện'), tags: ['Exams'], requestBody: { required: true, content: { 'application/json': { schema: jsonBody } } } } },
    '/reports/overview': route('get', 'Dashboard báo cáo tổng quan', ['ADMIN', 'TRAINING_STAFF'], { tag: 'Reports' }),
    '/reports/{resource}': { get: { ...secured(['ADMIN', 'TRAINING_STAFF', 'EXAMINER'], 'Báo cáo theo resource'), tags: ['Reports'], parameters: [{ name: 'resource', in: 'path', required: true, schema: { type: 'string' } }] } },
  },
};
