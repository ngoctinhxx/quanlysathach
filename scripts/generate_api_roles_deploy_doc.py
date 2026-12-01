from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

OUT = 'docs/API_PHAN_QUYEN_VA_DEPLOY.docx'
doc = Document()
sec = doc.sections[0]
sec.top_margin = Inches(.6)
sec.bottom_margin = Inches(.6)
sec.left_margin = Inches(.65)
sec.right_margin = Inches(.65)
for name, size, color in [('Normal', 9, '263746'), ('Title', 24, '123047'), ('Heading 1', 15, '123047'), ('Heading 2', 11, '087E8B')]:
    s = doc.styles[name]
    s.font.name = 'Arial'
    s.font.size = Pt(size)
    if name != 'Normal':
        s.font.bold = True
        s.font.color.rgb = RGBColor.from_string(color)
header = sec.header.paragraphs[0]
header.text = 'TRUNG TÂM ĐÀO TẠO LÁI XE  |  API, PHÂN QUYỀN VÀ TRIỂN KHAI'
header.style = doc.styles['Caption']
footer = sec.footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
footer.add_run('Tài liệu theo mã nguồn hiện tại  •  API v1  •  Bản 1.0')

def para(text='', style=None):
    p = doc.add_paragraph(style=style)
    p.add_run(text)
    return p

def bullet(text):
    para(text, 'List Bullet')

def table(headers, rows, widths=None):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = 'Light Shading Accent 1'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, text in enumerate(headers):
        c = t.rows[0].cells[i]
        c.text = text
        c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        sh = OxmlElement('w:shd')
        sh.set(qn('w:fill'), '123047')
        c._tc.get_or_add_tcPr().append(sh)
        for r in c.paragraphs[0].runs:
            r.bold = True
            r.font.color.rgb = RGBColor(255, 255, 255)
    for row in rows:
        cells = t.add_row().cells
        for i, text in enumerate(row):
            cells[i].text = str(text)
            cells[i].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            for p in cells[i].paragraphs:
                p.paragraph_format.space_after = Pt(1)
                p.paragraph_format.space_before = Pt(1)
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Inches(w)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)

p = doc.add_paragraph(style='Title')
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.add_run('API • TÀI KHOẢN • PHÂN QUYỀN\nVÀ HƯỚNG DẪN ĐƯA LÊN GITHUB')
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.add_run('Hệ thống quản lý trung tâm đào tạo lái xe').italic = True
para('Tài liệu mô tả các API JSON và màn hình SSR trong source hiện tại. Quy trình ghi danh do trung tâm thực hiện: lập hồ sơ → ghi danh khóa → duyệt/xếp lớp → tạo tài khoản học viên.')

doc.add_heading('1. Tài khoản demo và quyền', level=1)
para('Chạy `npm run seed` ở môi trường local để tạo dữ liệu demo. Các tài khoản chỉ được tạo khi username chưa có; seed không thay mật khẩu của tài khoản đã tồn tại.')
table(['Username', 'Password local demo', 'Role', 'Quyền chính'], [
    ('admin', 'Demo@12345', 'ADMIN', 'Quản trị tài khoản/vai trò/trạng thái; quản lý dữ liệu; xem dashboard và báo cáo được cấp.'),
    ('daotao', 'Demo@12345', 'TRAINING_STAFF', 'Lập hồ sơ học viên; ghi danh, duyệt, xếp lớp; tạo tài khoản STUDENT sau khi xếp lớp; quản lý khóa/lớp, báo cáo.'),
    ('giangvien', 'Demo@12345', 'TEACHER', 'Xem lớp được giao; quản lý buổi học, điểm danh và điểm theo quyền được cấp.'),
    ('sathach', 'Demo@12345', 'EXAMINER', 'Quản lý nghiệp vụ sát hạch, roster, kết quả/xác nhận và chứng chỉ.'),
    ('hocvien', 'Demo@12345', 'STUDENT', 'Chỉ xem lớp trung tâm đã xếp và dữ liệu học tập, sát hạch, chứng chỉ của chính mình.'),
], [1.0, 1.1, 1.35, 3.55])
para('Không dùng mật khẩu demo hoặc tài khoản mẫu trên production. Tài khoản học viên thật do trung tâm cấp sau khi xếp lớp; học viên không tự ghi danh hoặc hủy lớp.')
table(['Nhóm thao tác', 'ADMIN', 'TRAINING_STAFF', 'TEACHER', 'EXAMINER', 'STUDENT'], [
    ('Hồ sơ học viên', 'Quản lý', 'Tạo/sửa/quản lý', 'Đọc học viên lớp mình', 'Đọc thí sinh liên quan', 'Chỉ hồ sơ mình'),
    ('Ghi danh / xếp lớp', 'Quản lý', 'Tạo, duyệt, xếp lớp', 'Roster lớp mình', 'Đọc điều kiện liên quan', 'Chỉ xem của mình'),
    ('Điểm danh / điểm', 'Theo quyền route', 'Nghiệp vụ SSR', 'Lớp được giao', 'Đọc điều kiện thi', 'Chỉ xem của mình'),
    ('Sát hạch / chứng chỉ', 'Đọc/quản lý dữ liệu', 'Đọc/báo cáo', 'Không', 'Thao tác nghiệp vụ', 'Chỉ xem của mình'),
    ('Gán vai trò / khóa user', 'Có', 'Không', 'Không', 'Không', 'Không'),
], [1.45, .7, 1.3, 1.05, 1.05, 1.0])
para('API dùng Bearer JWT. Giao diện web dùng cookie HttpOnly. Backend kiểm tra role và quyền sở hữu; ẩn nút trên giao diện không thay thế kiểm tra quyền phía server.')

