import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { access, mkdtemp, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { DatabaseSync } from 'node:sqlite';
import { coreEvents } from '../src/history/data/core-events.js';
import { periods } from '../src/history/catalog.js';
import { cmsMiddleware } from '../server/cms.js';

const base = 'http://127.0.0.1:4196';
const dataDir = await mkdtemp(join(tmpdir(), 'su-quan-cms-'));
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4196', '--strictPort', '--bypass-lock'], {
  env: { ...process.env, SU_QUAN_DATA_DIR: dataDir, SU_QUAN_ADMIN_USER: 'test-admin', SU_QUAN_ADMIN_PASSWORD: 'local-test-password' }, stdio: 'inherit', windowsHide: true
});
let browser;
try {
  for (let attempt = 0; ; attempt++) {
    try { if ((await fetch(base + '/api/content')).ok) break; } catch {}
    if (attempt >= 50) throw new Error('CMS test server unavailable');
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  assert.equal((await fetch(base + '/api/admin/entities')).status, 401);
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? await access(chromium.executablePath()).then(() => undefined).catch(async () => (await access(edge), edge));
  browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(60000);
  page.setDefaultTimeout(25000);
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '/ho-so/dia-danh/van-mieu', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Khi tri thức trở thành nền móng của một quốc gia' }).waitFor();
  assert.equal(await page.locator('.reader-toc').count(), 0);
  const keyword = page.locator('.reader-entity').filter({ hasText: 'Lê Thánh Tông' });
  assert.equal(await keyword.count(), 1);
  await keyword.hover(); await page.locator('.reader-link-preview').waitFor();
  assert.equal(await page.locator('.reader-sources li').count(), 6);
  assert.match(await page.locator('.reader-body').innerText(), /82 tấm bia/);
  await page.locator('.reader-entity').filter({ hasText: 'Chu Văn An' }).first().click();
  await page.locator('.reader-title').filter({ hasText: 'Chu Văn An' }).waitFor();
  await page.goBack({ waitUntil: 'domcontentloaded' }); await page.locator('.reader-hero').waitFor();
  const screenshots = process.env.CMS_TEST_SCREENSHOTS;
  if (screenshots) { await mkdir(screenshots, { recursive: true }); await page.screenshot({ path: join(screenshots, 'reader.png') }); }
  await page.goto(base + '/admin', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Tài khoản').fill('test-admin');
  await page.getByLabel('Mật khẩu').fill('wrong');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.getByRole('alert').filter({ hasText: 'không đúng' }).waitFor();
  await page.getByLabel('Mật khẩu').fill('local-test-password');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.getByRole('heading', { name: 'Văn Miếu – Quốc Tử Giám', exact: true }).waitFor();
  const core = await (await page.request.get(base + '/api/events/core')).json();
  assert.deepEqual(core.map(row => row.slug), coreEvents.map(event => event.id));
  const overview = await (await page.request.get(base + '/api/periods')).json();
  assert.deepEqual(overview.map(row => row.slug), periods.map(period => period.id));
  assert.equal(overview.flatMap(period => period.events).length, 25);
  await page.locator('#admin-kind').selectOption('core-events');
  assert.equal(await page.locator('#admin-list [data-edit]').count(), 25);
  for (const period of overview) {
    assert.deepEqual(period.events.map(event => event.slug), coreEvents.filter(event => event.period === period.slug).map(event => event.id));
    await page.locator('#admin-period').selectOption(period.slug);
    assert.equal(await page.locator('#admin-list [data-edit]').count(), period.events.length);
    const publicPeriod = await (await page.request.get(base + `/api/content/thoi-ky/${period.slug}`)).json();
    const adminPeriod = await (await page.request.get(base + `/api/admin/entities/${period.id}`)).json();
    assert.deepEqual(publicPeriod.periodEvents.filter(event => event.core).map(event => event.id), period.events.map(event => event.id));
    assert.deepEqual(adminPeriod.periodEvents.filter(event => event.core).map(event => event.id), period.events.map(event => event.id));
  }
  await page.locator('#admin-period').selectOption('');
  await page.locator('#admin-kind').selectOption('');
  for (const row of core) {
    const publicRecord = await (await page.request.get(base + '/api/content/su-kien/' + row.slug)).json();
    const adminRecord = await (await page.request.get(base + '/api/admin/entities/' + row.id)).json();
    assert.equal(publicRecord.id, adminRecord.id);
    assert.equal(publicRecord.document.title, adminRecord.document.title);
    assert.equal(publicRecord.document.summary, adminRecord.document.summary);
    assert.equal(publicRecord.document.conclusion, adminRecord.document.conclusion);
    assert.deepEqual(publicRecord.document.blocks, adminRecord.document.blocks);
    assert.deepEqual(publicRecord.document.sources, adminRecord.document.sources);
    assert(publicRecord.document.blocks.filter(block => block.type === 'heading').length >= 4);
    assert(publicRecord.document.blocks.some(block => block.type === 'timeline'));
    assert(publicRecord.document.blocks.some(block => block.type === 'map' && block.mapRole));
    assert(publicRecord.document.sources.length >= 2);
    assert(publicRecord.backlinks.some(link => core.some(other => other.id === link.id)));
    assert(Object.keys(publicRecord.links).length >= 2);
    for (const block of publicRecord.document.blocks) {
      assert(block.citations.every(index => publicRecord.document.sources[index - 1]));
      for (const match of block.text.matchAll(/\[\[(\d+)\|[^\]]+\]\]/g)) assert(publicRecord.links[match[1]]);
    }
    assert(!/\[\[\w+:/.test(JSON.stringify(publicRecord.document)));
  }
  const visitor = await context.newPage();
  await visitor.goto(base + '/su-kien', { waitUntil: 'domcontentloaded' });
  await visitor.locator('#period-event-list .sq-period-card li').first().waitFor();
  assert.equal(await visitor.locator('#period-event-list .sq-period-card li').count(), 25);
  assert.equal(await visitor.getByText('Khám phá 25 sự kiện nòng cốt', { exact: true }).count(), 0);
  assert.match(visitor.url(), /chuyen-lich-su/);
  for (const period of overview) {
    const card = visitor.locator(`[data-period="${period.slug}"]`);
    assert.equal(await card.locator('li').count(), period.events.length);
  }
  for (const period of overview) {
    await visitor.goto(base + period.href, { waitUntil: 'domcontentloaded' });
    await visitor.locator('.reader-period-events').first().waitFor();
    assert.deepEqual(await visitor.locator('.reader-period-events').first().locator('[data-event-id]').evaluateAll(nodes => nodes.map(node => Number(node.dataset.eventId))), period.events.map(event => event.id));
  }
  for (const row of core) {
    await visitor.goto(base + row.href, { waitUntil: 'domcontentloaded' });
    await visitor.locator('.reader-hero h1').waitFor();
    assert.equal(await visitor.locator('.reader-hero h1').innerText(), row.headline);
    assert(await visitor.locator('.reader-sources li').count() >= 2);
    assert(await visitor.locator('.reader-map a.sq-button').count() >= 1);
  }
  await visitor.close();
  const selectedEvent = core.find(row => row.slug === 'bach-dang-938');
  const editEventUrl = base + '/api/admin/entities/' + selectedEvent.id;
  const eventDocument = await (await page.request.get(editEventUrl)).json();
  const editedTitle = eventDocument.document.title + ' (kiểm thử)';
  const trial = { ...eventDocument.document, title: editedTitle };
  const savedDraft = await page.request.put(editEventUrl, { data: { action: 'draft', document: trial, updated: eventDocument.updated } });
  assert(savedDraft.ok());
  assert.equal((await savedDraft.json()).title, editedTitle);
  const readUrl = base + '/api/content/su-kien/bach-dang-938';
  assert.equal((await (await page.request.get(readUrl)).json()).title, selectedEvent.title);
  assert.equal((await (await page.request.get(base + '/api/periods')).json()).flatMap(period => period.events).find(row => row.id === selectedEvent.id).title, selectedEvent.title);
  const current = await (await page.request.get(editEventUrl)).json();
  const eventPublished = await page.request.put(editEventUrl, { data: { action: 'publish', document: trial, updated: current.updated } });
  assert(eventPublished.ok());
  assert.equal((await (await page.request.get(readUrl)).json()).title, editedTitle);
  assert.equal((await (await page.request.get(base + '/api/events/core')).json()).find(row => row.id === selectedEvent.id).title, editedTitle);
  assert.equal((await (await page.request.get(base + '/api/periods')).json()).flatMap(period => period.events).find(row => row.id === selectedEvent.id).title, editedTitle);
  console.log('CORE EVENTS PASS · 25 published profiles, admin parity, references, map links and browser rendering');
  if (screenshots) await page.screenshot({ path: join(screenshots, 'admin.png') });
  await page.getByRole('button', { name: 'Tạo nội dung' }).click();
  await page.locator('#create-form input').fill('Bài thử nghiệm CMS');
  await page.getByRole('button', { name: 'Tạo bản nháp' }).click();
  await page.getByRole('heading', { name: 'Bài thử nghiệm CMS', exact: true }).waitFor();
  await page.getByLabel('Tiêu đề gây tò mò').fill('Câu hỏi lịch sử thử nghiệm');
  await page.getByLabel('Dẫn nhập').fill('Dẫn nhập thử nghiệm.');
  await page.locator('.composer-text').first().fill('/Heading');
  await page.locator('.composer-menu [data-command=heading]').waitFor();
  assert.match(await page.locator('.composer-menu').innerText(), /Chia thân bài/);
  if (screenshots) await page.screenshot({ path: join(screenshots, 'slash-composer.png') });
  await page.locator('.composer-text').first().press('Enter');
  await page.locator('.composer-heading').fill('Một chương thử nghiệm');
  await page.locator('.composer-heading').press('End');
  await page.locator('.composer-heading').press('Enter');
  const paragraph = page.locator('textarea[data-block="1"]');
  await paragraph.fill('Tìm hiểu Chu Văn An');
  await paragraph.evaluate(area => area.setSelectionRange('Tìm hiểu '.length, area.value.length));
  await paragraph.press('Control+k');
  await page.getByLabel('Tìm tên hoặc ID').fill('Chu Văn An');
  await page.locator('#ref-list button').filter({ hasText: 'Chu Văn An' }).filter({ hasText: 'Nhân vật' }).first().click();
  await paragraph.press('End'); await paragraph.press('Enter');
  const middle = page.locator('textarea[data-block="2"]');
  await middle.fill('Đoạn đầu Tiêu đề ở giữa');
  await middle.evaluate(area => area.setSelectionRange('Đoạn đầu '.length, 'Đoạn đầu '.length));
  await page.keyboard.insertText('/Heading');
  await page.locator('.composer-menu [data-command=heading]').click();
  assert.equal(await page.locator('textarea[data-block="2"]').inputValue(), 'Đoạn đầu');
  assert.equal(await page.locator('textarea[data-block="3"]').inputValue(), 'Tiêu đề ở giữa');
  await page.locator('textarea[data-block="3"]').press('End'); await page.locator('textarea[data-block="3"]').press('Enter');
  await page.locator('textarea[data-block="4"]').fill('/Image');
  await page.locator('.composer-menu [data-command=image]').click();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1rMAAAAASUVORK5CYII=', 'base64');
  await page.locator('[data-composer-row="4"] [data-action=choose-media]').click();
  await page.getByRole('button', { name: 'Tải ảnh' }).click();
  await page.locator('#media-upload input[type=file]').setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: png });
  await page.getByLabel('Tên ảnh hoặc chú thích').fill('Ảnh thử nghiệm thư viện');
  await page.getByLabel('Tác giả / đơn vị lưu trữ').fill('Kiểm thử');
  await page.getByLabel('Nguồn ảnh', { exact: true }).fill('https://example.com/test');
  await page.getByLabel('Quyền sử dụng').fill('Kiểm thử');
  await page.getByRole('button', { name: 'Lưu ảnh vào thư viện' }).click();
  await page.getByRole('button', { name: 'Sử dụng ảnh' }).click();
  const mediaWithUpload = await (await context.request.get(base + '/api/admin/media')).json();
  const uploaded = mediaWithUpload.find(item => item.name === 'Ảnh thử nghiệm thư viện');
  assert.equal((await fetch(base + uploaded.url)).status, 404);
  await page.locator('textarea[data-block="5"]').fill('/Compare');
  await page.locator('.composer-menu [data-command=comparison]').click();
  await page.locator('[data-composer-row="5"] [data-action=choose-media]').click();
  await page.getByRole('button', { name: 'Ghép ảnh xưa và nay' }).click();
  const before = mediaWithUpload.find(item => item.assetKey === 'photo:/quanh-ta-media/van-mieu-old.webp');
  const after = mediaWithUpload.find(item => item.assetKey === 'photo:/quanh-ta-media/van-mieu-thang-4.webp');
  await page.getByLabel('Tên ảnh so sánh').fill('Ảnh ghép thử nghiệm');
  await page.getByLabel('Ảnh xưa', { exact: true }).selectOption(String(before.id));
  await page.getByLabel('Ảnh nay', { exact: true }).selectOption(String(after.id));
  await page.locator('.admin-pair-preview').waitFor();
  if (screenshots) await page.screenshot({ path: join(screenshots, 'comparison-library.png') });
  await page.getByRole('button', { name: 'Lưu ảnh ghép 16:9' }).click();
  await page.getByRole('button', { name: 'Sử dụng ảnh' }).click();
  const media = await (await context.request.get(base + '/api/admin/media')).json();
  const composite = media.find(item => item.name === 'Ảnh ghép thử nghiệm');
  assert.equal(composite.comparison.credits.length, 2);
  assert.equal((await fetch(base + composite.url)).status, 404);
  await page.getByRole('button', { name: 'Thêm nguồn' }).click();
  await page.getByLabel('Tên nguồn').fill('Trung tâm Văn Miếu');
  await page.locator('textarea[data-block="6"]').fill('Đoạn đang viết dở trước khi thoát');
  // Leave immediately, before the debounce fires. No manual save.
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  const entries = await (await context.request.get(base + '/api/admin/entities')).json();
  const created = entries.find(row => row.slug === 'bai-thu-nghiem-cms');
  let draft;
  for (let attempt = 0; attempt < 30; attempt++) {
    draft = await (await context.request.get(base + `/api/admin/entities/${created.id}`)).json();
    if (draft.document.blocks.some(block => block.text === 'Đoạn đang viết dở trước khi thoát')) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(draft.document.blocks[6].text, 'Đoạn đang viết dở trước khi thoát');
  assert.equal(draft.document.sources[0].url, '');
  await page.goto(base + '/admin', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Bài thử nghiệm CMS', exact: true }).waitFor();
  assert.equal(await page.locator('textarea[data-block="6"]').inputValue(), 'Đoạn đang viết dở trước khi thoát');
  const simulatedFailure = '**/api/admin/entities/' + created.id;
  const blockSaves = route => route.request().method() === 'PUT' ? route.abort() : route.continue();
  await context.route(simulatedFailure, blockSaves);
  await page.locator('textarea[data-block="6"]').fill('Đã viết thêm khi mất kết nối');
  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await context.unroute(simulatedFailure, blockSaves);
  await page.goto(base + '/admin', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Bài thử nghiệm CMS', exact: true }).waitFor();
  assert.equal(await page.locator('textarea[data-block="6"]').inputValue(), 'Đã viết thêm khi mất kết nối');
  await page.getByLabel('Đường dẫn', { exact: true }).fill('https://vanmieu.gov.vn/vi/chu-van-an');
  await page.getByLabel('Kết luận hoặc dấu ấn đến hiện tại').fill('Kết bài thử nghiệm.');
  await page.getByRole('button', { name: 'Chọn hồ sơ' }).click();
  await page.getByLabel('Tìm tên hoặc ID').fill('Hoàng thành Thăng Long');
  await page.locator('#ref-list button').filter({ hasText: 'Địa danh' }).first().click();
  await page.getByRole('button', { name: 'Chọn hồ sơ' }).click();
  await page.locator('#ref-kind').selectOption('stories');
  await page.locator('#ref-list button').first().click();
  await page.getByLabel('Ghi chú đọc thêm (không bắt buộc)').fill('Ghi chú đọc thêm thử nghiệm.');
  await page.locator('#save-notice').filter({ hasText: 'Đã lưu bản nháp vào database' }).waitFor();
  assert.equal((await fetch(base+'/api/content/bai-viet/bai-thu-nghiem-cms')).status, 404);
  await page.getByRole('button', { name: 'Xem trước' }).click();
  await page.locator('#admin-modal .reader-entity').waitFor();
  const previewReader = page.locator('#admin-modal .reader');
  assert.equal(await previewReader.locator('.reader-more a').count(), 2);
  assert.equal(await previewReader.locator('.reader-related-articles a').count(), 1);
  assert.match(await previewReader.locator('.reader-more').innerText(), /Ghi chú đọc thêm thử nghiệm/);
  const articleContent = locator => locator.evaluate(element => {
    const copy = element.cloneNode(true);
    copy.querySelectorAll('.reader-progress,.reader-link-preview').forEach(node => node.remove());
    copy.querySelectorAll('a[href^="/"]').forEach(node => { node.removeAttribute('target'); node.removeAttribute('rel'); });
    return copy.innerHTML;
  });
  const previewMarkup = await articleContent(previewReader);
  await page.locator('#admin-modal [data-close]').click();
  await page.getByRole('button', { name: 'Xuất bản' }).click();
  await page.locator('#save-notice').filter({ hasText: 'Đã xuất bản' }).waitFor();
  const publicResponse = await fetch(base+'/api/content/bai-viet/bai-thu-nghiem-cms');
  assert.equal(publicResponse.status, 200);
  assert.equal((await fetch(base + composite.url)).status, 200);
  const published = await publicResponse.json();
  assert.match(published.document.blocks[1].text, /\[\[\d+\|Chu Văn An\]\]/);
  assert.equal(published.document.blocks.filter(block => block.type === 'image').length, 1);
  assert.equal(published.document.blocks.filter(block => block.type === 'comparison').length, 1);
  assert.equal(published.media[uploaded.token].author, 'Kiểm thử');
  assert.equal(published.media[composite.token].comparison.width, 1600);
  assert.equal(published.document.conclusion, 'Kết bài thử nghiệm.');
  assert.equal(published.document.relatedIds.length, 2);
  assert.equal(published.document.relatedNotes, 'Ghi chú đọc thêm thử nghiệm.');
  assert.equal(published.document.blocks[6].text, 'Đã viết thêm khi mất kết nối');
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await page.getByRole('heading', { name: 'Đăng nhập' }).waitFor();
  await page.goto(base + published.href, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Câu hỏi lịch sử thử nghiệm' }).waitFor();
  assert.equal(await articleContent(page.locator('.reader')), previewMarkup);
  assert.deepEqual(errors, []);
  // Repeat the migration on an existing test database with admin edits and an old seed.
  const db = new DatabaseSync(join(dataDir, 'history.sqlite'));
  const legacy = core.find(row => row.slug === 'co-loa');
  const legacyDoc = JSON.stringify({ title: legacy.title, headline: legacy.title, summary: 'Bản mẫu cũ', blocks: [], sources: [] });
  db.prepare('UPDATE entities SET draft=?,published=? WHERE id=?').run(legacyDoc, legacyDoc, legacy.id);
  db.prepare("DELETE FROM metadata WHERE key='core-events-v3'").run();
  const previousDataDir = process.env.SU_QUAN_DATA_DIR;
  process.env.SU_QUAN_DATA_DIR = dataDir;
  try { cmsMiddleware(); }
  finally {
    if (previousDataDir === undefined) delete process.env.SU_QUAN_DATA_DIR;
    else process.env.SU_QUAN_DATA_DIR = previousDataDir;
  }
  const getSeed = db.prepare('SELECT id,draft,published FROM entities WHERE id=?');
  assert.equal(JSON.parse(getSeed.get(legacy.id).published).headline, legacy.headline);
  assert.equal(JSON.parse(getSeed.get(selectedEvent.id).published).title, editedTitle);
  assert.equal(JSON.parse(getSeed.get(selectedEvent.id).draft).title, editedTitle);
  assert.equal(db.prepare("SELECT count(*) AS count FROM entities WHERE kind='events'").get().count, 36);
  db.close();
  console.log('MIGRATION PASS · existing IDs, edited records and older seed preserved appropriately');
  console.log('CMS PASS · article layout, keyword selection, central media upload, 16:9 comparison, autosave recovery, auth, preview, publish');
} finally { await browser?.close(); server.kill(); }
