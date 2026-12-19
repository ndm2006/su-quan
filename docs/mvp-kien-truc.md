# Kiến trúc và biên tập Sử Quán

## Từ ứng dụng cũ đến MVP

Phiên bản nền dùng Vite, JavaScript thuần, bản đồ MapLibre cho Lịch sử quanh ta, Leaflet cho chuyên đề Cổ Loa và Three.js cho mô hình của chuyên đề. Bản đồ MapLibre, tìm theo bán kính, định vị một lần, chọn điểm trên bản đồ, cụm marker và bảng trượt trên mobile đã được chạy và kiểm tra trước khi sửa. Chuyên đề Cổ Loa cũ không còn được nạp ở trang chủ hay xuất hiện trong điều hướng sau thay đổi phạm vi. Các tệp chuyên đề và tư liệu gốc được giữ trong kho phục vụ bảo toàn dữ liệu.

| Phần | Tệp và trách nhiệm |
| --- | --- |
| Trang nội dung | `index.html` và `src/history/main.js` dựng trang chủ, bộ sưu tập, nhân vật, chuyện, sự kiện, thời kỳ và tìm kiếm. |
| Bản đồ | `quanh-ta/main.js` giữ một tâm khám phá và điều phối giao diện. `quanh-ta/map.js` quản lý bản đồ nền, nguồn GeoJSON, tương tác marker và tuyến. |
| Dữ liệu | `src/history/catalog.js` hợp nhất dữ liệu và xuất tra cứu theo ID, quan hệ, bộ lọc, khoảng cách và tìm kiếm. |
| Tư liệu có sẵn | `quanh-ta/places.json` giữ 20 bản ghi gốc. Bộ chuyển đổi trong catalog giữ ID và liên kết ảnh cũ, đồng thời thay các mốc trùng bằng sự kiện chuẩn hóa. |
| Tư liệu mới | `src/history/data/editorial.js` lưu địa phương, thời kỳ, nhân vật, sự kiện, địa danh bổ sung, cặp ảnh và câu chuyện. `portraits.json`, `streets.json` và `place-areas.json` lưu media và hình học. |
| Giao diện dùng chung | `src/history/components.js` có hộp thoại địa danh, ảnh so sánh, ghi công và xử lý ảnh lỗi. CSS chung phục vụ hai trang Vite. |

Hai điểm vào dùng một catalog và mô hình quan hệ chung. Cả hai nhận `?dia-danh=<id>` để mở cùng hộp thoại. Nút mở thông thường tạo một mục lịch sử trình duyệt. Nút Back hoặc nút đóng khôi phục ngữ cảnh. URL chia sẻ chỉ có ID địa danh công khai. `?vi-tri=<id>` trên bản đồ là thao tác đưa camera tới địa danh. `?duong=<id>` bật lớp tuyến và chọn tuyến được yêu cầu. `?xua-nay=1` dùng bản đồ hiện có cho các cặp ảnh. Tham số `?lop=duong` bật chế độ tên đường.

## Bản đồ và quyền riêng tư

