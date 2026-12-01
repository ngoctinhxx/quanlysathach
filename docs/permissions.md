# Ma trận phân quyền

Ký hiệu: **CRUD** = tạo/đọc/sửa; **R** = đọc; **—** = không được phép. Backend áp dụng role check và kiểm tra ownership/assignment cho từng request.

| Tài nguyên / hành động | ADMIN | TRAINING_STAFF | TEACHER | EXAMINER | STUDENT |
|---|---|---|---|---|---|
| User/tài khoản | CRUD + khóa/gán role | Tạo tài khoản STUDENT khi tiếp nhận; không gán role khác | R chính mình | R chính mình | R chính mình |
| Học viên | R | CRUD / ngừng hoạt động | R học viên lớp phụ trách | R thí sinh liên quan | R chính mình |
| Khóa học | R | CRUD / lưu trữ | R khóa lớp phụ trách | R khóa liên quan kỳ thi | R khóa mở và khóa đã đăng ký |
| Lớp, buổi học | R | CRUD, gán giảng viên | R lớp được giao | R thông tin cần xét điều kiện | R lớp của mình |
| Ghi danh vào khóa / xếp lớp | R | Tạo hồ sơ, duyệt/từ chối/xếp lớp | R roster lớp mình | R điều kiện thí sinh liên quan | Chỉ xem lớp/khóa đã được trung tâm ghi danh |
| Điểm danh | R | R | CRUD lớp được giao | R nếu cần xác minh điều kiện | R bản thân |
| Điểm quá trình | R, nhập theo quyền quản lý | CRUD | CRUD lớp được giao | R để xét điều kiện | R bản thân |
| Kỳ sát hạch | R | R | — | CRUD kỳ thuộc phạm vi | R kỳ có đăng ký |
| Đăng ký sát hạch | R | R | — | Tạo roster, duyệt điều kiện | R chính mình |
| Kết quả sát hạch | R | R | — | Nhập, rà soát, chốt | R chính mình sau khi công bố |
| Chứng chỉ | R, thu hồi | R báo cáo | — | Cấp, tra cứu, thu hồi | R chính mình |
| Báo cáo | R dashboard được cấp | R/đầy đủ nghiệp vụ | Chỉ dữ liệu lớp mình | Chỉ dữ liệu kỳ mình phụ trách | — |
| Vai trò/quyền cấu hình | Gán role; quyền chỉ từ danh mục cho phép | — | — | — | — |

## Quy tắc áp dụng

- Quyền ADMIN không tự động cho phép sửa điểm hoặc cấp chứng chỉ; các hành động nghiệp vụ vẫn thuộc quyền chuyên môn EXAMINER/TEACHER trừ khi chính sách trung tâm cấu hình khác.
- ADMIN và TRAINING_STAFF được hỗ trợ nhập điểm quá trình trong SSR; giảng viên chỉ thao tác với lớp được phân công.
- TRAINING_STAFF lập hồ sơ học viên từng người hoặc nhập CSV/XLSX; hệ thống tạo tài khoản STUDENT và ghi danh chờ duyệt khi tiếp nhận. Cán bộ rà soát, duyệt và xếp lớp. Học viên không có quyền tự ghi danh hoặc tự hủy ghi danh.
- TEACHER phải qua kiểm tra `class.teacherUserId === req.user.id`; enrollment phải thuộc lớp đó.
- STUDENT truy vấn qua hồ sơ `students.userId === req.user.id`, không tin `studentId` gửi từ client.
- EXAMINER chỉ thao tác exam, roster, result, certificate; không được tự sửa kết quả đã chốt nếu không có quy trình mở lại có audit.
- API không được bảo vệ chỉ bằng ẩn menu hoặc route guard phía client.
