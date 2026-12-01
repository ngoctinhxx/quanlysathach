from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor


OUT = 'docs/KICH_BAN_HOAT_DONG_HE_THONG.docx'
doc = Document()
section = doc.sections[0]
section.top_margin = Inches(.65)
section.bottom_margin = Inches(.65)
section.left_margin = Inches(.72)
section.right_margin = Inches(.72)

styles = doc.styles
styles['Normal'].font.name = 'Arial'
styles['Normal'].font.size = Pt(9.5)
styles['Normal'].font.color.rgb = RGBColor(40, 51, 62)
for style_name, size, color in [('Title', 25, '123047'), ('Heading 1', 16, '123047'), ('Heading 2', 12, '087E8B')]:
    style = styles[style_name]
    style.font.name = 'Arial'
    style.font.size = Pt(size)
    style.font.bold = True
    style.font.color.rgb = RGBColor.from_string(color)

header = section.header.paragraphs[0]
header.text = 'HỆ THỐNG QUẢN LÝ ĐÀO TẠO VÀ SÁT HẠCH  |  KỊCH BẢN HOẠT ĐỘNG'
header.style = styles['Caption']
footer = section.footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
footer.add_run('Tài liệu hướng dẫn vận hành nội bộ  •  Phiên bản 1.0')

def para(text='', style=None, bold_lead=None):
    p = doc.add_paragraph(style=style)
    if bold_lead and text.startswith(bold_lead):
        p.add_run(bold_lead).bold = True
        p.add_run(text[len(bold_lead):])
    else:
        p.add_run(text)
    return p

def bullet(text):
    para(text, 'List Bullet')

def table(headers, rows, widths=None):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = 'Light Shading Accent 1'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, label in enumerate(headers):
        cell = t.rows[0].cells[i]
        cell.text = label
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        for run in cell.paragraphs[0].runs:
            run.bold = True
            run.font.color.rgb = RGBColor(255, 255, 255)
        from docx.oxml import OxmlElement
        from docx.oxml.ns import qn
        shading = OxmlElement('w:shd')
        shading.set(qn('w:fill'), '123047')
        cell._tc.get_or_add_tcPr().append(shading)
    for row in rows:
        cells = t.add_row().cells
        for i, value in enumerate(row):
            cells[i].text = str(value)
            cells[i].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            for p in cells[i].paragraphs:
                p.paragraph_format.space_after = Pt(2)
    if widths:
        for row in t.rows:
            for i, width in enumerate(widths):
                row.cells[i].width = Inches(width)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)
    return t

title = doc.add_paragraph()
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = title.add_run('KỊCH BẢN HOẠT ĐỘNG\nHỆ THỐNG QUẢN LÝ ĐÀO TẠO VÀ SÁT HẠCH')
r.bold = True
r.font.name = 'Arial'
r.font.size = Pt(23)
r.font.color.rgb = RGBColor(18, 48, 71)
sub = doc.add_paragraph()
sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
sub.add_run('Tài khoản • Phân quyền • Quy trình • API • Swagger').italic = True
para('Tài liệu được tổng hợp theo mã nguồn hiện tại cho trung tâm đào tạo lái xe. Học viên không tự ghi danh; trung tâm lập hồ sơ, ghi danh, xếp lớp rồi mới cấp tài khoản. Giao diện chính được render bởi Express/Handlebars; dữ liệu lưu trong MongoDB database quanlysathach.')

doc.add_heading('1. Khởi động hệ thống', level=1)
para('Yêu cầu: Node.js LTS, npm và kết nối MongoDB Atlas hoặc MongoDB local. Tại thư mục gốc dự án, chạy lệnh:')
para('npm.cmd run run:project')
bullet('Script kiểm tra Node.js/npm, cài dependencies server khi cần và khởi động ứng dụng ở http://localhost:5000.')
bullet('Cấu hình kết nối và JWT nằm trong server/.env. Không đưa MONGODB_URI thật vào tài liệu chia sẻ hoặc mã nguồn.')
bullet('Trang đăng nhập: http://localhost:5000/  |  Health API: http://localhost:5000/api/v1/health')
bullet('Swagger UI: http://localhost:5000/api-docs  |  OpenAPI JSON: http://localhost:5000/api-docs/openapi.json')
bullet('Tạo dữ liệu demo: mở terminal khác, chạy npm run seed. Dừng server bằng Ctrl+C.')

