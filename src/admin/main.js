import { bindReader, readerKinds, readerMarkup } from '../history/reader.js';
import { inlineReferenceIds, normalizeRelated } from '../history/article-document.js';
import { escape as e, bindSharedControls, photoMarkup } from '../history/components.js';
import { byPlace, byPeriod, regions, places, includePublishedCatalog } from '../history/catalog.js';
import { mountComposer } from './composer.js';
import { composePhotoComparison } from '../history/compose-image.js';

const root = document.getElementById('admin-app');
const placeOptions = (selected, type) => `<option value="">${type === 'header' ? 'Không hiển thị bản đồ đầu bài' : 'Chọn địa danh'}</option>${places.filter(place => type !== 'comparison' || place.archive).map(place => `<option value="${e(place.id)}"${selected === place.id ? ' selected' : ''}>${e(place.place)}</option>`).join('')}`;
const kindOptions = selected => Object.entries(readerKinds).map(([kind, label]) => `<option value="${kind}"${kind === selected ? ' selected' : ''}>${label}</option>`).join('');
const periodOptions = selected => '<option value="">Chưa phân thời kỳ</option>' + rows.filter(row => row.kind === 'periods').map(row => `<option value="${e(row.slug)}"${selected === row.slug ? ' selected' : ''}>${e(row.title)}</option>`).join('');
let rows = [], mediaLibrary = [], edit = null, dirty = false, timer, saving = null, filterKind = '', filterQuery = '', filterState = '', filterPeriod = '';
let composer, sequence = 0, pendingUploads = 0, inFlightPayload, dirtySince = 0, exitSequence = -1;
const writer = crypto.randomUUID();
const backupKey = id => `sq.draft.backup.${id}`;
const selectedKey = 'sq.admin.last-content';
const readLocal = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const writeLocal = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
const removeLocal = key => { try { localStorage.removeItem(key); } catch {} };
let modal, saveNotice, list;

