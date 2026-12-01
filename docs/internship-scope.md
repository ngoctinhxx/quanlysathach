# Phạm vi đồ án phù hợp một kỳ thực tập tốt nghiệp

## Kết luận rà soát

Thiết kế ban đầu đúng hướng nghiệp vụ nhưng nếu làm toàn bộ ở mức sản phẩm vận hành sẽ quá rộng cho một sinh viên: 5 vai trò, 15 nhóm FR, hơn 12 collections, giao diện riêng cho từng role, transaction, audit, refresh-token/CSRF, báo cáo nhiều bộ lọc và kiểm thử E2E. Đồ án nên chứng minh một luồng xuyên suốt có phân quyền, dữ liệu thật trên MongoDB Atlas và một số kiểm thử trọng yếu; không cần xây nền tảng phân tán hay bộ quản trị quyền tùy biến.

## Mục tiêu đồ án

Xây dựng ứng dụng web monolith MERN cho một trung tâm, trình diễn được:

**Tạo khóa/lớp → học viên đăng ký → staff duyệt/xếp lớp → teacher điểm danh/nhập điểm → examiner lập kỳ thi/nhập kết quả → cấp chứng chỉ khi đạt → xem báo cáo tổng quan.**

Phạm vi có 5 role vì đó là yêu cầu nghiệp vụ, nhưng mỗi role chỉ có các trang thiết yếu bên dưới. Backend là nguồn quyết định quyền; không triển khai ma trận permission động theo từng quyền nhỏ.

## Phân loại phạm vi

### Bắt buộc để bảo vệ đồ án

1. Đăng nhập, đăng xuất, hồ sơ cơ bản; 5 role seed sẵn; Admin khóa user và gán role.
2. Training staff CRUD học viên, khóa học, lớp; duyệt/từ chối đăng ký và xếp lớp.
3. Student xem khóa mở, đăng ký và xem trạng thái/lớp/kết quả của mình.
4. Teacher xem lớp được giao, tạo buổi học, ghi điểm danh và điểm quá trình.
5. Examiner tạo kỳ thi, thêm thí sinh đủ điều kiện, nhập điểm, hệ thống tính đạt/trượt và cấp chứng chỉ duy nhất.
6. Dashboard một trang với các KPI tổng hợp và một biểu đồ đơn giản; dữ liệu lấy từ MongoDB.
7. Seed demo nhất quán, hướng dẫn Atlas, tài liệu kiến trúc/API/quy tắc, test cho auth/RBAC/đăng ký/sức chứa/điểm/chứng chỉ.

### Thu gọn để làm được

- RBAC cố định trong code với 5 role; collection `roles` có thể bỏ. Trường `role` enum trong `users` đủ cho đồ án. Không làm permission editor.
- Dùng JWT bearer access token ngắn hạn. Logout phía client xóa token; nêu giới hạn: token đã phát hành còn hiệu lực đến khi hết hạn. Không xây refresh token/session store/CSRF trong phiên bản đồ án.
- `audit_logs` để giai đoạn sau; lưu `createdBy`, `updatedBy`, timestamp và lịch sử tối thiểu trên các bản ghi điểm/kết quả. Nếu còn thời gian mới thêm audit collection.
- Hạn chế báo cáo ở overview và 2 bộ lọc đơn giản; không xây công cụ báo cáo tùy ý/export.
- Không cần phân công nhiều examiner hoặc quy trình duyệt kết quả nhiều cấp; examiner có thể quản lý kỳ thi trong demo.
- Không cần xử lý lịch học viên trùng phức tạp ngoài kiểm tra lớp cùng course/capacity. Nếu lịch chi tiết có trong báo cáo, kiểm tra overlap là phần mở rộng.
- Không cần multi-tenant, email/SMS, thanh toán, QR, thi online, e-learning, AI hay deploy tự động.

### Mở rộng nếu còn thời gian

- Audit log riêng, refresh-token rotation, lịch học chống trùng toàn hệ thống, export Excel/PDF, dashboard lọc sâu, deploy public, UI test rộng.

## MongoDB phù hợp quy mô

Dùng Atlas online như yêu cầu. Cấu hình `MONGODB_URI` trong env, không đưa credential vào repo. Chọn Atlas cluster phù hợp ngân sách và đảm bảo cluster hỗ trợ transactions trước khi dùng transaction.