MapLibre dùng kiểu nền gọn trong `quanh-ta/basemap.js` với ô vector từ OpenFreeMap. Kiểu nền giữ đường, nước, địa giới, mặt bằng công trình và tên địa lý. Nhãn dùng phông trên thiết bị. Trình duyệt chỉ yêu cầu các ô của vùng đang nhìn theo mức zoom, kể cả khi người dùng chuyển sang nước khác. Địa danh, sự kiện và tuyến phủ lên nền dưới dạng GeoJSON của ứng dụng. [OpenFreeMap](https://openfreemap.org/)

- 11 tuyến ở Hà Nội, 7 ở Ninh Bình. Hình học của Nguyễn Trãi, Hà Nội và các tuyến Ninh Bình giữ ID các way lấy từ API [OpenStreetMap](https://www.openstreetmap.org/copyright). 10 tuyến Hà Nội còn lại lấy từ lớp `transportation_name` trong các ô vector OpenFreeMap tại zoom 14, phiên dữ liệu 14/12/2026. Các mảnh được cắt tại mép ô để tránh đè đoạn đệm. `tiles` lưu URL từng ô. Có thể thấy sai số do giản lược hình học của ô và khe nhỏ giữa các đoạn. Hồ sơ tuyến chọn tất cả những đoạn thuộc cùng ID. Đường trùng tên ở hai địa phương dùng ID khác nhau.
- Tên phố Hà Nội có thể đối chiếu danh mục [Sở Văn hóa và Thể thao Hà Nội](https://sovhtt.hanoi.gov.vn/tinh-te-ten-duong-ten-pho/) và [phụ lục tên đường phố của Hà Nội](https://sovhtt.hanoi.gov.vn/wp-content/uploads/2025/05/3-24-nq-hdnd-pl-2a-pl2b-pl3a-pl3b-pl4b-4.pdf#page=27). Liên kết nhân vật được biên tập theo tên phố, tên thật và tên gọi khác.
- Vùng Hoa Lư dùng đa giác hiện trạng từ [OpenStreetMap way 1362974362](https://www.openstreetmap.org/way/1362974362). Đường bao thể hiện vùng được ghi nhận trên dữ liệu bản đồ hiện đại. Khi dựng sự kiện theo vùng, mục thứ ba của quan hệ địa danh có thể lưu GeoJSON có nguồn đủ tin cậy. Các mốc hiện tại dùng các điểm và nhãn vai trò.
- Phạm vi toàn tỉnh/thành dùng trường `region` của dữ liệu đã biên tập. Bán kính dùng đường chim bay tới điểm và điểm gần nhất trên tuyến. GPS và chọn điểm trực tiếp dùng bán kính. Người dùng chọn lại địa phương để dùng phạm vi toàn tỉnh/thành.
- Trang chủ dẫn đến nút định vị trên bản đồ. Trình duyệt chỉ hỏi quyền sau khi người dùng chủ động bấm nút định vị. Vị trí được giữ trong bộ nhớ của trang. Ứng dụng không ghi vào URL, bộ nhớ trình duyệt hoặc nhật ký. Nhà cung cấp nền bản đồ nhận các yêu cầu ô trong vùng bản đồ đang xem. Chỉ đường đưa tọa độ công khai của địa danh sang Google Maps khi người dùng chọn thao tác.
- Khi nền bản đồ lỗi, danh sách và các nội dung đã tải vẫn sử dụng được. Không có bộ ô tải sẵn hoặc service worker. Vào một trang mới lúc hoàn toàn mất mạng còn phụ thuộc vào bộ nhớ đệm trình duyệt.

## Bổ sung dữ liệu

1. Chọn ID ổn định, chữ thường, bỏ dấu và dùng gạch nối. Thêm địa phương và thời kỳ trước nếu ID tương ứng chưa tồn tại.
2. Thêm nhân vật vào `people` gồm tên, bí danh, thời kỳ, chủ đề, câu hỏi, đoạn giới thiệu, giai đoạn, di sản, hồ sơ liên quan và ID nguồn. Thêm ảnh có tác giả và giấy phép vào `portraits.json`. Ảnh tượng hoặc tranh khắc cần chú thích đúng loại tư liệu.
3. Thêm địa danh vào `additionalPlaces` gồm tên hiện tại, tên lịch sử, địa phương, tọa độ theo thứ tự kinh độ rồi vĩ độ, địa chỉ công khai nếu đã đối chiếu và liên kết nguồn. Dùng `directionsVerified: false` cho điểm đại diện hoặc chưa xác minh đường đến. Có thể thêm vùng GeoJSON có nguồn vào `place-areas.json`. Kết quả khoảng cách của địa danh tính tới điểm đại diện.
4. Thêm sự kiện với liên kết `[idĐịaDanh, vaiTrò]`, danh sách ID nhân vật và nguồn. Một sự kiện nhiều địa điểm giữ cùng ID. Các vai trò hỗ trợ gồm nơi diễn ra, điểm đại diện, điểm tưởng niệm, di tích còn, địa điểm đã thay đổi và vị trí ước lượng. Mỗi quan hệ có thể chọn loại phù hợp.
5. Thêm tuyến vào `streets.json`. Chọn đoạn đường cùng tên thuộc cùng tuyến, lưu `LineString` hoặc `MultiLineString`, `person`, `region`, phạm vi địa phương và ID OSM hoặc URL ô. Mỗi tuyến cần tiêu đề có thể phân biệt với tuyến trùng tên. Giữ ghi công OSM khi dùng lại hình học.
6. Thêm cặp ảnh vào `pairs` với nhãn thời gian, chủ đề, kiểu `side` hoặc `slider`, và ảnh bổ sung nếu có. Chỉ dùng thanh trượt cho ảnh cùng góc đủ tương đồng. Mẫu thanh trượt của MVP dùng hai ảnh mặt trước Văn Miếu Môn. Ghi nguồn và giấy phép cạnh ảnh.
7. Thêm câu chuyện trong `stories` với tiêu đề, ảnh bìa lấy từ địa danh, các đoạn, đối chiếu hiện nay, ID nhân vật, sự kiện, địa danh và nguồn. Thêm ID câu chuyện vào `everyday` nếu muốn xuất hiện trong Đời sống qua các thế hệ.
8. Chạy `npm test` và `npm run build`. Kiểm tra trực tiếp nội dung mới và các liên kết trước khi công bố.

## Công cụ và nguồn kỹ thuật

Vite và JavaScript thuần, MapLibre GL JS, Lucide, Fontsource với Be Vietnam Pro và Newsreader, Playwright với Chromium. Định nghĩa dữ liệu biên tập dùng mô-đun JavaScript và JSON. Giấy phép thư viện được giữ trong các gói đã khóa từ trước.

- [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) dùng để giữ luồng bản đồ vector, truy vấn phần tử đang vẽ và điều khiển lớp. [Playwright](https://github.com/microsoft/playwright) phục vụ thao tác trên canvas, kiểm tra điều hướng, mô phỏng GPS và chụp ảnh.
- Tham khảo [Web Design Guidelines của Vercel](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) để rà nhãn, focus, trạng thái lỗi và bố cục co giãn. Dự án không cài skill này hay dùng mã từ kho đó.
- Hộp thoại và thanh so sánh dùng phần tử HTML gốc với CSS và JavaScript của dự án. [Tài liệu dialog trên MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) · [Tài liệu range trên MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/range)
- Hồ sơ khảo sát nền tham khảo mô hình tìm địa điểm, mở chi tiết theo ngữ cảnh và cách kể lịch sử từ [Google Maps](https://www.google.com/maps), [Google Arts & Culture](https://artsandculture.google.com/), [Atlas Obscura](https://www.atlasobscura.com/), [World History Encyclopedia](https://www.worldhistory.org/) và thao tác gắn nội dung lên bản đồ của [Học Lịch Sử](https://hoclichsu.com/). Nội dung trong sản phẩm dùng nguồn văn hóa, bảo tàng, UNESCO và Wikimedia theo liên kết của từng bản ghi.
