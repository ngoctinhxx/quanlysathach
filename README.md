# Hệ thống quản lý đào tạo và sát hạch

Ứng dụng Node.js dùng Express SSR với Handlebars: máy chủ render HTML, CSS và form nghiệp vụ; không cần React hay frontend server. Giao diện có bố cục quản trị responsive. Cơ sở dữ liệu MongoDB được đặt riêng tên **`quanlysathach`**; Mongoose tạo các collection nghiệp vụ khi có lần ghi đầu tiên.

## Công nghệ

- SSR/API: Node.js, Express, Handlebars, Mongoose, JWT, bcryptjs, Helmet, CORS, giới hạn tốc độ đăng nhập.
- Database: MongoDB Atlas hoặc local MongoDB; kết nối Atlas qua `MONGODB_URI`.

Giao diện hiện tại được render phía server bằng Handlebars; frontend React thử nghiệm cũ đã được xóa.

## Chạy trên máy local

Yêu cầu Node.js LTS và npm. Trong terminal tại thư mục dự án:

```powershell
npm run install:all
Copy-Item server/.env.example server/.env
```

Mở `server/.env`, đặt `MONGODB_URI` thành URI Atlas của bạn (database sẽ luôn là `quanlysathach`), thay `JWT_SECRET` bằng chuỗi bí mật ngẫu nhiên dài tối thiểu 32 ký tự. Không commit file `.env`. `CLIENT_ORIGIN` là allowlist CORS tùy chọn; SSR cùng origin không cần frontend server riêng.

```powershell
npm run seed
npm run dev
```

## Chạy project trên Windows

Cài Node.js LTS, mở PowerShell tại thư mục dự án và chạy:

```powershell
npm.cmd run run:project
```

Lệnh này kiểm tra Node.js/npm, cài dependencies server nếu thiếu, sau đó chạy API và giao diện SSR ở `http://localhost:5000`. Nếu chưa có `server/.env`, script tạo file từ mẫu và dừng để bạn điền `MONGODB_URI` cùng `JWT_SECRET`, rồi chạy lại lệnh. Có thể dừng bằng Ctrl+C. Để nạp dữ liệu demo, chạy `npm.cmd run seed` trong terminal khác.

Swagger UI có tại `http://localhost:5000/api-docs`; OpenAPI JSON tại `http://localhost:5000/api-docs/openapi.json`. Tài khoản, vai trò và kịch bản hoạt động: [docs/KICH_BAN_HOAT_DONG_HE_THONG.docx](docs/KICH_BAN_HOAT_DONG_HE_THONG.docx).

## Deploy trên Vercel

Đặt Root Directory là `server`, rồi thêm `MONGODB_URI`, `JWT_SECRET` và `NODE_ENV=production` trong Project Settings → Environment Variables. App kết nối MongoDB theo request cho môi trường Function; `server/vercel.json` đóng gói các template Handlebars, còn CSS được phục vụ từ `server/public/assets`. Tài khoản seed chỉ dành cho demo/local.

Mở `http://localhost:5000` để dùng SSR. API health check ở `http://localhost:5000/api/v1/health`. Dừng máy chủ bằng Ctrl+C.

## Tài khoản demo local

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Quản trị viên | `admin` | `Demo@12345` |
| Cán bộ đào tạo | `daotao` | `Demo@12345` |
| Giảng viên | `giangvien` | `Demo@12345` |
| Cán bộ sát hạch | `sathach` | `Demo@12345` |
| Học viên | `hocvien` | `Demo@12345` |

Chỉ dùng tài khoản này cho demo local. Đổi mật khẩu trước khi dùng môi trường có dữ liệu thật; lệnh seed không đặt lại mật khẩu các tài khoản đã tồn tại.

## Cơ sở dữ liệu