Collections đề xuất cho phạm vi thực tập (13 collections gồm 12 nhóm cốt lõi + buổi học):

1. `users` (chứa role enum; bỏ `roles` để đơn giản)
2. `students`
3. `courses`
4. `classes`
5. `enrollments`
6. `class_sessions`
7. `attendances`
8. `grades`
9. `exams`
10. `exam_registrations`
11. `exam_results`
12. `certificates`

`audit_logs` là tùy chọn. `class_sessions` nên giữ vì điểm danh phải trỏ đến buổi cụ thể. Dùng ObjectId references và unique indexes. Với xếp lớp/cấp chứng chỉ, ưu tiên transaction nếu Atlas cluster hỗ trợ; unique index và kiểm tra trạng thái trong service là điều kiện bắt buộc dù có transaction.

## Giao diện tối thiểu theo vai trò

| Vai trò | Các màn hình đồ án |
|---|---|
| ADMIN | Đăng nhập, danh sách/tạo user, khóa tài khoản, dashboard |
| TRAINING_STAFF | Dashboard, học viên, khóa học, lớp, danh sách chờ duyệt và xếp lớp |
| TEACHER | Lớp của tôi, chi tiết lớp, điểm danh, nhập điểm |
| EXAMINER | Danh sách kỳ thi, roster, nhập/xem kết quả, cấp chứng chỉ |
| STUDENT | Lớp/lịch đã được trung tâm xếp, điểm, kết quả/chứng chỉ; không tự ghi danh |

Hồ sơ/đổi mật khẩu có thể làm chung nếu đủ thời gian. Không cần tạo dashboard riêng biệt cho cả năm vai trò.

## Lịch thực hiện mẫu 12 tuần

| Tuần | Kết quả có thể trình bày |
|---|---|
| 1 | Chốt quy tắc, use case, sơ đồ collection và permission matrix |
| 2 | Repo server, Atlas kết nối, env, health check |
| 3 | User, đăng nhập, middleware role, seed 5 tài khoản |
| 4 | CRUD học viên/khóa học/lớp |
| 5 | Trung tâm lập hồ sơ và tài khoản học viên; ghi danh hồ sơ |
| 6 | Staff duyệt, xếp lớp theo sức chứa; trang lớp của student |
| 7 | Buổi học và điểm danh của teacher |
| 8 | Nhập điểm quá trình, trạng thái hoàn thành đơn giản |
| 9 | Tạo kỳ thi và kiểm tra điều kiện dự thi |
| 10 | Nhập/xét điểm, cấp chứng chỉ |
| 11 | Dashboard, hoàn thiện responsive, seed demo |
| 12 | Kiểm thử trọng yếu, sửa lỗi, README, ảnh minh chứng và chuẩn bị bảo vệ |

Nếu kỳ thực tập ngắn hơn, giữ tuần 1–10 và giản lược dashboard/polish; không cắt kiểm tra phân quyền và tính nhất quán.

## Tiêu chí nghiệm thu vừa sức

- Có thể chạy server SSR theo README và kết nối được MongoDB Atlas.
- Một demo từ đăng ký đến chứng chỉ hoạt động với dữ liệu seed.
- 5 role có quyền khác nhau ở API; student chỉ truy cập dữ liệu của chính mình; teacher chỉ thao tác lớp được giao.
- Các lỗi quan trọng bị chặn: đăng ký trùng, xếp lớp quá sức chứa, điểm ngoài thang, thí sinh không đủ điều kiện, cấp chứng chỉ cho người trượt/cấp trùng.
- Có tối thiểu test API cho auth/RBAC và các bất biến trên; ghi chính xác lệnh và kết quả thực chạy.
- Báo cáo tách rõ thiết kế, phần đã làm, phần chưa làm, kết quả test và giả định nghiệp vụ.

## Các điểm cần xác nhận với đơn vị thực tập

Chỉ cần xác nhận các quy định ảnh hưởng kết quả: điều kiện đăng ký, điều kiện dự sát hạch, thang/ngưỡng điểm, quy tắc thi lại và cách đặt số chứng chỉ. Nếu chưa nhận được câu trả lời, dùng cấu hình demo có nhãn **Giá trị minh họa — cần xác nhận**.
