# Hồ sơ quy trình và kỹ thuật – Nhóm 57

Tài liệu đối chiếu yêu cầu môn học với báo cáo và tài liệu đã có. Kiến trúc và thông số kỹ thuật trích từ báo cáo nhóm, README và các tài liệu thiết kế; chưa rà lại mã nguồn trong đợt nghiệm thu này.

## Project Charter và SDLC

Mục tiêu: giúp học sinh, sinh viên, giáo viên và người quan tâm lịch sử khám phá mối liên hệ sự kiện – địa danh – nhân vật bằng bản đồ, hồ sơ và ảnh tư liệu. Phạm vi MVP gồm giao diện đọc công khai, tìm kiếm, bản đồ, ảnh Xưa – Nay, hồ sơ liên kết và CMS. Ngoài phạm vi hiện tại: bộ lọc bản đồ theo mốc thời gian toàn cục, đồ thị tri thức trực quan, phản hồi cộng đồng và ứng dụng mobile độc lập. Chỉ tiêu nghiệm thu dựa trên luồng sử dụng, nguồn tư liệu, khả năng tái lập và khảo sát.

| Giai đoạn | Đầu vào | Đầu ra | Phụ trách theo phân công |
|---|---|---|---|
| 09–05/10, tuần 1–4 | Bài toán định dạng Word | DocLint SRS, khảo sát 15 SV, FHD/DFD, Decision Table | Nhóm |
| 10–27/10, tuần 5–7 | Phản hồi và độ khó OOXML | DocLintV1 thu hẹp chuẩn ĐATN, 87 pytest được ghi nhận | Mười và Lương |
| 27/11–09/12, tuần 8–10 | Bài toán quản lý học tập | Góc Học Tập, LMS triển khai Cloudflare | Mười backend, Lương giao diện/QA |
| 10–16/12, tuần 11–13 | Phân tích mô hình bản đồ lịch sử | Sử Quán MVP, v1.0.0 (6883c66) | Mười dữ liệu/kiến trúc, Lương giao diện/bản đồ |
| 16–20/12, tuần 14–15 | MVP và phản hồi | 134 hồ sơ, Cloudflare, khảo sát, kiểm thử, demo và tài liệu nghiệm thu | Cả hai |

## Backlog, User Story và điều kiện nghiệm thu

| FR | User Story | Acceptance Criteria | Trạng thái |
|---|---|---|---|
| FR-01/04 | Người đọc muốn tìm địa danh gần điểm chọn | Bản đồ tải, lọc bán kính/địa phương, vẫn hoạt động khi không cấp vị trí | Đã làm, TC-03 đạt |
| FR-03 | Người đọc muốn tìm nhân vật có dấu hoặc không dấu | Trả kết quả phù hợp, từ khóa lạ có thông báo | Đã làm, TC-01 bước 2–4,8 đạt |
| FR-05/15 | Người đọc muốn hiểu nhân vật và mở sự kiện liên quan | Hồ sơ hiển thị nội dung, liên kết, nguồn; thông tin/ảnh đầy đủ | Đã làm một phần, TC-01.5 Fail |
| FR-06 | Người đọc muốn xem sự kiện theo thời kỳ | Nhóm sự kiện theo thời kỳ đồng bộ danh mục | Đã làm; lọc thời gian toàn bản đồ chưa có |
| FR-07/08/14/16 | Biên tập viên cần quản lý bản nháp và xuất bản | Xác thực, soạn thảo, xem trước, lưu và xuất bản có kiểm tra | Đã làm theo báo cáo kiểm thử CMS trước đó |
| FR-12/13 | Người đọc muốn đối chiếu địa danh qua hai thời điểm | Ảnh 16:9, ghi nguồn và giấy phép từng ảnh | Đã làm, minh chứng ảnh 06 |

## Truy vết RTM, kiến trúc và quyết định kỹ thuật

| Yêu cầu | Thiết kế | Phân hệ thực hiện được mô tả trong báo cáo | Test/minh chứng |
|---|---|---|---|
| FR-03 (tìm kiếm) | UC-01, DFD 3.0/4.0 | src/history, catalog | TC-01.2–4,8; [07](../docs/minh-chung-cuoi-ky/07-tim-kiem.jpg) |
| FR-01/04 (bản đồ/không gian) | UC-01, DFD 4.0 | quanh-ta, MapLibre, GeoJSON | TC-02.1–5, TC-03; [02](../docs/minh-chung-cuoi-ky/02-ban-do.jpg) |
| FR-05/15 (hồ sơ/liên kết) | UC-02, DFD 3.0 | src/history, CMS | TC-01.5–7 (có Fail); [05](../docs/minh-chung-cuoi-ky/05-ho-so.jpg), [08](../docs/minh-chung-cuoi-ky/08-nhan-vat.jpg) |
| FR-07/08 (CMS) | UC-06/07/09, DFD 1.0/2.0 | src/admin, server, D1/SQLite | Kiểm thử CMS theo báo cáo và README |

Kiến trúc: [mô tả MVP](../docs/mvp-kien-truc.md), sơ đồ kiến trúc, ERD, DFD và Sequence Diagram tại chương 7 báo cáo chính. Dữ liệu xuất bản được cung cấp cho catalog, bản đồ và trang đọc. Hồ sơ có ID ổn định, slug để điều hướng, loại và nội dung nháp/xuất bản. Revision lưu lịch sử. Media có metadata nguồn, tác giả, quyền sử dụng; quan hệ hồ sơ dùng ID thay vì tiêu đề để bảo toàn tham chiếu khi chỉnh sửa.

