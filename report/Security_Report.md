# Báo cáo bảo mật và toàn vẹn dữ liệu

Nhóm 57 – Sử Quán. Tài liệu này tổng hợp biện pháp đã được mô tả trong báo cáo nhóm, README và kiểm thử trước đây. Đợt nghiệm thu ngày 20/12/2026 tập trung vào giao diện công khai, chưa thực hiện thử nghiệm xâm nhập, tải hoặc phục hồi mới.

| Hạng mục | Cơ chế được báo cáo | Kiểm chứng / giới hạn |
|---|---|---|
| Xác thực | Tài khoản quản trị, cookie HttpOnly/SameSite/secure, giới hạn thử sai | NFR-06, README và kiểm thử CMS trước đây. Chưa chạy lại trên production. |
| Phân quyền | Người đọc chỉ truy cập hồ sơ đã xuất bản; quản trị viên quản lý CMS | Hai lối vào công khai và quản trị; chưa cấp tài khoản demo admin trực tuyến. |
| Validation | Kiểm tra nguồn URL, title, nội dung, liên kết hồ sơ, tọa độ, GeoJSON | FR-09/10; [kiểm kê](../docs/kiem-ke-noi-dung.md). |
| Secret | Biến môi trường và mật khẩu cục bộ được quản lý riêng | [README](../README.md); không đưa thông tin đăng nhập vào hồ sơ. |
| Toàn vẹn | Bản nháp, revision, trạng thái xuất bản; chống ghi đè xung đột, migration có phiên bản | NFR-05; sơ đồ tuần tự chương 7. Chưa có kiểm thử tải đồng thời độc lập. |
| Backup/restore | Sao lưu SQLite/D1 trước migration, hướng dẫn vận hành | [Cloudflare](../docs/cloudflare.md). Chưa có biên bản phục hồi với RPO/RTO đo được. |
| Dữ liệu người dùng | Truy cập lịch sử không yêu cầu tài khoản; GPS có thể từ chối | TC-03.2 Pass theo kết quả nhóm. |

## Rủi ro và kế hoạch xác minh

- P1: kiểm tra quyền truy cập và phản hồi khi đăng nhập thất bại trên môi trường thử nghiệm cô lập; xác nhận dữ liệu nháp không lộ ở API công khai.
- P1: kiểm thử nhập sai tọa độ, nguồn URL, liên kết không hợp lệ; đối chiếu cơ sở dữ liệu sau khi xuất bản thất bại.
- P2: thực hiện diễn tập sao lưu/khôi phục có ghi thời gian và kiểm tra số lượng hồ sơ, revision, ảnh.
- P2: đo độ trễ, kiểm thử đồng thời và đánh giá cấu hình bảo mật trước khi tuyên bố các NFR đạt.

Các kiểm thử thủ công hiện tại: [Test_Report.md](Test_Report.md). Kiến trúc và truy vết: [HoSo_KyThuat.md](HoSo_KyThuat.md).
