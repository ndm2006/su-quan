# BÁO CÁO KIỂM THỬ BẢO MẬT VÀ TOÀN VẸN DỮ LIỆU

**Nhóm 57 – Lớp 173820 – Sử Quán**  
**Case study đã đăng ký:** CS-8 (`ke_hoach_hoc_tap`)  
**Ngày kiểm thử bổ sung:** 21/12/2026  
**Website:** [Sử Quán](https://su-quan.ndmuoi06.workers.dev/)  
**Hồ sơ nộp bài:** [PR #103](https://github.com/fossbk-spec/ktpmud-project/pull/103)

## 1. Mục tiêu và phạm vi

Nhóm thực hiện kiểm thử nhằm đánh giá khả năng bảo vệ tài khoản quản trị, phân quyền truy cập API, bảo vệ dữ liệu nháp, kiểm tra đầu vào khi ghi và xuất bản, xử lý phiên đăng nhập và khả năng phục hồi cơ sở dữ liệu.

Nhóm sử dụng hai môi trường:

- **Bản trực tuyến Cloudflare Workers/D1:** kiểm tra HTTPS, header HTTP, giao diện đăng nhập, API nội dung công khai và quyền truy cập của khách.
- **Bản cục bộ Node.js/SQLite:** khởi tạo riêng cơ sở dữ liệu và tài khoản thử nghiệm, thực hiện đăng nhập, đăng xuất, giới hạn thử sai, kiểm tra nguồn yêu cầu, tạo hồ sơ nháp, xuất bản thiếu dữ liệu, sao lưu và phục hồi.

Các thao tác ghi dữ liệu và thử đăng nhập sai nhiều lần được thực hiện trên cơ sở dữ liệu thử nghiệm cục bộ. Dữ liệu lịch sử công khai được giữ nguyên trong quá trình kiểm thử. Nhóm không lưu mật khẩu hoặc giá trị cookie phiên trong báo cáo và minh chứng.

## 2. Kiểm tra bảo mật trên bản triển khai trực tuyến

| Mã | Hạng mục | Thao tác | Kết quả quan sát | Đánh giá |
|---|---|---|---|---|
| SEC-01 | Truy cập website | Mở trang chủ qua HTTPS | HTTP 200, giao diện hoạt động bình thường | Đạt |
| SEC-02 | API nội dung công khai | GET `/api/content/dia-danh/van-mieu` | HTTP 200, trả hồ sơ đã xuất bản. Không phát hiện các trường bản nháp hoặc thông tin xác thực trong phản hồi được kiểm tra | Đạt |
| SEC-03 | Hồ sơ không tồn tại | GET `/api/content/dia-danh/kiem-tra-bao-mat-khong-ton-tai` | HTTP 404, thông báo “Không tìm thấy hồ sơ.” | Đạt |
| SEC-04 | Danh mục thời kỳ | GET `/api/periods` | HTTP 200, trả 9 thời kỳ | Đạt |
| SEC-05 | Bảo vệ giao diện CMS | Truy cập `/admin/` khi chưa đăng nhập | HTTP 200, giao diện yêu cầu tài khoản và mật khẩu | Đạt |
| SEC-06 | Phân quyền API quản trị | GET `/api/admin/entities` và GET `/api/admin/media` khi chưa đăng nhập | Cả hai trả HTTP 401, thông báo “Vui lòng đăng nhập.” | Đạt |
| SEC-07 | Bắt buộc sử dụng HTTPS | GET trang chủ qua HTTP, kiểm tra không theo chuyển hướng | HTTP 200, không có header Location. Kết quả đối chiếu bằng Playwright và curl | Cần hoàn thiện |
| SEC-08 | Header bảo mật | Kiểm tra phản hồi HTTPS tại trang chủ và `/admin/` | Chưa quan sát thấy Strict-Transport-Security, Content-Security-Policy, X-Content-Type-Options, X-Frame-Options, Referrer-Policy và Permissions-Policy | Cần hoàn thiện |

### Minh chứng kiểm tra quyền truy cập

![Giao diện yêu cầu đăng nhập quản trị](../docs/minh-chung-cuoi-ky/BM-01-trang-dang-nhap-admin.jpg)

*Hình 1. Trang quản trị trên website công khai yêu cầu xác thực.*

![API quản trị từ chối truy cập của khách](../docs/minh-chung-cuoi-ky/BM-02-api-quan-tri-tu-choi-khach.jpg)

*Hình 2. API quản trị trả thông báo yêu cầu đăng nhập khi chưa có phiên hợp lệ (SEC-06, HTTP 401).*

[Minh chứng phản hồi hồ sơ không tồn tại, HTTP 404](../docs/minh-chung-cuoi-ky/BM-03-api-ho-so-khong-ton-tai.jpg).

Nhóm xác minh chính sách phân quyền đọc nội dung công khai và truy cập dữ liệu quản trị trên các endpoint được kiểm tra. Kết quả header và HTTP cho thấy cấu hình bảo vệ tầng truyền tải vẫn cần được bổ sung.

## 3. Kiểm thử xác thực, phân quyền và đầu vào cục bộ

| Mã | Hạng mục | Kết quả thực tế | Đánh giá |
|---|---|---|---|
| SEC-09 | Khách truy cập API quản trị | GET `/api/admin/entities` trả 401 | Đạt |
| SEC-10 | Đăng nhập sai mật khẩu | POST `/api/admin/login` trả 401, hiển thị “Tài khoản hoặc mật khẩu không đúng.” | Đạt |
| SEC-11 | Đăng nhập đúng | API trả 200, người dùng truy cập được CMS và API danh sách quản trị trả 200 | Đạt |
| SEC-12 | Thuộc tính cookie phiên | Cookie thử nghiệm có HttpOnly, SameSite=Strict, Path=/api, Max-Age=28.800 giây (8 giờ) | Đạt trên local |
| SEC-13 | Chặn yêu cầu ghi từ nguồn ngoài | Yêu cầu POST tới API quản trị có phiên hợp lệ nhưng Origin khác miền bị chặn bằng HTTP 403 | Đạt |
| SEC-14 | Kiểm tra dữ liệu bắt buộc | POST `/api/admin/entities` với nội dung rỗng trả 400, yêu cầu chọn loại và tên nội dung | Đạt |
| SEC-15 | Hủy quyền truy cập sau đăng xuất | Sau khi đăng xuất, API quản trị trả 401 | Đạt |
| SEC-16 | Giới hạn thử đăng nhập sai | 8 lần thử sai trả 401, lần thứ 9 trả 429 trong chuỗi thử nghiệm trên bản cục bộ | Đạt |
| SEC-17 | Bảo vệ bản nháp | Tạo hồ sơ nháp thử nghiệm trả 201, truy cập cùng slug tại API công khai trả 404 | Đạt |
| SEC-18 | Kiểm tra trước khi xuất bản | Xuất bản hồ sơ thử nghiệm thiếu tiêu đề mở đầu, dẫn nhập, nội dung và nguồn trả 400. Hồ sơ vẫn là bản nháp và API công khai tiếp tục trả 404 | Đạt |

Bản local được chạy qua HTTP nên cookie thử nghiệm không mang thuộc tính Secure. Cần xác minh thêm thuộc tính Secure và phạm vi cookie khi đăng nhập bằng tài khoản quản trị trên HTTPS production. Nhóm đã kiểm tra trực tiếp HttpOnly, SameSite=Strict và thời hạn phiên trên môi trường thử nghiệm.

### Minh chứng đăng nhập và phân quyền

![Kiểm tra đăng nhập thất bại trong môi trường local](../docs/minh-chung-cuoi-ky/BM-04-dang-nhap-sai-local.jpg)

*Hình 3. Đăng nhập sai trên tài khoản thử nghiệm, hệ thống hiển thị thông báo lỗi.*

![Giao diện CMS sau khi đăng nhập hợp lệ](../docs/minh-chung-cuoi-ky/BM-05-quan-tri-sau-dang-nhap-local.jpg)

*Hình 4. Đăng nhập hợp lệ và truy cập thư viện hồ sơ trong môi trường cục bộ.*

### Minh chứng bảo vệ bản nháp và kiểm tra dữ liệu

![Hồ sơ bảo mật đang ở trạng thái nháp](../docs/minh-chung-cuoi-ky/BM-06-ban-nhap-chua-xuat-ban.jpg)

*Hình 5. Hồ sơ thử nghiệm ở trạng thái Nháp, được tự động lưu. API đọc công khai của hồ sơ trả HTTP 404.*

![Chặn xuất bản khi thiếu dữ liệu bắt buộc](../docs/minh-chung-cuoi-ky/BM-07-chan-xuat-ban-thieu-du-lieu.jpg)

*Hình 6. Hệ thống thông báo thiếu nội dung và nguồn, giữ lại bản đang viết. Hồ sơ chưa được công khai.*

## 4. Toàn vẹn dữ liệu, sao lưu và khôi phục

### Kiểm thử tự động

Ngày 21/12/2026, nhóm chạy lại lệnh `node scripts/cms-browser-test.mjs` trên môi trường kiểm thử tách biệt. Lệnh kết thúc với mã thoát 0 và ghi nhận ba nhóm kết quả sau.

| Nhóm kiểm thử | Kết quả |
|---|---|
| CORE EVENTS | PASS – 25 hồ sơ sự kiện nòng cốt, nhất quán giữa CMS và nội dung công khai, nguồn, liên kết bản đồ và hiển thị trình duyệt |
| MIGRATION | PASS – bảo toàn ID, hồ sơ đã chỉnh sửa và dữ liệu mẫu trước đó |
| CMS | PASS – bố cục hồ sơ, liên kết từ khóa, thư viện ảnh, ghép ảnh 16:9, phục hồi tự lưu, xác thực, xem trước và xuất bản |

Các cơ chế bản nháp, lịch sử chỉnh sửa và migration giúp nhóm bảo toàn nội dung trong quá trình biên tập. Thử nghiệm độc lập SEC-17 và SEC-18 xác nhận bản nháp không được API đọc công khai trả về và hồ sơ thiếu thông tin bắt buộc vẫn được giữ làm bản nháp sau khi xuất bản thất bại.

### Diễn tập sao lưu và khôi phục SQLite

Nhóm thực hiện sao lưu trên cơ sở dữ liệu cục bộ tách biệt với các bước sau:

1. Dừng máy chủ thử nghiệm để ổn định tệp dữ liệu.
2. Sao chép dữ liệu SQLite sang thư mục phục hồi riêng.
3. Đối chiếu SHA-256 của tệp `history.sqlite` trước và sau sao chép.
4. Khởi động lại hệ thống bằng bản sao, truy cập API hồ sơ Văn Miếu và đối chiếu phản hồi với bản trước sao lưu.

| Chỉ tiêu | Kết quả |
|---|---|
| Tệp được kiểm tra | history.sqlite |
| Đối chiếu SHA-256 | Trùng khớp |
| Thời gian sao chép đo được | 27 ms trong lần thử |
| API sau phục hồi | HTTP 200 |
| Nội dung hồ sơ Văn Miếu trước và sau phục hồi | Phản hồi giống nhau |
| Kết luận SEC-19 | Đạt trên bản SQLite thử nghiệm |

Thời gian trên chỉ là thời gian sao chép dữ liệu trong lần thử cục bộ. Nhóm cần thực hiện riêng diễn tập phục hồi D1 trên môi trường kiểm thử và đo thời gian phục hồi toàn bộ dịch vụ để đánh giá RPO/RTO. Phương án sao lưu D1 được mô tả tại [hướng dẫn triển khai Cloudflare](../docs/cloudflare.md).

## 5. Đánh giá và kế hoạch cải tiến bảo mật

| Ưu tiên | Hạng mục | Công việc và tiêu chí nghiệm thu |
|---|---|---|
| P1 | Bảo vệ đường truyền | Bắt buộc HTTPS đối với website, đặc biệt khu vực quản trị. Yêu cầu HTTP phải chuyển tới HTTPS. Xác minh cookie quản trị có Secure trên bản HTTPS thực tế |
| P1 | Header bảo mật | Thiết lập và kiểm thử Chính sách bảo mật nội dung (CSP), chống nhúng trang quản trị (frame-ancestors hoặc X-Frame-Options), X-Content-Type-Options, HSTS sau khi HTTPS được cấu hình đúng, Referrer-Policy và Permissions-Policy phù hợp. Bản đồ và tư liệu ngoài tiếp tục hoạt động |
| P2 | Bảo mật dữ liệu và phục hồi | Thực hiện diễn tập phục hồi D1 từ bản sao trên môi trường kiểm thử, đối chiếu hồ sơ, media, phiên bản chỉnh sửa và ghi lại RPO/RTO |
| P2 | Toàn vẹn và chất lượng | Kiểm thử xung đột nhiều phiên biên tập, kiểm tra chỉ mục và đo hiệu năng API. Tăng ca kiểm tra URL nguồn, GeoJSON, liên kết và ảnh tải lên |
| P2 | Quản lý bí mật và quyền riêng tư | Duy trì biến môi trường và secret riêng, bảo vệ thông tin phiên, kiểm tra không để credential hoặc dữ liệu cá nhân vào repo công khai |

**Kết luận.** Nhóm đã xác minh được các cơ chế kiểm soát truy cập cơ bản, xác thực và đăng xuất, giới hạn thử đăng nhập, kiểm tra nguồn yêu cầu ghi, bảo vệ bản nháp và kiểm tra dữ liệu trước khi xuất bản. Diễn tập phục hồi SQLite cục bộ đạt kết quả. Hạng mục cần ưu tiên tiếp theo là bắt buộc HTTPS, bổ sung header bảo mật và xác minh thuộc tính cookie trên HTTPS production, cùng diễn tập phục hồi D1 và kiểm thử đồng thời. Phạm vi đánh giá hiện tại là kiểm tra các luồng chức năng và tình huống bảo mật nêu trên.

## 6. Tài liệu tham khảo

- [Hồ sơ kỹ thuật](HoSo_KyThuat.md), [báo cáo kiểm thử thủ công](Test_Report.md), [README](../README.md), [hướng dẫn Cloudflare](../docs/cloudflare.md).
- [OWASP Secure Headers Project](https://owasp.org/projects/secure-headers-project), [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
- [Cloudflare – Always Use HTTPS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/).

