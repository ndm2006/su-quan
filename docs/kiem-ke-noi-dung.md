# Kiểm kê hồ sơ Sử Quán sau đợt mở rộng

Danh mục công khai dùng chung Cloudflare D1 với Admin. Các hồ sơ được cập nhật bằng migration có phiên bản, không thay ID hay ghi đè bài đã được quản trị viên biên tập.

| Loại | Nòng cốt | Tổng |
| --- | ---: | ---: |
| Sự kiện | 25 | 36 |
| Địa danh | 25 | 40 |
| Nhân vật | 18 | 18 |
| Tên đường | 13 | 21 |
| Chuyên đề | 10 | 10 |
| Thời kỳ | 9 | 9 |

Có 16 hồ sơ mới (6 nhân vật, 2 địa danh, 3 tuyến đường, 5 chuyên đề), 108 hồ sơ được tạo hoặc mở rộng nội dung và 25 sự kiện được bổ sung quan hệ. Hồ sơ Văn Miếu mẫu được giữ nguyên.

## Phạm vi và mức độ hoàn thiện

- Mỗi bài có dẫn nhập, nội dung theo mục, kết luận, nguồn và liên kết đi/đến. Các mốc có dữ liệu vị trí được đưa vào bản đồ; 3 tuyến mới lấy hình học từ các ô vector OpenFreeMap ngày 14/12/2026, theo dữ liệu OpenStreetMap. Lam Kinh và Núi Bân có điểm đại diện có nguồn tọa độ.
- Một số bài mới được viết ở dạng đọc nhanh, ngắn hơn khoảng từ khuyến nghị trong kế hoạch biên tập. Số từ ở bảng cho phép tiếp tục mở rộng khi có thêm nguồn chuyên biệt; không nên bổ sung chi tiết khi chưa có căn cứ.
- Nguồn hình học xác minh các đoạn có tên trên bản đồ hiện đại. Ngày đặt tên, lịch sử đổi tên và phạm vi hành chính của từng tuyến cần văn bản địa phương. Các ảnh mới chưa rõ quyền sử dụng không được thêm vào kho.
- Bộ kiểm thử profile-audit xác nhận nguồn có tên/URL, trích dẫn hợp lệ, quan hệ không lỗi, mọi hồ sơ có liên kết đến, và bản xuất bản đồng bộ giữa hai giao diện. Việc kiểm tra tình trạng URL không thay cho việc thẩm định sử liệu chi tiết.

## Danh sách hồ sơ

Số từ tính riêng phần dẫn nhập, đoạn nội dung, kết luận; bỏ tiêu đề và timeline. Các quan hệ dùng ID trong cơ sở dữ liệu. Vị trí là mã địa danh hoặc địa phương của hình học.

