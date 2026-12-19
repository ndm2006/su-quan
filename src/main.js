import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/newsreader/wght-italic.css';
import './style.css';
import { labels, escape as e, icon, brand, search, detailUrl, withQuery } from './catalog.js';

const app = document.querySelector('#app');
const menu = [
  ['/dong-thoi-gian','Dòng thời gian','timeline'], ['/ban-do','Bản đồ','map'],
  ['/bach-khoa','Bách khoa','book'], ['/trien-lam','Triển lãm','columns'], ['/hoc-lieu','Học liệu','box'],
];
let data;
let currentView = 0;
let dispose = () => {};
const get = id => data.entities.find(item => item.id === id);
const itemsOf = type => data.entities.filter(item => item.type === type);
const related = id => data.relations.flatMap(([left,right]) => left === id ? [get(right)] : right === id ? [get(left)] : []).filter(Boolean);
const found = (id) => get(data.featured[id]);
const url = (item) => detailUrl(item.id);
const link = (href, label, cls = 'text-link', symbol = 'arrow') => `<a class="${cls}" href="${href}">${label}${icon(symbol,18)}</a>`;
const button = (label, name, attrs='') => `<button type="button" class="icon-button" aria-label="${label}" title="${label}" ${attrs}>${icon(name)}</button>`;
const crumb = label => `<div class="crumb"><a href="/">Trang chủ</a>${icon('chevron',13)}<span>${label}</span></div>`;
const heading = (eyebrow, title, subtitle) => `<div class="page-head"><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${subtitle}</p></div>`;
function photo(item, opts = {}) {
  const media = data.media[item.media];
  if (!media) return '';
  const string = `<img src="${media.src}" alt="${e(media.alt)}" ${opts.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  return opts.caption ? `<figure class="photo ${opts.className || ''}">${string}<figcaption><a href="${media.url}">${e(media.alt)} · ${e(media.credit)}</a>${media.license ? ` <a href="${media.license}">Giấy phép</a>` : ''}</figcaption></figure>` : string;
}
function header(path) {
  const type = path.startsWith('/tu-lieu/') ? get(path.slice(9))?.type : '';
  const parent = {space:'/trien-lam',artifact:'/trien-lam',lesson:'/hoc-lieu',event:'/bach-khoa',person:'/bach-khoa',place:'/bach-khoa',period:'/bach-khoa'}[type];
  return `<header class="site-head"><div class="wrap head-inner">
    <a class="brand" href="/" aria-label="Sử Quán, trang chủ">${brand}<span>Sử Quán<small>BÁCH KHOA LỊCH SỬ</small></span></a>
    <nav id="site-nav" aria-label="Điều hướng chính">${menu.map(([href,label]) => `<a href="${href}" ${path === href || parent === href ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    <div class="head-actions"><button type="button" class="search-trigger" aria-label="Tìm kiếm" data-search>${icon('search',17)}<span>Tìm kiếm</span><kbd>/</kbd></button>
    ${button('Mở điều hướng','menu','id="menu-toggle" aria-expanded="false" aria-controls="site-nav"')}</div></div></header>`;
}
function footer() {
  return `<footer class="site-foot"><div class="wrap foot-inner"><a class="brand" href="/">${brand}<span>Sử Quán<small>BÁCH KHOA LỊCH SỬ</small></span></a>
    <p>Khám phá lịch sử Việt Nam qua tư liệu, địa danh và hiện vật.</p><a href="/nguon">Nguồn & phương pháp ${icon('corner',15)}</a></div></footer>`;
}
function card(item) {
  return `<article class="entry"><a href="${url(item)}">${item.media ? `<div class="entry-image">${photo(item)}</div>` : ''}
    <div class="entry-content"><span class="eyebrow">${labels[item.type]} · ${e(item.date)}</span><h2>${e(item.title)}</h2>
    <p>${e(item.summary)}</p><span class="entry-go">${icon('corner',20)}</span></div></a></article>`;
}
function home() {
  const main = found('main'), second = found('secondary'), person = found('person'), space = found('space'), lesson = found('lesson');
  const media = data.media[main.media];
  const shortcuts = [menu[0],menu[1],menu[3],menu[4]];
  const subtitles = ['Đối chiếu các mốc lịch sử','Theo dấu những địa danh','Quan sát di tích và hiện vật','Đọc, khám phá và tự kiểm tra'];
  return `<section class="home-hero">
    <div class="hero-visual">${photo(main,{eager:true})}</div><div class="hero-shade"></div>
    <div class="wrap hero-inner"><div class="hero-copy"><p class="eyebrow hero-kicker"><span></span> CHUYÊN ĐỀ <i></i> CỔ LOA</p>
    <h1>Dấu xưa<br><em>thành Cổ Loa</em></h1>
    <p>Đi qua những vòng thành đất, gặp người xưa và đọc lại câu chuyện kinh đô Âu Lạc qua dấu tích còn lại.</p>
    <div class="hero-actions">${link(url(main),'Khám phá Cổ Loa','pill golden')}${link('/dong-thoi-gian','Dòng thời gian','hero-link','corner')}</div></div>
    <div class="hero-caption"><span>21°06′ B &nbsp; 105°52′ Đ</span><a href="${media.url}">Đình Ngự Triều Di Quy, Cổ Loa ${icon('corner',13)}</a></div></div>
  </section>
  <nav class="discover" aria-label="Cách khám phá"><div class="wrap discover-inner">${shortcuts.map(([href,title,ic],i) => `<a href="${href}"><span class="shortcut-icon">${icon(ic,22)}</span><span><strong>${title}</strong><small>${subtitles[i]}</small></span>${icon('chevron',16)}</a>`).join('')}</div></nav>
  <section class="wrap home-section"><div class="section-heading"><div><span class="eyebrow">BÁCH KHOA</span><h2>Đọc từ dấu tích</h2></div>${link('/bach-khoa','Mở bách khoa','text-link','corner')}</div>
    <div class="features"><article class="feature-main"><a href="${url(main)}" class="feature-photo">${photo(main)}<span class="photo-tag">SỰ KIỆN · ${e(main.date)}</span></a><h3><a href="${url(main)}">${e(main.title)}</a></h3><p>${e(main.summary)}</p></article>
    <div class="feature-side">${[second,person].map(item => `<article><a href="${url(item)}" class="feature-thumb">${photo(item)}</a><div><span class="eyebrow">${labels[item.type]}</span><h3><a href="${url(item)}">${e(item.title)}</a></h3><p>${e(item.summary)}</p>${link(url(item),'Xem hồ sơ')}</div></article>`).join('')}</div></div></section>
  <section class="era-band"><div class="wrap era-inner"><div><span class="eyebrow">THEO THỜI KỲ</span><h2>Qua các thế kỷ</h2></div>${data.eras.map(era => `<a href="${withQuery('/dong-thoi-gian','era',era.id)}"><span>${e(era.note)}</span><strong>${e(era.title)}</strong>${icon('corner')}</a>`).join('')}</div></section>
  <section class="wrap home-section continue-section"><div class="section-heading"><div><span class="eyebrow">KHÁM PHÁ TIẾP</span><h2>Từ di tích đến lớp học</h2></div></div>
  <div class="continue-grid">${[space,lesson].map(card).join('')}<article class="entry map-entry"><a href="${withQuery('/ban-do','moc',main.id)}"><div class="entry-image atlas-cover">${icon('compass',60)}</div><div class="entry-content"><span class="eyebrow">BẢN ĐỒ LỊCH SỬ</span><h2>Tìm Cổ Loa trên bản đồ</h2><p>Từ địa danh trong sử liệu đến vị trí ngày nay.</p><span class="entry-go">${icon('corner',20)}</span></div></a></article></div></section>`;
}
const tabs = (options, value, attr) => `<div class="tabs">${options.map(([id,label]) => `<button type="button" aria-pressed="${value===id}" ${attr}="${id}">${label}</button>`).join('')}</div>`;
function listing(kind, params) {
  const options = kind === 'bach-khoa' ? ['', 'event','person','period','place'] : kind === 'trien-lam' ? ['', 'space','artifact'] : ['lesson'];
  const names = {
    'bach-khoa':['TRA CỨU','Bách khoa','Sự kiện, nhân vật và địa danh trong cùng một kho tư liệu.'],
    'trien-lam':['BẢO TÀNG SỐ','Gian triển lãm','Ghé thăm một không gian lịch sử và quan sát hiện vật qua mô hình 3D.'],
    'hoc-lieu':['HỌC & THỰC HÀNH','Học liệu','Đọc một chuyên đề ngắn, quan sát tư liệu và thử sức với câu hỏi cuối bài.'],
  };
  const filter = options.includes(params.get('loai')) ? params.get('loai') : options[0];
  const candidates = data.entities.filter(item => options.includes(item.type));
  const category = params.get('chat-lieu') || '';
  const categories = [...new Set(candidates.filter(item => item.category).map(item => item.category))];
  const rows = candidates.filter(item => (!filter || filter === item.type) && (!category || item.category === category));
  return `<div class="wrap page">${crumb(names[kind][1])}${heading(...names[kind])}
    <div class="filters">${options.length > 1 ? tabs(options.map(type => [type,labels[type] || 'Tất cả']),filter,'data-list-type') : ''}
    ${filter === 'artifact' && categories.length ? `<label>Chất liệu <select id="material" aria-label="Chất liệu"><option value="">Tất cả</option>${categories.map(value => `<option ${value === category ? 'selected' : ''}>${e(value)}</option>`).join('')}</select></label>` : ''}</div>
    ${rows.length ? `<div class="entries">${rows.map(card).join('')}</div>` : '<p class="empty">Chưa có tư liệu phù hợp.</p>'}</div>`;
}
function sources(item) {
  const ids = item ? item.sources : Object.keys(data.sources);
  return `<ol class="source-list">${ids.map(id => data.sources[id]).filter(Boolean).map(source => `<li><a href="${source.url}">${e(source.title)} ${icon('corner',14)}</a><span>${e(source.org)}</span></li>`).join('')}</ol>`;
}
function relatedList(item) {
  return `<ul class="related">${related(item.id).map(row => `<li><a href="${url(row)}"><span><small>${labels[row.type]}</small>${e(row.title)}</span>${icon('corner',16)}</a></li>`).join('')}</ul>`;
}
function article(item) {
  const place = item.place ? get(item.place) : item.coords ? item : null;
  const body = item.sections.map(([title,copy],i) => `<section id="phan-${i}"><h2>${e(title)}</h2><p>${e(copy)}</p></section>`).join('');
  const model = item.model ? `<div id="model-mount" class="model-loading" aria-live="polite">Đang tải mô hình 3D…</div>` : '';
  return `<article class="wrap page detail">${crumb(labels[item.type])}${heading(labels[item.type],e(item.title),e(item.summary))}
  ${model}${item.media ? photo(item,{caption:true,className:item.type}) : ''}
  <div class="article-grid"><aside class="article-aside"><h2>Thông tin nhanh</h2><dl><dt>Phân loại</dt><dd>${labels[item.type]}</dd><dt>Mốc thời gian / chủ đề</dt><dd>${e(item.date)}</dd>${item.aliases ? `<dt>Tên khác</dt><dd>${e(item.aliases)}</dd>` : ''}${place ? `<dt>Địa điểm hiện đại</dt><dd>${e(place.mapName)}</dd>` : ''}</dl>
  <div class="aside-links">${place ? link(withQuery('/ban-do','moc',item.id),'Mở bản đồ') : ''}${item.year ? link(withQuery('/dong-thoi-gian','moc',item.id),'Xem trên dòng thời gian') : ''}</div>
  <h2>Trong bài</h2><ul>${item.sections.map(([title],i) => `<li><a href="#phan-${i}">${e(title)}</a></li>`).join('')}<li><a href="#tai-lieu">Nguồn tham khảo</a></li></ul></aside>
  <div class="article-body">${body}${item.life ? `<section><h2>Dấu mốc cuộc đời và tưởng niệm</h2><ol class="life">${item.life.map(([date,info]) => `<li><b>${e(date)}</b><span>${e(info)}</span></li>`).join('')}</ol></section>` : ''}
  ${place ? `<section><h2>Vị trí trên bản đồ</h2><div id="mini-map" class="mini-map" aria-label="Bản đồ vị trí ${e(place.title)}"></div>${link(withQuery('/ban-do','moc',item.id),'Khám phá địa điểm')}</section>` : ''}
  ${data.quizzes[item.id] ? '<section id="quiz"></section>' : ''}
  <section><h2>Tư liệu liên quan</h2>${relatedList(item)}</section>
  <section id="tai-lieu"><h2>Nguồn tham khảo</h2>${sources(item)}</section></div></div></article>`;
}
function sourcesPage() {
  return `<div class="wrap page">${crumb('Nguồn & phương pháp')}${heading('VỀ SỬ QUÁN','Nguồn & phương pháp','Tra cứu xuất xứ của thông tin, hình ảnh và dữ liệu bản đồ.')}
  <div class="reading"><h2>Đọc niên đại và vị trí</h2><p>Trục thời gian hiển thị niên đại ở mức độ mà nguồn hỗ trợ. Mốc thế kỷ III TCN được đặt ở giữa thế kỷ để vẽ trục. Vị trí xác minh dùng địa điểm hiện đại đối chiếu được. Vị trí đại diện mô tả khu vực gần một sự kiện.</p>
  <h2>Thư mục</h2>${sources()}<h2>Ảnh tư liệu</h2><ul class="source-list">${Object.values(data.media).map(media => `<li><a href="${media.url}">${e(media.alt)}</a><span>${e(media.credit)}</span></li>`).join('')}</ul>
  <h2>Mô hình và bản đồ</h2><p>Mô hình 3D là bản diễn giải hình học phục vụ quan sát. Bản đồ nền là dữ liệu OpenStreetMap trích xuất quanh Cổ Loa và được lưu cùng bộ tư liệu. Ảnh Wikimedia đã được giảm kích thước để tải nhanh hơn.</p></div></div>`;
}
function searchResults(params) {
  const query = params.get('q') || '', type = params.get('loai') || '';
  const results = search(data.entities,query,type);
  return `<div class="wrap page">${crumb('Tìm kiếm')}${heading('TRA CỨU','Tìm kiếm tư liệu','Nhập từ khóa bằng tiếng Việt có dấu hoặc không dấu.')}
  <form id="results-form" class="inline-form"><label class="sr-only" for="results-input">Từ khóa</label><input id="results-input" name="q" type="search" value="${e(query)}" placeholder="Ví dụ · Co Loa"><button class="pill primary">Tìm kiếm</button></form>
  ${tabs([['','Tất cả'],...Object.entries(labels)],type,'data-search-type')}<p class="results-count">${results.length} kết quả</p>
  ${results.length ? `<div class="entries">${results.map(card).join('')}</div>` : '<p class="empty">Không tìm thấy tư liệu. Hãy thử một từ khóa ngắn hơn hoặc chọn Tất cả.</p>'}</div>`;
}
function dialog() {
  return `<dialog id="search-dialog" aria-labelledby="search-title"><div class="dialog-body"><div class="dialog-head"><h2 id="search-title">Tìm trong Sử Quán</h2>${button('Đóng tìm kiếm','close','data-close')}</div><form id="suggest-form"><label class="sr-only" for="suggest-input">Từ khóa tìm kiếm</label><div class="suggest-input">${icon('search')}<input autofocus id="suggest-input" name="q" type="search" placeholder="Tên sự kiện, nhân vật, địa danh…"></div></form><div id="suggestions"></div></div></dialog>`;
}
function openSearch() {
  const modal = document.querySelector('#search-dialog');
  if (modal.open) return;
  modal.showModal();
  const field = modal.querySelector('input');
  field.focus();
}
function setupSearch() {
  const modal = document.querySelector('#search-dialog');
  const field = modal.querySelector('input'), suggestions = document.querySelector('#suggestions');
  const fill = () => {
    const query = field.value.trim();
    const rows = query ? search(data.entities,query).slice(0,5) : [found('main'), found('person'), found('secondary')];
    suggestions.innerHTML = `<p class="eyebrow" role="status">${query ? (rows.length ? 'Kết quả gợi ý' : 'Không có kết quả') : 'Gợi ý khám phá'}</p><ul class="related">${rows.map(item => `<li><a href="${url(item)}"><span><small>${labels[item.type]}</small>${e(item.title)}</span>${icon('corner',16)}</a></li>`).join('')}</ul>
    ${query ? link(withQuery('/tim-kiem','q',query),'Xem tất cả kết quả') : ''}`;
  };
  field.addEventListener('input',fill);
  modal.querySelector('[data-close]').onclick = () => modal.close();
  modal.addEventListener('click',event => { if(event.target === modal) modal.close(); });
  modal.querySelector('form').onsubmit = event => {
    event.preventDefault();
    navigate(withQuery('/tim-kiem','q',field.value.trim()));
  };
  document.querySelector('.search-trigger').onclick = openSearch;
  fill();
}

function quiz(item) {
  const root = document.querySelector('#quiz'), questions = data.quizzes[item.id];
  let step = 0, score = 0, selected;
  function draw(focus = false) {
    const q = questions[step];
    root.innerHTML = q ? `<div class="quiz"><span class="eyebrow">KIỂM TRA KIẾN THỨC · ${step+1}/${questions.length}</span><h2 tabindex="-1">${e(q.prompt)}</h2>
      <div class="answers">${q.options.map((answer,i) => `<button type="button" value="${i}" ${selected !== undefined ? 'disabled' : ''} class="${selected !== undefined && i === q.correct ? 'correct' : selected === i ? 'incorrect' : ''}">${String.fromCharCode(65+i)}. ${e(answer)}</button>`).join('')}</div>
      <div aria-live="polite">${selected !== undefined ? `<p tabindex="-1" class="feedback"><strong>${selected === q.correct ? 'Chính xác.' : 'Chưa chính xác.'}</strong> ${e(q.explain)}</p><button type="button" class="pill primary" data-next>${step+1 === questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}</button>` : ''}</div></div>` :
      `<div class="quiz"><span class="eyebrow">TỔNG KẾT</span><h2 tabindex="-1">${score}/${questions.length} câu đúng</h2><p>Đọc lại tư liệu hoặc thử trả lời các câu hỏi một lần nữa.</p><button type="button" class="pill primary" data-restart>Làm lại</button></div>`;
    if (focus) root.querySelector('.feedback, h2')?.focus();
  }
  root.addEventListener('click',event => {
    const control = event.target.closest('button'); if(!control) return;
    if (control.hasAttribute('data-restart')) { step = 0; score = 0; selected = undefined; }
    else if (control.hasAttribute('data-next')) { step++; selected = undefined; }
    else if (selected === undefined) { selected = Number(control.value); if (selected === questions[step].correct) score++; }
    draw(true);
  });
  draw();
}

function timeline(params) {
  const points = data.entities.filter(item => Number.isFinite(item.year)).sort((a,b) => a.year-b.year);
  const initial = get(params.get('moc'));
  const eras = data.eras;
  let era = eras.find(row => row.id === initial?.era || row.id === params.get('era')) || eras[0];
  let center = era.center, span = era.span, chosen = initial?.year ? initial : points.find(item => item.era === era.id);
  let compare = true;
  const root = document.querySelector('#timeline');
  function draw(focus) {
    const min = Math.round(center - span/2), max = Math.round(center + span/2);
    const current = points.filter(item => item.year >= min && item.year <= max && item.era === era.id);
    const year = n => n < 0 ? Math.abs(n)+' TCN' : n ? String(n) : 'Mốc chuyển TCN / SCN';
    const lane = (id,label) => {
      const rows = current.filter(item => item.lane === id);
      const marks = rows.map(item => `<i class="${chosen?.id===item.id ? 'selected' : ''}" style="left:${100*(item.year-min)/(max-min)}%"></i>`).join('');
      return `<div class="time-lane"><div class="time-track" aria-hidden="true">${marks}</div><strong>${label}</strong><div class="time-points">${rows.length ? rows.map(item => `<button type="button" data-point="${item.id}" aria-pressed="${chosen?.id===item.id}"><span>${e(item.date)}</span>${e(item.title)}</button>`).join('') : '<span class="muted">Chưa có mốc trong khoảng này.</span>'}</div></div>`;
    };
    root.innerHTML = `<div class="time-toolbar"><label>Thời kỳ <select id="era" aria-label="Thời kỳ">${eras.map(row => `<option value="${row.id}" ${row===era?'selected':''}>${e(row.title)}</option>`).join('')}</select></label>
      <label class="check"><input id="compare" type="checkbox" ${compare?'checked':''}> Đối chiếu với thế giới</label>
      <div class="time-controls">${button('Khoảng trước','chevron','data-time="prev"')}${button('Thu hẹp khoảng','plus','data-time="in"')}${button('Mở rộng khoảng','minus','data-time="out"')}${button('Khoảng sau','chevron','data-time="next"')}</div></div>
      <div class="timeline-paper"><div class="time-ruler"><span>${year(min)}</span><span>${year(center)}</span><span>${year(max)}</span></div><div class="ruler-line"></div>
      ${lane('vn','Việt Nam')}${compare?lane('world','Thế giới · Trung Quốc'):''}</div>
      <div class="timeline-detail" aria-live="polite">${chosen ? `<span class="eyebrow">${e(chosen.date)}</span><h2>${e(chosen.title)}</h2><p>${e(chosen.summary)}</p>
      <div class="aside-links">${link(url(chosen),'Đọc bài viết')}${chosen.place?link(withQuery('/ban-do','moc',chosen.id),'Xem bản đồ') : ''}${related(chosen.id).filter(item=>item.type==='person').map(person=>link(url(person),e(person.title))).join('')}</div>` : '<p>Chọn một mốc để xem tư liệu.</p>'}</div>`;
    if(focus) root.querySelector(focus)?.focus();
  }
  root.addEventListener('change', event => {
    if (event.target.id === 'era') {
      era = eras.find(row => row.id === event.target.value); center = era.center; span = era.span; chosen = points.find(item => item.era === era.id && item.lane === 'vn');
    } else {
      compare = event.target.checked;
      if (!compare && chosen?.lane === 'world') chosen = points.find(item => item.era === era.id && item.lane === 'vn' && Math.abs(item.year-center)<=span/2);
    }
    draw('#'+event.target.id);
  });
  root.addEventListener('click', event => {
    const control = event.target.closest('button'); if(!control) return;
    const { time,point } = control.dataset;
    if (point) { chosen = get(point); draw(`[data-point="${point}"]`); return; }
    if (time === 'prev') center -= Math.round(span/3);
    if (time === 'next') center += Math.round(span/3);
    if (time === 'in') { if(chosen) center = chosen.year; span = Math.max(12,Math.round(span*.65)); }
    if (time === 'out') span = Math.min(4000,Math.round(span*1.55));
    if (chosen && Math.abs(center-chosen.year) > span/2) chosen = null;
    draw(`[data-time="${time}"]`);
  });
  draw();
}
const missing = () => `<div class="wrap page">${heading('404','Tư liệu chưa tìm thấy','Đường dẫn có thể đã thay đổi. Bạn có thể tìm trong kho tư liệu.')}${link('/bach-khoa','Mở bách khoa','pill primary')}</div>`;
function navigate(href, focus = true) {
  history.pushState({}, '', href);
  render(focus);
}
function updateQuery(key,value) {
  const next = new URL(location.href);
  if(value) next.searchParams.set(key,value); else next.searchParams.delete(key);
  if(key==='loai' && value !== 'artifact') next.searchParams.delete('chat-lieu');
  navigate(next.pathname + next.search,false);
}
function render(focus = false) {
  dispose();
  const lifecycle = [];
  dispose = () => lifecycle.splice(0).forEach(cleanup => cleanup());
  const version = ++currentView;
  const use = cleanup => { if (version===currentView && cleanup) lifecycle.push(cleanup); else cleanup?.(); };
  const path = location.pathname.replace(/\/$/,'') || '/';
  const params = new URLSearchParams(location.search);
  const detail = path.startsWith('/tu-lieu/') ? get(path.slice(9)) : null;
  let body;
  if(path === '/') body = home();
  else if(['/bach-khoa','/trien-lam','/hoc-lieu'].includes(path)) body = listing(path.slice(1),params);
  else if(path === '/dong-thoi-gian') body = `<div class="wrap page">${crumb('Dòng thời gian')}${heading('NIÊN BIỂU','Dòng thời gian','Đặt lịch sử Việt Nam và thế giới trên cùng một trục thời gian.')}<div id="timeline"></div></div>`;
  else if(path === '/ban-do') body = `<div class="wrap page">${crumb('Bản đồ')}${heading('ATLAS LỊCH SỬ','Bản đồ lịch sử','Theo dấu các sự kiện và di tích qua vị trí của chúng trên bản đồ hiện đại.')}<div id="map-mount" aria-live="polite">Đang tải bản đồ…</div></div>`;
  else if(path === '/tim-kiem') body = searchResults(params);
  else if(path === '/nguon') body = sourcesPage();
  else body = detail ? article(detail) : missing();
  app.innerHTML = header(path) + `<main id="noi-dung" tabindex="-1">${body}</main>` + footer() + dialog();
  const main = document.querySelector('main');
  const title = main.querySelector('h1')?.textContent.trim();
  document.title = path === '/' ? 'Sử Quán — Bách khoa lịch sử Việt Nam' : title + ' — Sử Quán';
  setupSearch();
  document.querySelector('#menu-toggle').onclick = event => {
    const active = event.currentTarget.getAttribute('aria-expanded') === 'true';
    event.currentTarget.setAttribute('aria-expanded',String(!active));
    event.currentTarget.setAttribute('aria-label',active?'Mở điều hướng':'Đóng điều hướng');
    document.querySelector('#site-nav').classList.toggle('visible',!active);
  };
  if(path === '/dong-thoi-gian') timeline(params);
  if(path === '/ban-do') {
    const mount = document.querySelector('#map-mount');
    import('./map.js').then(({ mountAtlas }) => { if(mount.isConnected) use(mountAtlas(mount,data,params.get('moc'))); }).catch(() => { mount.textContent = 'Không thể khởi tạo bản đồ. Hãy tải lại trang.'; });
  }
  if(detail?.model) {
    const mount = document.querySelector('#model-mount');
    import('./viewer.js').then(({ mountViewer }) => { if(mount.isConnected) use(mountViewer(mount,detail,related(detail.id))); }).catch(() => { mount.textContent = 'Không thể tải mô hình 3D. Bạn vẫn có thể đọc chú thích trong bài.'; });
  }
  const miniMap = document.querySelector('#mini-map');
  if(miniMap) {
    const place = detail.place ? get(detail.place) : detail;
    const observer = new IntersectionObserver(async (entries) => {
      if(!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      try {
        const { mountMini } = await import('./map.js');
        if(miniMap.isConnected) use(mountMini(miniMap,place));
      } catch { miniMap.textContent = 'Không thể tải bản đồ thu nhỏ.'; }
    });
    observer.observe(miniMap);
    use(() => observer.disconnect());
  }
  if(detail && data.quizzes[detail.id]) quiz(detail);
  const form = document.querySelector('#results-form');
  if(form) form.onsubmit = event => {
    event.preventDefault();
    const next = new URLSearchParams(new FormData(form));
    if(params.get('loai')) next.set('loai',params.get('loai'));
    navigate('/tim-kiem?' + next);
  };
  if(focus) { window.scrollTo(0,0); main.focus({preventScroll:true}); }
  if(location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
document.addEventListener('click', event => {
  const control = event.target.closest('[data-list-type], [data-search-type]');
  if(control) {
    const key = control.hasAttribute('data-list-type') ? 'data-list-type' : 'data-search-type';
    const value = control.getAttribute(key);
    updateQuery('loai',value);
    document.querySelector(`[${key}="${value}"]`)?.focus();
    return;
  }
  const a = event.target.closest('a[href]');
  if(!a || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !a.getAttribute('href').startsWith('/')) return;
  event.preventDefault();
  navigate(a.getAttribute('href'));
});
document.addEventListener('change',event => {
  if(event.target.id === 'material') { updateQuery('chat-lieu',event.target.value); document.querySelector('#material')?.focus(); }
});
document.addEventListener('keydown', event => {
  if(event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.matches('input,textarea,select,[contenteditable]') && document.querySelector('#search-dialog')) {
    event.preventDefault();
    openSearch();
  }
});
window.addEventListener('popstate',() => { if(data) render(); });

app.innerHTML = '<main class="wrap page"><p role="status">Đang tải kho tư liệu…</p></main>';
try {
  const result = await fetch('/lich-su.json');
  if(!result.ok) throw new Error('Catalog unavailable');
  data = await result.json();
  render();
} catch {
  app.innerHTML = '<main class="wrap page"><h1>Kho tư liệu chưa tải được</h1><a href="/">Thử tải lại trang</a></main>';
}
