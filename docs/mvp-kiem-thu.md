# Kiểm thử Sử Quán MVP

Lần kiểm thử ngày 16/12/2026 trên Windows, Node.js 24.22.1, Chromium qua Microsoft Edge và Playwright. Playwright dùng ô vector OpenFreeMap thật cho nhóm tương tác bản đồ. Các ca ngoại lệ chặn dịch vụ hoặc giả lập phản hồi trình duyệt có chủ đích.

- `npm run build` biên dịch cả hai điểm vào. Vite báo dung lượng chunk MapLibre sau nén khoảng 312 kB. Trang nội dung dùng điểm vào riêng.
- `npm test` đã chạy xong 25 kịch bản, hai ca tích hợp bổ sung và kiểm tra dữ liệu. Bộ mẫu gồm 12 nhân vật, 31 địa danh, 29 sự kiện, 18 tuyến, 5 cặp ảnh và 5 câu chuyện. Tệp [test dữ liệu](../scripts/history-data-test.mjs) bao phủ chuẩn hóa, tính khoảng cách, polygon, tuyến, liên kết ID, dữ liệu thiếu, file ảnh và ghi công. Tệp [test trình duyệt](../scripts/history-browser-test.mjs) kiểm tra các thao tác thực tế.
- Đã mở trực tiếp 58 URL trên Vite Preview, gồm toàn bộ hồ sơ nhân vật, sự kiện, câu chuyện, thời kỳ, trang chủ, bộ sưu tập và URL mở hộp thoại địa danh. Lượt kiểm tra kết thúc thành công.
- Đo 500 lượt tìm kiếm với toàn bộ dữ liệu mẫu đã tải, không tính tải trang hoặc kết nối mạng. Node mất khoảng 8 ms trong một lượt chạy, tương đương khoảng 0,016 ms mỗi truy vấn. Con số này đo thuật toán tra cứu trong RAM, chưa bao gồm chi phí tải và hiển thị trên điện thoại thật.
- Ảnh minh họa dựa trên trình duyệt thật. Đặt `HISTORY_TEST_SCREENSHOTS=docs/mvp-screenshots` để tạo lại ảnh. Khi môi trường kiểm thử chặn ô nền, `HISTORY_ALLOW_OFFLINE=1` bỏ các phần kiểm tra trực tiếp lớp hình học và vẫn kiểm tra luồng dự phòng. Lượt đó không thay thế kiểm thử bản đồ thật.

## Kịch bản E2E

| Ca | Điều đã kiểm tra |
| --- | --- |
| TC-01 | Đi từ lối Lịch sử quanh bạn trên trang chủ tới bản đồ. |
| TC-02–03 | GPS mô phỏng trong Playwright, hỏi sau thao tác chủ động, cập nhật camera và xử lý từ chối. |
| TC-04–07 | Chọn Hà Nội và Ninh Bình, đổi bán kính, dùng dữ liệu đúng địa phương khi chọn toàn tỉnh. |
| TC-08–09 | Bật lớp tuyến, rê chuột và nhấn lên tuyến thật, kiểm tra bộ lọc làm nổi bật cùng ID. |
| TC-10–11 | Mở hồ sơ từ popup tên phố, tra cứu bí danh rồi mở lại đúng URL. |
| TC-12–13 | Nhấn ghim, mở chi tiết, dùng Escape và so sánh camera cùng bán kính. |
| TC-14–16 | Từ bộ sưu tập mở đúng hộp thoại, kéo slider bằng chuột, thay đổi bằng phím mũi tên. |
| TC-17–18 | URL trực tiếp, Back, phục hồi focus, kiểm tra nút chia sẻ và liên kết chỉ đường. |
| TC-19–20 | Tìm tiếng Việt bỏ dấu, mở tuyến đúng địa phương. |
| TC-21–22 | Chặn ảnh và OpenFreeMap, xem thông báo và đọc địa danh từ danh sách khi mất mạng. |
| TC-23 | Chèn bản ghi vào phản hồi mô-đun dữ liệu thử nghiệm. Danh sách, hồ sơ và tìm kiếm nhận bản ghi mới. |
| TC-24 | 360, 768, 1440 px, kiểm tra chiều rộng trang và popup, chạm thanh so sánh trên trình duyệt mô phỏng. |
| TC-25 | Trang cũ thuộc chuyên đề trả về trạng thái không tìm thấy. Bản đồ cũ chuyển tới bản đồ đang dùng, và Cổ Loa vẫn có bản ghi địa danh. |
| IN-01 | Duyệt giữa câu chuyện, sự kiện và địa danh, đối chiếu vai trò và liên kết trích nguồn. |
| IN-02 | Mô phỏng định vị hết giờ, trình duyệt không hỗ trợ và tọa độ có sai số lớn. |

