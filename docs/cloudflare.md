# Triển khai Sử Quán trên Cloudflare

- Website: [su-quan.ndmuoi06.workers.dev](https://su-quan.ndmuoi06.workers.dev/)
- Quản trị: [/admin/](https://su-quan.ndmuoi06.workers.dev/admin/)
- Worker: `su-quan`
- D1: `su-quan-db`, gắn với biến `DB` trong `wrangler.jsonc`, khu vực APAC.

Worker phục vụ thư mục `dist` do Vite xây dựng và xử lý các API CMS. Giao diện người đọc và quản trị dùng chung D1. Phiên quản trị có thời hạn tám giờ, lưu mã băm trong D1 và sử dụng cookie HttpOnly. Mật khẩu quản trị cũ đã được nạp vào Cloudflare dưới dạng secret `SU_QUAN_ADMIN_PASSWORD`; mật khẩu không nằm trong Git hoặc mã frontend.

## Dữ liệu ban đầu

Bản sao SQLite được xuất ngày 20/12/2026, gồm 118 hồ sơ, 52 tư liệu ảnh, 7 phiên bản chỉnh sửa và 9 mốc dữ liệu. Mọi ID, slug, liên kết, bản nháp và bản xuất bản được giữ lại. Ảnh tải lên lưu theo từng phần trong D1 để hỗ trợ kích thước ảnh tối đa 5 MB.

Từ thời điểm triển khai, D1 trực tuyến là cơ sở dữ liệu của website công khai. SQLite trong `.data` dành cho phát triển cục bộ. Khi chỉnh sửa nội dung sử dụng trang quản trị trực tuyến, thay đổi được lưu ngay trên D1, và người đọc nhận bản mới sau khi xuất bản.

## Triển khai lại mã nguồn

```powershell
npm ci
npx wrangler whoami
npm run deploy:cloudflare
```

Nếu phiên Cloudflare hết hạn, chạy `npx wrangler login`. Mật khẩu hiện có của Worker được giữ lại khi triển khai lại. Để thay mật khẩu có chủ đích, dùng `npx wrangler secret put SU_QUAN_ADMIN_PASSWORD` và nhập mật khẩu khi được yêu cầu.

Chỉ cập nhật cấu trúc và dữ liệu mẫu trên D1 bằng các thay đổi SQL có phiên bản, giữ dữ liệu đã biên tập. Lệnh nhập bản sao ban đầu dành cho cơ sở dữ liệu D1 trống và không cần chạy lại mỗi khi triển khai mã nguồn.

Migration `migrations/0001_period_layout.sql` thay dòng thời gian mẫu cũ bằng danh sách sự kiện tự cập nhật từ CMS và sửa mốc thời gian của hồ sơ chưa biên tập. Kiểm tra dữ liệu và sao lưu D1 trước khi chạy migration trên một cơ sở dữ liệu có sẵn.

Migration `migrations/0002_expanded_profiles.sql` bổ sung nội dung 108 hồ sơ, liên kết thêm 25 sự kiện nòng cốt và tạo 16 hồ sơ mới. Kịch bản sinh từ các tập dữ liệu trong `src/history/data/` bằng `node scripts/generate-profile-migration.mjs`. ID được giải theo khóa ổn định trong cơ sở dữ liệu đích. Migration bỏ qua hồ sơ đã có lịch sử chỉnh sửa hay bản nháp khác bản đã xuất bản và chỉ chạy một lần. Không nhập lại bản sao SQLite vào D1 trực tuyến.

```powershell
npx wrangler d1 export DB --remote --output=.data/d1-before-expanded-profiles.sql
npx wrangler d1 execute DB --remote --file=migrations/0002_expanded_profiles.sql
npm run deploy:cloudflare
```

## Sao lưu và kiểm thử

Sao lưu D1 bằng Wrangler vào thư mục `.data` đã được loại khỏi Git.

```powershell
npx wrangler d1 export DB --remote --output=.data/d1-backup.sql
```

`node scripts/export-d1.mjs` tạo `.data/d1-import.sql` từ SQLite cho lần chuyển dữ liệu ban đầu. Để thử trên D1 cục bộ trống, nhập bản sao rồi chạy Worker và kiểm thử với mật khẩu cục bộ trong `.dev.vars`.

```powershell
npx wrangler d1 execute DB --local --file=.data/d1-import.sql
npm run dev:cloudflare
```

```powershell
npm run test:cloudflare -- http://127.0.0.1:8787 --write-test
npm run test:cloudflare -- https://su-quan.ndmuoi06.workers.dev
```

Kiểm thử chỉ đọc trên website thật xác nhận các sự kiện và dữ liệu đã chuyển từ máy cục bộ, thử đăng nhập và đăng xuất. Kiểm thử ghi chỉ chạy trên localhost và tạo dữ liệu thử nghiệm trong D1 cục bộ.

```powershell
node scripts/profile-audit.mjs https://su-quan.ndmuoi06.workers.dev
node scripts/profile-browser-test.mjs https://su-quan.ndmuoi06.workers.dev
```

Kiểm kê mở rộng kiểm tra 134 bản xuất bản, 100 hồ sơ nòng cốt, nguồn, liên kết, số trích dẫn, hình học và sự nhất quán giữa Admin/người đọc. Tùy chọn `--write-test` của `profile-audit.mjs` tạo và xuất bản sáu loại hồ sơ khi chạy với một cơ sở dữ liệu kiểm thử cục bộ riêng.
