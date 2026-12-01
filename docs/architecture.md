> **Kiến trúc triển khai hiện tại:** Node.js + Express SSR (EJS) + MongoDB. Trình duyệt nhận HTML do server render; không cần React/Vite/CSS để chạy luồng chính. Tài liệu kiến trúc runtime, phân lớp routes/controller/service/middleware nằm tại [node-ssr-architecture.md](node-ssr-architecture.md). Các phần MERN dưới đây giữ bối cảnh thiết kế ban đầu trong báo cáo.

# Thiết kế hệ thống quản lý đào tạo và sát hạch

> Phiên bản thiết kế 1.1 · MERN · MongoDB Atlas · Quy mô một sinh viên trong một kỳ thực tập
>
> Phạm vi triển khai khả thi: [internship-scope.md](internship-scope.md).

## 1. Phạm vi và trạng thái đầu vào

Hệ thống phục vụ quản lý học viên, khóa học, lớp, đăng ký, điểm danh, điểm quá trình, kỳ sát hạch, kết quả, chứng chỉ và báo cáo cơ bản. Có năm vai trò: ADMIN, TRAINING_STAFF, TEACHER, EXAMINER, STUDENT. Công nghệ: React + Vite, Express + Node.js, Mongoose và MongoDB Atlas.

Báo cáo thực tập cung cấp phân tích nghiệp vụ, sơ đồ và thiết kế dữ liệu; tài liệu nêu rõ mã nguồn, giao diện chạy thật và kết quả kiểm thử chưa được cung cấp. Vì vậy đây là thiết kế mục tiêu, không coi nội dung phân tích là bằng chứng hệ thống đã xây dựng hoặc nghiệm thu.

### Giả định minh họa cần trung tâm xác nhận

- Mỗi học viên có tối đa một đăng ký đang hoạt động cho cùng khóa học. Có thể đăng ký lại sau khi đăng ký cũ bị từ chối/hủy theo chính sách.
- Một đăng ký được duyệt rồi mới được xếp vào lớp; lớp phải thuộc đúng khóa học.
- Sức chứa lớp tính trên đăng ký đã xếp lớp và còn hiệu lực.
- Buổi học có thực thể riêng; điểm danh được ghi duy nhất cho mỗi enrollment/buổi.
- Điểm dùng cấu hình loại điểm, thang điểm và trọng số theo khóa học. Ngưỡng sát hạch và điều kiện dự thi là cấu hình, không phải quy định đã xác nhận.
- Demo có thể đặt thang 0–100 và ngưỡng đạt 70/100, attendance threshold minh họa 80%; tất cả phải được gắn nhãn “Giá trị minh họa — cần xác nhận” và sửa được.
- MongoDB Atlas là dịch vụ lưu trữ trực tuyến. URI do người vận hành cung cấp qua `server/.env`; không commit hoặc ghi URI/mật khẩu thật trong tài liệu.

## 2. Kiến trúc ứng dụng

```mermaid
flowchart LR
  U[Trình duyệt · React/Vite] -->|HTTPS JSON /api/v1| API[Express API]
  API --> AUTH[Auth · RBAC · ownership]
  AUTH --> C[Controller]
  C --> S[Service nghiệp vụ]
  S --> M[Mongoose models · validation · indexes]
  M --> DB[(MongoDB Atlas)]
  S --> AUD[Audit logs]
```

Monorepo đơn giản: `client/` và `server/`; tài liệu ở `docs/`. Backend chia routes → middleware → controller → service → model. Controller chỉ nhận/trả HTTP; quy tắc nghiệp vụ và transaction nằm ở service. Frontend dùng Axios instance, React Router, Tailwind, React Hook Form + Zod; role guard chỉ phục vụ UX, backend luôn kiểm tra quyền và quyền sở hữu bản ghi.

### Kết nối MongoDB online

- Dùng MongoDB Atlas database/cluster và database riêng, ví dụ `training_exam`.
- `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<database>?retryWrites=true&w=majority` trong `server/.env` (placeholder, không dùng nguyên văn).
- Tạo database user với quyền tối thiểu trên database ứng dụng; giới hạn Network Access theo môi trường triển khai. Không mở IP toàn cầu nếu không cần.
- Dùng TLS mặc định của Atlas, `serverSelectionTimeoutMS` hợp lý, log trạng thái kết nối nhưng không log URI.
- Transactions cần replica set (Atlas cluster thông thường hỗ trợ). Với thao tác nhiều document, dùng session/transaction; unique indexes vẫn là cơ chế cuối cùng chống trùng.
- `.env.example` chỉ chứa tên biến và placeholder. Secret production phải được cấu hình trong môi trường deploy.

## 3. Mô hình MongoDB