doc.add_heading('2. API JSON', level=1)
para('Base URL local: `http://localhost:5000/api/v1`. Hầu hết API cần header `Authorization: Bearer <JWT>`. Các endpoint danh sách hỗ trợ `page`, `limit`, `search`, `status` tùy resource.')
table(['Method / path', 'Quyền', 'Mô tả'], [
    ('GET /health', 'Công khai', 'Kiểm tra server và trạng thái MongoDB.'),
    ('POST /auth/login', 'Công khai', 'Đăng nhập và nhận JWT.'),
    ('GET /auth/me', 'Đã đăng nhập', 'Thông tin tài khoản hiện tại.'),
    ('POST /auth/logout', 'Đã đăng nhập', 'Thông báo đăng xuất; client xóa token.'),
    ('PATCH /auth/change-password', 'Đã đăng nhập', 'Đổi mật khẩu.'),
    ('GET /{resource}', 'Tùy resource/role', 'Danh sách users, students, courses, classes, enrollments, exams, certificates.'),
    ('POST /students', 'ADMIN, TRAINING_STAFF', 'Tạo hồ sơ học viên; chưa tạo tài khoản.'),
    ('POST /enrollments', 'ADMIN, TRAINING_STAFF', 'Trung tâm ghi nhận học viên vào khóa; body gồm studentId, courseId.'),
    ('PATCH /enrollments/{id}/approve', 'ADMIN, TRAINING_STAFF', 'Duyệt hồ sơ ghi danh.'),
    ('PATCH /enrollments/{id}/reject', 'ADMIN, TRAINING_STAFF', 'Từ chối hồ sơ ghi danh.'),
    ('PATCH /enrollments/{id}/assign-class', 'ADMIN, TRAINING_STAFF', 'Xếp hồ sơ đã duyệt vào lớp cùng khóa còn chỗ.'),
    ('POST /students/{id}/account', 'ADMIN, TRAINING_STAFF', 'Sau khi xếp lớp, tạo username/mật khẩu và liên kết tài khoản STUDENT.'),
    ('GET /enrollments/my', 'STUDENT', 'Chỉ xem các khóa/lớp trung tâm đã ghi danh.'),
    ('GET /classes/{id}/students', 'ADMIN, TRAINING_STAFF, TEACHER', 'Danh sách học viên trong lớp.'),
    ('POST /classes/{id}/sessions', 'ADMIN, TRAINING_STAFF, TEACHER', 'Tạo buổi học.'),
    ('POST /classes/{id}/attendance', 'ADMIN, TRAINING_STAFF, TEACHER', 'Ghi nhận điểm danh.'),
    ('POST /classes/{id}/grades', 'TEACHER', 'Nhập điểm quá trình.'),
    ('GET /exams/{id}/registrations', 'ADMIN, TRAINING_STAFF, EXAMINER', 'Xem danh sách thí sinh.'),
    ('POST /exams/{id}/registrations', 'EXAMINER', 'Thêm học viên đủ điều kiện vào kỳ sát hạch.'),
    ('POST /exams/{id}/results', 'EXAMINER', 'Nhập kết quả.'),
    ('PATCH /exam-results/{id}/confirm', 'EXAMINER', 'Xác nhận kết quả.'),
    ('POST /certificates', 'EXAMINER', 'Cấp chứng chỉ theo điều kiện nghiệp vụ.'),
    ('GET /reports/overview', 'ADMIN, TRAINING_STAFF', 'Dashboard báo cáo.'),
    ('GET /reports/{resource}', 'ADMIN, TRAINING_STAFF, EXAMINER', 'Báo cáo theo resource.'),
], [2.35, 1.55, 3.05])
para('API quản lý resource tổng quát: `GET/POST /{resource}` và `PATCH /{resource}/{id}`; quyền cụ thể thay đổi theo resource. Chi tiết schema/request và nút thử API có tại Swagger UI: `http://localhost:5000/api-docs`.')

