# API contract

Base URL local: `http://localhost:5000/api/v1`; backend kết nối MongoDB database `quanlysathach`.

Học viên không tự ghi danh: `POST /enrollments` chỉ dành cho TRAINING_STAFF/ADMIN và nhận `studentId`, `courseId`; `GET /enrollments/my` chỉ cho học viên xem hồ sơ trung tâm đã ghi danh. Trung tâm tạo hồ sơ bằng `POST /students` (studentCode, fullName), duyệt và xếp lớp; sau khi xếp lớp, tạo tài khoản tại `POST /students/{id}/account` (username, password). Swagger UI chạy tại `/api-docs`.

API dùng prefix `/api/v1`, JSON và response envelope thống nhất.

## Thành công

```json
{"success":true,"message":"Lấy dữ liệu thành công","data":[],"meta":{"page":1,"limit":20,"total":0,"totalPages":0}}
```

## Lỗi validation

```json
{"success":false,"message":"Dữ liệu không hợp lệ","errors":[{"field":"score","message":"Điểm vượt thang điểm cho phép"}]}
```

Các nhóm endpoint, quyền, và chiến lược phiên đăng nhập được nêu tại [architecture.md](architecture.md), mục 6. Mọi endpoint danh sách cần phân trang và allowlist sort/filter; lỗi không được chứa stack trace ở production. Route ghi điểm/chốt kết quả/cấp chứng chỉ bắt buộc xác thực role, ownership liên quan, validate dữ liệu và ghi audit.