Dùng ObjectId reference cho dữ liệu có vòng đời độc lập. Không sao chép nguyên SQL schema sang document. Các trạng thái và trường audit được lưu nhất quán; dữ liệu nghiệp vụ đã phát sinh được soft-delete/đóng trạng thái thay vì xóa cứng.

| Collection | Trường/quan hệ chính | Index và quy tắc |
|---|---|---|
| `roles` (tùy chọn) | `code`, `name` | Có thể bỏ; MVP lưu `role` enum trực tiếp trong `users` |
| `users` | `username`, `email`, `passwordHash`, `role` (enum), `status`, `lastLoginAt` | unique lowercase username/email; MVP không cần collection roles; không trả hash |
| `students` | `userId`, `studentCode`, `fullName`, `birthDate`, `phone`, `email`, `address`, `status` | `userId` unique; `studentCode` unique |
| `courses` | `courseCode`, `name`, `description`, `duration`, `durationUnit`, `status`, `eligibilityRules`, `gradingConfig` | `courseCode` unique; `status` |
| `classes` | `classCode`, `courseId`, `teacherUserId`, `startDate`, `endDate`, `capacity`, `status` | `classCode` unique; `{courseId,status,startDate}`; validate teacher role và ngày |
| `class_sessions` | `classId`, `sessionNo`, `startsAt`, `endsAt`, `topic`, `status` | `{classId,sessionNo}` unique; bổ sung để định danh buổi điểm danh chính xác |
| `enrollments` | `studentId`, `courseId`, nullable `classId`, `status`, `registeredAt`, `approvedBy`, `approvedAt`, `rejectionReason` | `{studentId,courseId,status}`; chính sách một active enrollment cần partial unique index cho trạng thái active |
| `attendances` | `enrollmentId`, `classSessionId`, `status`, `markedBy`, `markedAt` | `{enrollmentId,classSessionId}` unique |
| `grades` | `enrollmentId`, `gradeType`, `score`, `maxScore`, `weight`, `enteredBy`, `updatedAt` | `{enrollmentId,gradeType}` unique nếu mỗi loại một điểm; điểm nằm trong thang |
| `exams` | `examCode`, `name`, `examDate`, `status`, `passScore`, `maxScore`, `eligibilityConfig`, `createdBy` | `examCode` unique; `{status,examDate}` |
| `exam_registrations` | `examId`, `studentId`, `enrollmentId`, `status`, `eligibilitySnapshot` | `{examId,studentId}` unique theo chính sách một lần mỗi kỳ |
| `exam_results` | `examRegistrationId`, `score`, `passed`, `evaluatedAt`, `enteredBy`, `confirmedAt` | `examRegistrationId` unique; kết quả tính phía server từ ngưỡng tại kỳ thi |
| `certificates` | `examResultId`, `studentId`, `certificateNumber`, `issueDate`, `status`, `issuedBy` | `examResultId` unique; `certificateNumber` unique |
| `audit_logs` (mở rộng) | `actorUserId`, `action`, `resourceType`, `resourceId`, `before`, `after`, `createdAt` | Có thể hoãn; phiên bản tối thiểu lưu `createdBy`/`updatedBy` và thời gian trên bản ghi nghiệp vụ |

`class_sessions` được thêm vì chỉ có `sessionDate` không phân biệt được hai buổi trong cùng ngày. Đây là collection kỹ thuật bổ sung; `audit_logs` được để ngoài MVP nhằm giữ phạm vi vừa sức.

### Sơ đồ tham chiếu

```mermaid
erDiagram
  USERS ||--o| STUDENTS : userId
  USERS ||--o| STUDENTS : userId
  COURSES ||--o{ CLASSES : courseId
  USERS ||--o{ CLASSES : teacherUserId
  STUDENTS ||--o{ ENROLLMENTS : studentId
  COURSES ||--o{ ENROLLMENTS : courseId
  CLASSES ||--o{ ENROLLMENTS : classId
  CLASSES ||--o{ CLASS_SESSIONS : classId
  ENROLLMENTS ||--o{ ATTENDANCES : enrollmentId
  CLASS_SESSIONS ||--o{ ATTENDANCES : classSessionId
  ENROLLMENTS ||--o{ GRADES : enrollmentId
  EXAMS ||--o{ EXAM_REGISTRATIONS : examId
  STUDENTS ||--o{ EXAM_REGISTRATIONS : studentId
  EXAM_REGISTRATIONS ||--o| EXAM_RESULTS : examRegistrationId
  EXAM_RESULTS ||--o| CERTIFICATES : examResultId
```

### Bất biến dữ liệu

