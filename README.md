# Sử Quán — Khám phá lịch sử Việt Nam

**Phiên bản 1.0.0** · Website tương tác về lịch sử Việt Nam, xây dựng bằng JavaScript, MapLibre và SQLite.

Website công khai trên Cloudflare Workers và D1 tại [Sử Quán](https://su-quan.ndmuoi06.workers.dev/). Trang [quản trị trực tuyến](https://su-quan.ndmuoi06.workers.dev/admin/) sử dụng chung D1 với trang người đọc.

Sử Quán giúp người đọc bắt đầu từ những địa danh, tuyến phố hoặc hình ảnh quen thuộc để khám phá các sự kiện và nhân vật lịch sử gắn với chúng. Trải nghiệm kết hợp bản đồ hiện đại, ảnh tư liệu xưa và nay, hồ sơ lịch sử một cột và các liên kết tri thức giữa nội dung.

![Giao diện trang chủ Sử Quán 1.0.0](docs/v1-screenshots/trang-chu.png)

[Xem giao diện hồ sơ Văn Miếu – Quốc Tử Giám](docs/v1-screenshots/ho-so-van-mieu.png).

## Tính năng chính

| Phân hệ | Khả năng của phiên bản đầu tiên |
| --- | --- |
| Trang chủ | Triển lãm cuộn liên tục, ảnh tư liệu, các mốc lịch sử và lối vào những chủ đề khám phá. |
| Bản đồ lịch sử | Bản đồ vector có thể phóng to, thu nhỏ, chuyển vùng; lớp địa danh, sự kiện và tuyến phố; tìm trong bán kính, theo địa phương hoặc từ vị trí thiết bị khi được cấp quyền. |
| Xưa và nay | Bộ sưu tập ảnh so sánh hai thời kỳ, ghép hai nửa thành ảnh tĩnh 16:9, ghi công cả hai tư liệu. |
| Hồ sơ lịch sử | Các bài đọc về địa danh, nhân vật, sự kiện, tên đường và thời kỳ, có dẫn nhập, nội dung, kết luận, trích dẫn, nguồn tư liệu và liên kết đọc thêm. |
| Tìm kiếm | Tra cứu tên, tên gọi khác và từ khóa tiếng Việt có dấu hoặc không dấu. |
| Quản trị nội dung | Đăng nhập riêng, tạo và chỉnh sửa hồ sơ, tự lưu nháp, lịch sử chỉnh sửa, xem trước và xuất bản; quản lý ảnh tư liệu dùng lại. |

Thư viện có 134 hồ sơ đã xuất bản, trong đó 100 hồ sơ nòng cốt gồm 25 sự kiện, 25 địa danh, 18 nhân vật, 13 tuyến đường, 10 chuyên đề và 9 thời kỳ. Các bài bổ trợ vẫn có đường dẫn và liên kết đọc tiếp. Mọi danh mục đọc dữ liệu đã xuất bản từ CMS; người quản trị có thể tạo hồ sơ mới, phân thời kỳ và bổ sung hình học có nguồn cho địa danh hoặc đường phố. Xem [kiểm kê hồ sơ](docs/kiem-ke-noi-dung.md).

Giao diện dùng bảng màu sáng thống nhất từ Bản đồ lịch sử, nền trắng và xám ngà, chữ than đậm, liên kết xanh cổ vịt và các trạng thái bản đồ có màu phân biệt. Phông chữ Be Vietnam Pro và Newsreader, bố cục thích ứng với màn hình máy tính và điện thoại.

## Cài đặt và chạy

Hướng dẫn vận hành, triển khai lại và sao lưu dữ liệu trực tuyến có tại [Cloudflare Workers và D1](docs/cloudflare.md).

### Yêu cầu

- Node.js 24 (bao gồm mô-đun `node:sqlite`).
- npm.
- Trình duyệt hiện đại có WebGL để sử dụng bản đồ tương tác.
- Kết nối Internet để tải lớp nền bản đồ và mở các nguồn tư liệu bên ngoài.

Tại thư mục dự án, chạy:

```bash
npm ci
npm run dev
```

| Đường dẫn cục bộ | Chức năng |
| --- | --- |
| [http://127.0.0.1:4173/](http://127.0.0.1:4173/) | Trang chủ |
| [/quanh-ta/](http://127.0.0.1:4173/quanh-ta/) | Bản đồ lịch sử |
| [/xua-va-nay](http://127.0.0.1:4173/xua-va-nay) | Bộ sưu tập ảnh |
| [/nhan-vat](http://127.0.0.1:4173/nhan-vat) | Danh mục nhân vật |
| [/dia-danh](http://127.0.0.1:4173/dia-danh) | Danh mục địa danh |
| [/ten-duong](http://127.0.0.1:4173/ten-duong) | Danh mục tên đường |
| [/chuyen-lich-su#su-kien-theo-thoi-ky](http://127.0.0.1:4173/chuyen-lich-su#su-kien-theo-thoi-ky) | Sự kiện theo thời kỳ |
| [/chuyen-lich-su](http://127.0.0.1:4173/chuyen-lich-su) | Chuyện lịch sử |
| [/ho-so/dia-danh/van-mieu](http://127.0.0.1:4173/ho-so/dia-danh/van-mieu) | Hồ sơ mẫu Văn Miếu – Quốc Tử Giám |
| [/admin/](http://127.0.0.1:4173/admin/) | Trang quản trị |

### Cấu hình quản trị

Khi khởi động máy chủ lần đầu, hệ thống tự tạo cơ sở dữ liệu cùng tài khoản quản trị mặc định `admin`. Mật khẩu ngẫu nhiên được lưu tại `.data/admin-password.txt` trên máy chạy dự án. Truy cập `/admin/` để đăng nhập bằng thông tin đó.

Có thể thiết lập các biến môi trường trước khi khởi động:

| Biến | Mặc định | Mục đích |
| --- | --- | --- |
| `SU_QUAN_ADMIN_USER` | `admin` | Tên tài khoản quản trị |
| `SU_QUAN_ADMIN_PASSWORD` | Tạo ngẫu nhiên lần đầu | Mật khẩu quản trị |
| `SU_QUAN_DATA_DIR` | `.data` | Thư mục chứa SQLite và mật khẩu mặc định |

Thư mục dữ liệu cục bộ được loại khỏi Git. Cơ sở dữ liệu, ảnh do admin tải lên, bản nháp và mật khẩu của máy phát triển không đi kèm mã nguồn. Khi cài đặt từ kho mới, hệ thống khởi tạo dữ liệu mẫu từ mã nguồn. Hãy sao lưu thư mục dữ liệu nếu cần giữ các nội dung do quản trị viên đã biên tập.

## Hướng dẫn biên tập nội dung

1. Mở trang quản trị, chọn hồ sơ có sẵn hoặc tạo nội dung mới theo loại.
2. Nhập phần **Mở bài**, gồm tên, tiêu đề dẫn dắt, đoạn giới thiệu, dòng thông tin, ảnh bìa và địa danh trên đầu bài (nếu cần).
3. Soạn phần **Thân bài** như một trình viết liên tục. Gõ `/` để mở danh sách lệnh và chọn cấu trúc phù hợp.
4. Bôi đen từ khóa rồi nhấn `Ctrl+K` hoặc sử dụng `@` để chọn hồ sơ lịch sử đã xuất bản làm đích liên kết.
5. Viết **Kết bài** và chọn các hồ sơ trong **Tìm hiểu thêm & Bài viết liên quan**. Các liên kết trong thân bài và hồ sơ công khai có liên kết ngược cũng được tổng hợp tự động.
6. Bổ sung nguồn tham khảo và gắn số nguồn cho khối nội dung tương ứng. Ảnh được chọn từ **Tư liệu ảnh**, nơi lưu tên, tác giả, URL nguồn và quyền sử dụng.
7. Xem trước bố cục bài đọc, sau đó xuất bản. Bản nháp được tự động lưu khi viết và có bản dự phòng cục bộ nếu mất kết nối.

| Lệnh | Công dụng |
| --- | --- |
| `/Text` | Đoạn văn |
| `/Heading` | Tiêu đề mục |
| `/Quote` | Trích dẫn |
| `/Timeline` | Dòng thời gian theo các mốc |
| `/Image` | Chọn ảnh từ thư viện |
| `/Compare` | Chèn ảnh so sánh xưa và nay 16:9 |
| `/Map` | Khối bản đồ, địa danh và vai trò lịch sử |
| `/Related` | Chọn hồ sơ để đọc thêm |

Kho ảnh cho phép tải ảnh JPG, PNG hoặc WebP; tạo ảnh so sánh JPEG 1600 × 900 từ hai tư liệu đã có nguồn. Mỗi ảnh được tham chiếu bằng một mã ID, có thể tái sử dụng ở nhiều hồ sơ.

### Quy tắc của giao diện bài đọc

Một mẫu hiển thị dùng chung cho bản xem trước và hồ sơ đã xuất bản. Thời gian đọc được tính tự động. Các từ khóa liên kết chỉ xuất hiện một lần cho mỗi đích trong thân bài, có thể xem nhanh thông tin khi rê chuột. Các hồ sơ liên quan được loại trùng và phân nhóm theo loại; bài viết liên quan hiện dưới dạng thẻ. Một mục có ít nhất ba khối và hai hồ sơ liên kết có thể hiện dải gợi ý ngay dưới mục. Phần nguồn tư liệu nằm cuối bài.

## Kiến trúc hệ thống

```mermaid
flowchart TD
    U[Trình duyệt người đọc] --> F[Frontend JavaScript và Vite]
    A[Trình duyệt quản trị] --> C[Trình soạn thảo CMS]
    F --> R[API nội dung]
    C --> M[API quản trị và phiên đăng nhập]
    R --> D[(SQLite)]
    M --> D
    F --> G[MapLibre GL JS]
    G --> T[Ô vector OpenFreeMap]
    G --> H[Lớp GeoJSON lịch sử]
    R --> S[Tư liệu ảnh có nguồn]
```

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | HTML5, CSS, JavaScript ES modules, Vite |
| Bản đồ | MapLibre GL JS, OpenFreeMap / OpenStreetMap, GeoJSON |
| Backend | Node.js 24, middleware HTTP tích hợp vào Vite |
| Cơ sở dữ liệu | SQLite (`node:sqlite`) lưu hồ sơ, bản nháp, bản xuất bản, lịch sử chỉnh sửa và ảnh tải lên |
| Xác thực | Tài khoản quản trị, phiên đăng nhập cookie HttpOnly, giới hạn thử đăng nhập |
| Kiểm thử | Node.js assertions, Playwright / Chromium |

Bản đồ chỉ yêu cầu các ô vector thuộc vùng đang nhìn theo mức zoom; dữ liệu lịch sử được đặt trên lớp phủ riêng. Trang nội dung và bản đồ dùng dữ liệu cùng catalog, với các ID địa danh ổn định. Các hồ sơ CMS có ID số và đường dẫn slug dễ đọc; tham chiếu giữa hồ sơ dùng ID, giúp quản trị viên chỉnh sửa tiêu đề và liên kết với nhiều loại nội dung.

### Cấu trúc thư mục

```text
admin/                 Điểm vào khu vực quản trị
src/admin/             Trình soạn thảo, thư viện ảnh, điều khiển admin
src/history/           Trang đọc, giao diện, catalog và xử lý nội dung
src/history/data/      Dữ liệu biên tập, hình học và thông tin ảnh
quanh-ta/              Bản đồ, lớp nền, tìm kiếm không gian
server/                API CMS, SQLite và hồ sơ mẫu
public/                Ảnh tư liệu, ảnh so sánh và tài nguyên công khai
scripts/               Công cụ tạo ảnh và các kịch bản kiểm thử
docs/                 Tài liệu thiết kế, nguồn dữ liệu và kiểm thử
vite.config.js         Cấu hình chạy, build và middleware CMS
```

## Build và kiểm thử

```bash
npm run build
npm run preview
```

Bản preview chạy ở `http://127.0.0.1:4174/` và có tích hợp API CMS. Để triển khai đầy đủ, cần môi trường Node.js cùng một thư mục dữ liệu có thể ghi và lưu bền vững. Chỉ sao chép thư mục `dist` lên dịch vụ hosting tĩnh sẽ thiếu chức năng API và quản trị. Với đường dẫn nội dung, máy chủ cần hỗ trợ chuyển về `index.html` cho các URL đọc hồ sơ.

```bash
npm test
node scripts/cms-browser-test.mjs
```

`npm test` chạy kiểm thử dữ liệu và luồng sử dụng trang công khai, gồm điều hướng, bản đồ, GPS, ảnh tư liệu và kích thước màn hình. Kịch bản CMS chạy với một thư mục cơ sở dữ liệu riêng, kiểm tra đăng nhập, trình soạn thảo, kho ảnh, bản nháp, xem trước và xuất bản. Nếu chưa có Chromium hoặc Microsoft Edge tương thích, cài trình duyệt cho Playwright bằng `npx playwright install chromium`.

Có thể mô phỏng ô vector bản đồ khi kiểm thử để giảm phụ thuộc kết nối bên ngoài:

```powershell
$env:HISTORY_MOCK_TILES = '1'
npm test
```

## Dữ liệu, nguồn và ghi công

Bản phát hành đầu tiên có dữ liệu biên tập mẫu gồm 31 địa danh, 29 sự kiện, 12 nhân vật, 18 tuyến đường, 5 câu chuyện và 9 thời kỳ. Đợt mở rộng sự kiện hoàn thiện 25 hồ sơ nòng cốt, lưu các hồ sơ sự kiện trước đây và bổ sung điểm bản đồ có nguồn. Mục **Sự kiện theo thời kỳ** trong Chuyện lịch sử và bộ lọc **Thời kỳ** trong admin dùng chung dữ liệu CMS. Dữ liệu mới được khởi tạo bằng migration có phiên bản, giải quyết ID liên kết theo `legacy_key` và giữ các bài admin đã chỉnh sửa. Xem [bảng bàn giao sự kiện](docs/su-kien-dot-1.md). Phạm vi dữ liệu lịch sử vẫn đang được mở rộng. Địa danh có vai trò cụ thể như nơi diễn ra sự kiện, điểm đại diện, di tích còn tồn tại, vị trí ước lượng hoặc điểm tưởng niệm.

- Bản đồ nền sử dụng [OpenFreeMap](https://openfreemap.org/) và dữ liệu [OpenStreetMap](https://www.openstreetmap.org/copyright) © OpenStreetMap contributors, theo ODbL.
- Nguồn lịch sử được ghi trong từng hồ sơ, ưu tiên cơ quan bảo tồn, bảo tàng, UNESCO và cơ quan văn hóa.
- Ảnh tư liệu có tác giả, giấy phép và liên kết nguồn riêng, xem thông tin cạnh ảnh hoặc trong thư viện ảnh. Điều kiện tái sử dụng phụ thuộc giấy phép từng tư liệu.
- Ý tưởng khám phá lịch sử qua bản đồ được tham khảo từ [Bản đồ lịch sử Việt Nam](https://github.com/nguyenmanh18042000-blip/ban-do-lich-su-viet-nam) và [Học Lịch Sử](https://hoclichsu.com/). Trải nghiệm cuộn và chuyển cảnh lấy cảm hứng từ [Lusion](https://lusion.co/).

Đọc thêm [nguồn tư liệu bản đồ](docs/quanh-ta-nguon.md) và [nguồn tài nguyên](docs/tai-nguyen.md). Các tài liệu [khảo sát](docs/khao-sat.md), [kiến trúc MVP](docs/mvp-kien-truc.md) và [kiểm thử MVP](docs/mvp-kiem-thu.md) mô tả các giai đoạn phát triển trước phiên bản 1.0.0.

## Phạm vi phiên bản 1.0.0

- Dữ liệu lịch sử và địa danh mẫu, chưa bao phủ đầy đủ lịch sử Việt Nam.
- Quản trị nội dung một tài khoản; người đọc có thể sử dụng website mà không cần đăng nhập.
- Hồ sơ nội dung có thể mở rộng qua CMS. Việc mở rộng hình học, marker và tuyến phố trên bản đồ sử dụng dữ liệu biên tập trong mã nguồn.
- Kho mã này lưu phiên bản đầu tiên của dự án. Các dữ liệu cục bộ và bản sao lưu của quản trị viên cần được quản lý riêng.

## Hồ sơ cuối kỳ nhóm 57

- [Website demo – vai trò người đọc](https://su-quan.ndmuoi06.workers.dev/) (không cần tài khoản).
- [Video demo đã quay](https://youtu.be/bSF1dqLusP0).
- [Quản trị CMS](https://su-quan.ndmuoi06.workers.dev/admin/) – bản trực tuyến yêu cầu tài khoản quản trị được nhóm cấp riêng; có thể trải nghiệm quản trị cục bộ qua hướng dẫn cài đặt phía trên.
- [Khai báo sử dụng AI](AI_USAGE.md), [kết quả kiểm thử thủ công](report/Test_Report.md), [khảo sát người dùng](report/User_Survey.md), [review chéo nhóm 26](report/ReviewCheo_N26.md), [ảnh minh chứng](docs/minh-chung-cuoi-ky/README.md), [hồ sơ kỹ thuật bổ sung](report/HoSo_KyThuat.md).

| Đã làm | Chưa làm / cần hoàn thiện |
|---|---|
| Website công khai, bản đồ, tìm kiếm, hồ sơ liên kết, ảnh Xưa và Nay | Bộ lọc toàn bản đồ theo mốc thời gian; đồ thị tri thức trực quan |
| 134 hồ sơ xuất bản, CMS quản trị và nguồn tư liệu | Bổ sung ảnh đại diện, nâng chất lượng một số hồ sơ |
| Khảo sát 7 phản hồi, video demo, kiểm thử thủ công 24 bước | Kiểm thử lại TC-01.5 (Fail); khảo sát mở rộng, kiểm thử tải và phục hồi theo mục tiêu |
| Kiểm thử tự động được ghi nhận tại docs và tài liệu liên quan | Xác nhận PR môn học, CI và commit nộp chính thức |

Tài liệu bảo vệ và bài kiểm tra: [Báo cáo Word](report/BaoCaoCuoiKy_N57.docx), [Slide bảo vệ PowerPoint](report/SlideBaoVe_N57.pptx), [Bài kiểm tra 3 PDF](report/BaiKiemTra3_N57.pdf), [báo cáo bảo mật](report/Security_Report.md), [checklist nộp bài](report/Submission_Checklist.md).