doc.add_heading('3. Màn hình web SSR', level=1)
table(['Path', 'Chức năng'], [
    ('GET /', 'Trang đăng nhập.'),
    ('GET /web/dashboard', 'Dashboard hoặc chuyển hướng theo role.'),
    ('GET /web/students, /web/courses, /web/classes', 'Tra cứu/quản lý hồ sơ, khóa, lớp theo role.'),
    ('GET /web/enrollments', 'Trung tâm ghi danh, duyệt/từ chối và xếp lớp.'),
    ('GET/POST /web/students/{id}/account', 'Cấp tài khoản sau khi học viên đã xếp lớp.'),
    ('GET /web/classes/{id}', 'Chi tiết lớp, buổi học, điểm danh/điểm theo role.'),
    ('GET /web/exams/{id}', 'Roster, kết quả và chứng chỉ theo role.'),
    ('GET /web/profile', 'Hồ sơ và đổi mật khẩu.'),
], [2.6, 4.35])
para('Các đường dẫn `/web/...` trả giao diện HTML/form. API JSON nằm dưới `/api/v1/...`; không nhầm hai loại route khi tích hợp ứng dụng khác.')

doc.add_heading('4. Đưa source lên GitHub', level=1)
para('Đưa source và file cấu hình mẫu lên repository. Không commit `.env`, `node_modules`, file log, file build hoặc tài khoản/mật khẩu thật. `.gitignore` hiện bỏ qua `.env`, `node_modules` và log; `server/.env.example` chỉ là mẫu.')
table(['Nên đưa lên', 'Không đưa lên'], [
    ('`server/src/`, `server/package.json`, `server/package-lock.json`', '`server/.env` hoặc bất kỳ `.env` thật nào'),
    ('`README.md`, `package.json`, `run.ps1`, `.gitignore`', '`node_modules/`, cache, log, `dist/`'),
    ('`docs/*.md`, OpenAPI trong source, các tài liệu dự án cần chia sẻ', 'Tài khoản/token thật, URI MongoDB có mật khẩu'),
    ('`scripts/` nếu muốn lưu script tạo tài liệu', 'File Office tạm `~$*.docx`; báo cáo cá nhân hoặc prompt nội bộ nếu không muốn công khai'),
], [3.65, 3.3])
para('Với GitHub repository công khai, nội dung đã commit có thể được sao chép. Trước lần push đầu, xem danh sách file staged bằng `git status --short` và kiểm tra không có `.env` hay file chứa secret.')

doc.add_heading('5. Deploy trên Render (Node Web Service)', level=1)
table(['Thiết lập Render', 'Giá trị cho project'], [
    ('Repository', 'Kết nối GitHub repository chứa project.'),
    ('Root Directory', '`server`'),
    ('Build Command', '`npm ci`'),
    ('Start Command', '`npm start`'),
    ('Environment', '`MONGODB_URI`, `JWT_SECRET`, `NODE_ENV=production`'),
], [1.8, 5.15])
bullet('Tạo MongoDB Atlas database/user riêng cho production; đặt URI trong Environment Variables của Render, không đưa vào GitHub. Tên database ứng dụng là `quanlysathach` (được chọn trong cấu hình server).')
bullet('Render cấp PORT cho web service; ứng dụng đọc biến PORT từ môi trường. Không cố định port production thành 5000.')
bullet('Sau deploy, kiểm tra `/api/v1/health`, giao diện `/` và `/api-docs`. Chỉ chạy `npm run seed` trên database demo/local; seed tạo tài khoản mẫu.')
bullet('Mỗi lần push branch deploy đã chọn, Render có thể tự deploy lại theo cấu hình service.')
para('Tài liệu Render: https://render.com/docs/deploy-node-express-app  |  https://render.com/docs/monorepo-support  |  https://render.com/docs/configure-environment-variables')

doc.add_heading('6. Cấu hình production cần giữ bí mật', level=1)
table(['Biến', 'Giá trị'], [
    ('MONGODB_URI', 'MongoDB Atlas URI mới, có quyền tối thiểu cho database ứng dụng.'),
    ('JWT_SECRET', 'Chuỗi ngẫu nhiên mạnh, dài tối thiểu 32 ký tự; không dùng giá trị demo.'),
    ('NODE_ENV', '`production`'),
    ('PORT', 'Do hosting cung cấp; app đọc `process.env.PORT`.'),
], [1.7, 5.25])
para('Tài liệu này không ghi URI MongoDB đang dùng trong môi trường local. Vì URI từng được hiển thị trong trao đổi trước, nên đổi mật khẩu database rồi dùng URI mới trên production.')

doc.save(OUT)
print(OUT)