- Mọi reference được kiểm tra tồn tại và trạng thái hợp lệ ở service; Mongoose ref không tự tạo foreign key.
- Class assignment xác minh enrollment đã duyệt, course trùng, học viên chưa có enrollment hoạt động xung đột và lớp còn chỗ.
- Với cập nhật sức chứa, enrollment được xếp lớp và trạng thái đồng thời, sử dụng transaction và/hoặc cập nhật có điều kiện; xử lý duplicate key thành lỗi nghiệp vụ dễ hiểu.
- Chỉ kết quả `passed=true` đã xác nhận mới được cấp chứng chỉ. Unique `examResultId` chặn cấp hai lần.
- Không hard-delete dữ liệu có lịch sử. User bị khóa, course/class/exam chuyển trạng thái đóng.

## 4. Vai trò, màn hình và phân quyền

| Vai trò | Màn hình chính | Quyền chính |
|---|---|---|
| ADMIN | Tổng quan, tài khoản, vai trò, hồ sơ | Quản lý user/status/role; xem dashboard được cấp quyền |
| TRAINING_STAFF | Dashboard, học viên/tài khoản học viên, khóa học, lớp, ghi danh/xếp lớp, báo cáo | Lập hồ sơ và tài khoản STUDENT, quản lý dữ liệu đào tạo, ghi danh, duyệt/xếp lớp, báo cáo |
| TEACHER | Lớp phụ trách, danh sách học viên, buổi học, điểm danh, điểm | Chỉ đọc/ghi lớp có `teacherUserId` bằng tài khoản hiện tại |
| EXAMINER | Kỳ sát hạch, roster, kết quả, chứng chỉ | Quản lý kỳ, xác nhận điều kiện, nhập/xét điểm, cấp chứng chỉ |
| STUDENT | Lớp/lịch do trung tâm xếp, điểm, sát hạch/chứng chỉ của tôi | Chỉ xem dữ liệu gắn với `studentId` của chính mình; không tự ghi danh/hủy lớp hoặc đổi trạng thái/kết quả |

Ma trận chi tiết: [permissions.md](permissions.md).

## 5. Luồng nghiệp vụ cốt lõi

1. Admin tạo tài khoản nhân sự và gán role; TRAINING_STAFF tiếp nhận hồ sơ học viên từng người hoặc nhập CSV/XLSX, hệ thống tự tạo hồ sơ, tài khoản STUDENT và ghi danh chờ duyệt; tài khoản demo chỉ dùng local/demo.
2. Cán bộ đào tạo tạo course, class, sessions và gán teacher.
3. TRAINING_STAFF tiếp nhận danh sách, ghi danh học viên vào course; backend chặn ghi danh active trùng.
4. Cán bộ duyệt hoặc từ chối kèm lý do; khi xếp lớp, hệ thống kiểm tra course, trạng thái và capacity. Student chỉ xem lớp đã xếp.
5. Teacher điểm danh theo session và nhập grades; backend kiểm tra assignment và score range.
6. Service xác định điều kiện hoàn thành từ cấu hình. Cấu hình demo phải gắn nhãn giả định.
7. Examiner tạo exam và yêu cầu đăng ký thí sinh; hệ thống lưu `eligibilitySnapshot` gồm đủ điều kiện, thời điểm và lý do. Chặn student không đủ điều kiện và đăng ký lặp.
8. Examiner nhập điểm; server tính `passed` từ passScore, lưu audit. Có bước review/confirm trước khi chốt.
9. Cấp chứng chỉ chỉ cho kết quả đạt đã xác nhận, với certificate number duy nhất.
10. Dashboard tổng hợp từ MongoDB, có lọc thời gian/kỳ/khóa/lớp và trạng thái loading/empty/error.

Quy tắc chi tiết và các giả định cần duyệt: [business-rules.md](business-rules.md).

## 6. API contract đề xuất

Prefix `/api/v1`; JSON envelope: `{ "success": true, "message": "...", "data": {}, "meta": {} }`; lỗi dùng `{ "success": false, "message": "...", "errors": [] }`. Danh sách hỗ trợ `page`, `limit`, `search`, `sort`, filter allowlist. Không truyền thẳng `req.body` vào Mongoose update.

