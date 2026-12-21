# Hồ sơ quy trình và kỹ thuật – Nhóm 57

Nhóm 57 – lớp 173820, học phần Kỹ thuật phần mềm ứng dụng. Hồ sơ này tổng hợp quy trình phát triển, yêu cầu, thiết kế kỹ thuật và kết quả nghiệm thu sản phẩm Sử Quán.

## Thông tin case study và hồ sơ đã nộp

| Thông tin | Nội dung |
|---|---|
| Mã case study | **CS-8** |
| Slug đã đăng ký | `ke_hoach_hoc_tap` |
| Mã nhóm | `173820_n57` |
| Nhánh nộp bài | `submit/ke_hoach_hoc_tap-173820_n57` |
| Thư mục bài nộp | `submissions/ke_hoach_hoc_tap_173820_n57/` |
| Commit nộp nội dung đã qua CI | `979595fa9449881d8b3d6e42f63811897d09bbad` |

Nhóm giữ mã case CS-8 và slug đã đăng ký trong hồ sơ trước đây theo case study đã được giảng viên duyệt. Quá trình chuyển đổi đề tài từ DocLint, Góc Học Tập đến sản phẩm cuối kỳ Sử Quán được trình bày đầy đủ trong báo cáo và timeline. [PR nộp bài #103](https://github.com/fossbk-spec/ktpmud-project/pull/103), [kết quả CI](https://github.com/fossbk-spec/ktpmud-project/actions/runs/50816604007/job/156828127508).

## Project Charter và SDLC

Mục tiêu: giúp học sinh, sinh viên, giáo viên và người quan tâm lịch sử khám phá mối liên hệ sự kiện – địa danh – nhân vật bằng bản đồ, hồ sơ và ảnh tư liệu. Phạm vi MVP gồm giao diện đọc công khai, tìm kiếm, bản đồ, ảnh Xưa – Nay, hồ sơ liên kết và CMS. Ngoài phạm vi hiện tại: bộ lọc bản đồ theo mốc thời gian toàn cục, đồ thị tri thức trực quan, phản hồi cộng đồng và ứng dụng mobile độc lập. Chỉ tiêu nghiệm thu dựa trên luồng sử dụng, nguồn tư liệu, khả năng tái lập và khảo sát.

| Giai đoạn | Đầu vào | Đầu ra | Phụ trách theo phân công |
|---|---|---|---|
| 09–05/10, tuần 1–4 | Bài toán định dạng Word | DocLint SRS, khảo sát 15 SV, FHD/DFD, Decision Table | Nhóm |
| 10–27/10, tuần 5–7 | Phản hồi và độ khó OOXML | DocLintV1 thu hẹp chuẩn ĐATN, 87 pytest được ghi nhận | tv1 và tv2 |
| 27/11–09/12, tuần 8–10 | Bài toán quản lý học tập | Góc Học Tập, LMS triển khai Cloudflare | tv1 backend, tv2 giao diện/QA |
| 10–16/12, tuần 11–13 | Phân tích mô hình bản đồ lịch sử | Sử Quán MVP, v1.0.0 (6883c66) | tv1 dữ liệu/kiến trúc, tv2 giao diện/bản đồ |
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
| CMS xác thực cookie HttpOnly, SameSite=Strict, Secure, rate limit, kiểm tra Origin | Báo cáo NFR-06, README, bộ test CMS được ghi nhận | Kiểm thử cục bộ xác minh HttpOnly, SameSite=Strict, thời hạn 8 giờ, Origin ngoài bị 403 và lần thử sai thứ 9 trả 429. Cần kiểm tra Secure ở production. |
| Quyền đọc công khai, sửa/xuất bản cần quản trị | Hai lối vào / và /admin/; kiểm thử CMS cô lập trước đó | Production: hồ sơ công khai 200, API quản trị khách 401. Local: đăng nhập 200, đăng xuất rồi truy cập trả 401. |
| Validation tiêu đề, nội dung, nguồn URL, ID liên kết và tọa độ | FR-09/10; báo cáo kiểm kê 134 hồ sơ | Local: tạo nội dung thiếu dữ liệu trả 400, xuất bản thiếu nguồn/nội dung trả 400. Kiểm thử các trường hợp GeoJSON và URL nguồn chi tiết cần tiếp tục. |
| Kiểm soát xung đột nháp và revisions, migration có phiên bản | NFR-05, Sequence Diagram chương 7 | Kiểm thử CMS/migration PASS, hồ sơ nháp ở local trả 404 với API công khai cả trước và sau khi xuất bản thất bại. Kiểm thử đồng thời độc lập cần tiếp tục. |
| Bí mật và dữ liệu cục bộ ngoài repo | README mô tả biến môi trường, dữ liệu cục bộ; không đưa mật khẩu vào hồ sơ | Tài khoản thử nghiệm riêng, cookie và mật khẩu không lưu trong minh chứng. Hồ sơ khảo sát công khai dùng số liệu tổng hợp. |
| Backup/Restore | [Hướng dẫn Cloudflare](../docs/cloudflare.md), sao lưu SQLite/D1 trước migration | Diễn tập SQLite local đạt: tệp sao lưu trùng SHA-256 và API sau phục hồi trả 200, phản hồi hồ sơ giống trước phục hồi. Cần diễn tập D1 và đo RPO/RTO. |

Nhóm đã kiểm chứng xác thực, phân quyền, kiểm tra đầu vào, bản nháp, rate limit và phục hồi SQLite. Bản công khai còn cần hoàn thiện chuyển hướng HTTP sang HTTPS và header bảo mật. Khả năng phục hồi D1, kiểm thử đồng thời, hiệu năng API và độ chính xác sử liệu tiếp tục được ưu tiên theo kế hoạch cải tiến. Chi tiết kết quả, mã kiểm thử và ảnh minh chứng nằm trong [Security_Report.md](Security_Report.md).

## Đối chiếu hồ sơ nộp

- Báo cáo chính: [BaoCaoCuoiKy_N57.docx](BaoCaoCuoiKy_N57.docx); slide: [SlideBaoVe_N57.pptx](SlideBaoVe_N57.pptx).
- [Kiểm thử](Test_Report.md), [khảo sát](User_Survey.md), [review N26](ReviewCheo_N26.md), [AI](../AI_USAGE.md), [video](https://youtu.be/bSF1dqLusP0), [ảnh](../docs/minh-chung-cuoi-ky/README.md).
- Cài đặt/chạy/test: [README](../README.md). PDF Bài kiểm tra 3 phục vụ nộp riêng trên Teams.
- Case study chính thức giữ nguyên **CS-8 (`ke_hoach_hoc_tap`)** như hồ sơ nộp đã được giảng viên duyệt trước đây. [PR #103](https://github.com/fossbk-spec/ktpmud-project/pull/103) và commit `979595fa9449881d8b3d6e42f63811897d09bbad` là mốc hoàn thiện nội dung đã qua kiểm tra cấu trúc. Kho dự án nhóm: [ndm2006/su-quan](https://github.com/ndm2006/su-quan), [mốc hoàn thiện nội dung 1589f0d](https://github.com/ndm2006/su-quan/commit/1589f0d1edce7f4d922d394d737f93a372e78fb9).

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

Nguồn: đặc tả UC-02, UC-03, UC-04 và Sequence Diagram Hình 10 trong báo cáo Word. Nhóm đã kiểm tra GET /api/content/:type/:slug và GET /api/periods trên production, đăng nhập POST /api/admin/login, tạo và xuất bản hồ sơ thử nghiệm qua CMS cục bộ. Kết quả: nội dung công khai 200, hồ sơ không tồn tại 404, khách truy cập API quản trị 401, tạo dữ liệu thiếu 400, hồ sơ nháp mới 201, xuất bản thiếu nguồn/nội dung 400 và bản nháp vẫn trả 404 ở API công khai. Các API kho ảnh, xem trước và migration được nghiệm thu thêm qua bộ kiểm thử CMS. [Báo cáo kiểm thử bảo mật](Security_Report.md).

Theo dõi các lần cập nhật tiếp theo tại [danh sách commit của PR #103](https://github.com/fossbk-spec/ktpmud-project/pull/103/commits).