doc.add_heading('2. Tài khoản demo và vai trò', level=1)
para('Lệnh seed tạo các tài khoản dưới đây khi username chưa tồn tại. Mật khẩu demo là Demo@12345. Seed không đặt lại mật khẩu của tài khoản đã có. Với học viên mới, TRAINING_STAFF lập hồ sơ và xếp lớp trước; sau đó mới tạo tài khoản STUDENT. Học viên không có quyền tự đăng ký hoặc hủy lớp.')
table(['Tên đăng nhập', 'Vai trò hệ thống', 'Phạm vi chính'], [
    ('admin', 'ADMIN – Quản trị viên', 'Quản lý tài khoản, vai trò, trạng thái; xem dữ liệu và dashboard; quản trị resource.'),
    ('daotao', 'TRAINING_STAFF – Cán bộ đào tạo', 'Lập hồ sơ; ghi danh, duyệt, xếp lớp; sau đó cấp tài khoản học viên; quản lý khóa/lớp; báo cáo.'),
    ('giangvien', 'TEACHER – Giảng viên', 'Xem lớp được giao, danh sách học viên, buổi học; điểm danh và nhập điểm lớp phụ trách.'),
    ('sathach', 'EXAMINER – Cán bộ sát hạch', 'Quản lý kỳ sát hạch, thí sinh/roster, kết quả; xác nhận kết quả và cấp chứng chỉ.'),
    ('hocvien', 'STUDENT – Học viên', 'Chỉ xem lớp được trung tâm xếp, tiến độ, kỳ sát hạch, kết quả/chứng chỉ của mình.'),
], [1.25, 2.05, 3.9])
para('Mật khẩu chung cho tài khoản demo: Demo@12345. Chỉ dùng dữ liệu minh họa; hãy đổi mật khẩu trước khi dùng môi trường có dữ liệu thật.')

doc.add_heading('3. Ma trận phân quyền', level=1)
table(['Tác vụ / dữ liệu', 'ADMIN', 'TRAINING_STAFF', 'TEACHER', 'EXAMINER', 'STUDENT'], [
    ('Tài khoản / gán vai trò', 'Quản lý', 'Cấp STUDENT sau khi xếp lớp', 'Chỉ mình', 'Chỉ mình', 'Chỉ mình'),
    ('Học viên', 'Đọc/quản lý', 'Tạo, sửa, quản lý', 'Học viên lớp phụ trách', 'Thí sinh liên quan', 'Hồ sơ mình'),
    ('Khóa học / lớp', 'Quản lý', 'Tạo, sửa, quản lý', 'Lớp được giao', 'Thông tin liên quan', 'Khóa mở/lớp mình'),
    ('Ghi danh / xếp lớp', 'Quản lý', 'Tạo, duyệt, xếp lớp', 'Roster lớp mình', 'Điều kiện thí sinh', 'Chỉ xem của mình'),
    ('Điểm danh / điểm quá trình', 'Theo route nghiệp vụ', 'Theo route nghiệp vụ', 'Lớp được giao', 'Chỉ đọc điều kiện', 'Kết quả của mình'),
    ('Kỳ thi / kết quả / chứng chỉ', 'Đọc/quản lý resource', 'Đọc/báo cáo', 'Không', 'Quản lý nghiệp vụ', 'Dữ liệu của mình'),
    ('Báo cáo', 'Dashboard', 'Nghiệp vụ', 'Không qua report API', 'Resource được phép', 'Không'),
], [1.55, .78, 1.12, 1.03, 1.02, 1.0])
para('Backend luôn xác thực JWT, kiểm tra role và giới hạn dữ liệu theo quyền sở hữu/lớp được phân công. ADMIN không mặc nhiên được nhập điểm, xác nhận kết quả hoặc cấp chứng chỉ qua các endpoint chuyên biệt; các thao tác sát hạch thuộc EXAMINER.')

doc.add_heading('4. Kịch bản nghiệp vụ mẫu', level=1)
for heading, steps in [
    ('A. Tiếp nhận và xếp lớp tại trung tâm', ['TRAINING_STAFF tiếp nhận danh sách học viên và lập hồ sơ học viên (chưa cấp tài khoản).', 'TRAINING_STAFF tạo khóa đào tạo và các lớp, phân công giáo viên hướng dẫn.', 'TRAINING_STAFF ghi nhận từng học viên vào khóa; kiểm tra hồ sơ rồi duyệt.', 'TRAINING_STAFF xếp học viên vào lớp đang mở cùng khóa và còn chỗ.', 'Sau khi xếp lớp, trung tâm tạo username và mật khẩu tạm (tối thiểu 8 ký tự), liên kết tài khoản STUDENT rồi cấp thông tin đăng nhập cho học viên.', 'Học viên đăng nhập để xem lớp và tiến độ, không tự đăng ký/hủy lớp.']),
    ('B. Dạy học và theo dõi kết quả', ['TEACHER mở lớp được phân công, xem danh sách học viên và tạo buổi học.', 'TEACHER ghi nhận điểm danh cho buổi học.', 'TEACHER nhập điểm quá trình cho học viên thuộc lớp được giao.', 'STUDENT xem thông tin lớp và kết quả của chính mình.']),
    ('C. Sát hạch và cấp chứng chỉ', ['EXAMINER tạo/cập nhật kỳ sát hạch và thêm thí sinh phù hợp vào danh sách.', 'EXAMINER nhập kết quả cho thí sinh.', 'EXAMINER rà soát và xác nhận kết quả.', 'EXAMINER cấp chứng chỉ cho trường hợp đủ điều kiện; STUDENT tra cứu chứng chỉ của mình.']),
]:
    doc.add_heading(heading, level=2)
    for step in steps:
        bullet(step)

