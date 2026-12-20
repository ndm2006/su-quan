# Báo cáo kiểm thử thủ công – Sử Quán

Nhóm 57, lớp 173820. Website kiểm thử: https://su-quan.ndmuoi06.workers.dev/. Kết quả do thành viên nhóm cung cấp ngày 20/12/2026; phiên bản công khai tại thời điểm nghiệm thu. Thiết bị, trình duyệt và thời điểm chi tiết của lần kiểm thử ban đầu chưa được ghi lại. Ảnh trong thư mục minh chứng được chụp bổ sung trực tiếp trên website ngày 20/12/2026 và phản ánh trạng thái khi chụp.

**24 bước: 21 Pass, 1 Fail, 2 N/A, 0 chưa kiểm thử.** Tỷ lệ đạt trên 22 bước áp dụng là 95,45%; 21/24 bước tổng thể đạt (87,5%). N/A được tách khỏi tỷ lệ Pass/Fail.

## TC-01 – Tìm kiếm và khám phá nhân vật lịch sử

| Bước | Thao tác | Kết quả kỳ vọng | Kết quả |
|---|---|---|---|
| 1 | Mở trang chủ | Hiển thị đầy đủ | Pass |
| 2 | Tìm “Trần Hưng Đạo” | Kết quả nhân vật phù hợp | Pass |
| 3 | Tìm “tran hung dao” | Tìm được với từ khóa không dấu | Pass |
| 4 | Mở kết quả | Trang nhân vật đúng | Pass |
| 5 | Kiểm tra tên, ảnh, tiểu sử, đóng góp | Đầy đủ và đúng dữ liệu | **Fail** |
| 6 | Chọn sự kiện liên quan | Điều hướng đúng | Pass |
| 7 | Kiểm tra nguồn | Nguồn hiển thị, đường dẫn hoạt động nếu có | Pass |
| 8 | Tìm “xyz123” | Thông báo không tìm thấy, không lỗi | Pass |

Minh chứng bổ sung: [trang chủ](../docs/minh-chung-cuoi-ky/01-trang-chu.jpg), [kết quả tìm kiếm](../docs/minh-chung-cuoi-ky/07-tim-kiem.jpg), [hồ sơ Trần Hưng Đạo](../docs/minh-chung-cuoi-ky/08-nhan-vat.jpg). Bước 5 ghi nhận Fail, chưa có ghi chú chi tiết từ lần test ban đầu; ảnh bổ sung cho thấy hồ sơ dạng văn bản, cần đối chiếu yêu cầu ảnh đại diện và chất lượng nội dung. Chưa có kết quả kiểm thử lại bước lỗi.

## TC-02 – Khám phá sự kiện bằng bản đồ

| Bước | Thao tác | Kết quả kỳ vọng | Kết quả |
|---|---|---|---|
| 1 | Mở bản đồ | Bản đồ và điểm đánh dấu tải | Pass |
| 2 | Tìm Điện Biên Phủ | Kết quả đúng sự kiện | Pass |
| 3 | Chọn kết quả | Bản đồ đến địa danh tương ứng | Pass |
| 4 | Bấm điểm đánh dấu | Đúng thông tin tóm tắt | Pass |
| 5 | Mở chi tiết sự kiện | Nội dung khớp sự kiện | Pass |
| 6 | Chọn mốc thời gian | Bản đồ hiển thị theo mốc | N/A |
| 7 | Thay đổi mốc thời gian | Cập nhật điểm phù hợp | N/A |
| 8 | Chọn bộ lọc không có sự kiện | Trạng thái không dữ liệu, không lỗi | Pass |

Ghi nhận: người kiểm thử không tìm thấy bộ lọc mốc thời gian trên bản đồ. Dòng thời gian hiện nằm trong chi tiết địa danh/hồ sơ và danh mục theo thời kỳ, chưa có bằng chứng bộ lọc thời gian toàn bản đồ. Minh chứng bổ sung: [bản đồ](../docs/minh-chung-cuoi-ky/02-ban-do.jpg), [dòng thời gian của Văn Miếu](../docs/minh-chung-cuoi-ky/04-dong-thoi-gian.jpg), [danh mục chuyện lịch sử](../docs/minh-chung-cuoi-ky/09-chuyen-lich-su.jpg). Các ảnh bổ sung minh họa chức năng chung, không phải ảnh của lần kiểm thử Điện Biên Phủ.

## TC-03 – Khám phá địa danh theo địa phương

| Bước | Thao tác | Kết quả kỳ vọng | Kết quả |
|---|---|---|---|
| 1 | Mở khám phá địa danh | Giao diện tải | Pass |
| 2 | Từ chối vị trí | Vẫn sử dụng được | Pass |
| 3 | Chọn Hà Nội | Nhận đúng khu vực | Pass |
| 4 | Xác nhận tìm kiếm | Hiển thị địa danh khu vực | Pass |
| 5 | Chọn địa danh | Mở đúng thông tin | Pass |
| 6 | Kiểm tra nội dung và liên kết | Hiển thị đúng | Pass |
| 7 | Chuyển địa phương | Kết quả cập nhật | Pass |
| 8 | Tìm khu vực không có dữ liệu | Thông báo phù hợp | Pass |

Minh chứng bổ sung: [bản đồ Hà Nội](../docs/minh-chung-cuoi-ky/02-ban-do.jpg), [chi tiết Văn Miếu](../docs/minh-chung-cuoi-ky/03-dia-danh.jpg), [hồ sơ](../docs/minh-chung-cuoi-ky/05-ho-so.jpg).

## Tổng kết và kiểm thử tiếp theo

| Kịch bản | Pass | Fail | N/A |
|---|---:|---:|---:|
| TC-01 | 7 | 1 | 0 |
| TC-02 | 6 | 0 | 2 |
| TC-03 | 8 | 0 | 0 |
| Tổng | 21 | 1 | 2 |

Ưu tiên xác định chính xác thiếu sót dữ liệu/ảnh bước TC-01.5, sửa và chạy lại. Xác nhận phạm vi bộ lọc thời gian trên bản đồ trước khi bổ sung vào backlog. Các báo cáo kiểm thử tự động và môi trường chạy được mô tả tại [docs/kiem-thu.md](../docs/kiem-thu.md), [docs/mvp-kiem-thu.md](../docs/mvp-kiem-thu.md) và [README](../README.md).
