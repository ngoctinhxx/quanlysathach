# Kiến trúc Node.js SSR

## Mục tiêu

Ứng dụng chạy bằng một tiến trình Node.js/Express. Express nhận request, middleware xác thực/phân quyền, controller điều phối use case, service xử lý nghiệp vụ, Mongoose model truy cập MongoDB `quanlysathach`; Handlebars render HTML phía server. Giao diện dùng CSS tĩnh do Express phục vụ, không cần React hoặc Vite.

## Sơ đồ request

```mermaid
flowchart LR
  B[Trình duyệt] --> R[Express Router]
  R --> M[Middleware: auth, role, validation]
  M --> C[Controller: HTTP in/out]
  C --> S[Service: nghiệp vụ]
  S --> D[Mongoose Models]
  D --> DB[(MongoDB quanlysathach)]
  C -->|SSR page| V[Handlebars Views]
  V --> B
  C -->|API JSON| B
```

## Cấu trúc backend

```text
server/src/
├── app.js                    # Express middleware, view engine, route mount
├── server.js                 # Tạo HTTP server
├── index.js                  # Bootstrap, kết nối DB, shutdown
├── config/
│   ├── env.js                # Kiểm tra và chuẩn hóa biến môi trường
│   └── database.js           # Kết nối/ngắt MongoDB
├── models/index.js           # Schema, index và collection Mongoose
├── routes/                   # Khai báo endpoint và middleware theo domain
├── controllers/              # Chuyển HTTP request sang lời gọi service
├── services/                 # Auth, resource, enrollment, teaching, exam, report
├── middlewares/              # Authentication, authorization, validation, errors
├── validators/               # Kiểm tra payload đầu vào
├── utils/                    # asyncHandler, response envelope, AppError
├── views/                    # Handlebars SSR templates và partials
└── public/css/               # Stylesheet responsive
```

## Ranh giới trách nhiệm

- **Routes** khai báo method/path và chuỗi middleware/controller; không truy vấn MongoDB.
- **Middleware** kiểm tra JWT, role, rate limit và validation trước khi vào controller.
- **Controller** đọc params/body, gọi service, rồi trả JSON envelope hoặc render Handlebars.
- **Service** giữ quy tắc nghiệp vụ và truy vấn nhiều model. Lớp này không phụ thuộc Express `req/res`.
- **Model** khai báo shape, validation cơ bản, reference và unique/composite index.
- **Views** nhận dữ liệu đã chuẩn bị từ controller; Handlebars escape giá trị `{{value}}` theo mặc định.
- **Config/utils** tập trung thiết lập môi trường, kết nối DB, lỗi và response thống nhất.

## Web SSR và API

- SSR: `GET /`, `POST /web/login`, `POST /web/logout`, `GET /web/dashboard`, `GET /web/reports`, `GET /web/:resource`, `GET/POST /web/:resource/:id/edit`.
- Phiên SSR dùng JWT trong cookie `HttpOnly`, `SameSite=Lax`; logout xóa cookie.
- API JSON giữ prefix `/api/v1`; dùng bearer token như hợp đồng hiện tại.
- Dashboard SSR lấy số liệu tổng hợp từ service/report, không dựng KPI giả.
- Giao diện dùng HTML semantic và stylesheet tĩnh; các form POST render lại trang từ server, không phụ thuộc JavaScript phía trình duyệt.

## Khởi động

`src/index.js` kết nối MongoDB trước khi mở cổng HTTP. Khi nhận SIGINT/SIGTERM, server đóng HTTP listener rồi ngắt kết nối Mongoose. Database được đặt rõ bằng `dbName: 'quanlysathach'`, không phụ thuộc database mặc định trong URI.
