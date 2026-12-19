# Lịch sử quanh ta

## Chạy bản demo

Tại thư mục dự án, chạy `npm ci` rồi `npm run dev`. Mở [http://127.0.0.1:4173/quanh-ta/](http://127.0.0.1:4173/quanh-ta/). Bản đồ mở ở Hồ Hoàn Kiếm với bán kính 5 km. Nút **Khám phá lịch sử quanh tôi** yêu cầu trình duyệt cấp quyền vị trí. **Đổi điểm** cho phép quay về Hà Nội hoặc chọn tâm trên bản đồ. Ô tìm kiếm tra toàn bộ 20 hồ sơ theo địa danh, sự kiện hoặc nhân vật.

`npm run build` tạo bản tĩnh trong `dist`. `npm run preview` phục vụ bản build tại `http://127.0.0.1:4174/quanh-ta/`. Khi cung cấp bản demo qua mạng, dùng HTTPS để API định vị hoạt động. Trình duyệt cho phép thử định vị tại địa chỉ loopback như `127.0.0.1`. Bản đồ nền cần kết nối mạng.

## Khảo sát và quyết định thiết kế

| Tham chiếu | Điều đã quan sát và áp dụng |
| --- | --- |
| [Học Lịch Sử](https://hoclichsu.com/khong-gian-lich-su/) | Ở lần khảo sát bản đồ chuyên đề trước đó, các ghim lịch sử xuất hiện phía trên canvas bản đồ và zoom gọi ô vector OpenFreeMap. Demo dùng cùng nhà cung cấp lớp nền và dùng hồ sơ JSON của dự án cho ghim. |
| [OpenStreetMap](https://www.openstreetmap.org/) | Công cụ đọc mở được trang với tìm kiếm, xác định địa điểm và ghi công. Phiên Edge trả lỗi kết nối ở lần khảo sát. Dữ liệu đường phố, luồng nước và công trình trong demo đến từ OpenStreetMap qua OpenFreeMap. |
| [Google Maps](https://www.google.com/maps) | Phiên Edge hiển thị bản đồ, ô tìm kiếm và nút thu gọn khung bên. Quy trình tìm quanh một khu vực được đối chiếu trong [tài liệu Google Maps](https://support.google.com/maps/answer/4610185). |
| [Vietnam Map Archive](https://maparchive.vn/) | Đã mở trang và đọc cách so sánh tư liệu cũ với bản đồ mới, tìm theo địa danh và quay về nguồn lưu giữ. Cặp ảnh Chùa Một Cột trong demo áp dụng thao tác kéo để xem xưa và nay. |
| [Atlas Obscura Hà Nội](https://www.atlasobscura.com/things-to-do/hanoi-vietnam) | Bản đọc công khai cho thấy danh sách câu chuyện gắn với bản đồ. Phiên Edge bị Cloudflare chặn. Demo mở bài ngắn theo địa điểm từ ghim hoặc danh sách. |

### Công cụ, repository và skill

- [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) (BSD-3-Clause) vẽ ô vector và gom điểm bằng GeoJSON. [OpenFreeMap](https://openfreemap.org/quick_start/) cung cấp kiểu Liberty và dữ liệu vector. Lớp nền giữ ghi công theo style của nhà cung cấp.
- [Vite](https://github.com/vitejs/vite) (MIT) build website tĩnh. Demo dùng JavaScript và CSS để chia sẻ cấu hình với Sử Quán. [Lucide](https://github.com/lucide-icons/lucide) (`lucide-static`, ISC) cung cấp biểu tượng. Newsreader và Be Vietnam Pro hỗ trợ tiếng Việt qua Fontsource.
- [Playwright](https://github.com/microsoft/playwright) (Apache-2.0) chạy kiểm thử trong Edge hoặc Chromium. [Geolocation API](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition) lấy vị trí một lần theo yêu cầu. Tìm kiếm dùng chuẩn hóa Unicode và khoảng cách dùng Haversine.
- Tham chiếu skill [Web Design Guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) cho nhãn, focus, thông báo lỗi, trạng thái rỗng, điều khiển bàn phím, và thao tác kéo có nút bấm tương đương. Dùng Playwright cho kiểm thử giao diện, bao gồm mô phỏng quyền và vị trí trình duyệt.
- Đã cân nhắc [MapLibre–Leaflet](https://github.com/maplibre/maplibre-gl-leaflet), [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) và [Fuse.js](https://github.com/krisk/fuse). MapLibre có sẵn gom điểm và Vite hiện hữu phục vụ hai trang. Chuẩn hóa từ khóa đủ cho 20 bản ghi nên demo dùng tuyển chọn bằng từ khóa ngay trong trình duyệt.

## Cấu trúc và cách tích hợp

| Tệp | Vai trò |
| --- | --- |
| `quanh-ta/index.html`, `main.js`, `style.css` | Trang, trạng thái giao diện, luồng định vị và bảng hồ sơ. |
| `quanh-ta/map.js` | MapLibre, nguồn ô nền, vùng bán kính, cụm ghim, lựa chọn trên bản đồ. |
| `quanh-ta/geography.js` | Haversine, vành bán kính, chuẩn hóa tiếng Việt và lọc dữ liệu. |
| `quanh-ta/places.json`, `public/quanh-ta-media/` | 20 hồ sơ, tọa độ, tác giả, giấy phép và ảnh của dự án. |
| `scripts/quanh-ta-test.mjs` | Kiểm tra dữ liệu và các hành trình người dùng. |

1. Tích hợp cùng Vite bằng entry `quanh-ta/index.html`. `vite.config.js` đã cấu hình đồng thời entry này và entry Sử Quán. Có thể thêm mục điều hướng trỏ tới `/quanh-ta/` khi đưa vào website chính. Nếu triển khai dưới tiền tố, dùng cấu hình `base` của Vite và ánh xạ URL theo tiền tố đó.
2. Giữ một bản ghi cho mỗi câu chuyện trong dữ liệu. Lưu điểm theo `[kinh độ, vĩ độ]` và ghi rõ khi điểm chỉ đại diện cho địa danh rộng. Nguồn ảnh và giấy phép theo từng tệp. [Bảng nguồn của demo](quanh-ta-nguon.md)
3. Khi chuyển sang MySQL, có thể lưu địa danh, sự kiện, nguồn và ảnh thành các bảng liên quan. Tách địa danh và sự kiện để một địa danh chứa được nhiều câu chuyện. Lớp giao diện có thể nhận JSON cùng cấu trúc hiện tại qua API đọc. Nếu cần truy vấn theo bán kính trên máy chủ sau này, xác định cách xử lý vị trí riêng trước khi chuyển tọa độ ra khỏi trình duyệt.
4. Phục vụ bản build qua HTTPS. Nếu website chính dùng Content Security Policy, cấu hình nguồn worker do Vite build, tài nguyên của `tiles.openfreemap.org` và URL ảnh thực sự sử dụng. Kiểm tra lại ghi công khi đổi nhà cung cấp bản đồ.

## Giới hạn

- Bộ mẫu tập trung ở Hà Nội, với ba hồ sơ ở miền Trung. Khi ra ngoài vùng có dữ liệu, bản đồ nền vẫn có thể kéo và thu phóng. Tìm kiếm tìm trong dữ liệu lịch sử hiện có.
- Một số ghim là điểm đại diện hoặc điểm tưởng niệm. Khoảng cách đo đến ghim và theo đường chim bay. Cặp ảnh xưa và nay của Chùa Một Cột có khác biệt góc chụp.
- Một số tư liệu hình ảnh dẫn ra trang bảo tàng, kho lưu trữ hoặc thư viện ảnh để giữ nguyên quyền sử dụng. Nhà 48 Hàng Ngang dùng biểu tượng trong danh sách vì chưa xác minh được ảnh hiện trạng có quyền nhúng phù hợp.
- Khi mất mạng, phiên đã tải vẫn có danh sách và nội dung. Những ô nền chưa tải và liên kết tới nguồn ngoài cần kết nối. Demo không sử dụng service worker để lưu toàn bộ bản đồ.
- Một số nguồn vị trí là dữ liệu cộng đồng hoặc tọa độ danh mục của một khu vực rộng. Bản demo ghi loại vị trí và nguồn ngay trong từng hồ sơ.
