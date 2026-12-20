# Review chéo nhóm 26 – CampusShelf

Nhóm review: 57, lớp 173820. Ngày 20/12/2026. Đề tài nhóm 26: Hệ thống trao đổi tài liệu học tập sinh viên. Phiên bản demo hiển thị Version 2.0 tại [CampusShelf](https://ktpmud-hethongtraodoitailieusinhvienv3.onrender.com/). Nguồn: báo cáo cuối kỳ nhóm 26 (77 trang) do nhóm 57 cung cấp và trải nghiệm trực tiếp website công khai.

## 1. Phạm vi và phương pháp

Đọc báo cáo phần tổng quan, yêu cầu, User Story, BDD, kiểm thử, bảo mật, AI, kế hoạch và thông tin demo; trải nghiệm trang chủ và mục Khám phá dưới vai trò khách. Không sử dụng dữ liệu cá nhân, không tạo giao dịch thật, không sửa dữ liệu nhóm bạn. Mã nguồn và CI chưa được cung cấp để kiểm tra độc lập.

## 2. Kiểm tra trực tiếp

| Mã | Thao tác | Quan sát | Kết quả |
|---|---|---|---|
| RV01 | Mở trang chủ demo | Hiển thị tiêu đề CampusShelf, 17 tài liệu đang có, 4 hình thức trao đổi, đường dẫn khám phá, đăng tài liệu và đăng nhập. | Đạt |
| RV02 | Chọn Khám phá | Giao diện có bộ lọc từ khóa, hình thức, tình trạng, loại tài liệu, môn học, điểm hẹn, giá tối đa, sắp xếp; có hướng dẫn phương án khi không chia sẻ vị trí. | Đạt về giao diện |
| RV03 | Kiểm tra tìm/lọc dữ liệu | Tại lần quan sát, màn hình báo đang tải tài liệu; chưa xác minh kết quả lọc sau tải. | Chưa đủ minh chứng |
| RV04 | Đăng nhập, giao dịch, chat, OCR và quản trị | Các lối vào được mô tả trong báo cáo; chưa thực hiện các thao tác có thể phát sinh dữ liệu. | Chưa kiểm thử |

Minh chứng màn hình: [RV01 – trang chủ](../docs/minh-chung-cuoi-ky/N26-01-trang-chu.jpg), [RV02 – giao diện khám phá lúc đang tải](../docs/minh-chung-cuoi-ky/N26-02-kham-pha.jpg).

## 3. Điểm làm tốt

- Bài toán gắn sát nhu cầu trao đổi giáo trình thực tế của sinh viên, rõ các hình thức bán, tặng, đổi, cho mượn và điểm hẹn trong trường.
- Trang chủ giải thích được giá trị sản phẩm; bộ lọc phù hợp nghiệp vụ và có phương án khi người dùng từ chối vị trí.
- Báo cáo phân tích rõ nhóm tác nhân, FR/NFR (trang 7–13), User Story và BDD (trang 13–26), mẫu giao diện (trang 45–58), gắn với mục đích nghiệp vụ.
- Báo cáo ghi nhận 35/35 API test Pass và nêu đây không thay thế kiểm thử UI, tải hoặc AI (trang 64–65); có khảo sát 35 phản hồi, điểm hài lòng 4,37/5 (trang 68), kiểm tra bảo mật và số liệu hiệu năng (trang 65–67). Đây là kết quả nhóm 26 tự báo cáo.
- Có khai báo quy trình sử dụng AI, hạn chế của OCR và gợi ý, cùng phương án cho người dùng chỉnh tay (trang 67–72).

## 4. Vấn đề và đề xuất ưu tiên

| Ưu tiên | Vấn đề/Rủi ro | Đề xuất và tiêu chí nghiệm thu |
|---|---|---|
| P1 | Báo cáo mô tả demo có tài khoản quản trị dùng thử (trang 75). Nếu quyền thay đổi dữ liệu áp dụng trên cùng bản công khai, khách có thể thay đổi dữ liệu mẫu. | Cô lập sandbox demo, giới hạn quyền và có cơ chế phục hồi; thử truy cập tài nguyên quản trị bằng người dùng thường và xác minh bị từ chối. |
| P1 | Giao diện khám phá hiển thị trạng thái tải trong lần quan sát. Chưa đủ căn cứ kết luận lỗi. | Kiểm tra lại lần đầu truy cập trên mạng chậm, có timeout, thông báo lỗi và nút thử lại; ghi thời gian tải và ảnh trạng thái rỗng. |
| P2 | NFR đặt RPO/RTO, tỷ lệ sẵn sàng và mã hóa (trang 12); bằng chứng kiểm thử hiện tập trung vào một số endpoint (trang 65–67). | Bổ sung biên bản khôi phục bản sao, phạm vi đo uptime, kiểm chứng cấu hình bảo mật và kiểm thử phân quyền theo vai trò. |
| P2 | OCR AI có thể nhận diện sai và khảo sát mới đo cảm nhận người dùng (trang 67–68). | Lập tập ảnh bìa đối chứng với kết quả chuẩn, đo tỷ lệ đúng theo tên/tác giả/môn học, ghi ảnh lỗi và kiểm tra nhập thủ công. |
| P2 | Điểm hẹn tĩnh và chưa có app di động được nêu trong giới hạn (trang 74). | Ưu tiên luồng web mobile, thông báo rõ điểm hẹn và trạng thái giao dịch trước khi mở rộng nền tảng. |

## 5. Kết luận

CampusShelf có ý tưởng thực tiễn, giao diện rõ nhiệm vụ và hồ sơ nghiệp vụ tương đối đầy đủ. Đề nghị nhóm 26 xác minh tải/lọc trong bản demo, tăng minh chứng end-to-end và ghi nhận rủi ro thao tác quản trị trên môi trường thử nghiệm. Kết luận giới hạn ở tài liệu và các trang thực tế đã quan sát; chưa xác nhận độc lập số liệu API, hiệu năng, OCR hoặc toàn bộ luồng giao dịch.
