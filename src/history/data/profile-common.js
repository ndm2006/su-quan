import { coreEvents } from './core-events.js';

export const eventSources = id => coreEvents.find(event => event.id === id).sources;
const source = (label, url) => ({ label, url });
export const extraSources = {
  anDuong: source('Bảo tàng Lịch sử Quốc gia · Nỏ thần An Dương Vương', 'https://baotanglichsu.vn/VI/Articles/3096/17444/no-than-an-duong-vuong-tu-huyen-thoai-djen-su-that-lich-su.html'),
  ngo: source('Bảo tàng Lịch sử Quốc gia · Ngô Quyền mở đầu kỷ nguyên độc lập', 'https://baotanglichsu.vn/VI/Articles/3098/16483/ngo-quyen-nguoi-mo-djau-ky-nguyen-djoc-lap-cho-djat-nuoc-thoat-khoi-nghin-nam-bac-thuoc.html'),
  dinh: source('Bảo tàng Lịch sử Quốc gia · Nhà Đinh và sự nghiệp thống nhất', 'https://baotanglichsu.vn/VI/Articles/3096/10060/nha-djinh-voi-su-nghiep-thong-nhat-djat-nuoc.html'),
  lamKinh: source('Cục Di sản văn hóa · Di tích Lam Kinh', 'https://dsvh.gov.vn/di-tich-lich-su-va-kien-truc-nghe-thuat-lam-kinh-2961'),
  vinhLang: source('Cục Di sản văn hóa · Bia Vĩnh Lăng', 'https://dsvh.gov.vn/lam-son-vinh-lang-bi-3059'),
  nuiBan: source('Nguyễn Ngọc Chất · Di tích Núi Bân qua tư liệu khảo cổ học (2023)', 'https://baotanglichsu.vn/DataFiles/2024/03/News/Tieng%20Viet/4.3.2024/Thong%20bao%20Khoa%20hoc%20so%202.2023/005.pdf'),
  trieuNguyen: source('Bảo tàng Lịch sử Quốc gia · Quan hệ Việt Nam – Trung Quốc thế kỷ XIX', 'https://baotanglichsu.vn/vi/Articles/2001/65500/lich-su-quan-he-viet-nam-trung-quoc-the-ky-xix-the-che-trieu-cong-thuc-va-hu.html'),
  nguyenTriPhuong: source('Bảo tàng Lịch sử Quốc gia · Nguyễn Tri Phương giữ thành Hà Nội', 'https://baotanglichsu.vn/vi/Articles/3098/13604/nguyen-tri-phuong-vi-tong-djoc-quyet-liet-chong-phap-giu-thanh-ha-noi.html'),
  thanhHaNoi: source('Bảo tàng Lịch sử Quốc gia · Thành Hà Nội 1873–1897', 'https://baotanglichsu.vn/VI/Articles/3097/73430/thanh-ha-noi-tu-bi-tan-cong-that-thu-djen-djen-chiem-djong-va-pha-huy-mot-thoi-ky-bi-trang-trong-lich-su-can-djai-viet-nam-1873-1897.html'),
  voNguyenGiap: source('Bảo tàng Lịch sử Quốc gia · Đại tướng Võ Nguyên Giáp', 'https://baotanglichsu.vn/vi/Articles/3096/74545/thien-tai-quan-su-djai-tuong-vo-nguyen-giap.html'),
  giaoThuong: source('Bảo tàng Lịch sử Quốc gia · Cổ vật và giao thương đường biển', 'https://baotanglichsu.vn/vi/Articles/3090/11489/ngam-co-vat-lich-su-thuc-thi-chu-quyen-bien-vn.html'),
  hauLe: source('Bảo tàng Lịch sử Quốc gia · Lê tộc Việt Nam', 'https://baotanglichsu.vn/vi/Articles/2001/65230/le-toc-viet-nam-dong-ho-lam-rang-danh-lich-su-nuoc-nha.html'),
  streetHanoi: source('Hà Nội · Danh mục tuyến phố vùng lõi trung tâm', 'https://ngocha.hanoi.gov.vn/kinh-te-ha-tang-do-thi/ha-noi-du-kien-ap-dung-vung-phat-thai-thap-tai-phuong-hoan-kiem-tu-ngay-1-7-2802260428153914596.htm'),
  streetHcm: source('Công báo TP.HCM · Danh mục tuyến đường, quyết định 56/2021/QĐ-UBND', 'https://congbao.hochiminhcity.gov.vn/DKC.MFiles.CB/VanBan/File/44750?cbid=44777&ngaybanhanh=28-12-2021&sovanban=56%2F2021%2FQ%C4%90-UBND#page=28'),
  hcmRoad: source('Sở Văn hóa và Thể thao TP.HCM · Danh sách di tích xếp hạng đến 2017', 'https://svhtt.hochiminhcity.gov.vn/documents/10184/261948/DANH%2BSACH%2BDI%2BTICH%2BXEP%2BHANG%2BDEN%2B20%2BTHANG%2B4%2BNAM%2B2017-tmsd.pdf/1bcbd6d2-7530-4609-9c47-87b5f6308079#page=11'),
  quocHoi: source('Văn phòng Quốc hội · 70 năm xây dựng và trưởng thành', 'https://thuvien.quochoi.vn/sites/default/files/kiyeuqhvn70nam.pdf#page=275'),
  quocHoiAnh: source('Quốc hội Việt Nam · Ảnh tư liệu Quốc hội khóa I', 'https://media.quochoi.vn/Home/AlbumDetails/7464'),
};
export function profile(key, headline, intro, sections, conclusion, related, eventIds = [], fields = {}, sources = []) {
  return { key, headline, intro, sections, conclusion, related: related.split(' ').filter(Boolean), sources: [...sources, ...eventIds.flatMap(eventSources)], fields };
}