| ADR | Bối cảnh và quyết định | Đánh đổi | Minh chứng |
|---|---|---|---|
| ADR-01 | Dùng MapLibre và OpenFreeMap cho bản đồ vector tương tác | Phụ thuộc WebGL và tải lớp nền mạng | [Bản đồ](../docs/minh-chung-cuoi-ky/02-ban-do.jpg) |
| ADR-02 | Node.js/SQLite cục bộ, Workers/D1 sản xuất | Hai môi trường cần kiểm tra tương thích và migration | [Cloudflare](../docs/cloudflare.md), [a4fc9eb](https://github.com/ndm2006/su-quan/commit/a4fc9eb) |
| ADR-03 | CMS block có nháp, bản xuất bản và revision | Tăng độ phức tạp kiểm tra và đồng bộ | Báo cáo chương 5,7; [32aff2e](https://github.com/ndm2006/su-quan/commit/32aff2e) |

## Bảo mật, toàn vẹn và khả năng phục hồi

| Biện pháp được báo cáo | Minh chứng hoặc cách kiểm tra | Trạng thái xác minh |
|---|---|---|
| CMS xác thực cookie HttpOnly, SameSite=Strict, Secure, rate limit, kiểm tra Origin | Báo cáo NFR-06, README, bộ test CMS được ghi nhận | Đã ghi trong tài liệu; chưa thử tấn công lại production |
| Quyền đọc công khai, sửa/xuất bản cần quản trị | Hai lối vào / và /admin/; kiểm thử CMS cô lập trước đó | Luồng công khai đã quan sát; chưa cấp quyền demo admin trực tuyến |
| Validation tiêu đề, nội dung, nguồn URL, ID liên kết và tọa độ | FR-09/10; báo cáo kiểm kê 134 hồ sơ | Đã ghi nhận kiểm kê; chưa xác minh mọi trường hợp đầu vào lại |
| Kiểm soát xung đột nháp và revisions, migration có phiên bản | NFR-05, Sequence Diagram chương 7 | Theo báo cáo; chưa có biên bản tải đồng thời độc lập |
| Bí mật và dữ liệu cục bộ ngoài repo | README mô tả biến môi trường, dữ liệu cục bộ; không đưa mật khẩu vào hồ sơ | Cần nhóm kiểm tra trước commit nộp chính thức |
| Backup/Restore | [Hướng dẫn Cloudflare](../docs/cloudflare.md), sao lưu SQLite/D1 trước migration | Chưa có kết quả diễn tập phục hồi hoặc đo RPO/RTO |

Rủi ro còn lại: tải lớp nền trên mạng chậm, độ chính xác sử liệu, dữ liệu và ảnh thiếu, khôi phục chưa đo, kiểm thử tải chưa có. Ưu tiên xử lý TC-01.5, tăng kiểm thử đa trình duyệt và kiểm chứng nguồn. Các thông số NFR <100 ms hoặc các mục tiêu hiệu năng cần đo thực tế trước khi tuyên bố đạt.

## Đối chiếu hồ sơ nộp

- Báo cáo chính: `BaoCaoCuoiKy_N57.docx`; slide: `SlideBaoVe_N57.pdf`.
- [Kiểm thử](Test_Report.md), [khảo sát](User_Survey.md), [review N26](ReviewCheo_N26.md), [AI](../AI_USAGE.md), [video](https://youtu.be/bSF1dqLusP0), [ảnh](../docs/minh-chung-cuoi-ky/README.md).
- Cài đặt/chạy/test: [README](../README.md). PDF Bài kiểm tra 3 phục vụ nộp riêng trên Teams.
- Mã case study chính thức, PR môn học và commit chấm chưa được cung cấp; cần điền sau khi nhóm tạo bản nộp đúng repository môn học. Repo Sử Quán hiện tại là nơi lưu hồ sơ dự án riêng tư theo yêu cầu của nhóm.

## Thiết kế API (đối chiếu báo cáo chương 5 và 7)

| Endpoint | Nghiệp vụ và dữ liệu | Điều kiện, kết quả |
|---|---|---|
| GET /api/content/:type/:slug | Lấy hồ sơ đã xuất bản theo loại và slug, links, backlinks, media | Trả hồ sơ công khai; xử lý đường dẫn không tìm thấy |
| POST /api/admin/login | Nhận thông tin xác thực quản trị | Kiểm tra phiên, giới hạn đăng nhập sai; tạo cookie phiên hoặc từ chối |
| POST /api/admin/entities | Tạo hồ sơ mới | Cần phiên quản trị, sinh ID/slug hợp lệ |
| PUT /api/admin/entities/:id | Lưu nháp/xuất bản; draft_writer và draft_sequence | Kiểm tra phiên, nguồn và xung đột; Hình 10 mô tả HTTP 200/409/400 |
| POST /api/admin/entities/:id/preview | Xem trước bản nháp | Phiên quản trị hợp lệ, bố cục theo bản công khai |
| GET /api/periods | Lấy danh mục 9 thời kỳ | Sắp xếp thời kỳ và đồng bộ hồ sơ xuất bản |
| POST /api/admin/media | Tải tư liệu ảnh | Kiểm tra thông tin tác giả, URL, giấy phép, định dạng/kích thước |

Nguồn: đặc tả UC-02, UC-03, UC-04 và Sequence Diagram Hình 10 trong báo cáo Word của nhóm. Đây là endpoint được tài liệu hóa, chưa xác minh HTTP độc lập trong đợt rà soát hồ sơ; kiểm thử đầu cuối đã được trình bày riêng.
