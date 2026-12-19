# Khảo sát và thiết kế Sử Quán

## Website tham chiếu

Khảo sát trình duyệt trên trang công khai, ngày 16/12/2026 theo giờ Việt Nam. Phạm vi điều hướng bắt đầu từ trang chủ, các liên kết trong chân trang và sitemap. Sitemap trả về 661 URL, gồm các trang cấp cao, trang lớp, trang triều đại và các tư liệu chi tiết. Đã kiểm tra các mục cấp cao dưới đây; 661 URL chưa được kiểm thử từng trang.

| Trạng thái | Quan sát |
| --- | --- |
| Đã xác minh qua trình duyệt | Trang chủ chuyển đến dòng thời gian. Niên biểu có các nút đi đến năm, tuỳ chọn 2 hoặc 3 tuyến địa lý, hồ sơ gắn với mốc và liên kết ra sa bàn. Đã bấm mốc 257 TCN và mục Âu Lạc. Tìm “Cổ Loa” từ niên biểu mở bài “Cổ Loa và An Dương Vương”. Sách giáo khoa có liên kết từng bài, gồm bài về Văn Lang và Âu Lạc. Đã mở trang trên viewport 390 px và 1440 px. |
| Đã mở trang | Không gian lịch sử, Bảo tàng quân sự, Sách giáo khoa theo lớp, Bộ đề ôn sử, Nguồn & phương pháp, Giới thiệu, Liên hệ, Bảo mật, Điều khoản. Các URL Nhân vật, Sự kiện, Chủ tịch Hồ Chí Minh và Bài viết sử trả HTTP 200 sau khi thử lại nhưng ở thời điểm lấy mẫu vẫn hiện khung niên biểu chung. Trang Nguồn & phương pháp tách quy tắc biên soạn khỏi cách dựng sa bàn. |
| Có dấu hiệu công khai, hành vi chưa xác minh đầy đủ | Gợi ý và xếp hạng tìm kiếm, hoàn tất một đề ôn, cơ chế học theo lớp, hồ sơ và EXP, trợ lý, thao tác trong sa bàn, quy tắc tài khoản và gửi phản hồi. Các liên kết bài viết, nhân vật, sự kiện và tiểu sử chuyên đề được phát hiện qua điều hướng. |
| Chưa thấy công bố trong phần đã đọc | Bản đồ địa lý độc lập với bộ lọc, API dữ liệu công khai và đồ thị tri thức. Trạng thái này phản ánh phạm vi đã kiểm tra. |

