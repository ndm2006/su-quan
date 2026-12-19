# Kiểm thử Sử Quán

Kịch bản trong [browser-test.mjs](../scripts/browser-test.mjs) chạy Chromium qua Playwright trên Windows, có phần mềm dựng WebGL khi cần. Kho JSON được kiểm tra độc lập bằng [check-data.mjs](../scripts/check-data.mjs).

Lượt cuối ngày 16/12/2026, `npm test` và `npm run build` đều thoát với mã 0. Kịch bản trình duyệt không ghi nhận lỗi JavaScript, lỗi console hoặc HTTP 4xx/5xx từ máy chủ demo. Vite báo gói 3D khoảng 592 kB sau rút gọn, được tải riêng khi mở trang có mô hình.

| Luồng | Kiểm tra |
| --- | --- |
| Dữ liệu | 11 tư liệu, 15 quan hệ, 9 nguồn và 677 đối tượng bản đồ. Kiểm tra trùng ID, quan hệ, ảnh và câu hỏi. |
| Điều hướng, bách khoa | Trang chủ → tìm kiếm bằng phím tắt → hồ sơ nhân vật → bài viết → dòng thời gian và bản đồ. Trang tư liệu không tồn tại có thông báo và liên kết quay lại danh mục. |
| Tìm kiếm | Gợi ý theo chữ không dấu, loại nội dung, đích liên kết, trạng thái kết quả rỗng. |
| Dòng thời gian | Bật/tắt so sánh, chọn mốc và thời kỳ, thay đổi phạm vi và dịch cửa sổ thời gian. |
| Bản đồ | Nền GeoJSON có hình học, đồng bộ ghim và bảng kết quả, lọc sự kiện và thời kỳ, trạng thái rỗng và phân biệt vị trí đại diện. |
| 3D | Canvas WebGL ở cả hai mô hình; chú giải mở được, phóng to làm thay đổi hình, thao tác chuột, phím và đặt lại góc nhìn. |
| Bài học | Phản hồi đúng và sai, chuyển câu, tổng kết 2/3, làm lại. |
| Responsive | Các trang chính và hai trang chi tiết qua viewport 390 và 768 px; điều hướng menu thu gọn. Kịch bản nghiệp vụ ở 1440 px. |
| Lỗi tải và WebGL | Lượt thử bổ sung mô phỏng kho dữ liệu và nền bản đồ trả HTTP 503, cùng trình duyệt thiếu WebGL 2. Đã thấy thông báo tương ứng, ghim bản đồ và chú giải 3D vẫn mở được ở hai trường hợp sau. |

## Ảnh chụp từ trình duyệt

1. [Trang chủ trên máy tính](screenshots/01-trang-chu.png)
2. [Hồ sơ sự kiện định đô](screenshots/02-bai-viet.png)
3. [Dòng thời gian đối chiếu](screenshots/03-dong-thoi-gian.png)
4. [Bản đồ lịch sử](screenshots/04-ban-do.png)
5. [Trống đồng Cổ Loa 3D](screenshots/05-trong-dong-3d.png)
6. [Đền Thượng 3D](screenshots/06-den-thuong-3d.png)
7. [Tổng kết bài kiểm tra](screenshots/07-ket-qua-hoc-lieu.png)
8. [Bản đồ trên điện thoại](screenshots/08-ban-do-dien-thoai.png)
9. [Trang chủ trên điện thoại](screenshots/09-trang-chu-dien-thoai.png)

Qua ảnh, trình xem 3D được đưa lên trước ảnh tư liệu để mở được ngay sau phần giới thiệu. Bản đồ thêm nhãn cho hai điểm ghim. Phần nút ở đầu trang và menu thu gọn đã được rà bằng viewport hẹp. Phạm vi kiểm thử dựa trên Chromium; Firefox, WebKit và thiết bị thật chưa được kiểm riêng.
