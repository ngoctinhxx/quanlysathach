import { Router } from 'express';
import multer from 'multer';
import * as controller from '../controllers/web.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { loginRateLimiter } from '../middlewares/rateLimiters.js';
import { validate } from '../middlewares/validate.js';
import { validateLogin, validatePasswordChange } from '../validators/auth.validators.js';
import { requireWebRole } from '../controllers/web.controller.js';

const router = Router();
const studentFileUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, callback) => {
  const extension = file.originalname.toLowerCase().split('.').pop();
  callback(extension === 'csv' || extension === 'xlsx' ? null : new Error('Chỉ nhận tệp CSV hoặc Excel XLSX'), extension === 'csv' || extension === 'xlsx');
} });
const parseStudentUpload = (req, res, next) => studentFileUpload.single('studentFile')(req, res, (error) => {
  if (error) {
    error.statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 422;
    return next(error);
  }
  return next();
});
router.get('/', controller.loginPage);
router.post('/web/login', loginRateLimiter, (req, res, next) => validate(validateLogin)(req, res, next), asyncHandler(controller.login));
router.use('/web', controller.requireWebSession);
router.post('/web/logout', controller.logout);
router.get('/web/dashboard', asyncHandler(controller.dashboard));
router.get('/web/reports', requireWebRole('ADMIN', 'TRAINING_STAFF'), asyncHandler(controller.reportsPage));
router.get('/web/profile', asyncHandler(controller.profilePage));
router.post('/web/profile/password', (req, res, next) => validate(validatePasswordChange)(req, res, next), asyncHandler(controller.changePasswordPage));
router.get('/web/my/:section', asyncHandler(controller.studentPage));
router.get('/web/students/import', requireWebRole('TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.studentImportForm));
router.get('/web/students/import/template', requireWebRole('TRAINING_STAFF', 'ADMIN'), controller.studentImportTemplate);
router.post('/web/students/import', requireWebRole('TRAINING_STAFF', 'ADMIN'), parseStudentUpload, asyncHandler(controller.importStudents));
router.get('/web/students/:id/account', requireWebRole('TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.studentAccountForm));
router.post('/web/students/:id/account', requireWebRole('TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.createStudentAccountAction));
router.get('/web/:resource/:id/edit', asyncHandler(controller.editResourceForm));
router.post('/web/:resource/:id/edit', asyncHandler(controller.editResourceAction));
router.get('/web/:resource/new', asyncHandler(controller.newResourceForm));
router.post('/web/:resource', asyncHandler(controller.createResourceAction));

router.get('/web/classes/:id', requireWebRole('TRAINING_STAFF', 'ADMIN', 'TEACHER', 'STUDENT'), asyncHandler(controller.classPage));
router.post('/web/classes/:id/sessions', requireWebRole('TRAINING_STAFF', 'ADMIN', 'TEACHER'), asyncHandler(controller.createSession));
router.post('/web/classes/:id/attendance', requireWebRole('TRAINING_STAFF', 'ADMIN', 'TEACHER'), asyncHandler(controller.attendance));
router.post('/web/classes/:id/grades', requireWebRole('TEACHER', 'TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.grade));

router.get('/web/exams/:id', asyncHandler(controller.examPage));
router.post('/web/exams/:id/registrations', requireWebRole('EXAMINER'), asyncHandler(controller.registerCandidateAction));
router.post('/web/exams/:id/results', requireWebRole('EXAMINER'), asyncHandler(controller.examResultAction));
router.post('/web/exams/:id/results/:resultId/confirm', requireWebRole('EXAMINER'), asyncHandler(controller.confirmResultAction));
router.post('/web/exams/:id/certificates', requireWebRole('EXAMINER'), asyncHandler(controller.issueCertificateAction));

router.post('/web/enrollments/:id/approve', requireWebRole('TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.approve));
router.post('/web/enrollments/:id/reject', requireWebRole('TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.reject));
router.post('/web/enrollments/:id/assign', requireWebRole('TRAINING_STAFF', 'ADMIN'), asyncHandler(controller.assign));

router.post('/web/users/:id/status', requireWebRole('ADMIN'), asyncHandler(controller.changeUserStatus));
router.post('/web/users/:id/role', requireWebRole('ADMIN'), asyncHandler(controller.changeUserRole));
router.post('/web/:resource/:id/archive', asyncHandler(controller.archiveResourceAction));
router.get('/web/:resource', asyncHandler(controller.resourceList));
export default router;