## Ma trận truy vết

| Yêu cầu | Module | Phương thức xác minh | Kết quả |
| --- | --- | --- | --- |
| AC-01 | Khởi chạy | Build, máy chủ Vite và tải trang đầu | PASS |
| AC-02 | Hồi quy bản đồ | TC-02–09, TC-12, TC-22 và TC-25 trong phạm vi cập nhật | PASS |
| AC-03 | Trang chủ | TC-01 và bốn đích trong điều hướng từ homepage | PASS |
| AC-04 | Bản đồ thật | TC-04–09 với OpenFreeMap, ảnh bản đồ có ghi công | PASS |
| AC-05 | Tọa độ | UNIT kiểm tra biên, TC-12 nhấn ghim | PASS |
| AC-06 | Hình học tuyến | UNIT kiểm tra GeoJSON và nguồn hình học, TC-08 | PASS |
| AC-07 | Chọn toàn tuyến | TC-09 đọc bộ lọc và kiểm tra nhấn tuyến trực tiếp | PASS |
| AC-08 | Popup nhân vật | TC-09, ảnh số 04 | PASS |
| AC-09 | Hồ sơ chuẩn | TC-10 đúng href và trang đích | PASS |
| AC-10 | Cùng hồ sơ từ tuyến và tìm kiếm | TC-10–11, tải lại URL | PASS |
| AC-11 | Liên kết một chiều | TC-10 kiểm tra hồ sơ không có danh sách tuyến | PASS |
| AC-12 | GPS sau thao tác chủ động | TC-02 kiểm tra dấu vị trí chỉ xuất hiện sau click | PASS |
| AC-13 | GPS thành công | TC-02 kiểm tra marker và camera với tọa độ mô phỏng | PASS |
| AC-14 | GPS bị từ chối | TC-03, bộ chọn địa phương vẫn dùng được | PASS |
| AC-15 | Hà Nội và Ninh Bình | TC-04–05, đổi địa phương và danh sách | PASS |
| AC-16 | Bán kính | UNIT tính khoảng cách, TC-06 cập nhật số kết quả, TC-08 với lớp tuyến | PASS |
| AC-17 | Toàn tỉnh | UNIT theo vùng, TC-07 kiểm tra địa danh và hai tuyến trùng tên | PASS |
| AC-18 | Vị trí và tâm khám phá | TC-04–05 và TC-02 kiểm tra trạng thái và ký hiệu khác nhau | PASS |
| AC-19 | Khoảng cách theo ngữ cảnh | UNIT với đường và điểm, TC-04 và TC-02 | PASS |
| AC-20 | Các lớp bản đồ | TC-08 bật tắt địa danh, sự kiện và tên đường | PASS |
| AC-21 | Ghim mở popup | TC-12 nhấn trực tiếp lên canvas | PASS |
| AC-22 | Bộ sưu tập dùng popup chung | TC-14 mở cùng dialog có thanh so sánh | PASS |
| AC-23 | Khôi phục giao diện | TC-13, TC-14 và TC-18 kiểm tra camera, phạm vi, vị trí cuộn, focus | PASS |
| AC-24 | Back và URL chia sẻ | TC-17–18, clipboard thật trong trình duyệt kiểm thử | PASS |
| AC-25 | Một popup | TC-14 đếm dialog mở | PASS |
| AC-26 | Thanh trượt | TC-15 chuột, TC-16 bàn phím, TC-24 thao tác chạm mô phỏng | PASS |
| AC-27 | Thiếu ảnh hoặc dữ liệu | UNIT quan hệ và kiểu dữ liệu, TC-21 và TC-17 URL sai | PASS |
| AC-28 | Liên kết nội dung | IN-01 và TC-10 | PASS |
| AC-29 | Tọa độ chỉ đường | TC-17 kiểm tra tọa độ trong liên kết Đền Ngọc Sơn, kiểm tra nút dựa trên cờ xác minh | PASS |
| AC-30 | Phân loại vai trò | IN-01 đối chiếu thực tế, tưởng niệm, đại diện và ước lượng | PASS |
| AC-31 | Tìm có dấu và không dấu | UNIT và TC-19 | PASS |
| AC-32 | Tìm tên đường | TC-20 chọn đúng tuyến và TC-10 mở đúng nhân vật | PASS |
| AC-33 | Catalog chung | UNIT kiểm tra tham chiếu và TC-23 kiểm tra nhiều màn hình | PASS |
| AC-34 | Bổ sung dữ liệu | TC-23 chỉ thay bản ghi trong mô-đun dữ liệu | PASS |
| AC-35 | Đọc trực tiếp URL | TC-11, TC-17 và kiểm tra preview | PASS |
| AC-36 | Luồng và dữ liệu thật | TC-01, TC-04–09, TC-14–20 và IN-01 | PASS |
| AC-37 | GPS cá nhân | TC-02 kiểm tra URL và bộ nhớ, đối chiếu đường gọi GPS trong mã | PASS |
| AC-38 | Nguồn tham khảo | UNIT kiểm tra media và nguồn, IN-01 kiểm tra hiển thị | PASS |
| AC-39 | Desktop và mobile | TC-24 cùng ảnh ở 360, 768 và 1440 px | PASS |
| AC-40 | Mất mạng, không có dữ liệu, lỗi nền | TC-22, IN-02, kết quả trống trong UNIT và URL sai TC-17 | PASS |

