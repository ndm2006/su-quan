# Nghiệm thu Lịch sử quanh ta

Chạy `npm run build` rồi `npm run test:quanh-ta` trên máy có quyền truy cập OpenFreeMap. Script dùng Playwright với Edge hoặc Chromium và kiểm tra bản build thông qua Vite Preview. Có thể đặt `QUANH_TA_SCREENSHOTS` để lưu ảnh. Chạy `npm test` để kiểm tra hồi quy website Sử Quán.

Ngày 16/12/2026 theo giờ Việt Nam, `npm run build`, `npm run test:quanh-ta` và `npm test` đều trả mã 0. Bảng dưới ghi kết quả theo 15 điều kiện nghiệm thu. Phiên desktop cuối ghi nhận 36 phản hồi ô vector thành công từ OpenFreeMap. Ảnh kiểm thử gồm [desktop](quanh-ta-screenshots/01-desktop.png), [hồ sơ desktop](quanh-ta-screenshots/02-chi-tiet.png), [mobile](quanh-ta-screenshots/03-mobile.png) và [hồ sơ mobile](quanh-ta-screenshots/04-mobile-chi-tiet.png).

| Mã | Nội dung kiểm thử |
| --- | --- |
| AC-01 | Bản build mở canvas MapLibre, nhận phản hồi ô vector `.pbf` thật từ OpenFreeMap và hiển thị ghi công. Kiểm tra nút zoom làm đổi thước tỷ lệ và thao tác kéo làm ghim di chuyển theo bản đồ. |
| AC-02 | Đếm đúng 20 bản ghi khác ID, 17 tại Hà Nội. Đọc sử liệu và nguồn hình ảnh trong [bảng nguồn](quanh-ta-nguon.md). |
| AC-03 | Kiểm tra WGS84 trong phạm vi Việt Nam và các nguồn tương ứng. Bấm ghim Đền Ngọc Sơn ngay tại vị trí chiếu từ dữ liệu để mở đúng hồ sơ. |
| AC-04 | Cấp quyền geolocation cho Edge chạy Playwright, cung cấp tọa độ mô phỏng Hồ Hoàn Kiếm, xác nhận tâm khám phá và chấm xanh. Chạy kiểm thử sai số lớn ở tọa độ ngoài vùng mẫu. |
| AC-05 | Đổi lần lượt bán kính 1, 5, 10, 20 và 50 km. Kiểm tra số hồ sơ tương ứng, khoảng cách trên đường bao và trạng thái nút. |
| AC-06 | So sánh Haversine với cung 1° trên xích đạo, thử vượt kinh tuyến 180°, kiểm tra thứ tự tăng dần. |
| AC-07 | Bấm ghim và danh sách, xác nhận hồ sơ. Mở ảnh tư liệu Chùa Một Cột và thử thanh kéo so sánh. |
| AC-08 | Mở hồ sơ Chùa Một Cột từ danh sách và kiểm tra ghim được chọn có đúng nhãn. |
| AC-09 | Tìm tên không dấu `den ngoc son`, `chua mot cot`, tên có dấu `Mỹ Sơn`, kể cả hồ sơ ở ngoài bán kính hiện tại. |
| AC-10 | Mô phỏng từ chối, không có API, lỗi xác định vị trí và hết thời gian. Dùng điểm trên bản đồ và Hà Nội để tiếp tục trong luồng từ chối. |
| AC-11 | Dùng vị trí ngoài vùng mẫu. Kiểm tra thông báo rỗng và lựa chọn mở rộng từ 5 lên 10 km. |
| AC-12 | Kiểm tra desktop 1440 × 900, mobile 390 × 844 và 320 × 740. Kiểm tra bảng kéo, chiều rộng tài liệu, dòng ghi công và thước tỷ lệ trên mobile. |
| AC-13 | Mọi bản ghi có nguồn sử liệu và vị trí qua HTTPS, loại vị trí và giới hạn của ghim. Tất cả ảnh nhúng có đường dẫn nguồn và giấy phép. |
| AC-14 | Sau khi cấp quyền và cập nhật vị trí thử nghiệm, localStorage, sessionStorage và cookie của ứng dụng đều rỗng. Mã dùng `getCurrentPosition` theo thao tác bấm và giữ tọa độ trong biến của phiên. |
| AC-15 | Kiểm tra thao tác với ô tìm kiếm, nút định vị, điều khiển bản đồ, đóng mở danh sách, bảng kéo, ảnh tư liệu, kết quả rỗng và trạng thái mất mạng. |

Phần định vị dùng tọa độ của môi trường kiểm thử để tái lập kịch bản. Trình duyệt của người dùng cấp quyền và trả vị trí của thiết bị khi họ bấm nút. Bài kiểm thử không thay thế phép đo GPS tại hiện trường.
