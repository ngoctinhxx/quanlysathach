# Rà soát báo cáo so với repository

## Kết luận

Thiết kế nghiệp vụ trong báo cáo phù hợp với mục tiêu hệ thống quản lý đào tạo và sát hạch. Tuy nhiên, nội dung ban đầu mô tả phương án MERN/React và mô hình 12 bảng quan hệ như thể đó là kiến trúc chạy thực tế. Repository hiện chạy Node.js + Express theo kiểu monolith, render giao diện bằng Handlebars SSR, cung cấp API JSON và lưu dữ liệu MongoDB qua Mongoose. Frontend React/Vite thử nghiệm cũ đã được xóa vì không nằm trong luồng chạy chính.

Báo cáo thực tập là tài liệu riêng, không thuộc bộ source cần thiết để deploy. Mô hình quan hệ ở Chương 2 được ghi rõ là tài liệu phân tích ban đầu; phần triển khai đã được đối chiếu theo schema thực tế trong `server/src/models/index.js`.

## Đối chiếu thiết kế với mã nguồn

- Năm vai trò ADMIN, TRAINING_STAFF, TEACHER, EXAMINER, STUDENT có trong mã nguồn; phân quyền được cố định bằng enum và route/service checks, không có collection `roles` hay permission editor.
- MongoDB triển khai 12 collections: `users`, `students`, `courses`, `classes`, `enrollments`, `class_sessions`, `attendances`, `grades`, `exams`, `exam_registrations`, `exam_results`, `certificates`. `class_sessions` là phần bổ sung so với mô hình quan hệ nguồn để điểm danh theo buổi.
- `classes.teacherUserId` tham chiếu tài khoản giảng viên trong `users`; `exam_results.examRegistrationId` tham chiếu đăng ký kỳ thi. Đây là cách đặt tên/cấu trúc thực tế trong schema.
- Giao diện SSR dùng JWT cookie HttpOnly/SameSite=Lax; API dùng bearer token. Các trang và nghiệp vụ được tổ chức theo routes, middleware, controllers, services, Mongoose models và Handlebars views.
- Mã nguồn có các luồng quản lý hồ sơ/khóa/lớp, duyệt và xếp lớp, điểm danh/điểm, kỳ sát hạch, kết quả/xác nhận, chứng chỉ, hồ sơ và báo cáo. Đây là trạng thái có mã nguồn, không tự động đồng nghĩa đã nghiệm thu.

## Quy trình trung tâm lái xe đã chốt

Học viên không tự đăng ký khóa hoặc lớp. Cán bộ đào tạo tiếp nhận danh sách, tạo hồ sơ học viên, ghi nhận vào khóa, duyệt và xếp lớp; sau khi xếp lớp trung tâm mới cấp tài khoản STUDENT để xem thông tin cá nhân. Bộ chức năng hiện có phù hợp ở mức nền tảng quản lý đào tạo và sát hạch. Để phản ánh đầy đủ đặc thù trung tâm lái xe, cần bổ sung sau các hạng giấy phép/khóa tương ứng, hồ sơ pháp lý và sức khỏe, lịch thực hành, xe tập lái, số giờ/bài tập thực hành, tiến độ đủ điều kiện dự sát hạch, học phí và công nợ. Các mục này chưa được thể hiện đầy đủ trong mã nguồn hiện tại.

## Các điểm thiết kế còn cần thận trọng

- Các quy tắc như ngưỡng 70/100, sức chứa 20 và chuyên cần 80% là giá trị minh họa, cần trung tâm xác nhận.
- Một số thiết kế trong báo cáo dùng bảng/khóa ngoại SQL; MongoDB không áp dụng foreign key tự động. Mongoose references là ObjectId và quy tắc nghiệp vụ phải được kiểm tra tại service.
- Repository chưa triển khai transaction cho thao tác nhiều document, audit log chuyên dụng, CSRF protection cho form hoặc nhập danh sách học viên từ CSV.
- `package.json` chưa có script test tự động. Bảng kiểm thử trong báo cáo vì vậy được ghi là kế hoạch, không phải kết quả nghiệm thu.

## Bằng chứng kiểm tra trong lần rà soát

Health endpoint local trả HTTP 200 và báo MongoDB đã kết nối tới database `quanlysathach`. Gửi thông tin đăng nhập sai trả HTTP 401 và render thông báo trên form. Đây chỉ là hai smoke check, không phải kiểm thử toàn bộ chức năng.

## Nội dung người thực hiện cần bổ sung

Thông tin trường/khoa, sinh viên, đơn vị và thời gian thực tập, giảng viên hướng dẫn, quy định nghiệp vụ được trung tâm xác nhận, ảnh giao diện/MongoDB và kết quả kiểm thử đầy đủ. Cần cập nhật mục lục và số trang trong Word sau khi hoàn thiện.