| ID | Loại | Hồ sơ | Nòng cốt | Từ | Nguồn | ID liên quan | Bản đồ |
| ---: | --- | --- | --- | ---: | ---: | --- | --- |
| 44 | Sự kiện | [Thành lập nước Đại Cồ Việt năm 968](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/dai-co-viet) | Có | 686 | 4 | 1151, 32, 21, 22, 45, 46, 91, 97 | hoa-lu, den-vua-dinh |
| 45 | Sự kiện | [Chuyển giao quyền lực Đinh – Tiền Lê năm 980](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/le-hoan-len-ngoi) | Có | 685 | 4 | 33, 21, 46, 23, 32, 44, 91, 97 | hoa-lu, den-vua-le |
| 46 | Sự kiện | [Dời đô Hoa Lư – Thăng Long năm 1010](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/doi-do) | Có | 694 | 3 | 34, 11, 21, 45, 47, 91, 98 | hoang-thanh, hoa-lu |
| 47 | Sự kiện | [Xây dựng Văn Miếu năm 1070](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/dung-van-mieu) | Có | 664 | 4 | 46, 10, 48, 49, 52, 98 | van-mieu |
| 48 | Sự kiện | [Thành lập Quốc Tử Giám năm 1076](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/quoc-tu-giam) | Có | 657 | 4 | 35, 47, 10, 49, 52, 92, 98 | van-mieu |
| 49 | Sự kiện | [Chu Văn An và giáo dục thời Trần](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/chu-van-an-day-hoc) | Có | 682 | 3 | 35, 48, 10, 52, 73, 92, 98 | van-mieu |
| 50 | Sự kiện | [Khởi nghĩa Lam Sơn và sự ra đời nhà Lê sơ](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/lam-son) | Có | 674 | 3 | 37, 38, 28, 11, 25, 51, 52, 99, 1159 | hoang-thanh, den-vua-le-ha-noi |
| 51 | Sự kiện | [Giải oan cho Nguyễn Trãi năm 1464](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/giai-oan-nguyen-trai) | Có | 680 | 3 | 36, 26, 38, 11, 50, 52, 99 | hoang-thanh, nha-tho-nguyen-trai |
| 52 | Sự kiện | [Khởi dựng bia Tiến sĩ tại Văn Miếu năm 1484](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/bia-tien-si) | Có | 690 | 3 | 36, 10, 48, 47, 49, 51, 99, 1168 | van-mieu |
| 53 | Sự kiện | [Chiến thắng Ngọc Hồi – Đống Đa năm 1789](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/ngoc-hoi-dong-da) | Có | 669 | 3 | 15, 39, 30, 70, 101, 1153, 1160, 1170 | dong-da, chua-boc |
| 54 | Sự kiện | [Khánh thành cầu Long Biên năm 1902](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/cau-long-bien) | Có | 689 | 3 | 13, 59, 93, 103 | long-bien |
| 55 | Sự kiện | [Đông Kinh Nghĩa Thục năm 1907](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/dong-kinh-nghia-thuc) | Có | 685 | 3 | 42, 29, 1155, 40, 41, 94, 103 | hang-dao |
| 56 | Sự kiện | [Cách mạng Tháng Tám năm 1945](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/tong-khoi-nghia) | Có | 677 | 3 | 31, 4, 58, 5, 95, 104 | quang-truong-cach-mang, bac-bo-phu |
| 57 | Sự kiện | [Soạn thảo Tuyên ngôn Độc lập](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/soan-tuyen-ngon) | Bổ trợ | 151 | 5 | 3, 8, 43, 58, 95, 104 | hang-ngang |
| 58 | Sự kiện | [Soạn thảo và công bố Tuyên ngôn Độc lập](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/cong-bo-tuyen-ngon) | Có | 693 | 4 | 3, 43, 8, 56, 95, 104, 1156 | hang-ngang, ba-dinh |
| 59 | Sự kiện | [Tiếp quản và giải phóng Thủ đô 10/10/1954](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/giai-phong-thu-do) | Có | 672 | 4 | 1156, 13, 4, 11, 54, 104 | hoang-thanh, long-bien, bac-bo-phu |
| 60 | Sự kiện | [Trùng tu đền Ngọc Sơn](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/ngoc-son) | Bổ trợ | 129 | 1 | 1, 28, 102 | ngoc-son |
| 61 | Sự kiện | [Cuộc vượt ngục đêm Giáng sinh](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/hoa-lo) | Bổ trợ | 135 | 1 | 2, 104 | hoa-lo |
| 62 | Sự kiện | [Kỳ họp đầu tiên của Quốc hội khóa I](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/nha-hat) | Bổ trợ | 141 | 5 | 5, 8, 43, 58, 104 | nha-hat |
| 63 | Sự kiện | [Khánh thành Bảo tàng Louis Finot](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/bao-tang) | Bổ trợ | 138 | 1 | 5, 6, 103 | bao-tang |
| 64 | Sự kiện | [Dấu tích của cửa ô Đông Hà](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/o-quan) | Bổ trợ | 138 | 1 | 7, 11, 100 | o-quan |
| 65 | Sự kiện | [Xây dựng Kỳ đài](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/cot-co) | Bổ trợ | 145 | 1 | 9, 11, 18, 102 | cot-co |
| 66 | Sự kiện | [Khởi dựng chùa Diên Hựu](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/mot-cot) | Bổ trợ | 126 | 1 | 11, 12, 98 | mot-cot |
| 67 | Sự kiện | [Đúc tượng Huyền Thiên Trấn Vũ](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/quan-thanh) | Bổ trợ | 131 | 1 | 14, 16, 100 | quan-thanh |
| 68 | Sự kiện | [Dời chùa ra đảo hồ Tây](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/tran-quoc) | Bổ trợ | 130 | 1 | 14, 16, 100 | tran-quoc |
| 69 | Sự kiện | [Sự hình thành Âu Lạc và thành Cổ Loa](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/co-loa) | Có | 767 | 3 | 1151, 17, 96, 1161 | co-loa |
| 70 | Sự kiện | [Thành lập triều Nguyễn và Huế trở thành kinh đô](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/hue) | Có | 668 | 3 | 18, 53, 71, 102, 1153, 1154, 1164 | hue |
| 71 | Sự kiện | [Hội An phát triển thành thương cảng quốc tế](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/hoi-an) | Có | 701 | 3 | 19, 70, 100, 1154, 1169 | hoi-an |
| 72 | Sự kiện | [Hình thành trung tâm đền tháp Mỹ Sơn](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/my-son) | Bổ trợ | 133 | 1 | 19, 20, 98 | my-son |
| 1151 | Sự kiện | [Chiến thắng Bạch Đằng năm 938](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/bach-dang-938) | Có | 682 | 3 | 17, 1152, 1145, 44, 69, 96, 1162, 1167 | bach-dang-giang |
| 1152 | Sự kiện | [Chiến thắng Bạch Đằng thời Trần năm 1288](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/bach-dang-1288) | Có | 682 | 4 | 1158, 1145, 1151, 45, 98, 1163, 1167 | bai-coc-yen-giang, bach-dang-giang |
| 1153 | Sự kiện | [Chiến thắng Rạch Gầm – Xoài Mút năm 1785](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/rach-gam-xoai-mut) | Có | 686 | 3 | 39, 53, 70, 101, 1146, 1164, 1170 | rach-gam-xoai-mut |
| 1154 | Sự kiện | [Liên quân Pháp – Tây Ban Nha tấn công Đà Nẵng](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/da-nang-1858) | Có | 667 | 3 | 1147, 55, 70, 102, 1155, 1165 | thanh-dien-hai |
| 1155 | Sự kiện | [Phong trào Đông Du](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/dong-du) | Có | 707 | 3 | 40, 41, 1150, 55, 94, 103 | nha-luu-niem-phan-boi-chau |
| 1156 | Sự kiện | [Chiến dịch Điện Biên Phủ năm 1954](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/dien-bien-phu) | Có | 689 | 5 | 1148, 58, 59, 104, 1157, 1166, 1171 | doi-a1 |
| 1157 | Sự kiện | [Tổng tiến công mùa Xuân và kết thúc chiến tranh năm 1975](https://su-quan.ndmuoi06.workers.dev/ho-so/su-kien/mua-xuan-1975) | Có | 685 | 4 | 58, 104, 1149, 1156 | dinh-doc-lap |
| 32 | Nhân vật | [Đinh Tiên Hoàng](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/dinh-tien-hoang) | Có | 244 | 6 | 21, 22, 33, 44, 45, 74, 97 | den-vua-dinh |
| 33 | Nhân vật | [Lê Đại Hành](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/le-dai-hanh) | Có | 221 | 5 | 34, 21, 23, 32, 45, 85, 97 | den-vua-le |
| 34 | Nhân vật | [Lý Công Uẩn](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/ly-cong-uan) | Có | 228 | 6 | 11, 21, 33, 46, 79, 91, 98 | hoang-thanh |
| 35 | Nhân vật | [Chu Văn An](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/chu-van-an) | Có | 231 | 5 | 10, 48, 49, 73, 92, 98 | van-mieu |
| 36 | Nhân vật | [Lê Thánh Tông](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/le-thanh-tong) | Có | 213 | 9 | 38, 10, 37, 51, 52, 77, 99, 1168 | van-mieu |
| 37 | Nhân vật | [Lê Lợi](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/le-loi) | Có | 250 | 6 | 38, 11, 28, 36, 50, 76, 99, 1159 | lam-kinh |
| 38 | Nhân vật | [Nguyễn Trãi](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/nguyen-trai) | Có | 256 | 5 | 37, 36, 11, 26, 50, 51, 80, 99 | nha-tho-nguyen-trai |
| 39 | Nhân vật | [Quang Trung](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/quang-trung) | Có | 219 | 8 | 1160, 15, 53, 83, 101, 1146, 1153, 1170 | nui-ban |
| 40 | Nhân vật | [Phan Bội Châu](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/phan-boi-chau) | Có | 208 | 4 | 41, 42, 81, 103, 1150, 1155 | nha-luu-niem-phan-boi-chau |
| 41 | Nhân vật | [Phan Châu Trinh](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/phan-chau-trinh) | Có | 212 | 5 | 40, 29, 42, 55, 82, 103, 1155 | — |
| 42 | Nhân vật | [Lương Văn Can](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/luong-van-can) | Có | 201 | 5 | 78, 29, 40, 41, 55, 94, 103 | hang-dao |
| 43 | Nhân vật | [Hồ Chí Minh](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/ho-chi-minh) | Có | 217 | 7 | 3, 5, 8, 56, 57, 58, 62, 95, 104, 1166 | hang-ngang |
| 1161 | Nhân vật | [An Dương Vương](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/an-duong-vuong) | Có | 256 | 4 | 17, 69, 96 | co-loa |
| 1162 | Nhân vật | [Ngô Quyền](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/ngo-quyen) | Có | 235 | 7 | 17, 32, 1145, 1151, 1167 | bach-dang-giang |
| 1163 | Nhân vật | [Trần Hưng Đạo](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/tran-hung-dao) | Có | 224 | 4 | 1158, 98, 1145, 1152, 1167, 1172 | bai-coc-yen-giang |
| 1164 | Nhân vật | [Gia Long](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/gia-long) | Có | 226 | 6 | 39, 102, 18, 70, 1153 | hue |
| 1165 | Nhân vật | [Nguyễn Tri Phương](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/nguyen-tri-phuong) | Có | 237 | 5 | 1147, 11, 18, 102, 1154 | thanh-dien-hai |
| 1166 | Nhân vật | [Võ Nguyên Giáp](https://su-quan.ndmuoi06.workers.dev/ho-so/nhan-vat/vo-nguyen-giap) | Có | 224 | 6 | 43, 1148, 1156, 1171, 1173 | doi-a1 |
| 96 | Thời kỳ | [Thời dựng nước và Bắc thuộc](https://su-quan.ndmuoi06.workers.dev/ho-so/thoi-ky/co-dai) | Có | 244 | 8 | 1162, 17, 69, 1145, 1151, 1161 | — |
| 97 | Thời kỳ | [Đinh – Tiền Lê](https://su-quan.ndmuoi06.workers.dev/ho-so/thoi-ky/dinh-tien-le) | Có | 198 | 6 | 21, 22, 23, 32, 33, 44, 45 | — |
| 98 | Thời kỳ | [Lý – Trần](https://su-quan.ndmuoi06.workers.dev/ho-so/thoi-ky/ly-tran) | Có | 226 | 11 | 35, 10, 11, 12, 20, 21, 34, 46, 47, 48, 49, 66, 72, 1152, 1163 | — |
| 99 | Thời kỳ | [Lê sơ](https://su-quan.ndmuoi06.workers.dev/ho-so/thoi-ky/le-so) | Có | 201 | 10 | 37, 38, 36, 10, 11, 25, 26, 50, 51, 52, 1159 | — |
| 100 | Thời kỳ | [Lê Trung hưng](https://su-quan.ndmuoi06.workers.dev/ho-so/thoi-ky/le-trung-hung) | Có | 225 | 5 | 7, 14, 16, 19, 64, 67, 68, 71, 1169 | — |
| 101 | Thời kỳ | [Tây Sơn](https://su-quan.ndmuoi06.workers.dev/ho-so/thoi-ky/tay-son) | Có | 209 | 9 | 39, 1160, 15, 30, 53, 1153, 1170 | — |
| 102 | Thời kỳ | [Triều Nguyễn](https://su-quan.ndmuoi06.workers.dev/ho-so/thoi-ky/nguyen) | Có | 209 | 8 | 1164, 1, 9, 18, 60, 65, 70, 1147, 1154, 1165 | — |
| 103 | Thời kỳ | [Việt Nam đầu thế kỷ XX](https://su-quan.ndmuoi06.workers.dev/ho-so/thoi-ky/can-dai) | Có | 201 | 7 | 13, 1155, 55, 40, 41, 42, 6, 29, 54, 63 | — |
| 104 | Thời kỳ | [Độc lập và kháng chiến](https://su-quan.ndmuoi06.workers.dev/ho-so/thoi-ky/doc-lap) | Có | 221 | 18 | 2, 3, 4, 5, 8, 11, 31, 43, 56, 57, 58, 59, 61, 62, 1148, 1149, 1156, 1157, 1166 | — |
| 1 | Địa danh | [Đền Ngọc Sơn](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/ngoc-son) | Bổ trợ | 168 | 1 | 10, 28, 60, 102 | ngoc-son |
| 2 | Địa danh | [Nhà tù Hỏa Lò](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/hoa-lo) | Bổ trợ | 175 | 1 | 11, 59, 61, 104 | hoa-lo |
| 3 | Địa danh | [Nhà 48 Hàng Ngang](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/hang-ngang) | Có | 176 | 4 | 8, 43, 57, 58, 95 | hang-ngang |
| 4 | Địa danh | [Bắc Bộ phủ](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/bac-bo-phu) | Có | 178 | 4 | 3, 5, 31, 56, 95 | bac-bo-phu |
| 5 | Địa danh | [Nhà hát Lớn Hà Nội](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/nha-hat) | Có | 177 | 8 | 4, 31, 56, 59, 62 | nha-hat |
| 6 | Địa danh | [Bảo tàng Lịch sử quốc gia](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/bao-tang) | Bổ trợ | 164 | 1 | 5, 11, 17, 63, 103 | bao-tang |
| 7 | Địa danh | [Ô Quan Chưởng](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/o-quan) | Bổ trợ | 164 | 1 | 11, 28, 64, 100 | o-quan |
| 8 | Địa danh | [Quảng trường Ba Đình](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/ba-dinh) | Có | 171 | 7 | 43, 4, 3, 56, 58, 95 | ba-dinh |
| 9 | Địa danh | [Cột cờ Hà Nội](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/cot-co) | Bổ trợ | 147 | 1 | 11, 18, 59, 65, 102 | cot-co |
| 10 | Địa danh | [Văn Miếu – Quốc Tử Giám](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/van-mieu) | Có | 938 | 6 | 47, 48, 36, 35, 52, 73, 49, 11, 92 | van-mieu |
| 11 | Địa danh | [Hoàng thành Thăng Long](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/hoang-thanh) | Có | 178 | 7 | 9, 10, 34, 46, 50, 51, 59, 91 | hoang-thanh |
| 12 | Địa danh | [Chùa Một Cột](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/mot-cot) | Bổ trợ | 153 | 1 | 8, 11, 66, 98 | mot-cot |
| 13 | Địa danh | [Cầu Long Biên](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/long-bien) | Có | 181 | 4 | 54, 93, 103 | long-bien |
| 14 | Địa danh | [Đền Quán Thánh](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/quan-thanh) | Bổ trợ | 146 | 1 | 100, 11, 16, 67 | quan-thanh |
| 15 | Địa danh | [Gò Đống Đa](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/dong-da) | Có | 161 | 3 | 39, 30, 1160, 53, 1170 | dong-da |
| 16 | Địa danh | [Chùa Trấn Quốc](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/tran-quoc) | Bổ trợ | 153 | 1 | 12, 14, 68, 100 | tran-quoc |
| 17 | Địa danh | [Khu di tích Cổ Loa](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/co-loa) | Có | 210 | 8 | 1162, 69, 96, 1161 | co-loa |
| 18 | Địa danh | [Hoàng thành Huế](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/hue) | Có | 157 | 3 | 1164, 70, 102, 1160, 1165 | hue |
| 19 | Địa danh | [Phố cổ Hội An](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/hoi-an) | Có | 179 | 4 | 18, 20, 71, 100, 1169 | hoi-an |
| 20 | Địa danh | [Thánh địa Mỹ Sơn](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/my-son) | Bổ trợ | 156 | 1 | 19, 72, 98 | my-son |
| 21 | Địa danh | [Cố đô Hoa Lư](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/hoa-lu) | Có | 170 | 7 | 22, 23, 44, 45, 46, 91 | hoa-lu |
| 22 | Địa danh | [Đền vua Đinh Tiên Hoàng](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/den-vua-dinh) | Có | 166 | 5 | 21, 23, 32, 44, 74 | den-vua-dinh |
| 23 | Địa danh | [Đền vua Lê Đại Hành](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/den-vua-le) | Bổ trợ | 140 | 4 | 21, 22, 33, 45 | den-vua-le |
| 24 | Địa danh | [Núi Non Nước](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/non-nuoc) | Bổ trợ | 146 | 1 | 27, 21, 98 | non-nuoc |
| 25 | Địa danh | [Đền vua Lê và khu tưởng niệm Lê Thái Tổ](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/den-vua-le-ha-noi) | Bổ trợ | 144 | 5 | 37, 28, 50, 76, 1159 | den-vua-le-ha-noi |
| 26 | Địa danh | [Nhà thờ Nguyễn Trãi tại Nhị Khê](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/nha-tho-nguyen-trai) | Có | 171 | 6 | 38, 36, 50, 51, 80 | nha-tho-nguyen-trai |
| 27 | Địa danh | [Đền Trương Hán Siêu](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/den-truong-han-sieu) | Bổ trợ | 151 | 6 | 24, 98, 1145, 1152 | den-truong-han-sieu |
| 28 | Địa danh | [Hồ Hoàn Kiếm](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/ho-hoan-kiem) | Có | 165 | 4 | 37, 1, 76, 25, 50, 74 | ho-hoan-kiem |
| 29 | Địa danh | [Phố Hàng Đào](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/hang-dao) | Có | 175 | 4 | 42, 28, 55, 78, 94 | hang-dao |
| 30 | Địa danh | [Chùa Bộc](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/chua-boc) | Bổ trợ | 157 | 4 | 39, 15, 53 | chua-boc |
| 31 | Địa danh | [Quảng trường Cách mạng Tháng Tám](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/quang-truong-cach-mang) | Bổ trợ | 156 | 4 | 4, 5, 56, 95 | quang-truong-cach-mang |
| 1145 | Địa danh | [Khu di tích Bạch Đằng Giang](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/bach-dang-giang) | Có | 183 | 6 | 1162, 1151, 1152, 1158, 1163, 1167 | bach-dang-giang |
| 1146 | Địa danh | [Khu di tích Rạch Gầm – Xoài Mút](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/rach-gam-xoai-mut) | Có | 161 | 3 | 39, 1153, 1160, 1164, 1170 | rach-gam-xoai-mut |
| 1147 | Địa danh | [Thành Điện Hải](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/thanh-dien-hai) | Có | 161 | 4 | 1165, 18, 102, 1154 | thanh-dien-hai |
| 1148 | Địa danh | [Đồi A1 – Điện Biên Phủ](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/doi-a1) | Có | 167 | 6 | 1166, 1156, 1171, 1173 | doi-a1 |
| 1149 | Địa danh | [Dinh Độc Lập](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/dinh-doc-lap) | Có | 177 | 5 | 104, 1157, 1174 | dinh-doc-lap |
| 1150 | Địa danh | [Nhà lưu niệm Phan Bội Châu tại Huế](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/nha-luu-niem-phan-boi-chau) | Có | 179 | 4 | 1155, 40, 41, 81 | nha-luu-niem-phan-boi-chau |
| 1158 | Địa danh | [Bãi cọc Yên Giang](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/bai-coc-yen-giang) | Có | 167 | 4 | 1145, 1152, 1163, 1167 | bai-coc-yen-giang |
| 1159 | Địa danh | [Khu di tích Lam Kinh](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/lam-kinh) | Có | 179 | 5 | 37, 11, 38, 50, 99 | thanh-hoa, lam-kinh |
| 1160 | Địa danh | [Núi Bân](https://su-quan.ndmuoi06.workers.dev/ho-so/dia-danh/nui-ban) | Có | 159 | 4 | 39, 15, 53, 1146, 1170 | hue, nui-ban |
| 91 | Chuyên đề | [Vì sao kinh đô chuyển từ Hoa Lư ra Thăng Long?](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/vi-sao-doi-do) | Có | 324 | 7 | 11, 21, 32, 33, 34, 44, 46 | hoa-lu |
| 92 | Chuyên đề | [Vì sao nhiều trường học mang tên Chu Văn An?](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/ten-chu-van-an) | Có | 240 | 5 | 35, 10, 48, 49, 73 | van-mieu |
| 93 | Chuyên đề | [Cầu Long Biên đã thay đổi chuyện qua sông ra sao?](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/qua-cau-long-bien) | Có | 226 | 3 | 13, 54, 103 | long-bien |
| 94 | Chuyên đề | [Một lớp học ở phố Hàng Đào đã dạy những điều gì?](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/lop-hoc-hang-dao) | Có | 231 | 6 | 42, 41, 40, 29, 55, 78 | hang-dao |
| 95 | Chuyên đề | [Tuyên ngôn Độc lập đã đi từ Hàng Ngang đến Ba Đình ra sao?](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/tu-hang-ngang-den-ba-dinh) | Có | 254 | 7 | 4, 43, 3, 5, 8, 56, 57, 58 | hang-ngang |
| 1167 | Chuyên đề | [Hai trận Bạch Đằng cách nhau 350 năm có gì khác nhau?](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/hai-tran-bach-dang) | Có | 284 | 6 | 1162, 1158, 1145, 1151, 1152, 1163 | bach-dang-giang |
| 1168 | Chuyên đề | [82 tấm bia Tiến sĩ có thể kể những câu chuyện nào?](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/bia-tien-si) | Có | 239 | 5 | 36, 10, 35, 48, 52 | van-mieu |
| 1169 | Chuyên đề | [Vì sao thương nhân từ nhiều nước từng tìm đến Hội An?](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/thuong-cang-hoi-an) | Có | 258 | 4 | 18, 19, 20, 71, 100 | hoi-an |
| 1170 | Chuyên đề | [Theo dấu Quang Trung từ Rạch Gầm đến Gò Đống Đa](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/theo-dau-quang-trung) | Có | 250 | 9 | 1160, 39, 15, 30, 53, 1146, 1153 | nui-ban |
| 1171 | Chuyên đề | [Những người dân và công việc hậu cần phía sau Điện Biên Phủ](https://su-quan.ndmuoi06.workers.dev/ho-so/bai-viet/hau-can-dien-bien-phu) | Có | 283 | 6 | 104, 1148, 1156, 1166, 1173 | doi-a1 |
| 73 | Tên đường | [Phố Chu Văn An](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-chu-van-an) | Có | 175 | 5 | 35, 10, 92 | — |
| 74 | Tên đường | [Phố Đinh Tiên Hoàng](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-dinh-tien-hoang) | Có | 199 | 6 | 21, 22, 28, 32 | — |
| 75 | Tên đường | [Phố Lê Đại Hành](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-le-dai-hanh) | Bổ trợ | 169 | 5 | 33, 21, 23, 85 | — |
| 76 | Tên đường | [Phố Lê Thái Tổ](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-le-thai-to) | Có | 174 | 4 | 37, 25, 28, 1159 | — |
| 77 | Tên đường | [Phố Lê Thánh Tông](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-le-thanh-tong) | Bổ trợ | 171 | 7 | 10, 36, 1168 | — |
| 78 | Tên đường | [Phố Lương Văn Can](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-luong-van-can) | Có | 172 | 4 | 42, 28, 29, 94 | — |
| 79 | Tên đường | [Phố Lý Thái Tổ](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-ly-thai-to) | Có | 171 | 4 | 34, 11, 21, 91 | — |
| 80 | Tên đường | [Đường Nguyễn Trãi](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-nguyen-trai) | Có | 182 | 6 | 38, 26, 1159 | — |
| 81 | Tên đường | [Phố Phan Bội Châu](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-phan-boi-chau) | Có | 171 | 4 | 40, 41, 1150 | — |
| 82 | Tên đường | [Phố Phan Chu Trinh](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-phan-chu-trinh) | Có | 167 | 5 | 41, 40, 42 | — |
| 83 | Tên đường | [Phố Quang Trung](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-quang-trung) | Có | 163 | 7 | 39, 15, 1160, 1170 | — |
| 84 | Tên đường | [Đường Đinh Tiên Hoàng](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ninh-binh-dinh-tien-hoang) | Bổ trợ | 165 | 6 | 32, 21, 22, 74 | — |
| 85 | Tên đường | [Đường Lê Đại Hành](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ninh-binh-le-dai-hanh) | Có | 165 | 5 | 21, 22, 23, 33 | — |
| 86 | Tên đường | [Đường Lê Thái Tổ](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ninh-binh-le-thai-to) | Bổ trợ | 167 | 4 | 37, 25, 76, 1159 | — |
| 87 | Tên đường | [Đường Lê Thánh Tông](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ninh-binh-le-thanh-tong) | Bổ trợ | 158 | 4 | 36, 10, 77, 1168 | — |
| 88 | Tên đường | [Đường Lý Thái Tổ](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ninh-binh-ly-thai-to) | Bổ trợ | 154 | 4 | 34, 11, 21, 91 | — |
| 89 | Tên đường | [Đường Nguyễn Trãi](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ninh-binh-nguyen-trai) | Bổ trợ | 160 | 6 | 38, 26, 80, 1159 | — |
| 90 | Tên đường | [Đường Phan Chu Trinh](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ninh-binh-phan-chu-trinh) | Bổ trợ | 162 | 5 | 41, 40, 42, 82 | — |
| 1172 | Tên đường | [Phố Trần Hưng Đạo](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-tran-hung-dao) | Có | 160 | 5 | 1163, 1145, 1158, 1167 | — |
| 1173 | Tên đường | [Phố Điện Biên Phủ](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/ha-noi-dien-bien-phu) | Có | 178 | 9 | 1166, 9, 1148, 1171 | — |
| 1174 | Tên đường | [Đường Cách Mạng Tháng Tám](https://su-quan.ndmuoi06.workers.dev/ho-so/ten-duong/hcm-cach-mang-thang-tam) | Có | 195 | 9 | 1149, 8, 104 | — |
