# API contract

Base URL local: `http://localhost:5000/api/v1`; backend kết nối MongoDB database `quanlysathach`.

Học viên không tự ghi danh. Trung tâm tiếp nhận bằng `POST /students` với họ tên, số định danh, ngày sinh, nơi thường trú và `courseId`; `studentCode` có thể bỏ trống để hệ thống tự tạo. Thành công sẽ tạo hồ sơ, tài khoản STUDENT và ghi danh PENDING; phản hồi chứa tên đăng nhập cùng mật khẩu tạm chỉ trả một lần. Sau đó cán bộ duyệt và xếp lớp. `POST /enrollments` vẫn dùng để ghi danh hồ sơ học viên đã có vào khóa khác. `GET /enrollments/my` chỉ cho học viên xem hồ sơ của mình. Swagger UI chạy tại `/api-docs`.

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