## Ảnh kiểm tra

- [Trang chủ desktop](mvp-screenshots/01-trang-chu.png) · [Trang chủ 360 px](mvp-screenshots/11-trang-chu-360.png)
- [Bản đồ](mvp-screenshots/02-ban-do.png) · [Chọn địa phương](mvp-screenshots/03-chon-dia-phuong.png) · [Tuyến và popup nhân vật](mvp-screenshots/04-tuyen-pho.png)
- [Hồ sơ nhân vật](mvp-screenshots/05-ho-so.png) · [Hộp thoại địa danh](mvp-screenshots/06-dia-danh.png) · [Hộp thoại 360 px](mvp-screenshots/12-dia-danh-360.png)
- [Xưa và nay](mvp-screenshots/07-xua-va-nay.png) · [Ảnh so sánh](mvp-screenshots/08-so-sanh.png) · [Chuyện lịch sử](mvp-screenshots/09-chuyen-lich-su.png) · [Tìm kiếm](mvp-screenshots/10-tim-kiem.png)
- [Bản đồ 360 px](mvp-screenshots/13-ban-do-360.png) · [Bản đồ 768 px](mvp-screenshots/13-ban-do-768.png) · [Bản đồ 1440 px](mvp-screenshots/13-ban-do-1440.png)

## Giới hạn chưa giải quyết

- Kiểm thử GPS thật trên thiết bị người dùng chưa thực hiện. Các kiểm tra GPS dùng Playwright và tọa độ mô phỏng được khai báo trong test. Cảm ứng được kiểm tra trong trình duyệt mô phỏng.
- Độ phủ tuyến tập trung ở trung tâm Hà Nội, Thanh Xuân và khu vực Hoa Lư, Ninh Bình. Mười tuyến Hà Nội dùng đoạn từ ô vector giản lược ở mức 14. Các đoạn mở rộng ngoài bộ dữ liệu có thể chưa xuất hiện.
- Núi Mã Yên chưa có ghim riêng. Tư liệu hiện có mô tả vị trí tương đối trong khu Hoa Lư.
- Giờ mở cửa, vé, khả năng tiếp cận và niên đại chính xác của một số ảnh đang chờ xác minh. Những tọa độ đại diện hoặc chỉ biết tương đối hiển thị ghi chú và có thể không có nút chỉ đường.
- OpenFreeMap cần kết nối mạng. Phiên trang đã tải cho phép xem danh sách khi mất mạng. MVP chưa cung cấp một bản đồ offline đầy đủ.
- Bản đồ nền Liberty đôi lúc phát cảnh báo về trường thiếu trong bộ lọc biển đường, biểu tượng hoặc lượt tải phông. Bản đồ và các lớp lịch sử vẫn hiện trong các ca có kết nối. MapLibre dùng phông cục bộ cho ký tự tải lỗi.