Database `quanlysathach` dùng các collection: `users`, `students`, `courses`, `classes`, `enrollments`, `class_sessions`, `attendances`, `grades`, `exams`, `exam_registrations`, `exam_results`, `certificates`. MongoDB tạo collection khi có lần ghi đầu tiên. Schema và index ở `server/src/models/index.js`; sơ đồ và giải thích ở [docs/database.md](docs/database.md).

## Cấu trúc Node.js

```text
server/src/
├── app.js                 # Cấu hình Express, Handlebars và mount routes
├── index.js               # Bootstrap và graceful shutdown
├── config/                # Env và MongoDB connection
├── routes/                # Route theo domain
├── controllers/           # HTTP handlers, SSR render hoặc JSON response
├── services/              # Quy tắc nghiệp vụ
├── models/                # Mongoose schemas/indexes
├── middlewares/           # Auth, role, validation, error handling
├── validators/            # Kiểm tra request
├── utils/                 # Async handler, response, AppError
├── views/                 # Handlebars server-rendered templates
└── public/css/            # Stylesheet responsive
```

Luồng xử lý: **Route → Middleware → Controller → Service → Model → MongoDB**. Controller SSR render HTML từ Handlebars; API controller trả JSON theo envelope chung.

Ngưỡng đạt 70/100, sức chứa lớp 20 và điều kiện nghiệp vụ mẫu đều là **Giá trị minh họa — cần xác nhận**, không phải chính sách chính thức của trung tâm. Tham khảo [docs/business-rules.md](docs/business-rules.md).

## Phạm vi và giới hạn hiện tại

SSR hiện có đăng nhập và phân quyền theo năm vai trò; dashboard; báo cáo thống kê; danh sách, tìm kiếm, lọc trạng thái và phân trang; tiếp nhận học viên từng hồ sơ hoặc nhập danh sách CSV/XLSX. Khi tiếp nhận, hệ thống tạo hồ sơ, tài khoản STUDENT và ghi danh chờ duyệt; cán bộ đào tạo duyệt và xếp lớp sau khi rà soát. Tên đăng nhập mặc định là mã học viên; mật khẩu tạm được tạo ngẫu nhiên, hiển thị một lần và cần gửi riêng cho học viên. Hệ thống còn có quản lý khóa/lớp, điểm danh, nhập điểm, danh sách thí sinh, kết quả sát hạch, chứng chỉ, hồ sơ và đổi mật khẩu. Học viên không tự ghi danh hoặc hủy lớp. Dữ liệu nghiệp vụ đã phát sinh được lưu trữ mềm bằng trạng thái thay vì xóa cứng để giữ liên kết lịch sử.

Các điểm cần hoàn thiện trước vận hành thật: transaction/điều kiện ghi đồng thời ở xếp lớp; audit log; quy trình thu hồi chứng chỉ; bảo vệ CSRF cho form; kiểm tra bảo mật và kiểm thử nghiệp vụ. Giá trị đạt/điểm chuyên cần vẫn là minh họa cần xác nhận. Đây là bản phát triển nền tảng, chưa phải hệ thống đã nghiệm thu.

## Bảo mật MongoDB

URI MongoDB từng được gửi trực tiếp trong hội thoại. Hãy thu hồi/đổi mật khẩu người dùng database đó trong Atlas, tạo database user quyền tối thiểu, hạn chế Network Access, rồi chỉ lưu URI mới trong `server/.env`. Không đưa URI vào source, README, log hoặc ảnh chụp.

## Tài liệu

- [Kiến trúc](docs/architecture.md)
- [Kiến trúc Node.js SSR](docs/node-ssr-architecture.md)
- [Cơ sở dữ liệu](docs/database.md)
- [Quy tắc nghiệp vụ](docs/business-rules.md)
- [Ma trận phân quyền](docs/permissions.md)
- [API](docs/api.md)
- [Phạm vi đồ án](docs/internship-scope.md)
- [Tóm tắt rà soát báo cáo](docs/report-review.md)
- [Kế hoạch kiểm thử](docs/test-cases.md)