| Nhóm | Endpoint đề xuất |
|---|---|
| Auth | `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `PATCH /auth/change-password` |
| Users | `GET/POST /users`, `GET/PATCH /users/:id`, `PATCH /users/:id/status`, `PATCH /users/:id/role` |
| Students/courses/classes | `GET/POST` collections; `GET/PATCH /:id`; `GET /classes/:id/students`; class sessions CRUD |
| Enrollment | `POST /enrollments` (ADMIN/TRAINING_STAFF), `GET /enrollments/my` (chỉ xem), `GET /enrollments`, `PATCH /:id/approve`, `/reject`, `/assign-class` |
| Teaching | `GET/POST /classes/:id/attendance`, `GET/POST /classes/:id/grades`; batch payload được validate từng dòng |
| Exams | `GET/POST /exams`, `GET/PATCH /exams/:id`, `POST /exams/:id/registrations`, `GET /exams/:id/registrations`, `POST /exams/:id/results`, `PATCH /exams/:id/confirm-results` |
| Certificates | `GET/POST /certificates`, `GET /certificates/:id`, `GET /certificates/my` |
| Reports | `GET /reports/overview`, `/enrollments`, `/exams`, `/certificates` |

Để phù hợp đồ án một sinh viên, dùng JWT bearer access token có thời hạn ngắn; logout xóa token phía client. Ghi rõ token đã phát hành vẫn có hiệu lực đến hạn. Không xây refresh/session store trong MVP. Không lưu token dài hạn trong localStorage nếu có phương án an toàn hơn; giới hạn dữ liệu nhạy cảm trong client và nêu rủi ro XSS khi bảo vệ đồ án. Mọi route cần auth + role/permission + ownership checks.

## 7. Frontend

- Khung chung: sidebar theo quyền, topbar hồ sơ/đăng xuất, breadcrumb, tiêu đề, thông báo lỗi thành công.
- Component: `DataTable`, `Pagination`, `StatusBadge`, `ConfirmDialog`, `FormField`, `ProtectedRoute`, `RoleGuard`, `PageHeader`, `LoadingSkeleton`, `EmptyState`.
- Màn hình dùng chung: đăng nhập, hồ sơ, đổi mật khẩu, 403, 404.
- Dùng biểu mẫu có validation client-side để hỗ trợ UX; backend vẫn validate độc lập.
- Không có KPI mock ở runtime. Seed demo chỉ chạy theo lệnh riêng và dữ liệu được đánh dấu demo.

## 8. Bảo mật và vận hành

- bcrypt hash mật khẩu; JWT secret qua env; helmet, CORS allowlist, login rate limit, payload/query validation và giới hạn kích thước request.
- Role không nhận từ payload của người dùng thường; chỉ ADMIN được gán role.
- Validate ObjectId, whitelist field update/sort/filter, không cho NoSQL operator lọt từ query.
- Log có request id, không log mật khẩu, token, Atlas URI hoặc dữ liệu cá nhân không cần thiết.
- Trả lỗi 401 chưa xác thực, 403 sai quyền, 404 không tìm thấy/không thuộc phạm vi theo chính sách chống dò bản ghi, 409 xung đột unique/trạng thái, 422 validation, 500 lỗi nội bộ.
- Cấu hình Atlas backup/restore và giới hạn truy cập theo môi trường trước khi đưa vào dùng thật.

## 9. Cấu trúc mã nguồn mục tiêu

```text
client/src/{app,components,layouts,pages,routes,services,hooks,contexts,utils,styles}
server/src/{config,models,controllers,services,routes,middlewares,validators,utils,seed,tests}
docs/{architecture,database,permissions,api,business-rules,test-cases}.md
```

## 10. Lộ trình triển khai

Lộ trình theo tuần và phân loại tính năng bắt buộc/mở rộng: [internship-scope.md](internship-scope.md). MVP nên hoàn thành luồng dọc trước, sau đó bổ sung dashboard và tài liệu. Không bắt buộc triển khai mọi endpoint mở rộng trước khi luồng chính chạy được.

Mỗi giai đoạn cần lưu danh sách file, endpoint, màn hình, lệnh chạy và kiểm tra thực tế. Chỉ ghi test actual/status sau khi chạy.

## 11. Nghiệm thu và nội dung cần trung tâm xác nhận

- Chính sách đăng ký lại sau từ chối/hủy/tốt nghiệp.
- Điều kiện mở lớp, giới hạn capacity, quy tắc trùng lịch, thời lượng/buổi học.
- Các loại điểm, max score, trọng số, ngưỡng hoàn thành và cách tính điểm tổng.
- Điều kiện dự sát hạch; có cho thi lại không; ngưỡng đạt và cách làm tròn điểm.
- Quy tắc đánh số chứng chỉ, trạng thái thu hồi/đính chính và quyền tra cứu.
- Trường thông tin cá nhân bắt buộc, thời hạn lưu trữ/xóa dữ liệu.
- CORS domain, môi trường deploy, người quản trị Atlas và chính sách backup.

Tiêu chí nghiệm thu: 5 role đăng nhập và bị giới hạn quyền phía server; dữ liệu lưu Atlas qua `MONGODB_URI`; demo xuyên suốt đăng ký → học → thi → chứng chỉ → báo cáo; unique/transaction xử lý đồng thời; không lộ passwordHash/secret; actual test result chỉ được ghi sau khi chạy.



