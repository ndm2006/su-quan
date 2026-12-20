import { bindExhibition, home } from './exhibition.js';
import { mountMapView } from '../../quanh-ta/main.js';
import mapViewMarkup from '../../quanh-ta/view.html?raw';
import { byEvent, byPeriod, byPerson, byPlace, byRegion, byStory, everyday, events, eventsForPerson,
  kinds, pairs, pathFor, people, periods, placesForPerson, positionRoles, regions, searchHistory, storySources, stories, streets, includePublishedCatalog } from './catalog.js';
import { bindSharedControls, comparison, credit, escape as e, eventLink, mountPlaceDialog, personLink,
  photoMarkup, placeButton, sourcesMarkup } from './components.js';
import { normalize } from '../../quanh-ta/geography.js';
import { bindReader, readerMarkup, readerKinds, libraryPhoto } from './reader.js';

const nav = [['/', 'Trang chủ'], ['/quanh-ta/', 'Bản đồ lịch sử'], ['/xua-va-nay', 'Xưa và nay'], ['/nhan-vat', 'Nhân vật'], ['/chuyen-lich-su', 'Chuyện lịch sử']];
const icon = (name, className = '') => {
  const icons = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  };
  return `<svg class="sq-icon ${className}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
};
const brand = `<a class="sq-brand" href="/">${icon('compass')}<span>Sử Quán</span></a>`;
const searchForm = (value = '', className = '') => `<form class="sq-search ${className}" action="/tim-kiem" role="search">
  <label class="sr-only" for="history-query">Tìm trong Sử Quán</label>${icon('search')}<input type="search" id="history-query" name="q" value="${e(value)}" maxlength="160" placeholder="Tìm địa danh, nhân vật, tên đường…" required>
  <button type="submit" aria-label="Tìm kiếm">${icon('arrow')}</button></form>`;
const button = (href, text, style = '') => `<a class="sq-button ${style}" href="${href}">${e(text)} ${icon('arrow')}</a>`;
const rowLink = (href, text) => `<a class="sq-row-link" href="${href}">${e(text)} ${icon('arrow')}</a>`;
const lead = (label, title, intro) => `<header class="sq-page-lead"><p class="sq-eyebrow">${e(label)}</p><h1>${e(title)}</h1><p class="sq-lede">${e(intro)}</p></header>`;
const section = (title, content, id = '') => `<section class="sq-article-section"${id ? ` id="${id}"` : ''}><h2>${e(title)}</h2>${content}</section>`;
const linkList = items => items.length ? `<ul class="sq-links">${items.map(item => `<li>${item}</li>`).join('')}</ul>` : '<p>Đang bổ sung nội dung liên quan.</p>';
const eventTimeline = rows => rows.length ? `<ol class="sq-timeline">${rows.map(event => `<li><span>${e(event.date)}</span><div>${eventLink(event.id)}</div></li>`).join('')}</ol>` : '<p>Đang bổ sung dòng thời gian.</p>';
const noResults = message => `<p class="sq-empty">${e(message)}</p>`;

function peopleCards(rows) {
  return `<div class="sq-people-grid">${rows.map(person => `<article class="sq-person-card">
    <a href="${pathFor.people(person.id)}">${photoMarkup(person.photo, 'Hình ảnh tư liệu về ' + person.name, 'sq-portrait')}
    <div><small>${e(byPeriod[person.period].name)} · ${e(person.years)}</small><h3>${e(person.name)}</h3><p>${e(person.question)}</p></div></a></article>`).join('')}</div>`;
}

function storyCards(rows) {
  return `<div class="sq-story-grid">${rows.map(story => `<article class="sq-story-card"><a href="${pathFor.stories(story.id)}">
    ${photoMarkup(byPlace[story.cover]?.photo, byPlace[story.cover]?.place, 'sq-story-image')}
    <div><small>${e(story.topic)}</small><h3>${e(story.title)}</h3><p>${e(story.intro)}</p></div></a></article>`).join('')}</div>`;
}

function option(value, label, selected) {
  return `<option value="${e(value)}"${value === selected ? ' selected' : ''}>${e(label)}</option>`;
}

function gallery(params) {
  const region = byRegion[params.get('khu-vuc')]?.id ?? '';
  const theme = params.get('chu-de') ?? '';
  const featured = byPlace['van-mieu'];
  return `<div class="sq-wrap sq-interior">
    ${lead('Xưa và nay','Một địa danh, hai thời đại','Những bức ảnh tư liệu cho thấy địa danh quen thuộc đã đổi thay qua từng thế hệ.')}
    <div class="sq-feature-grid sq-gallery-feature">${comparison(featured)}<div><h2>${e(featured.place)}</h2>
      <p class="sq-lede">Quan sát mặt trước Văn Miếu Môn ở hai thời điểm trong một bức ảnh.</p>${placeButton(featured.id,'Mở hồ sơ địa danh','compare','sq-button')}</div></div>
    <section class="sq-block" aria-labelledby="collection-title"><div class="sq-block-heading"><h2 id="collection-title">Bộ sưu tập địa danh</h2></div>
      <div class="sq-filters" id="gallery-filters"><label>Địa phương <select name="region">${option('', 'Tất cả địa phương', region)}${regions.map(row => option(row.id, row.name, region)).join('')}</select></label>
      <label>Chủ đề <select name="theme">${option('', 'Tất cả chủ đề', theme)}${[...new Set(pairs.map(row => row.theme))].map(value => option(value, value, theme)).join('')}</select></label>
      ${button('/quanh-ta/?xua-nay=1','Xem bản đồ','sq-map-link')}</div>
      <div id="gallery-results" aria-live="polite"></div>
    </section>
    <section class="sq-block" id="doisong"><div class="sq-block-heading"><div><p class="sq-eyebrow">Thời ông bà chúng ta</p><h2>Đời sống qua các thế hệ</h2></div></div>
      ${storyCards(everyday.map(story => byStory[story]))}</section></div>`;
}

function personList(params) {
  const fromStreet = params.get('theo') === 'ten-duong';
  return `<div class="sq-wrap sq-interior">${lead('Nhân vật', fromStreet ? 'Chuyện kể từ tên đường' : 'Những con người làm nên lịch sử',
    fromStreet ? 'Tìm tên phố quen thuộc để đọc về người được đặt tên cho tuyến đường.' : 'Tìm hiểu những lựa chọn, công việc và di sản của từng người qua các thời kỳ.')}
    <div class="sq-filters" id="people-filters">
      <label>Tên người hoặc tên đường <input type="search" name="person-query" placeholder="Ví dụ: Phan Chu Trinh"></label>
      <label>Thời kỳ <select name="period">${option('','Tất cả thời kỳ')}${periods.map(period => option(period.id, period.name)).join('')}</select></label>
      <label>Chủ đề <select name="topic">${option('','Tất cả chủ đề')}${[...new Set(people.map(person => person.topic))].map(topic => option(topic, topic)).join('')}</select></label>
      ${button('/ten-duong','Đọc hồ sơ tên đường')}${button('/quanh-ta/?lop=duong','Khám phá trên bản đồ')}</div><div id="people-results" aria-live="polite"></div></div>`;
}

function profile(person) {
  const rows = eventsForPerson(person.id);
  return `<article class="sq-wrap sq-interior sq-article">
    ${rowLink('/nhan-vat', 'Tất cả nhân vật')}
    <header class="sq-profile-hero">
      <div>${lead(byPeriod[person.period].name, person.name, person.question)}
      <p class="sq-profile-meta">${e(person.years)}${person.aliases.length ? ' · ' + e(person.aliases.join(' · ')) : ''}</p></div>
      <figure class="sq-figure">${photoMarkup(person.photo, 'Hình ảnh tư liệu về ' + person.name)}
      ${person.photo ? `<figcaption>${e(person.photo.description)} · ${credit(person.photo)}</figcaption>` : ''}</figure>
    </header>
    <div class="sq-article-body">
      ${section('Tổng quan', `<p class="sq-lede">${e(person.intro)}</p>`)}
      ${section('Câu chuyện cuộc đời', person.stages.map(([title, text]) => `<h3>${e(title)}</h3><p>${e(text)}</p>`).join(''))}
      ${section('Dòng thời gian', `<ol class="sq-timeline">${person.stages.map(([title, text]) => `<li><span>${e(title)}</span><div>${e(text)}</div></li>`).join('')}</ol>`)}
      ${section('Sự kiện liên quan', eventTimeline(rows))}
      ${section('Địa danh gắn với cuộc đời', linkList(placesForPerson(person.id).map(id => placeButton(id, undefined, 'person'))))}
      ${section('Nhân vật liên quan', linkList(person.related.map(personLink)))}
      ${section('Di sản', `<p>${e(person.legacy)}</p>`)}
      ${section('Nguồn tham khảo', sourcesMarkup(person.sources))}
    </div></article>`;
}

function storyPage(story) {
  const place = byPlace[story.cover];
  return `<article class="sq-wrap sq-interior sq-article">
    ${rowLink('/chuyen-lich-su','Tất cả câu chuyện')}${lead(story.topic, story.title, story.intro)}
    <figure class="sq-figure sq-article-cover">${photoMarkup(place?.photo, place?.place, '', 'eager')}${place?.photo ? `<figcaption>${e(place.place)} · ${credit(place.photo)}</figcaption>` : ''}</figure>
    <div class="sq-article-body">${story.sections.map(([title,text]) => section(title,`<p>${e(text)}</p>`)).join('')}
    ${section('Đối chiếu với hiện tại', `<p>${e(story.today)}</p>`)}
    ${section('Người và nơi trong câu chuyện', linkList([...story.people.map(personLink), ...story.places.map(id => placeButton(id)), ...story.events.map(eventLink)]))}
    ${section('Nguồn tham khảo', sourcesMarkup(storySources(story)))}</div></article>`;
}

function eventPage(event) {
  return `<article class="sq-wrap sq-interior sq-article">
    ${rowLink(pathFor.periods(event.period), byPeriod[event.period].name)}${lead('Sự kiện · ' + event.date, event.name, event.context)}
    <div class="sq-article-body">${section('Ý nghĩa lịch sử', `<p>${e(event.significance)}</p>`)}
    ${section('Địa danh và vai trò', `<ul class="sq-location-list">${event.locations.map(([place, role]) => `<li><div>
      ${placeButton(place, undefined, 'event')}<small>${e(positionRoles[role])} · ${e(byPlace[place].city)}</small></div>${rowLink('/quanh-ta/?su-kien=' + event.id + '&vi-tri=' + place,'Trên bản đồ')}</li>`).join('')}</ul>`)}
    ${section('Nhân vật liên quan', linkList(event.people.map(personLink)))}
    ${section('Nguồn tham khảo', sourcesMarkup(event.sources))}</div></article>`;
}

function periodPage(period) {
  const relatedPeople = people.filter(person => person.period === period.id);
  const relatedEvents = events.filter(event => event.period === period.id);
  return `<article class="sq-wrap sq-interior sq-article">${lead(period.years, period.name, period.description)}
    ${section('Các dấu mốc', eventTimeline(relatedEvents))}
    ${relatedPeople.length ? section('Nhân vật', peopleCards(relatedPeople)) : ''}
    ${section('Địa danh', linkList([...new Set(relatedEvents.flatMap(event => event.locations.map(([id]) => id)))].map(id => placeButton(id))))}</article>`;
}

function searchPage(searchQuery) {
  return `<div class="sq-wrap sq-interior sq-results-page">${lead('Tra cứu', 'Tìm kiếm lịch sử', 'Tìm theo tên hiện tại, tên xưa hoặc tên gọi khác.')}
    ${searchForm(searchQuery, 'sq-search-page')}<div id="search-results" aria-live="polite"></div></div>`;
}

function articles() {
  return `<div class="sq-wrap sq-interior">${lead('Chuyện lịch sử','Chuyện kể từ những điều quen thuộc','Theo dấu một địa danh, một câu hỏi hay một nhân vật để tìm hiểu bối cảnh của những sự kiện đã qua.')}
    <div class="reader-feature"><a href="/ho-so/dia-danh/van-mieu">${photoMarkup(byPlace['van-mieu'].archive, 'Văn Miếu xưa')}<div><p class="sq-eyebrow">Hồ sơ địa danh · Hà Nội</p><h2>Khi tri thức trở thành nền móng của một quốc gia</h2><p>Khám phá Văn Miếu – Quốc Tử Giám qua gần một nghìn năm lịch sử.</p><span>Đọc câu chuyện ↗</span></div></a></div>
    <div class="sq-filters">${button('/dia-danh','Địa danh')}${button('/nhan-vat','Nhân vật')}${button('/ten-duong','Tên đường')}</div>
    <section class="sq-block"><h2>Chuyên đề lịch sử</h2><div id="cms-recent">${storyCards(stories)}</div></section>
    ${section('Sự kiện theo thời kỳ', '<div id="period-event-list" class="sq-period-grid" aria-live="polite"><p>Đang tải các thời kỳ…</p></div>', 'su-kien-theo-thoi-ky')}
    </div>`;
}

const directories = { 'dia-danh': ['places', 'Địa danh lịch sử'], 'ten-duong': ['streets', 'Chuyện từ tên đường'] };
function directoryPage(page) {
  const [kind, title] = directories[page];
  return `<div class="sq-wrap sq-interior">${lead(readerKinds[kind], title, 'Tra cứu hồ sơ và đọc những câu chuyện lịch sử gắn với từng địa điểm.')}
    <div class="sq-filters" id="directory-filters"><label>Tìm hồ sơ <input type="search" placeholder="Nhập tên hoặc địa phương"></label><label>Danh mục <select><option value="">Tất cả hồ sơ</option><option value="priority">Hồ sơ nòng cốt</option></select></label>${button('/quanh-ta/' + (kind === 'streets' ? '?lop=duong' : ''), 'Xem bản đồ')}</div>
    <div id="directory-results" data-kind="${kind}" aria-live="polite"><p>Đang tải hồ sơ…</p></div></div>`;
}
function cmsCards(rows, person = false) {
  return `<div class="${person ? 'sq-people-grid' : 'sq-story-grid'}">${rows.map(row => {
    const href = person ? pathFor.people(row.slug) : row.kind === 'stories' ? pathFor.stories(row.slug) : row.href;
    const imageClass = person ? 'sq-portrait' : 'sq-story-image';
    const photo = row.kind === 'people' ? byPerson[row.slug]?.photo : byPlace[row.cover]?.photo;
    const description = ['places','streets'].includes(row.kind) ? row.summary || row.headline : row.headline === row.title ? row.summary : row.headline || row.summary;
    return `<article class="${person ? 'sq-person-card' : 'sq-story-card'}"><a href="${e(href)}">${row.coverMedia ? libraryPhoto(row.coverMedia, imageClass) : photo ? photoMarkup(photo, row.title, imageClass) : ''}<div><small>${e(row.meta || readerKinds[row.kind])}</small><h3>${e(row.title)}</h3><p>${e(description)}</p></div></a></article>`;
  }).join('')}</div>`;
}

function periodCards(rows) {
  return rows.map(period => `<article class="sq-period-card" data-period="${e(period.slug)}"><a class="sq-period-title" href="${e(period.href)}"><small>${e(period.meta)}</small><h3>${e(period.title)}</h3>${icon('arrow')}</a><ul>${period.events.map(event => `<li><a href="${e(event.href)}"><span>${e(event.meta)}</span><strong>${e(event.title)}</strong></a></li>`).join('')}</ul></article>`).join('');
}

const legacyArticleKinds = { 'nhan-vat': 'nhan-vat', 'su-kien': 'su-kien', 'thoi-ky': 'thoi-ky', 'chuyen-lich-su': 'bai-viet' };
const readerLoading = '<div class="sq-wrap sq-interior reader-loading" aria-busy="true"><p>Đang mở hồ sơ…</p><div></div></div>';
function legacyArticleFallback(route) {
  const [kind, id] = route;
  if (kind === 'nhan-vat' && byPerson[id]) return [profile(byPerson[id]), byPerson[id].name];
  if (kind === 'chuyen-lich-su' && byStory[id]) return [storyPage(byStory[id]), byStory[id].title];
  if (kind === 'su-kien' && byEvent[id]) return [eventPage(byEvent[id]), byEvent[id].name];
  if (kind === 'thoi-ky' && byPeriod[id]) return [periodPage(byPeriod[id]), byPeriod[id].name];
  return [`<div class="sq-wrap sq-interior">${lead('','Không tìm thấy hồ sơ','Vui lòng tải lại trang để thử lại.')}${button('/chuyen-lich-su','Khám phá lịch sử')}</div>`, 'Không tìm thấy hồ sơ'];
}

function renderPage(route, params, searchQuery) {
  const [page, id] = route;
  if (!page && !id) return [home(), 'Sử Quán'];
  if (page === 'xua-va-nay' && !id) return [gallery(params), 'Xưa và nay'];
  if (page === 'nhan-vat' && !id) return [personList(params), 'Nhân vật'];
  if (Object.hasOwn(directories, page) && !id) return [directoryPage(page), directories[page][1]];
  if (page === 'chuyen-lich-su' && !id) return [articles(), 'Chuyện lịch sử'];
  if (page === 'su-kien' && !id) return [articles(), 'Chuyện lịch sử'];
  if (route.length === 2 && Object.hasOwn(legacyArticleKinds, page)) return [readerLoading, 'Hồ sơ lịch sử'];
  if (page === 'tim-kiem' && !id) return [searchPage(searchQuery), 'Tìm kiếm'];
  if (page === 'ho-so' && route.length === 3) return [readerLoading, 'Hồ sơ lịch sử'];
  return [`<div class="sq-wrap sq-interior">${lead('', 'Không tìm thấy trang', 'Địa chỉ này không có nội dung trong Sử Quán.')}${button('/', 'Về trang chủ')}</div>`, 'Không tìm thấy trang'];
}

if (location.pathname.replace(/\/$/, '') === '/ban-do') {
  history.replaceState(history.state, '', '/quanh-ta/' + location.search + location.hash);
}
if (location.pathname.replace(/\/$/, '') === '/su-kien') history.replaceState(history.state, '', '/chuyen-lich-su#su-kien-theo-thoi-ky');
const app = document.getElementById('app');
app.innerHTML = `<div id="sq-site-view">
  <a class="skip" href="#noi-dung">Đến nội dung chính</a>
  <header class="sq-header"><div class="sq-header-inner">${brand}
  <button type="button" class="sq-menu-toggle" aria-expanded="false" aria-controls="sq-navigation">Menu</button>
  <nav id="sq-navigation" aria-label="Điều hướng chính">${nav.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}
    <details class="sq-chapter-menu"><summary>Triển lãm</summary><div>
      <a href="/#xua-va-nay">Văn Miếu xưa và nay</a>
      <a href="/#chuyen-van-mieu">Câu chuyện Văn Miếu</a>
      <a href="/#kham-pha-tiep">Khám phá tiếp</a>
    </div></details></nav>
  <a class="sq-header-search" aria-label="Mở tìm kiếm" href="/tim-kiem">${icon('search')}</a>
  </div></header><main id="noi-dung" tabindex="-1"></main>
  <footer class="sq-footer"><div class="sq-wrap">${brand}<span>Lịch sử Việt Nam qua địa danh, nhân vật và sự kiện</span>${rowLink('/quanh-ta/', 'Mở bản đồ lịch sử')}</div></footer>
  </div><div id="sq-map-view" hidden></div>`;

function updateGallery(galleryFilters) {
  const region = galleryFilters.querySelector('[name="region"]').value;
  const theme = galleryFilters.querySelector('[name="theme"]').value;
  const mapQuery = new URLSearchParams({ 'xua-nay': '1' });
  if (region) mapQuery.set('khu-vuc', region);
  if (theme) mapQuery.set('chu-de', theme);
  galleryFilters.querySelector('a').href = '/quanh-ta/?' + mapQuery;
  const visible = pairs.filter(pair => (!region || byPlace[pair.place].region === region) && (!theme || pair.theme === theme));
  document.getElementById('gallery-results').innerHTML = visible.length ? `<div class="sq-gallery-grid">${visible.map(pair => {
    const place = byPlace[pair.place];
    return `<article><button class="sq-gallery-card" type="button" data-open-place="${place.id}" data-context="compare">
      <span class="sq-gallery-media"><img class="sq-composite" src="/media/comparisons/${e(place.id)}.jpg" alt="${e(place.place)} xưa và nay" width="1600" height="900" loading="lazy" decoding="async" data-history-image></span>
      <span class="sq-card-body"><small>${e(place.city)} · ${e(pair.theme)}</small><strong>${e(place.place)}</strong></span></button></article>`;
  }).join('')}</div>` : noResults('Chưa có cặp ảnh phù hợp với bộ lọc này.');
}

function updatePeople(peopleFilters) {
  const query = normalize(peopleFilters.querySelector('input').value);
  const period = peopleFilters.querySelector('[name="period"]').value;
  const topic = peopleFilters.querySelector('[name="topic"]').value;
  const cms = publishedIndex.filter(row => row.kind === 'people');
  const staticRows = people.filter(person => !cms.some(row => row.slug === person.id)).filter(person => {
    const names = normalize([person.name, ...person.aliases, ...streets.filter(street => street.person === person.id).map(street => street.name)].join(' '));
    return (!period || person.period === period) && (!topic || person.topic === topic) && query.split(' ').every(word => names.includes(word));
  });
  const rows = cms.filter(person => {
    const original = byPerson[person.slug];
    const names = normalize([person.title, ...person.aliases, ...streets.filter(street => street.person === person.slug).map(street => street.name)].join(' '));
    return (!period || person.period === period) && (!topic || original?.topic === topic) && query.split(' ').every(word => names.includes(word));
  });
  const groups = [...periods, { id: '', name: 'Nhân vật khác' }];
  document.getElementById('people-results').innerHTML = rows.length || staticRows.length ? groups.filter(group => rows.some(person => person.period === group.id) || staticRows.some(person => person.period === group.id))
    .map(group => `<section class="sq-group"><h2>${e(group.id === 'can-dai' ? 'Một thế hệ đi tìm con đường mới' : group.name)}</h2>${cmsCards(rows.filter(person => person.period === group.id), true)}${staticRows.some(person => person.period === group.id) ? peopleCards(staticRows.filter(person => person.period === group.id)) : ''}</section>`).join('')
    : noResults('Chưa tìm thấy nhân vật. Hãy thử tên gọi khác hoặc đổi bộ lọc.');
}

let publishedIndex = [];
let indexRequest;
function loadIndex() {
  return indexRequest ??= fetch('/api/content').then(response => {
    if (!response.ok) throw new Error('Không tải được thư viện.');
    return response.json();
  }).then(rows => { publishedIndex = rows; includePublishedCatalog(rows); return rows; }).catch(error => { indexRequest = null; throw error; });
}

function updateDirectory(host, filters) {
  const query = normalize(filters.querySelector('input').value), onlyPriority = filters.querySelector('select').value;
  const rows = publishedIndex.filter(row => row.kind === host.dataset.kind && (!onlyPriority || row.priority) && query.split(' ').every(word => normalize([row.title, row.meta, ...row.aliases].join(' ')).includes(word)));
  host.innerHTML = rows.length ? `<p class="sq-result-count">${rows.length} hồ sơ</p>` + cmsCards(rows) : noResults('Không tìm thấy hồ sơ phù hợp.');
}
function updateSearch(searchResults, value) {
  const query = value.trim();
  const results = searchHistory(query);
  const words = normalize(query).split(' ');
  for (const row of publishedIndex) {
    if (!query) continue;
    const existing = results.findIndex(item => item.kind === row.kind && item.id === row.slug);
    const haystack = normalize([row.title, row.headline, row.summary, ...row.aliases].join(' '));
    const result = { id: row.slug, kind: row.kind, name: row.title, href: row.href, description: row.summary, cms: true };
    if (existing >= 0) {
      if (row.kind === 'events') results[existing] = result;
      else results[existing] = { ...results[existing], name: row.title, description: row.summary };
    } else if (words.every(word => haystack.includes(word))) results.push(result);
  }
  searchResults.innerHTML = !query ? noResults('Nhập tên nhân vật, địa danh, sự kiện, tên đường hoặc từ khóa.') :
    !results.length ? noResults('Chưa tìm thấy kết quả phù hợp.') :
      `<p class="sq-result-count">${results.length} kết quả cho “${e(query)}”</p>` +
      Object.entries(kinds).filter(([kind]) => results.some(result => result.kind === kind)).map(([kind,label]) =>
        `<section class="sq-search-group"><h2>${e(label)}</h2><ul>${results.filter(row => row.kind === kind).map(row => `<li>${kind === 'places' && !row.cms ? placeButton(row.id,row.name,'search') :
          rowLink(row.href,row.name)}<small>${e(row.description)}</small></li>`).join('')}</ul></section>`).join('');
}

const main = document.getElementById('noi-dung');
const siteView = document.getElementById('sq-site-view');
const mapView = document.getElementById('sq-map-view');
const menuToggle = document.querySelector('.sq-menu-toggle');
const chapterMenu = document.querySelector('.sq-chapter-menu');
const navLinks = document.querySelectorAll('.sq-header nav > a');
const contentPaths = new Set(['xua-va-nay', 'nhan-vat', 'chuyen-lich-su', 'su-kien', 'thoi-ky', 'tim-kiem', 'quanh-ta', 'ban-do', 'ho-so']);
const isMap = () => location.pathname.split('/')[1] === 'quanh-ta';
const contentKey = () => {
  const params = new URLSearchParams(location.search);
  params.delete('dia-danh');
  return location.pathname + '?' + params;
};
let displayedPage;
let displayedHash;
let displayedMap = false;
let displayedHome = false;
let mapController;
let homeNode;
let updateExhibition;
let homeScroll = 0;

const placeDialog = mountPlaceDialog({
  isMap,
  getDistance: place => isMap() ? mapController?.getDistance(place) : undefined,
  onMapFocus: place => mapController?.locatePlace(place),
  onChange: place => { if (place && isMap()) mapController?.focusPlace(place); },
  onUnknown: () => {
    if (isMap()) { mapController?.unknownPlace(); return; }
    if (main.querySelector('[data-missing-place]')) return;
    const notice = document.createElement('p');
    notice.className = 'sq-wrap sq-empty';
    notice.dataset.missingPlace = '';
    notice.textContent = 'Không tìm thấy địa danh từ liên kết này.';
    main.prepend(notice);
  },
});

function showMap() {
  if (!mapController) {
    mapView.innerHTML = mapViewMarkup;
    mapController = mountMapView(placeDialog, navigate);
  }
  document.title = 'Bản đồ lịch sử · Sử Quán';
  mapController.activate(location.search);
  placeDialog.sync();
}

function showPage() {
  const route = location.pathname.split('/').filter(Boolean);
  const mapRoute = isMap();
  const homeRoute = !route.length;
  const key = contentKey();
  if (displayedMap !== mapRoute) placeDialog.hide();
  if (displayedMap && !mapRoute) mapController?.deactivate();
  document.documentElement.classList.toggle('sq-map-route', mapRoute);
  document.documentElement.classList.toggle('sq-home-route', homeRoute);
  siteView.hidden = mapRoute;
  mapView.hidden = !mapRoute;
  const routeChanged = displayedPage !== key;
  displayedPage = key;
  displayedHash = location.hash;
  displayedMap = mapRoute;
  displayedHome = homeRoute;
  if (mapRoute) {
    if (routeChanged || !mapController) {
      if (publishedIndex.length) showMap();
      else loadIndex().catch(() => {}).then(() => { if (isMap()) showMap(); });
    }
    else placeDialog.sync();
    return;
  }
  if (!routeChanged) { placeDialog.sync(); return; }
  const params = new URLSearchParams(location.search);
  const searchQuery = (params.get('q') ?? '').slice(0, 160);
  const [content, title] = homeRoute && homeNode ? ['', 'Sử Quán'] : renderPage(route, params, searchQuery);
  document.title = title === 'Sử Quán' ? 'Sử Quán — Khám phá lịch sử Việt Nam' : title + ' · Sử Quán';
  if (homeRoute && homeNode) main.replaceChildren(homeNode);
  else main.innerHTML = content;
  if (homeRoute && !homeNode) {
    homeNode = main.querySelector('.sq-exhibition');
    updateExhibition = bindExhibition(homeNode);
  }
  if (homeRoute) {
    updateExhibition();
    if (document.readyState === 'complete') scheduleMapPrefetch();
  }
  for (const link of navLinks) {
    if (link.pathname.split('/')[1] === (route[0] ?? '')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const galleryFilters = document.getElementById('gallery-filters');
  const peopleFilters = document.getElementById('people-filters');
  const searchResults = document.getElementById('search-results');
  if (galleryFilters) {
    galleryFilters.addEventListener('change', () => updateGallery(galleryFilters));
    updateGallery(galleryFilters);
  }
  if (peopleFilters) {
    peopleFilters.addEventListener('input', () => updatePeople(peopleFilters));
    updatePeople(peopleFilters);
    loadIndex().then(() => { if (peopleFilters.isConnected) {
      const select = peopleFilters.querySelector('[name="period"]');
      select.innerHTML = option('', 'Tất cả thời kỳ', select.value) + periods.map(period => option(period.id, period.name, select.value)).join('');
      updatePeople(peopleFilters);
    } }).catch(() => {});
  }
  const directory = document.getElementById('directory-results');
  if (directory) {
    const filters = document.getElementById('directory-filters');
    filters.addEventListener('input', () => updateDirectory(directory, filters));
    loadIndex().then(() => { if (directory.isConnected) updateDirectory(directory, filters); }).catch(() => { if (directory.isConnected) directory.innerHTML = noResults('Không tải được hồ sơ. Vui lòng tải lại trang.'); });
  }
  if (searchResults) {
    const input = searchResults.parentElement.querySelector('input');
    input.addEventListener('input', () => updateSearch(searchResults, input.value));
    updateSearch(searchResults, searchQuery);
    loadIndex().then(() => { if (searchResults.isConnected) updateSearch(searchResults, input.value); }).catch(() => {});
  }
  if (route[0] === 'ho-so' && route.length === 3) {
    fetch(`/api/content/${encodeURIComponent(route[1])}/${encodeURIComponent(route[2])}`).then(response => {
      if (!response.ok) throw new Error('Không tìm thấy hồ sơ.');
      return response.json();
    }).then(async record => {
      await loadIndex().catch(() => {});
      if (displayedPage !== key) return;
      main.innerHTML = readerMarkup(record);
      document.title = `${record.title} · Sử Quán`;
      bindReader(main);
      if (location.hash) scrollToPage();
      else if (history.state?.sqScroll !== undefined) scrollToPage(history.state.sqScroll);
    }).catch(() => {
      if (displayedPage === key) main.innerHTML = `<div class="sq-wrap sq-interior">${lead('','Không mở được hồ sơ','Vui lòng tải lại trang để thử lại.')}${button('/chuyen-lich-su','Khám phá lịch sử')}</div>`;
    });
  }
  if (route.length === 2 && Object.hasOwn(legacyArticleKinds, route[0])) {
    const family = legacyArticleKinds[route[0]];
    const showFallback = () => { if (displayedPage === key) { const [html, title] = legacyArticleFallback(route); main.innerHTML = html; document.title = `${title} · Sử Quán`; } };
    fetch(`/api/content/${family}/${encodeURIComponent(route[1])}`).then(response => response.ok ? response.json() : null).then(async record => {
      await loadIndex().catch(() => {});
      if (displayedPage !== key) return;
      if (!record) { showFallback(); return; }
      main.innerHTML = readerMarkup(record);
      document.title = `${record.title} · Sử Quán`;
      bindReader(main);
      if (location.hash) scrollToPage();
      else if (history.state?.sqScroll !== undefined) scrollToPage(history.state.sqScroll);
    }).catch(showFallback);
  }
  const periodList = document.getElementById('period-event-list');
  if (periodList) fetch('/api/periods').then(response => {
    if (!response.ok) throw new Error('Không tải được thời kỳ.');
    return response.json();
  }).then(rows => {
    if (!periodList.isConnected) return;
    periodList.innerHTML = periodCards(rows);
    if (location.hash === '#su-kien-theo-thoi-ky') scrollToPage();
  }).catch(() => { if (periodList.isConnected) periodList.innerHTML = noResults('Không tải được thời kỳ. Vui lòng tải lại trang.'); });
  const recent = document.getElementById('cms-recent');
  if (recent) loadIndex().then(rows => {
    if (!recent.isConnected) return;
    recent.innerHTML = cmsCards(rows.filter(row => row.kind === 'stories'));
  }).catch(() => {});
  placeDialog.sync();
}

function scrollToPage(scroll) {
  if (isMap()) return;
  if (scroll !== undefined) { window.scrollTo({ top: scroll, behavior: 'instant' }); return; }
  const anchor = location.hash && document.getElementById(location.hash.slice(1));
  if (anchor) anchor.scrollIntoView();
  else window.scrollTo({ top: 0, behavior: 'instant' });
}

function navigate(href) {
  const url = new URL(href, location.origin);
  if (url.pathname.replace(/\/$/, '') === '/ban-do') url.pathname = '/quanh-ta/';
  if (url.pathname.replace(/\/$/, '') === '/su-kien') { url.pathname = '/chuyen-lich-su'; url.hash = 'su-kien-theo-thoi-ky'; }
  if (url.href === location.href) { scrollToPage(); return; }
  const wasHome = displayedHome;
  if (wasHome) homeScroll = window.scrollY;
  history.replaceState({ ...history.state, sqScroll: window.scrollY }, '');
  history.pushState(null, '', url);
  showPage();
  const heading = url.hash ? document.getElementById(url.hash.slice(1)) : null;
  const destination = isMap() ? document.getElementById('workspace') : (heading?.matches('[tabindex]') ? heading : main);
  if (!document.querySelector('dialog[open]') && !url.searchParams.has('kham-pha')) destination?.focus({ preventScroll: true });
  scrollToPage(!wasHome && displayedHome && !url.hash ? homeScroll : undefined);
}

menuToggle.addEventListener('click', () => {
  menuToggle.setAttribute('aria-expanded', String(menuToggle.getAttribute('aria-expanded') !== 'true'));
});
document.querySelector('.sq-header').addEventListener('keydown', event => {
  if (event.key === 'Escape' && chapterMenu.open) {
    chapterMenu.open = false;
    chapterMenu.querySelector('summary').focus();
    return;
  }
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.sq-header')) {
    menuToggle.setAttribute('aria-expanded', 'false');
    chapterMenu.open = false;
  }
  const link = event.target.closest('a[href]');
  if (event.defaultPrevented && link?.matches('[data-exhibit-jump]')) displayedHash = location.hash;
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey ||
    event.altKey || link.target || link.hasAttribute('download')) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin || (url.pathname !== '/' && !contentPaths.has(url.pathname.split('/')[1]))) return;
  event.preventDefault();
  menuToggle.setAttribute('aria-expanded', 'false');
  chapterMenu.open = false;
  navigate(url);
});
main.addEventListener('submit', event => {
  if (!event.target.matches('.sq-search')) return;
  event.preventDefault();
  const url = new URL(event.target.action);
  url.search = new URLSearchParams(new FormData(event.target, event.submitter)).toString();
  navigate(url);
});

history.scrollRestoration = 'manual';
window.addEventListener('popstate', event => {
  const routeChanged = displayedPage !== contentKey();
  const hashChanged = displayedHash !== location.hash;
  if (displayedHome && routeChanged) homeScroll = window.scrollY;
  showPage();
  if (routeChanged || hashChanged) {
    scrollToPage(event.state?.sqScroll ?? (displayedHome && !location.hash ? homeScroll : undefined));
  }
});

function prepareMapNavigation() {
  const connection = navigator.connection;
  if (!displayedHome || document.visibilityState !== 'visible' || !navigator.onLine ||
    connection?.saveData || (connection?.effectiveType && connection.effectiveType !== '4g')) return;
  const engine = document.querySelector('meta[name="map-engine"]');
  if (!engine) return;
  const prefetch = document.createElement('link');
  prefetch.rel = 'prefetch';
  prefetch.as = 'script';
  prefetch.crossOrigin = 'anonymous';
  prefetch.href = engine.content;
  engine.replaceWith(prefetch);
}

function scheduleMapPrefetch() {
  if (window.requestIdleCallback) window.requestIdleCallback(prepareMapNavigation);
  else setTimeout(prepareMapNavigation, 0);
}

bindSharedControls();
showPage();
if (document.readyState !== 'complete') window.addEventListener('load', scheduleMapPrefetch, { once: true });
if (location.hash) scrollToPage();