async function api(path, method = 'GET', body) {
  const response = await fetch(`/api/admin/${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const json = await response.json();
  if (!response.ok) throw Object.assign(new Error(json.error || 'Không thể kết nối máy chủ.'), { status: response.status });
  return json;
}

function status(text, error = false) { if (saveNotice) { saveNotice.textContent = text; saveNotice.dataset.error = String(error); } }
function loginPage() {
  root.innerHTML = `<main class="admin-login"><a class="admin-wordmark" href="/">Sử Quán</a><div class="admin-login-card"><p class="admin-kicker">Quản trị nội dung</p><h1>Đăng nhập</h1><form id="admin-login-form"><label>Tài khoản<input name="username" autocomplete="username" required autofocus></label><label>Mật khẩu<input name="password" type="password" autocomplete="current-password" required></label><button class="admin-primary" type="submit">Đăng nhập ↗</button><p role="alert" class="admin-message" id="login-message"></p></form></div><a class="admin-muted" href="/">← Về Sử Quán</a></main>`;
  const form = root.querySelector('form');
  form.addEventListener('submit', async event => {
    event.preventDefault(); const button = form.querySelector('button'); button.disabled = true;
    try { await api('login', 'POST', Object.fromEntries(new FormData(form))); await dashboard(); }
    catch (error) { root.querySelector('#login-message').textContent = error.message; button.disabled = false; }
  });
}

function normalize(value) { return value.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase(); }
function renderList() {
  const shown = rows.filter(row => (!filterKind || (filterKind === 'core-events' ? row.core : row.kind === filterKind)) && (!filterPeriod || row.period === filterPeriod || (row.kind === 'periods' && row.slug === filterPeriod)) && (!filterState || (filterState === 'published' ? row.published : !row.published)) && normalize([row.title, row.id, row.slug, ...(row.aliases ?? [])].join(' ')).includes(normalize(filterQuery)));
  list.innerHTML = `<p class="admin-count">${shown.length} nội dung</p>${shown.map(row => `<button class="admin-list-row${edit?.id === row.id ? ' is-active' : ''}" type="button" data-edit="${row.id}"><span><strong>${e(row.title || 'Nội dung chưa đặt tên')}</strong><small>${readerKinds[row.kind]} · #${row.id}${row.period && byPeriod[row.period] ? ' · ' + e(byPeriod[row.period].name) : ''}${row.core ? ' · Nòng cốt' : ''}</small></span><span class="admin-badge">${row.published ? row.changed ? 'Có nháp' : 'Đã đăng' : 'Nháp'}</span></button>`).join('') || '<p class="admin-muted">Không tìm thấy nội dung.</p>'}`;
}

async function dashboard() {
  [rows, mediaLibrary] = await Promise.all([api('entities'), api('media')]);
  includePublishedCatalog(rows.filter(row => row.published && !row.changed));
  root.innerHTML = `<header class="admin-header"><a class="admin-wordmark" href="/">Sử Quán</a><span>Quản trị nội dung</span><div><a href="/" target="_blank" rel="noopener">Xem website ↗</a><button type="button" id="logout">Đăng xuất</button></div></header><div class="admin-workspace"><aside class="admin-sidebar"><div class="admin-sidebar-heading"><h1>Thư viện</h1><button class="admin-primary" type="button" id="new-content">+ Tạo nội dung</button></div><label class="admin-search"><span>Tìm trong thư viện</span><input id="admin-query" type="search" placeholder="Tên, ID hoặc tên gọi khác"></label><div class="admin-filters"><label>Loại<select id="admin-kind"><option value="">Tất cả loại</option><option value="core-events">25 sự kiện nòng cốt</option>${kindOptions('')}</select></label><label>Trạng thái<select id="admin-state"><option value="">Tất cả</option><option value="published">Đã xuất bản</option><option value="draft">Bản nháp</option></select></label></div><div id="admin-list"></div></aside><main id="admin-editor" class="admin-editor"><div class="admin-empty"><h2>Chọn nội dung để biên tập</h2><p>Soạn hồ sơ, gắn tư liệu và kết nối các đối tượng lịch sử.</p></div></main></div><dialog id="admin-modal" class="admin-modal"></dialog>`;
  list = root.querySelector('#admin-list'); modal = root.querySelector('#admin-modal');
  const periodFilter = document.createElement('label');
  periodFilter.innerHTML = `<span>Thời kỳ</span><select id="admin-period">${periodOptions(filterPeriod).replace('Chưa phân thời kỳ','Tất cả thời kỳ')}</select>`;
  root.querySelector('.admin-filters').append(periodFilter);
  periodFilter.querySelector('select').value = filterPeriod;
  periodFilter.addEventListener('change', event => { filterPeriod = event.target.value; renderList(); });
  root.querySelector('#admin-query').addEventListener('input', event => { filterQuery = event.target.value; renderList(); });
  root.querySelector('#admin-kind').addEventListener('change', event => { filterKind = event.target.value; renderList(); });
  root.querySelector('#admin-state').addEventListener('change', event => { filterState = event.target.value; renderList(); });
  list.addEventListener('click', event => { const button = event.target.closest('[data-edit]'); if (button) selectContent(Number(button.dataset.edit)); });
  root.querySelector('#new-content').addEventListener('click', createDialog);
  const libraryButton = document.createElement('button'); libraryButton.type = 'button'; libraryButton.textContent = 'Tư liệu ảnh'; libraryButton.addEventListener('click', () => openMediaLibrary()); root.querySelector('.admin-header > div').prepend(libraryButton);
  root.querySelector('#logout').addEventListener('click', async () => { if (pendingUploads) { status('Ảnh đang tải lên, vui lòng đợi.', true); return; } if (!(await flushDraft())) return; await api('logout', 'POST'); edit = null; loginPage(); });
  renderList();
  const initial = rows.find(row => row.id === readLocal(selectedKey)) ?? rows.find(row => row.kind === 'places' && row.slug === 'van-mieu');
  if (initial) await selectContent(initial.id);
}

async function selectContent(id) {
  if (pendingUploads) { status('Ảnh đang tải lên, vui lòng đợi.', true); return; }
  if (!(await flushDraft())) return;
  clearTimeout(timer);
  try {
    edit = await api(`entities/${id}`); sequence = 0; dirty = false; dirtySince = 0; exitSequence = -1; writeLocal(selectedKey, id);
    const backup = readLocal(backupKey(id));
    const alreadySaved = backup && (JSON.stringify(edit.document) === JSON.stringify(backup.document) || (edit.draftWriter === backup.writer && edit.draftSequence >= backup.sequence));
    if (alreadySaved) removeLocal(backupKey(id));
    const recoverable = backup && !alreadySaved && (backup.updated === edit.updated || edit.draftWriter === backup.writer);
    if (recoverable) { edit.document = backup.document; }
    renderEditor(); renderList();
    if (recoverable) { changed(); status('Đã khôi phục nội dung đang viết · Đang lưu vào database…'); }
    else if (backup && !alreadySaved) {
      status('Có bản đang viết trên thiết bị này. Bản trên máy chủ đã thay đổi.', true);
      const restore = document.createElement('button'); restore.type = 'button'; restore.textContent = 'Khôi phục bản đang viết'; restore.addEventListener('click', () => { edit.document = backup.document; renderEditor(); changed(); }); saveNotice.append(' ', restore);
    }
  }
  catch (error) { if (saveNotice) status(error.message, true); }
}

function field(label, key, value, textarea = false) {
  return `<label>${label}${textarea ? `<textarea data-field="${key}" rows="3">${e(value)}</textarea>` : `<input data-field="${key}" value="${e(value)}">`}</label>`;
}

function renderEditor() {
  const doc = edit.document = normalizeRelated(edit.document);
  doc.mediaCredits ??= {};
  doc.mapPlace ??= byPlace[doc.cover] ? doc.cover : edit.kind === 'places' && byPlace[edit.slug] ? edit.slug : '';
  root.querySelector('#admin-editor').innerHTML = `<div class="admin-editor-top"><div><p class="admin-kicker">${readerKinds[edit.kind]} · #${edit.id}</p><h2 id="admin-edit-title">${e(doc.title || 'Nội dung chưa đặt tên')}</h2><p class="admin-url">${e(edit.href)}</p></div><div class="admin-actions"><button type="button" data-action="preview">Xem trước</button><button type="button" data-action="history">Lịch sử</button><button type="button" data-action="draft">Lưu ngay</button><button type="button" class="admin-primary" data-action="publish">Xuất bản ↗</button></div><p id="save-notice" class="admin-message" role="status">${edit.changed ? 'Bản nháp đã được lưu tự động' : 'Đã lưu vào database'}</p></div><div class="admin-form">
  <section><details class="admin-intro-details"${!doc.headline || !doc.summary ? ' open' : ''}><summary>Mở bài</summary><div class="admin-fields">${field('Tên nội dung','title',doc.title)}${field('Tiêu đề gây tò mò','headline',doc.headline)}${field('Dẫn nhập','summary',doc.summary,true)}${field('Dòng thông tin','meta',doc.meta)}<label>Tên khác (phân cách bằng dấu phẩy)<input data-field="aliases" value="${e((doc.aliases ?? []).join(', '))}"></label><label>Địa danh trên đầu bài<select data-field="mapPlace">${placeOptions(doc.mapPlace, 'header')}</select></label><div class="admin-cover"><label>Ảnh bìa</label><div id="cover-upload">${imageMarkup(doc.cover, 'cover', true)}</div></div></div></details></section>
  <section class="admin-writing"><div class="admin-section-top"><h3>Thân bài</h3><span class="admin-writing-hint"><kbd>/</kbd> Thêm nội dung <span>·</span> <kbd>@</kbd> Liên kết <span>·</span> Bôi đen và Ctrl+K</span></div><p class="admin-muted admin-link-count"></p><div id="admin-composer"></div></section>
  <section><h3>Kết bài</h3>${field('Kết luận hoặc dấu ấn đến hiện tại', 'conclusion', doc.conclusion ?? '', true)}<button type="button" data-action="conclusion-link">Gắn liên kết trong kết bài</button></section>
  <section class="admin-related"><div class="admin-section-top"><h3>Tìm hiểu thêm &amp; Bài viết liên quan</h3><button type="button" data-action="add-related">+ Chọn hồ sơ</button></div><p class="admin-muted">Các hồ sơ được chọn và liên kết từ khóa trong bài tự động xuất hiện ở cuối bài, nhóm theo loại. Bài viết được hiển thị bằng thẻ ảnh. Hồ sơ đã xuất bản có dẫn tới bài này cũng được gợi ý. Khi một mục có ít nhất 3 khối nội dung và 2 hồ sơ được liên kết, dải “Liên quan trong phần này” tự xuất hiện.</p><div id="admin-related-list"></div>${field('Ghi chú đọc thêm (không bắt buộc)', 'relatedNotes', doc.relatedNotes, true)}</section>
  <section><div class="admin-section-top"><h3>Nguồn tham khảo</h3><button type="button" data-action="add-source">+ Thêm nguồn</button></div><div id="admin-sources"></div><p class="admin-muted">Dùng tùy chọn bên cạnh đoạn văn để gắn số thứ tự nguồn vào nội dung.</p></section></div>`;
  saveNotice = root.querySelector('#save-notice');
  const editor = root.querySelector('#admin-editor');
  const settings = document.createElement('section');
  settings.className = 'admin-fields';
  settings.innerHTML = `<h3>Phân loại và bản đồ</h3>${edit.kind !== 'periods' ? `<label>Thời kỳ<select data-field="period">${periodOptions(doc.period ?? edit.period)}</select></label>` : ''}
    <label><input type="checkbox" data-field="priority"${doc.priority || edit.priority ? ' checked' : ''}> Hồ sơ nòng cốt</label>
    ${['places','streets'].includes(edit.kind) ? `<div><button type="button" data-action="geography">${doc.geo ? 'Sửa vị trí và nguồn bản đồ' : 'Thêm vị trí và nguồn bản đồ'}</button><p class="admin-muted">${doc.geo ? e(doc.geo.address || doc.geo.region) : 'Có thể thêm vị trí đã xác minh để xuất hiện trên bản đồ.'}</p></div>` : ''}`;
  editor.querySelector('.admin-form > section').after(settings);
  if (edit.period && byPeriod[edit.period]) editor.querySelector('.admin-kicker').append(` · ${byPeriod[edit.period].name}`);
  if (edit.kind === 'periods') {
    const timeline = document.createElement('section');
    timeline.className = 'admin-period-events';
    const entries = edit.periodEvents ?? rows.filter(row => row.kind === 'events' && row.period === edit.slug);
    const group = (records, title) => records.length ? `<h3>${e(title)}</h3><div class="admin-related-items">${records.map(row => `<div class="admin-related-item"><div><strong>${e(row.publishedTitle || row.title)}</strong><small>${e(row.meta)} · ${row.published ? 'Đã xuất bản' : 'Bản nháp'}</small></div><button type="button" data-action="open-period-event" data-index="${row.id}">Biên tập</button></div>`).join('')}</div>` : '';
    timeline.innerHTML = group(entries.filter(row => row.core), 'Các sự kiện chính') + group(entries.filter(row => !row.core), 'Sự kiện liên quan');
    editor.querySelector('.admin-writing').after(timeline);
  }
  composer = mountComposer(root.querySelector('#admin-composer'), doc, { changed, reference: referenceDialog, related: () => { root.querySelector('.admin-related').scrollIntoView({ block: 'center' }); relatedDialog(); }, placeOptions, imageMarkup, notice: message => status(message, true) });
  updateLinkCount();
  renderRelated();
  editor.oninput = editor.onchange = event => {
    const target = event.target;
    if (target.dataset.field) { const key = target.dataset.field; doc[key] = target.type === 'checkbox' ? target.checked : key === 'aliases' ? target.value.split(',').map(value => value.trim()).filter(Boolean) : target.value; changed(); if (key === 'cover') root.querySelector('#cover-upload').innerHTML = imageMarkup(doc.cover, 'cover', true); }
    else if (target.dataset.block !== undefined && target.dataset.prop === 'citations') { doc.blocks[Number(target.dataset.block)].citations = target.value.split(',').map(value => Number(value.trim())).filter(Boolean); changed(); }
    else if (target.dataset.source !== undefined) { doc.sources[Number(target.dataset.source)][target.dataset.prop] = target.value; changed(); }
    else if (target.dataset.credit) { const token = target.dataset.token; doc.mediaCredits[token] ??= mediaCredits(token); doc.mediaCredits[token][target.dataset.credit] = target.value; changed(); }
  };
  editor.onclick = async event => {
    const button = event.target.closest('[data-action]'); if (!button) return;
    const action = button.dataset.action, index = Number(button.dataset.index);
    if (action === 'draft' || action === 'publish') { await save(action); return; }
    if (action === 'preview') { preview(); return; }
    if (action === 'history') { historyDialog(); return; }
    if (action === 'geography') { geographyDialog(); return; }
    if (action === 'open-period-event') { await selectContent(index); return; }
    if (action === 'conclusion-link') { conclusionReference(); return; }
    if (action === 'remove-cover') { doc.cover = ''; root.querySelector('#cover-upload').innerHTML = imageMarkup('', 'cover', true); changed(); return; }
    if (action === 'add-related') { relatedDialog(); return; }
    if (action === 'remove-related') { doc.relatedIds = doc.relatedIds.filter(id => id !== index); changed(); return; }
    if (action === 'choose-media') {
      const isCover = button.dataset.index === 'cover';
      openMediaLibrary(item => {
        if (isCover) { doc.cover = item.token; root.querySelector('#cover-upload').innerHTML = imageMarkup(item.token, 'cover', true); }
        else { doc.blocks[index].text = item.token; composer.render(); }
        changed();
      }, button.dataset.kind); return;
    }
    if (action === 'add-source') { doc.sources.push({ label: '', url: '' }); renderSources(); changed(); }
    if (action === 'remove-source') { doc.sources.splice(index, 1); for (const block of doc.blocks) block.citations = (block.citations ?? []).filter(n => n !== index + 1).map(n => n > index + 1 ? n - 1 : n); renderSources(); composer.render(); changed(); }
  };
  renderSources();
}
function renderSources() {
  root.querySelector('#admin-sources').innerHTML = edit.document.sources.map((source, i) => `<div class="admin-source"><strong>${i+1}</strong><label>Tên nguồn<input data-source="${i}" data-prop="label" value="${e(source.label)}"></label><label>Đường dẫn<input data-source="${i}" data-prop="url" type="url" value="${e(source.url)}"></label><button type="button" data-action="remove-source" data-index="${i}">Xóa</button></div>`).join('');
}

function mediaCredits(token) {
  const item = mediaLibrary.find(row => row.token === token);
  return { name: item?.name ?? '', author: item?.author ?? '', source: item?.source ?? '', license: item?.license ?? '' };
}
function imageMarkup(token, index, cover = false, kind = 'image') {
  const item = mediaLibrary.find(row => row.token === token);
  const credits = item ? (edit.document.mediaCredits?.[token] ?? mediaCredits(token)) : null;
  const preview = item ? `<img class="composer-image-preview" src="${e(item.url)}" alt="${e(item.name)}">` : kind === 'comparison' && byPlace[token]?.archive ? `<img class="composer-image-preview" src="/media/comparisons/${e(token)}.jpg" alt="Ảnh xưa và nay">` : byPlace[token]?.photo ? photoMarkup(byPlace[token].photo, byPlace[token].place, 'composer-image-preview') : '';
  const description = item ? `<p class="admin-muted">${e(item.name)} · #${item.id} ${item.comparison ? '· 16:9' : `· ${e(credits.author)}`}</p>` : token ? `<p class="admin-muted">${e(byPlace[token]?.place ?? token)}</p>` : '';
  return `<div class="composer-image-area">${preview}${description}<div class="composer-image-actions"><button type="button" data-action="choose-media" data-index="${index}" data-kind="${kind}">${token ? 'Đổi ảnh' : 'Chọn ảnh từ thư viện'}</button>${cover && token ? '<button type="button" data-action="remove-cover">Bỏ ảnh bìa</button>' : ''}</div></div>`;
}
const linkIds = () => new Set(inlineReferenceIds(edit.document));
function updateLinkCount() { const hint = root.querySelector('.admin-link-count'); if (hint) { const count = linkIds().size; hint.textContent = `${count} từ khóa liên kết · Nên chọn khoảng 3–8 từ khóa chính.`; hint.dataset.error = String(count > 8); } }

function renderRelated() {
  const host = root.querySelector('#admin-related-list');
  if (!host) return;
  const selected = new Set(edit.document.relatedIds), inline = linkIds();
  const incoming = new Set((edit.backlinks ?? []).map(row => row.id));
  const ids = [...new Set([...selected, ...inline, ...incoming])].filter(id => id !== edit.id);
  const items = ids.map(id => ({ id, row: rows.find(row => row.id === id) }));
  host.innerHTML = items.length ? `<div class="admin-related-items">${items.map(({ id, row }) => `<div class="admin-related-item"><div><strong>${e(row?.publishedTitle || row?.title || `Hồ sơ #${id}`)}</strong><small>${e(readerKinds[row?.kind] ?? 'Hồ sơ')} · ${[selected.has(id) && 'Được chọn', inline.has(id) && 'Từ khóa trong bài', incoming.has(id) && 'Liên kết đến bài này'].filter(Boolean).join(' · ')}${row?.published ? '' : ' · Chưa xuất bản'}</small></div>${selected.has(id) ? `<button type="button" data-action="remove-related" data-index="${id}" aria-label="Bỏ ${e(row?.publishedTitle || row?.title || id)}">Bỏ</button>` : ''}</div>`).join('')}</div>` : '<p class="admin-muted">Chưa có hồ sơ liên quan.</p>';
}

function changed() {
  updateLinkCount();
  renderRelated();
  sequence++;
  if (!dirty) dirtySince = Date.now();
  dirty = true;
  const stored = backupDraft();
  status(stored ? 'Đang tự lưu…' : 'Đang lưu vào database…');
  clearTimeout(timer); timer = setTimeout(() => save('auto'), Math.max(0, Math.min(300, 2000 - (Date.now() - dirtySince))));
}
function backupDraft() {
  if (!edit) return false;
  return writeLocal(backupKey(edit.id), { writer, sequence, updated: edit.updated, document: edit.document });
}
async function flushDraft() {
  while (saving) await saving;
  while (dirty) { if (!(await save('auto'))) return false; }
  return true;
}
async function save(action) {
  if (!edit) return true;
  if (action === 'publish' && pendingUploads) { status('Ảnh đang tải lên, vui lòng đợi.', true); return false; }
  while (saving) await saving;
  if (action === 'auto' && !dirty) return true;
  clearTimeout(timer);
  if (action !== 'auto') { sequence++; if (!dirty) dirtySince = Date.now(); dirty = true; backupDraft(); }
  const current = edit, sentSequence = sequence, snapshot = structuredClone(current.document);
  const payload = { action, document: snapshot, updated: current.updated, writer, sequence: sentSequence };
  inFlightPayload = payload;
  status(action === 'publish' ? 'Đang xuất bản…' : 'Đang lưu vào database…');
  let retryable = false;
  const request = (async () => {
    try {
      const updated = await api(`entities/${current.id}`, 'PUT', payload);
      current.updated = updated.updated; current.published = updated.published; current.changed = updated.changed;
      current.period = updated.period; current.priority = updated.priority;
      dirty = sequence !== sentSequence;
      dirtySince = dirty ? Date.now() : 0;
      if (dirty) backupDraft(); else removeLocal(backupKey(current.id));
      rows = rows.map(row => row.id === updated.id ? updated : row); renderList();
      root.querySelector('#admin-edit-title').textContent = current.document.title || 'Nội dung chưa đặt tên';
      status(dirty ? 'Đang tự lưu…' : action === 'publish' ? 'Đã xuất bản · Mở hồ sơ trên website' : `Đã lưu bản nháp vào database · ${new Date().toLocaleTimeString('vi-VN')}`);
      if (action === 'publish' && !dirty) { current.document = updated.document; renderEditor(); status('Đã xuất bản · Mở hồ sơ trên website'); const link = document.createElement('a'); link.href = updated.href; link.target = '_blank'; link.textContent = ' ↗'; saveNotice.append(link); }
      return true;
    } catch (error) { retryable = action === 'auto' && (!error.status || error.status >= 500); const backedUp = backupDraft(); status(`${error.message}${backedUp ? ' · Bản đang viết được giữ trên thiết bị.' : ''}`, true); return false; }
  })();
  saving = request;
  const ok = await request;
  if (saving === request) { saving = null; inFlightPayload = null; }
  if (dirty && (ok || sequence !== sentSequence || retryable)) { clearTimeout(timer); timer = setTimeout(() => save('auto'), retryable ? 2000 : 300); }
  return ok;
}
function saveOnExit() {
  if (!edit || !dirty) return;
  backupDraft();
  if (exitSequence === sequence) return;
  const payload = JSON.stringify(inFlightPayload?.sequence === sequence ? inFlightPayload : { action: 'auto', document: edit.document, updated: edit.updated, writer, sequence });
  if (new TextEncoder().encode(payload).byteLength < 60000) { exitSequence = sequence; fetch(`/api/admin/entities/${edit.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => { if (document.visibilityState === 'visible') exitSequence = -1; }); }
}

function showModal(title, content, className = '') {
  modal.className = `admin-modal ${className}`;
  modal.innerHTML = `<div class="admin-modal-head"><h2>${e(title)}</h2><button type="button" aria-label="Đóng" data-close>×</button></div>${content}`;
  modal.querySelector('[data-close]').addEventListener('click', () => modal.close());
  if (!modal.open) modal.showModal();
}
function openMediaLibrary(onPick, requestedKind = '') {
  let view = 'list', query = '', filter = requestedKind === 'comparison' ? 'comparison' : '', editingAsset;
  const sourceOptions = () => '<option value="">Chọn ảnh nguồn</option>' + mediaLibrary.filter(item => !item.comparison && item.author && item.license && /^https?:\/\//i.test(item.source)).map(item => `<option value="${item.id}">${e(item.name)}</option>`).join('');
  const formField = (label, key, type = 'text', value = '') => `<label>${label}<input required type="${type}" name="${key}" value="${e(value)}"></label>`;
  function render() {
    showModal('Thư viện tư liệu ảnh', `<div class="admin-library"><div class="admin-library-tabs"><button type="button" data-media-view="list" aria-pressed="${view === 'list'}">Tất cả tư liệu</button><button type="button" data-media-view="upload" aria-pressed="${view === 'upload'}">+ Tải ảnh</button><button type="button" data-media-view="compare" aria-pressed="${view === 'compare'}">Ghép ảnh xưa và nay</button></div><div id="media-panel"></div></div>`, 'admin-library-modal');
    modal.querySelector('.admin-library-tabs').onclick = event => { const button = event.target.closest('[data-media-view]'); if (button) { view = button.dataset.mediaView; render(); } };
    const panel = modal.querySelector('#media-panel');
    if (view === 'list') {
      panel.innerHTML = `<div class="admin-library-filters"><input type="search" aria-label="Tìm tư liệu ảnh" placeholder="Tìm tên, tác giả hoặc ID" value="${e(query)}"><select aria-label="Loại tư liệu"><option value="">Tất cả</option><option value="image"${filter === 'image' ? ' selected' : ''}>Ảnh riêng</option><option value="comparison"${filter === 'comparison' ? ' selected' : ''}>Ảnh so sánh</option></select></div><div class="admin-library-grid"></div>`;
      const results = panel.querySelector('.admin-library-grid');
      function update() {
        const list = mediaLibrary.filter(item => (!filter || (filter === 'comparison' ? item.comparison : !item.comparison)) && normalize(`${item.name} ${item.author} ${item.id}`).includes(normalize(query)));
        results.innerHTML = list.map(item => `<article><img loading="lazy" src="${e(item.url)}" alt="${e(item.name)}"><strong>${e(item.name)}</strong><small>${item.comparison ? 'Ảnh so sánh · 16:9' : `#${item.id} · ${e(item.author || 'Thiếu tác giả')}`}</small>${item.comparison ? item.comparison.credits.map(credit => `<small>${e(credit.label)} · ${e(credit.author)} · <a href="${e(credit.source)}" target="_blank" rel="noopener noreferrer">Nguồn</a></small>`).join('') : /^https?:\/\//i.test(item.source) ? `<small>${e(item.license)} · <a href="${e(item.source)}" target="_blank" rel="noopener noreferrer">Nguồn ảnh ↗</a></small>` : '<small>Chưa đủ nguồn ảnh.</small>'}${!item.comparison && !item.assetKey && (!item.author || !item.license || !/^https?:\/\//i.test(item.source)) ? `<button type="button" data-edit-media="${item.id}">Bổ sung nguồn</button>` : ''}${onPick && (requestedKind !== 'comparison' || item.comparison) && (item.comparison || (item.author && item.license && /^https?:\/\//i.test(item.source))) ? `<button type="button" data-pick-media="${item.id}">Sử dụng ảnh</button>` : ''}</article>`).join('') || '<p>Chưa có tư liệu phù hợp.</p>';
      }
      panel.querySelector('input').oninput = event => { query = event.target.value; update(); };
      panel.querySelector('select').onchange = event => { filter = event.target.value; update(); };
      results.onclick = event => { const button = event.target.closest('[data-pick-media]'), editButton = event.target.closest('[data-edit-media]'); if (button) { const item = mediaLibrary.find(row => row.id === Number(button.dataset.pickMedia)); modal.close(); onPick(item); } else if (editButton) { editingAsset = mediaLibrary.find(row => row.id === Number(editButton.dataset.editMedia)); view = 'edit'; render(); } };
      update(); return;
    }
    if (view === 'edit') {
      panel.innerHTML = `<form class="admin-library-form"><img class="admin-pair-preview" src="${e(editingAsset.url)}" alt="${e(editingAsset.name)}">${formField('Tên ảnh hoặc chú thích','name','text',editingAsset.name)}${formField('Tác giả / đơn vị lưu trữ','author','text',editingAsset.author)}${formField('Nguồn ảnh','source','url',editingAsset.source)}${formField('Quyền sử dụng','license','text',editingAsset.license)}<button class="admin-primary" type="submit">Lưu thông tin ảnh</button><p role="status" class="admin-message"></p></form>`;
      panel.querySelector('form').onsubmit = async event => {
        event.preventDefault(); const form = event.target;
        try { const item = await api(`media/${editingAsset.id}`, 'PUT', Object.fromEntries(new FormData(form))); mediaLibrary = mediaLibrary.map(row => row.id === item.id ? item : row); view = 'list'; query = item.name; render(); }
        catch (error) { form.querySelector('[role=status]').textContent = error.message; }
      }; return;
    }
    if (view === 'upload') {
      panel.innerHTML = `<form class="admin-library-form" id="media-upload"><label>Chọn ảnh (JPEG, PNG, WebP · tối đa 5 MB)<input required type="file" name="file" accept="image/jpeg,image/png,image/webp"></label>${formField('Tên ảnh hoặc chú thích','name')}${formField('Tác giả / đơn vị lưu trữ','author')}${formField('Nguồn ảnh','source','url')}${formField('Quyền sử dụng','license')}<button class="admin-primary" type="submit">Lưu ảnh vào thư viện</button><p class="admin-message" role="status"></p></form>`;
      const form = panel.querySelector('form');
      form.onsubmit = async event => {
        event.preventDefault(); const data = new FormData(form), file = data.get('file'), notice = form.querySelector('[role=status]'), submit = form.querySelector('button');
        if (file.size > 5 * 1024 * 1024) { notice.textContent = 'Ảnh tối đa 5 MB.'; return; }
        submit.disabled = true; pendingUploads++; notice.textContent = 'Đang lưu ảnh…';
        try {
          const encoded = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
          const item = await api('media', 'POST', { name: data.get('name'), author: data.get('author'), source: data.get('source'), license: data.get('license'), data: encoded });
          mediaLibrary.unshift(item); query = item.name; filter = ''; view = 'list'; render();
        } catch (error) { notice.textContent = error.message; submit.disabled = false; } finally { pendingUploads--; }
      }; return;
    }
    panel.innerHTML = `<form class="admin-library-form" id="media-compare">${formField('Tên ảnh so sánh','name')}<div class="admin-pair-fields"><label>Ảnh xưa<select required name="beforeId" aria-label="Ảnh xưa">${sourceOptions()}</select></label><label>Ảnh nay<select required name="afterId" aria-label="Ảnh nay">${sourceOptions()}</select></label>${formField('Nhãn bên trái','beforeLabel','text','Xưa')}${formField('Nhãn bên phải','afterLabel','text','Nay')}</div><p class="admin-muted">Mỗi ảnh sẽ lấy một nửa khung. Thành phẩm là một ảnh JPEG 1600 × 900, kèm nguồn của cả hai tư liệu.</p><img class="admin-pair-preview" alt="Xem trước ảnh so sánh" hidden><button class="admin-primary" type="submit">Lưu ảnh ghép 16:9</button><p class="admin-message" role="status"></p></form>`;
    const form = panel.querySelector('form'), notice = form.querySelector('[role=status]'), preview = form.querySelector('img');
    let generation = 0;
    async function makePreview() {
      const sequence = ++generation, values = Object.fromEntries(new FormData(form)), before = mediaLibrary.find(item => item.id === Number(values.beforeId)), after = mediaLibrary.find(item => item.id === Number(values.afterId));
      if (!before || !after || before.id === after.id) { preview.hidden = true; if (before && after) notice.textContent = 'Chọn hai ảnh khác nhau.'; return null; }
      try { const data = await composePhotoComparison({ before: before.url, after: after.url, beforeLabel: values.beforeLabel, afterLabel: values.afterLabel }); if (sequence !== generation) return null; preview.src = data; preview.hidden = false; notice.textContent = ''; return { data, values }; }
      catch { notice.textContent = 'Không thể đọc một trong hai ảnh nguồn.'; return null; }
    }
    form.addEventListener('change', makePreview);
    form.onsubmit = async event => {
      event.preventDefault(); const submit = form.querySelector('button'); submit.disabled = true; pendingUploads++;
      try {
        const result = await makePreview(); if (!result) return;
        const { values, data } = result;
        const item = await api('media', 'POST', { name: values.name, data: data.split(',')[1], comparison: { beforeId: Number(values.beforeId), afterId: Number(values.afterId), beforeLabel: values.beforeLabel, afterLabel: values.afterLabel } });
        mediaLibrary.unshift(item); query = item.name; filter = 'comparison'; view = 'list'; render();
      } catch (error) { notice.textContent = error.message; } finally { pendingUploads--; submit.disabled = false; }
    };
  }
  render();
}
function createDialog() {
  showModal('Thêm đối tượng lịch sử', `<form id="create-form" class="admin-modal-form"><label>Loại nội dung<select name="kind">${kindOptions(Object.hasOwn(readerKinds, filterKind) ? filterKind : 'stories')}</select></label><label>Tên nội dung<input name="title" required maxlength="180"></label><label>Thời kỳ<select name="period">${periodOptions(filterPeriod)}</select></label><p class="admin-muted">Mã ID và đường dẫn được tạo tự động. Hồ sơ được lưu nháp trước khi xuất bản.</p><button type="submit" class="admin-primary">Tạo bản nháp</button><p role="alert" class="admin-message"></p></form>`);
  modal.querySelector('form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.target, button = form.querySelector('button');
    button.disabled = true;
    try {
      if (!(await flushDraft())) throw new Error('Hãy giải quyết bản nháp đang viết trước.');
      const row = await api('entities', 'POST', Object.fromEntries(new FormData(form)));
      rows.push(row); modal.close(); await selectContent(row.id);
      root.querySelector('#admin-period').innerHTML = periodOptions(filterPeriod).replace('Chưa phân thời kỳ','Tất cả thời kỳ');
    } catch (error) { form.querySelector('[role=alert]').textContent = error.message; button.disabled = false; }
  });
}
function geographyDialog() {
  const geo = edit.document.geo ?? {};
  const street = edit.kind === 'streets';
  showModal(street ? 'Hình học tuyến đường' : 'Vị trí địa danh', `<form class="admin-modal-form"><label>Địa phương<select name="region" required><option value="">Chọn địa phương</option>${regions.map(region => `<option value="${e(region.id)}"${geo.region === region.id ? ' selected' : ''}>${e(region.name)}</option>`).join('')}</select></label><label>Địa chỉ hoặc khu vực<input name="address" value="${e(geo.address)}"></label>${street ? `<label>Tọa độ tuyến (GeoJSON LineString, kinh độ trước vĩ độ)<textarea name="geometry" rows="5" required>${e(geo.geometry ? JSON.stringify(geo.geometry) : '')}</textarea></label><label>Nhân vật được đặt tên (nếu có)<select name="person"><option value="">Không chọn</option>${rows.filter(row => row.kind === 'people' && row.published).map(row => `<option value="${e(row.slug)}"${row.slug === geo.person ? ' selected' : ''}>${e(row.title)}</option>`).join('')}</select></label>` : `<label>Kinh độ<input name="lng" type="number" step="any" min="-180" max="180" value="${e(geo.coordinates?.[0])}" required></label><label>Vĩ độ<input name="lat" type="number" step="any" min="-90" max="90" value="${e(geo.coordinates?.[1])}" required></label>`}<label>Nguồn xác minh vị trí (URL)<input name="source" type="url" required value="${e(geo.source)}"></label><button type="submit" class="admin-primary">Lưu vị trí vào bản nháp</button><p role="alert"></p></form>`);
  modal.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target, data = Object.fromEntries(new FormData(form));
    try {
      const value = { region: data.region, address: data.address, source: data.source };
      if (street) {
        value.geometry = JSON.parse(data.geometry); value.person = data.person;
        const lines = value.geometry.type === 'LineString' ? [value.geometry.coordinates] : value.geometry.type === 'MultiLineString' ? value.geometry.coordinates : [];
        if (!lines.length || lines.some(line => line.length < 2 || line.some(point => point.length !== 2 || !point.every(Number.isFinite) || Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90))) throw new Error('Hãy nhập GeoJSON LineString hoặc MultiLineString hợp lệ.');
        if (JSON.stringify(value.geometry) === JSON.stringify(geo.geometry) && value.source === geo.source) value.tiles = geo.tiles;
      }
      else value.coordinates = [Number(data.lng), Number(data.lat)];
      edit.document.geo = value;
      if (!street && !byPlace[edit.slug]) {
        includePublishedCatalog([{ ...edit, slug: edit.slug, kind: 'places', title: edit.document.title, aliases: edit.document.aliases ?? [], summary: edit.document.summary, geo: value }]);
        edit.document.mapPlace = edit.slug;
      }
      modal.close(); renderEditor(); changed();
    } catch (error) { form.querySelector('[role=alert]').textContent = error.message; }
  });
}
function chooseReference(title, onPick, excluded = []) {
  showModal(title, '<div class="admin-modal-form"><label>Tìm tên hoặc ID<input type="search" id="ref-query" autofocus placeholder="Ví dụ: Chu Văn An"></label><label>Loại<select id="ref-kind"><option value="">Tất cả</option>'+kindOptions('')+'</select></label><div id="ref-list" class="admin-ref-list"></div></div>');
  const query = modal.querySelector('#ref-query'), kind = modal.querySelector('#ref-kind'), refList = modal.querySelector('#ref-list');
  function update() { const term = normalize(query.value); refList.innerHTML = rows.filter(row => row.id !== edit.id && !excluded.includes(row.id) && row.published && (!kind.value || row.kind === kind.value) && normalize([row.publishedTitle, row.title, row.id, row.slug, ...(row.aliases ?? [])].join(' ')).includes(term)).slice(0, 50).map(row => `<button type="button" data-ref="${row.id}"><strong>${e(row.publishedTitle || row.title)}</strong><small>${readerKinds[row.kind]} · #${row.id}</small></button>`).join('') || '<p>Không tìm thấy hồ sơ.</p>'; }
  query.addEventListener('input', update); kind.addEventListener('change', update); update();
  refList.addEventListener('click', event => {
    const button = event.target.closest('[data-ref]'); if (!button) return;
    const row = rows.find(item => item.id === Number(button.dataset.ref));
    modal.close(); onPick(row);
  });
}
function relatedDialog() {
  chooseReference('Thêm hồ sơ liên quan', row => { edit.document.relatedIds.push(row.id); changed(); }, edit.document.relatedIds);
}
function conclusionReference() {
  const area = root.querySelector('textarea[data-field="conclusion"]'), start = area.selectionStart, end = area.selectionEnd;
  const selected = area.value.slice(start, end);
  chooseReference('Chèn liên kết trong kết bài', row => {
    const label = (selected || row.publishedTitle || row.title).replace(/^\[\[\d+\|([^\]]+)\]\]$/, '$1');
    area.setRangeText(`[[${row.id}|${label}]]`, start, end, 'end');
    edit.document.conclusion = area.value; area.focus(); changed();
  });
}
function referenceDialog(index, atPosition) {
  const area = root.querySelector(`textarea[data-block="${index}"]`), start = atPosition ?? area.selectionStart, end = area.selectionEnd, selected = atPosition === undefined ? area.value.slice(start, end) : '';
  chooseReference('Chèn liên kết tri thức', row => {
    const block = edit.document.blocks[index];
    const label = (selected || row.publishedTitle || row.title).replace(/^\[\[\d+\|([^\]]+)\]\]$/, '$1');
    const already = block.type !== 'related' && edit.document.blocks.some((item, i) => item.type !== 'related' && [...item.text.matchAll(/\[\[(\d+)\|[^\]]+\]\]/g)].some(match => match[1] === String(row.id) && !(i === index && match.index >= start && match.index + match[0].length <= end)));
    const insert = already ? label : `[[${row.id}|${label}]]`;
    block.text = area.value.slice(0, start) + insert + area.value.slice(end); area.value = block.text; composer.resize(area); area.focus(); area.setSelectionRange(start+insert.length,start+insert.length); changed();
    if (already) status('Hồ sơ này đã được liên kết ở vị trí khác trong bài.');
  });
}
async function preview() {
  showModal('Xem trước bài viết', '<p class="admin-preview-loading" role="status">Đang mở bản xem trước…</p>', 'admin-preview');
  const loading = modal.querySelector('.admin-preview-loading');
  try {
    const record = await api(`entities/${edit.id}/preview`, 'POST', { document: edit.document });
    if (!loading.isConnected || !modal.open) return;
    showModal('Xem trước bài viết', readerMarkup(record, true), 'admin-preview');
    for (const anchor of modal.querySelectorAll('.reader a[href^="/"]')) { anchor.target = '_blank'; anchor.rel = 'noopener'; }
    for (const button of modal.querySelectorAll('[data-open-place]')) button.addEventListener('click', () => window.open(`/ho-so/dia-danh/${encodeURIComponent(button.dataset.openPlace)}`, '_blank', 'noopener'));
    bindReader(modal);
  } catch (error) { if (loading.isConnected) loading.textContent = error.message; }
}
async function historyDialog() {
  try { const revisions = await api(`entities/${edit.id}/revisions`); showModal('Lịch sử chỉnh sửa', `<div class="admin-modal-form">${revisions.map(row => `<div class="admin-version"><span>${e(new Date(row.created).toLocaleString('vi-VN'))} · ${row.action === 'publish' ? 'Xuất bản' : 'Lưu nháp'}</span><button type="button" data-version="${row.id}">Khôi phục bản nháp</button></div>`).join('') || '<p>Chưa có lần chỉnh sửa.</p>'}</div>`); modal.addEventListener('click', function restore(event) { const button = event.target.closest('[data-version]'); if (!button) return; const revision = revisions.find(row => row.id === Number(button.dataset.version)); edit.document = revision.document; renderEditor(); modal.close(); changed(); modal.removeEventListener('click', restore); }); } catch (error) { status(error.message, true); }
}

bindSharedControls();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveOnExit(); else if (dirty) save('auto'); });
window.addEventListener('pagehide', saveOnExit);
window.addEventListener('online', () => { if (dirty) save('auto'); });
window.addEventListener('beforeunload', event => { saveOnExit(); if (pendingUploads) { event.preventDefault(); event.returnValue = ''; } });
api('session').then(session => session.authenticated ? dashboard() : loginPage()).catch(() => loginPage());
