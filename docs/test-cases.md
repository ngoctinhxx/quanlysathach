# Kế hoạch kiểm thử và nghiệm thu

Cột Actual/Status được để trống cho đến khi kiểm thử thực tế. Không suy diễn kết quả.

| ID | Tiền điều kiện | Bước / dữ liệu | Kết quả mong đợi | Actual | Status |
|---|---|---|---|---|---|
| TC-01 | User active | Đăng nhập bằng thông tin hợp lệ | 200; token/session hợp lệ; hash không lộ |  |  |
| TC-02 | — | Login sai mật khẩu nhiều lần | 401; rate limit hoạt động |  |  |
| TC-03 | Student token | Gọi API quản lý user | 403 |  |  |
| TC-04 | Hai user, hai role | Đổi role bằng payload student | Bị từ chối; role không đổi |  |  |
| TC-05 | Student token | Gọi POST `/api/v1/enrollments` hoặc POST `/web/enrollments` | Bị từ chối; chỉ ADMIN/TRAINING_STAFF được ghi danh |  |  |
| TC-05a | TRAINING_STAFF/ADMIN token | Ghi danh lại học viên vào khóa có hồ sơ đang hoạt động | 409; không tạo bản ghi trùng |  |  |
| TC-05b | Học viên chưa được xếp lớp | STAFF gọi POST `/students/{id}/account` | 409; tài khoản chưa được tạo |  |  |
| TC-05c | Học viên mới có đủ thông tin định danh và chọn khóa OPEN | STAFF tiếp nhận hồ sơ đơn/lô | Tạo hồ sơ, tài khoản STUDENT và ghi danh PENDING; hiện thông tin đăng nhập tạm một lần |  |  |
| TC-06 | Class đủ capacity | Hai yêu cầu xếp đồng thời vào chỗ cuối | Chỉ một thành công; capacity không vượt |  |  |
| TC-07 | Teacher không được phân công | Ghi attendance/grade class khác | 403; dữ liệu không đổi |  |  |
| TC-08 | Enrollment hợp lệ | Điểm âm hoặc vượt maxScore | 422; không lưu |  |  |
| TC-09 | Student chưa đủ điều kiện | Thêm vào exam roster | Bị từ chối, trả lý do; không có roster hợp lệ |  |  |
| TC-10 | Exam result chưa đạt | Cấp certificate | Bị chặn |  |  |
| TC-11 | Certificate đã cấp | Cấp lần hai cùng result | Unique/business conflict; chỉ một certificate |  |  |
| TC-12 | DB có dữ liệu liên quan | So sánh report với dữ liệu nguồn | Tổng số và bộ lọc khớp |  |  |
| TC-13 | Demo dữ liệu đầy đủ | Đăng ký → duyệt/xếp lớp → điểm danh/điểm → thi → cấp chứng chỉ | Luồng end-to-end hoàn thành, phân quyền đúng |  |  |
| TC-14 | Token hết hạn | Gọi endpoint cần auth | 401 và hướng xử lý phiên rõ ràng |  |  |

Nghiệm thu cần ghi môi trường, commit/version, dữ liệu test, lệnh chạy và kết quả thực tế. Không dùng dữ liệu cá nhân thật trong ảnh/log trình diễn nếu chưa được phép.
