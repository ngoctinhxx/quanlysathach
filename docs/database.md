# Thiết kế cơ sở dữ liệu MongoDB

Database triển khai: **`quanlysathach`** (đặt tường minh qua `dbName` ở backend). Mỗi nghiệp vụ dùng collection riêng theo tên snake_case; MongoDB tạo collection khi ghi document đầu tiên.

Thiết kế được thu gọn cho một kỳ thực tập: xem [architecture.md](architecture.md), mục 3, và [internship-scope.md](internship-scope.md). MongoDB Atlas là database online; cấu hình URI qua `MONGODB_URI` trong `server/.env`, không commit secret.

## Collections MVP

12 collections nghiệp vụ: `users`, `students`, `courses`, `classes`, `enrollments`, `class_sessions`, `attendances`, `grades`, `exams`, `exam_registrations`, `exam_results`, `certificates`. `class_sessions` là collection bổ sung cần thiết để điểm danh theo từng buổi. `roles` được giản lược thành enum trong `users.role`; `audit_logs` để phần mở rộng. Ghi `createdBy`, `updatedBy` và thời gian trên các bản ghi có thay đổi quan trọng.

## Index tối thiểu

- Unique: `users.username`, `users.email` (nếu bắt buộc), `students.userId`, `students.studentCode`, `courses.courseCode`, `classes.classCode`, `exams.examCode`, `exam_results.examRegistrationId`, `certificates.examResultId`, `certificates.certificateNumber`.
- Composite unique: `class_sessions(classId, sessionNo)`, `attendances(enrollmentId, classSessionId)`, `grades(enrollmentId, gradeType)`, `exam_registrations(examId, studentId)`.
- Listing: `enrollments(status, registeredAt)`, `classes(courseId, status, startDate)`, `exams(status, examDate)`.
- Enrollment chống đăng ký trùng: partial unique index theo cặp student/course cho trạng thái hoạt động, sau khi chốt chính sách đăng ký lại.

Index được khai báo cùng Mongoose schema và tạo có kiểm soát. Schema đặt enum, required, min/max và ref; service kiểm tra đối tượng tham chiếu. Dùng transaction cho xếp lớp/cấp chứng chỉ nếu cluster Atlas đang dùng hỗ trợ; các unique index và kiểm tra trạng thái vẫn bắt buộc.
