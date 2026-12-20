import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { articleReferenceIds } from '../src/history/article-document.js';
import { types } from '../server/cms-domain.js';

const db = new DatabaseSync(resolve(process.env.SU_QUAN_DATA_DIR || '.data', 'history.sqlite'), { readOnly: true });
const rows = db.prepare('SELECT id,kind,slug,published FROM entities WHERE published IS NOT NULL ORDER BY kind,id').all();
const names = { events:'Sự kiện', places:'Địa danh', people:'Nhân vật', streets:'Tên đường', stories:'Chuyên đề', periods:'Thời kỳ' };
const safe = value => String(value ?? '').replaceAll('|','\\|').replaceAll('\n',' ');
const words = doc => [doc.summary,...doc.blocks.filter(block => ['paragraph','quote'].includes(block.type)).map(block => block.text),doc.conclusion].join(' ').replace(/\[\[\d+\|([^\]]+)\]\]/g,'$1').trim().split(/\s+/).length;
const records = rows.map(row => ({...row,doc:JSON.parse(row.published)}));
const primary = row => row.doc.priority || (row.kind === 'places' && row.slug === 'van-mieu');
const report = ['# Kiểm kê hồ sơ Sử Quán sau đợt mở rộng', '', 'Danh mục công khai dùng chung Cloudflare D1 với Admin. Các hồ sơ được cập nhật bằng migration có phiên bản, không thay ID hay ghi đè bài đã được quản trị viên biên tập.', '', '| Loại | Nòng cốt | Tổng |', '| --- | ---: | ---: |'];
for (const [kind,label] of Object.entries(names)) report.push(`| ${label} | ${records.filter(row=>row.kind===kind&&primary(row)).length} | ${records.filter(row=>row.kind===kind).length} |`);
report.push('', 'Có 16 hồ sơ mới (6 nhân vật, 2 địa danh, 3 tuyến đường, 5 chuyên đề), 108 hồ sơ được tạo hoặc mở rộng nội dung và 25 sự kiện được bổ sung quan hệ. Hồ sơ Văn Miếu mẫu được giữ nguyên.', '', '## Phạm vi và mức độ hoàn thiện', '',
  '- Mỗi bài có dẫn nhập, nội dung theo mục, kết luận, nguồn và liên kết đi/đến. Các mốc có dữ liệu vị trí được đưa vào bản đồ; 3 tuyến mới lấy hình học từ các ô vector OpenFreeMap ngày 14/12/2026, theo dữ liệu OpenStreetMap. Lam Kinh và Núi Bân có điểm đại diện có nguồn tọa độ.',
  '- Một số bài mới được viết ở dạng đọc nhanh, ngắn hơn khoảng từ khuyến nghị trong kế hoạch biên tập. Số từ ở bảng cho phép tiếp tục mở rộng khi có thêm nguồn chuyên biệt; không nên bổ sung chi tiết khi chưa có căn cứ.',
  '- Nguồn hình học xác minh các đoạn có tên trên bản đồ hiện đại. Ngày đặt tên, lịch sử đổi tên và phạm vi hành chính của từng tuyến cần văn bản địa phương. Các ảnh mới chưa rõ quyền sử dụng không được thêm vào kho.',
  '- Bộ kiểm thử profile-audit xác nhận nguồn có tên/URL, trích dẫn hợp lệ, quan hệ không lỗi, mọi hồ sơ có liên kết đến, và bản xuất bản đồng bộ giữa hai giao diện. Việc kiểm tra tình trạng URL không thay cho việc thẩm định sử liệu chi tiết.', '',
  '## Danh sách hồ sơ', '', 'Số từ tính riêng phần dẫn nhập, đoạn nội dung, kết luận; bỏ tiêu đề và timeline. Các quan hệ dùng ID trong cơ sở dữ liệu. Vị trí là mã địa danh hoặc địa phương của hình học.', '',
  '| ID | Loại | Hồ sơ | Nòng cốt | Từ | Nguồn | ID liên quan | Bản đồ |', '| ---: | --- | --- | --- | ---: | ---: | --- | --- |');
for (const row of records) {
  const {doc} = row;
  const href = `https://su-quan.ndmuoi06.workers.dev/ho-so/${types[row.kind]}/${row.slug}`;
  const map = [...new Set([doc.geo?.region,doc.mapPlace,...doc.blocks.filter(block=>block.type==='map').map(block=>block.text)].filter(Boolean))].join(', ');
  report.push(`| ${row.id} | ${names[row.kind]} | [${safe(doc.title)}](${href}) | ${primary(row)?'Có':'Bổ trợ'} | ${words(doc)} | ${doc.sources.length} | ${articleReferenceIds(doc).join(', ')} | ${map || '—'} |`);
}
writeFileSync(new URL('../docs/kiem-ke-noi-dung.md',import.meta.url), report.join('\n')+'\n');
db.close();
