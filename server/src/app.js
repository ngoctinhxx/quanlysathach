import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { engine } from 'express-handlebars';
import swaggerUi from 'swagger-ui-express';
import { openapi } from './config/openapi.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import enrollmentRoutes from './routes/enrollment.routes.js';
import teachingRoutes from './routes/teaching.routes.js';
import examRoutes from './routes/exam.routes.js';
import reportRoutes from './routes/report.routes.js';
import resourceRoutes from './routes/resource.routes.js';
import webRoutes from './routes/web.routes.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set('views', path.join(currentDirectory, 'views'));
app.engine('hbs', engine({
  extname: '.hbs',
  defaultLayout: 'main',
  layoutsDir: path.join(currentDirectory, 'views', 'layouts'),
  partialsDir: path.join(currentDirectory, 'views', 'partials'),
  helpers: {
    eq: (left, right) => String(left) === String(right),
    includes: (list, value) => Array.isArray(list) && list.includes(value),
    date: (value) => value ? new Date(value).toLocaleDateString('vi-VN') : '—',
    datetime: (value) => value ? new Date(value).toLocaleString('vi-VN') : '—',
    number: (value) => Number(value || 0).toLocaleString('vi-VN'),
    initials: (value) => String(value || 'U').trim().split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase(),
    roleName: (role) => ({ ADMIN: 'Quản trị viên', TRAINING_STAFF: 'Cán bộ đào tạo', TEACHER: 'Giáo viên hướng dẫn', EXAMINER: 'Cán bộ sát hạch', STUDENT: 'Học viên' })[role] || role,
    statusName: (status) => ({ ACTIVE: 'Đang hoạt động', LOCKED: 'Đã khóa', OPEN: 'Đang mở', DRAFT: 'Bản nháp', CLOSED: 'Đã đóng', PLANNED: 'Đã lên kế hoạch', IN_PROGRESS: 'Đang diễn ra', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy', PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối', ENROLLED: 'Đang học', PRESENT: 'Có mặt', ABSENT: 'Vắng', EXCUSED: 'Có phép', REGISTERED: 'Đã đăng ký', CONFIRMED: 'Đã xác nhận', ELIGIBLE: 'Đủ điều kiện', INELIGIBLE: 'Chưa đủ điều kiện', REVOKED: 'Đã thu hồi' })[status] || status || '—',
    statusClass: (status) => ({ ACTIVE: 'success', OPEN: 'success', APPROVED: 'success', COMPLETED: 'success', PRESENT: 'success', CONFIRMED: 'success', ENROLLED: 'info', PENDING: 'warning', DRAFT: 'neutral', PLANNED: 'neutral', REGISTERED: 'info', REJECTED: 'danger', LOCKED: 'danger', ABSENT: 'danger', CANCELLED: 'danger', REVOKED: 'danger' })[status] || 'neutral',
  },
}));
app.set('view engine', 'hbs');
app.disable('x-powered-by');
app.get('/api-docs/openapi.json', (_req, res) => res.json(openapi));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { explorer: true, customSiteTitle: 'API quản lý đào tạo và sát hạch' }));
app.use(helmet());
app.use('/assets', express.static(path.join(currentDirectory, '..', 'public', 'assets'), { maxAge: '1h' }));
app.use(cors({ origin: env.clientOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '32kb' }));
app.use(cookieParser());
app.use(morgan('tiny'));
app.use(async (_req, _res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/enrollments', enrollmentRoutes);
app.use('/api/v1', teachingRoutes);
app.use('/api/v1', examRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1', resourceRoutes);
app.use('/', webRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
