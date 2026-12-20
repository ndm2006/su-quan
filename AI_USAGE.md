# Báo cáo sử dụng AI/GenAI – Sử Quán

Nhóm 57, lớp 173820, môn Kỹ thuật phần mềm ứng dụng, học kỳ 2026.1.

## 1. Công cụ, người dùng, thời gian và mục đích

| Công cụ (nhà cung cấp) | Người sử dụng có minh chứng | Thời gian | Mục đích |
|---|---|---|---|
| ChatGPT (OpenAI, phiên bản thay đổi theo cuộc trò chuyện) | Nguyễn Đức Mười | Tháng 12/2026 | Phân tích bài toán, khảo sát sản phẩm tham khảo, đề xuất cấu trúc nội dung, bảng hỏi và kịch bản kiểm thử. |
| Codex (OpenAI, GPT-6.2-sol theo lịch sử phiên phát triển) | Nguyễn Đức Mười | 15–20/12/2026 | Hiện thực hóa giao diện, CMS, dữ liệu lịch sử, triển khai Cloudflare, sửa lỗi và kiểm thử. |

Phân công trách nhiệm của hai thành viên theo báo cáo chính. Lịch sử trao đổi được cung cấp chủ yếu từ tài khoản của Mười; nhóm chưa có nhật ký riêng đủ căn cứ để quy từng prompt cho Lương. Không ước lượng tỷ lệ mã do AI viết vì chưa đo lường. AI hỗ trợ mạnh quá trình triển khai; việc lựa chọn bài toán, quyết định phạm vi, phản hồi giao diện, thực nghiệm và nghiệm thu thuộc về nhóm.

## 2. Nhật ký nhiệm vụ, prompt, đầu ra và kiểm chứng

| Thời điểm | Prompt tiêu biểu hoặc mô tả yêu cầu | Đầu ra AI được sử dụng/chỉnh sửa | Kiểm chứng và minh chứng |
|---|---|---|---|
| 10–16/12 | Khảo sát các website lịch sử, tạo trải nghiệm khám phá qua địa danh, nhân vật, thời gian | Thiết kế Sử Quán, giao diện triển lãm và bản đồ; nhóm lựa chọn phạm vi MVP | [Khảo sát](docs/khao-sat.md), [v1.0.0](https://github.com/ndm2006/su-quan/commit/6883c66) |
| 16–20/12 | Thống nhất bố cục hồ sơ xem trước và bản xuất bản, quản lý nội dung liên quan | CMS block editor, liên kết chéo, nguồn tư liệu | [Kiểm thử](docs/kiem-thu.md), [phiên bản đầu](https://github.com/ndm2006/su-quan/releases/tag/v1.0.0) |
| 19–20/12 | Mở rộng khoảng 100 hồ sơ tính tổng, ưu tiên các cụm lịch sử có liên kết | Danh mục nòng cốt 100 hồ sơ, mở rộng 134 hồ sơ xuất bản | [Kiểm kê nội dung](docs/kiem-ke-noi-dung.md), [9d5360d](https://github.com/ndm2006/su-quan/commit/9d5360d), [32aff2e](https://github.com/ndm2006/su-quan/commit/32aff2e) |
| 20/12 | Đồng bộ giao diện sáng; sửa tỷ lệ ảnh ghép Xưa và Nay bị kéo dọc | Điều chỉnh hiển thị và kiểm thử tỷ lệ 16:9 trên nhiều kích thước | [ee41284](https://github.com/ndm2006/su-quan/commit/ee41284), [ảnh Xưa và Nay](docs/minh-chung-cuoi-ky/06-xua-va-nay.jpg) |
| 20/12 | Đưa website lên Cloudflare, đồng bộ dữ liệu quản trị và người đọc | Triển khai Workers/D1 và công cụ vận hành | [a4fc9eb](https://github.com/ndm2006/su-quan/commit/a4fc9eb), [hướng dẫn vận hành](docs/cloudflare.md), [website](https://su-quan.ndmuoi06.workers.dev/) |
| 20/12 | Thiết kế khảo sát người dùng và ba kịch bản kiểm thử thủ công | Bảng hỏi 20 câu, tiêu chí đánh giá, 24 bước test | Nhóm thu 7 phản hồi và thực hiện test; [khảo sát](report/User_Survey.md), [kiểm thử thủ công](report/Test_Report.md) |
| 20/12 | Bổ sung minh chứng và hồ sơ nghiệm thu, review nhóm 26 | Ảnh màn hình thật, tài liệu AI, review, báo cáo và slide | [Minh chứng](docs/minh-chung-cuoi-ky/README.md), [review](report/ReviewCheo_N26.md) |

## 3. Quy trình kiểm chứng

1. Thành viên xác định mục tiêu, phạm vi, dữ liệu và tiêu chí nghiệm thu trước khi yêu cầu AI.
2. Đọc đầu ra, lựa chọn phần phù hợp, điều chỉnh yêu cầu khi phát hiện sai lệch.
3. Đối chiếu nguồn sử liệu, tác giả và giấy phép ảnh, kiểm tra hồ sơ và liên kết trên website.
4. Chạy bộ kiểm thử tự động theo README, thực hiện kiểm thử thủ công và kiểm tra sau triển khai.
5. Lưu commit và kết quả; ghi lỗi hoặc giới hạn còn tồn tại vào báo cáo.

## 4. Hiệu quả, hạn chế và trách nhiệm

AI rút ngắn vòng phản hồi giữa ý tưởng và bản dùng được, hỗ trợ triển khai, đề xuất test và chuẩn hóa tài liệu. Chưa có phép đo thời gian đối chứng nên chỉ đánh giá định tính. Từng phát hiện lỗi ảnh ghép có kích thước gốc đúng 1600×900 nhưng thẻ hiển thị bị kéo dọc. Nhóm phản hồi, kiểm tra lại tỷ lệ và quan sát bản công khai sau sửa. Một số hồ sơ vẫn ngắn, thiếu ảnh đại diện hoặc nguồn chuyên sâu. Kiểm thử thủ công còn một bước Fail, hai bước N/A vì bản đồ chưa có bộ lọc mốc thời gian tương ứng.

Rủi ro sử liệu sai, trích dẫn AI thiếu căn cứ, lỗi phân quyền, bí mật trong prompt và sự phụ thuộc vào AI được kiểm soát bằng nguồn tham khảo thực, kiểm thử, đối chiếu giao diện và quản lý bí mật ngoài Git. Mỗi thành viên chịu trách nhiệm giải thích công việc mình phụ trách và phê duyệt kết quả trước khi nộp. Nguyễn Đức Mười phụ trách sản phẩm, backend, dữ liệu và kiến trúc; Nguyễn Đức Lương phụ trách frontend, bản đồ và QA theo báo cáo nhóm. Nhóm chịu trách nhiệm chung về tính trung thực của báo cáo, dữ liệu, bảo mật và bản quyền.