doc.add_heading('5. Danh mục API', level=1)
para('Base URL: http://localhost:5000/api/v1. Các API bảo vệ yêu cầu header Authorization: Bearer <JWT>. API trả JSON; body tạo/cập nhật thường là application/json.')
table(['Nhóm', 'Phương thức và đường dẫn', 'Quyền'], [
    ('Health', 'GET /health', 'Công khai'),
    ('Auth', 'POST /auth/login', 'Công khai'),
    ('Auth', 'GET /auth/me; POST /auth/logout; PATCH /auth/change-password', 'Đã đăng nhập'),
    ('Resource', 'GET /{resource}; POST /{resource}; PATCH /{resource}/{id}', 'Tùy resource và role; giới hạn ownership'),
    ('Tài khoản học viên', 'POST /students/{id}/account sau khi đã xếp lớp', 'TRAINING_STAFF, ADMIN'),
    ('Tài khoản', 'PATCH /users/{id}/role; PATCH /users/{id}/status', 'ADMIN'),
    ('Ghi danh', 'POST /enrollments với studentId, courseId', 'TRAINING_STAFF, ADMIN'),
    ('Ghi danh', 'GET /enrollments/my (chỉ xem)', 'STUDENT'),
    ('Xếp lớp', 'PATCH /enrollments/{id}/approve; /reject; /assign-class', 'TRAINING_STAFF, ADMIN'),
    ('Giảng dạy', 'GET /classes/{id}/students; POST /classes/{id}/sessions', 'TRAINING_STAFF, ADMIN, TEACHER'),
    ('Giảng dạy', 'POST /classes/{id}/attendance', 'TEACHER, TRAINING_STAFF, ADMIN'),
    ('Giảng dạy', 'POST /classes/{id}/grades', 'TEACHER'),
    ('Sát hạch', 'GET /exams/{id}/registrations', 'EXAMINER, TRAINING_STAFF, ADMIN'),
    ('Sát hạch', 'POST /exams/{id}/registrations; POST /exams/{id}/results; PATCH /exam-results/{id}/confirm; POST /certificates', 'EXAMINER'),
    ('Báo cáo', 'GET /reports/overview', 'ADMIN, TRAINING_STAFF'),
    ('Báo cáo', 'GET /reports/{resource}', 'ADMIN, TRAINING_STAFF, EXAMINER'),
], [1.0, 3.5, 2.6])
para('resource hiện hỗ trợ: users, students, courses, classes, enrollments, exams, certificates. Danh sách API OpenAPI chi tiết và nút thử request nằm trong Swagger UI. Đăng nhập qua /auth/login, sao chép JWT trả về rồi bấm Authorize trong Swagger UI.')

doc.add_heading('6. Trang web SSR', level=1)
table(['Đường dẫn', 'Mục đích'], [
    ('GET /', 'Trang đăng nhập'),
    ('GET /web/dashboard', 'Bảng điều khiển sau đăng nhập'),
    ('GET /web/reports', 'Trang báo cáo cho ADMIN và TRAINING_STAFF'),
    ('GET /web/profile', 'Hồ sơ và đổi mật khẩu'),
    ('GET /web/{resource}', 'Danh sách resource theo quyền'),
    ('GET /api-docs', 'Swagger UI cho API JSON'),
], [2.4, 4.7])

doc.add_heading('7. Ghi chú vận hành', level=1)
bullet('Database name được cấu hình là quanlysathach; URI MongoDB và JWT_SECRET chỉ lưu trong server/.env.')
bullet('Health endpoint cho biết trạng thái kết nối và tên database, không trả thông tin xác thực.')
bullet('Các quy tắc điểm đạt/điều kiện trong dữ liệu demo là minh họa; hãy xác nhận chính sách thực tế trước khi vận hành.')
bullet('Bộ chức năng hiện là nền tảng đào tạo/sát hạch tổng quát. Đặc thù cần phát triển thêm: hạng giấy phép, hồ sơ sức khỏe/pháp lý, lịch thực hành, xe tập lái, giờ/bài tập thực hành, học phí/công nợ và hồ sơ đủ điều kiện dự sát hạch.')
bullet('Nếu cần kiểm tra body/schema chính xác từng request, dùng OpenAPI UI; các schema nghiệp vụ hiện có thể được mở rộng theo yêu cầu tích hợp.')

doc.save(OUT)
print(OUT)
