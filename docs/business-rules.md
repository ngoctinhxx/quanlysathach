# Quy tắc nghiệp vụ và giả định

Giá trị có hậu tố **minh họa** không phải quy định đã được trung tâm xác nhận.

## Quy trình tiếp nhận tại trung tâm lái xe

- Học viên không tự đăng ký khóa/lớp trên hệ thống. Trung tâm tiếp nhận danh sách và thực hiện ghi danh, xếp lớp.
- Cán bộ đào tạo tiếp nhận từng học viên hoặc nhập CSV/XLSX; thông tin lõi gồm họ tên, số định danh, ngày sinh, quốc tịch, nơi thường trú và khóa/hạng đào tạo.
- Khi tiếp nhận thành công, hệ thống tạo hồ sơ, tài khoản STUDENT và hồ sơ ghi danh PENDING cùng lúc; tên đăng nhập mặc định là mã học viên, mật khẩu tạm ngẫu nhiên được hiển thị một lần để trung tâm gửi riêng.
- Cán bộ đào tạo rà soát/duyệt hồ sơ, rồi xếp vào lớp đang mở cùng khóa và còn sức chứa. Có tài khoản không đồng nghĩa đã được duyệt hoặc đã xếp lớp.
- Tài khoản học viên chỉ phục vụ đăng nhập xem lớp, tiến độ, lịch sử học, sát hạch và chứng chỉ của chính mình.

| Quy tắc | Thiết kế xử lý | Cần xác nhận |
|---|---|---|
| Tiếp nhận và ghi danh | ADMIN/TRAINING_STAFF tạo hồ sơ, tài khoản và ghi danh PENDING; nhập hàng loạt báo kết quả theo từng dòng; chặn trùng số định danh | Mẫu mã học viên chính thức; phạm vi trường dữ liệu theo hồ sơ nội bộ |
| Ghi danh khóa học | ADMIN/TRAINING_STAFF rà soát hồ sơ; trạng thái PENDING → APPROVED/REJECTED → ENROLLED khi xếp lớp | Ghi danh lại sau khi bị từ chối; khóa có điều kiện đầu vào nào |
| Duyệt và xếp lớp | Chỉ xếp APPROVED; class.courseId phải trùng; class OPEN; capacity còn; tránh trùng lịch học viên | Có thể duyệt nhưng chưa xếp lớp bao lâu; ưu tiên lớp thế nào |
| Tranh chấp chỗ | Transaction kiểm tra capacity và ghi assignment; unique/conditional write là lớp bảo vệ cuối | Cách xử lý khi Atlas hoặc transaction tạm lỗi |
| Điểm danh | Một bản ghi mỗi enrollment + classSession; PRESENT/ABSENT/EXCUSED | Có trạng thái đi muộn; sửa điểm danh trong thời hạn nào |
| Điểm quá trình | Grade type/maxScore/weight cấu hình; score từ 0 đến maxScore; lưu người sửa/thời gian | Loại điểm, trọng số, làm tròn, cách tính hoàn thành |
| Hoàn thành khóa | Tính theo các yêu cầu của course (điểm, attendance, trạng thái); kết quả hiển thị và có thể tính lại khi dữ liệu đổi | Ngưỡng điểm danh/điểm. Minh họa: attendance 80%, tổng điểm 50/100 |
| Điều kiện dự sát hạch | Eligibility evaluator trả `eligible`, danh sách điều kiện đạt/thiếu; lưu snapshot khi đăng ký | Cần hoàn thành khóa nào, tỷ lệ tham dự/điểm tối thiểu, giấy tờ cần có |
| Kết quả thi | Điểm hợp lệ 0..maxScore; server tính passed từ passScore; examiner rà soát và chốt | Minh họa: maxScore 100, passScore 70; quy tắc thi lại/làm tròn |
| Chứng chỉ | Chỉ cấp sau khi kết quả passed và confirmed; mỗi examResult tối đa một certificate; certificateNumber unique | Format số, ngày hiệu lực, thu hồi/đính chính |
| Xóa dữ liệu | Soft-delete/disable; dữ liệu có quan hệ được bảo toàn và audit | Thời hạn lưu dữ liệu và yêu cầu xóa theo quy định |

## Trạng thái đề xuất

- User: `ACTIVE`, `LOCKED`.
- Course: `DRAFT`, `OPEN`, `CLOSED`, `ARCHIVED`.
- Class: `PLANNED`, `OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`.
- Enrollment: `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`, `ENROLLED`, `COMPLETED`.
- Exam: `DRAFT`, `OPEN`, `IN_PROGRESS`, `REVIEW`, `CONFIRMED`, `CANCELLED`.
- Exam registration: `ELIGIBLE`, `INELIGIBLE`, `REGISTERED`, `WITHDRAWN`, `ATTENDED`, `ABSENT`.
- Certificate: `ACTIVE`, `REVOKED`, `REPLACED`.

Mọi chuyển trạng thái được kiểm soát ở service; request không thể gửi trực tiếp trạng thái tùy ý. Chuyển trạng thái sau khi chốt cần quyền riêng và audit record.