[Trang chủ và niên biểu](https://hoclichsu.com/) · [Không gian lịch sử](https://hoclichsu.com/khong-gian-lich-su/) · [Nguồn & phương pháp](https://hoclichsu.com/nguon-va-phuong-phap/) · [Sitemap](https://hoclichsu.com/sitemap.xml)

## Tham chiếu thiết kế

| Tham chiếu | Áp dụng vào demo |
| --- | --- |
| [Google Arts & Culture](https://artsandculture.google.com/) và [National Geographic](https://www.nationalgeographic.com/history) | Dẫn vào bằng ảnh có địa chỉ và câu chuyện biên tập; ảnh và chữ dùng chung trục bố cục trên trang chủ. |
| [Wikipedia](https://vi.wikipedia.org/wiki/Th%C3%A0nh_C%E1%BB%95_Loa) và [World History Encyclopedia](https://www.worldhistory.org/) | Hồ sơ có mục lục, thông tin nhanh, bài liên quan và thư mục nguồn. |
| [Google Maps Help](https://support.google.com/maps/answer/144339) và [Vietnam Map Archive](https://maparchive.vn/catalog) | Danh sách, ghim và thông tin địa điểm cùng cập nhật; ghi rõ dữ liệu nền và xuất xứ địa danh. |
| [Apple](https://www.apple.com/) và [Brilliant](https://brilliant.org/) | Phân cấp chữ và khoảng trắng; mỗi câu hỏi có hành động tiếp theo và phản hồi giải thích. |
| [Chronas](https://github.com/Chronasorg/chronas-frontend) và [Smithsonian Open Access](https://www.si.edu/openaccess) | Tham chiếu Chronas từ mã và mô tả dự án khi giao diện công khai không trả cây nội dung. Dùng ý tưởng nối thời gian với địa điểm. Smithsonian là tham chiếu ở mức mô tả bộ sưu tập công khai, trang Open Access không tải được trong công cụ đọc. |

## Kiến trúc thông tin

Trang chủ dẫn vào năm mục chính. Bách khoa, Triển lãm và Học liệu có danh mục và dùng chung màn chi tiết tư liệu. Tìm kiếm truy cập từ mọi trang. Nguồn & phương pháp nằm ở chân trang.

Các hành trình chính

- Trang chủ → Âu Lạc định đô → dòng thời gian → bản đồ → hồ sơ Thành Cổ Loa → mô hình Đền Thượng.
- Tìm kiếm không dấu → hồ sơ An Dương Vương → tư liệu liên quan → bài học → câu hỏi và tổng kết.
- Triển lãm → lọc hiện vật → trống đồng → mô hình và chú giải → bài về phát hiện năm 1982.

Bảng màu dùng giấy ngà, xanh rêu, nâu đất và vàng đồng. Newsreader cho tít và Be Vietnam Pro cho văn bản. Trang chủ kể chuyện bằng ảnh tư liệu, trang hồ sơ dùng cột bài đọc và thông tin nhanh, atlas dùng bản đồ cùng bảng kết quả. Nút, link và trường nhập có trạng thái focus. Thu/phóng và chuyển động tôn trọng thiết lập giảm chuyển động khi có hỗ trợ.

## Kho mã, thư viện, skill

Dùng skill Computer Use để khảo sát trình duyệt. Đọc README, tài liệu và cây thư mục các kho dưới đây. Áp dụng hướng dẫn từ nguồn thay vì cài thêm skill toàn cục.

| Công cụ đã dùng | Lý do |
| --- | --- |
| [Vite](https://github.com/vitejs/vite) · MIT | Máy chủ phát triển và bản build tĩnh; tải riêng Leaflet và Three.js tại trang cần dùng. |
| [Leaflet](https://github.com/Leaflet/Leaflet) · BSD-2-Clause | GeoJSON, ghim, phóng to và điều hướng bàn phím với dữ liệu nền được cung cấp cục bộ. |
| [Three.js](https://github.com/mrdoob/three.js) · MIT | Mô hình hình học, ánh sáng và OrbitControls; có hệ chú giải HTML. |
| [Playwright](https://github.com/microsoft/playwright) · Apache-2.0 | Kiểm tra điều hướng, thao tác thực tế, console và ảnh ở các cỡ màn hình. |
| [Fontsource](https://github.com/fontsource/fontsource) · bộ phông OFL | Tự lưu font Be Vietnam Pro và Newsreader có bảng ký tự tiếng Việt. |
| [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) và [Agent Skills](https://github.com/vercel-labs/agent-skills) | Tham chiếu nhãn biểu mẫu, focus, giảm chuyển động, ảnh có mô tả, trạng thái rỗng và lỗi. |

Các lựa chọn đã cân nhắc gồm [TimelineJS](https://github.com/NUKnightLab/TimelineJS3) cho kể chuyện tuyến tính, [MiniSearch](https://github.com/lucaong/minisearch) để lập chỉ mục khi khối lượng dữ liệu tăng, [React Three Fiber](https://github.com/pmndrs/react-three-fiber) nếu dùng React, [Cytoscape.js](https://github.com/cytoscape/cytoscape.js) nếu phát triển chế độ đồ thị, [shadcn/ui](https://github.com/shadcn-ui/ui) cho bộ thành phần React, và [axe-core](https://github.com/dequelabs/axe-core) cho đợt tự động kiểm tra khả năng tiếp cận. Quyết định dựa trên tài liệu, giấy phép của thành phần được dùng, chỉ dấu duy trì trong repository, độ phụ thuộc và khả năng chạy với bộ dữ liệu nhỏ. Bản demo dùng HTML/CSS/JavaScript, điểm tìm kiếm theo từ khóa chuẩn hóa và trục niên biểu chuyên biệt.
