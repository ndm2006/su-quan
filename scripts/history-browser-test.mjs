import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { access, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { byPlace, byStreet, linesOf } from '../src/history/catalog.js';

const port = process.env.HISTORY_TEST_PORT ?? '4193';
const base = 'http://127.0.0.1:' + port;
const evidence = process.env.HISTORY_TEST_SCREENSHOTS;
const allowOffline = process.env.HISTORY_ALLOW_OFFLINE === '1';
const mockTiles = process.env.HISTORY_MOCK_TILES === '1';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', port, '--strictPort', '--bypass-lock'],
  { stdio: 'inherit', windowsHide: true });
const failures = [];
const results = [];
const pageErrors = [];
let browser;
const desktop = { width: 1440, height: 940 };
const mapPath = '/quanh-ta/';

async function test(cases, run) {
  try { await run(); results.push([cases, 'PASS']); console.log(cases, 'PASS'); }
  catch (error) { failures.push(cases); results.push([cases, 'FAIL']); console.error(cases, error.stack); }
}
async function goto(page, path) {
  await page.goto(base + path, { waitUntil: 'domcontentloaded' });
  await page.locator('h1:visible').waitFor();
}
async function stubBasemap(context, delay = 0) {
  await context.route('https://tiles.openfreemap.org/planet', async route => {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    await route.fulfill({ headers: { 'access-control-allow-origin': '*' },
      json: { tilejson: '3.0.0', tiles: [base + '/mock-tiles/{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 14 } });
  });
  await context.route('**/mock-tiles/**', route => route.fulfill({
    contentType: 'application/x-protobuf',
    // Valid vector tile with an empty "water" layer, version 2 and extent 4096.
    body: Buffer.from('1a0c0a0577617465722880207802', 'hex'),
  }));
}
async function newPage(options = {}) {
  const context = await browser.newContext({ viewport: desktop, reducedMotion: 'reduce', ...options });
  if (mockTiles) await stubBasemap(context);
  await context.route('**/quanh-ta/map.js*', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace('const map = new maplibregl.Map(',
      'window.__historyTestMapCount = (window.__historyTestMapCount || 0) + 1; const map = window.__historyTestMap = new maplibregl.Map(');
    await route.fulfill({ response, body });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.setDefaultNavigationTimeout(30000);
  page.on('pageerror', error => pageErrors.push(error.message));
  return { context, page };
}
async function screenshot(page, name, fullPage = false) {
  if (!evidence) return;
  await mkdir(evidence, { recursive: true });
  await page.evaluate(async () => {
    const images = [...document.querySelectorAll('img')];
    images.forEach(image => { image.loading = 'eager'; });
    await Promise.allSettled(images.map(image => image.decode()));
    await document.fonts.ready;
  });
  await page.screenshot({ path: evidence + '/' + name + '.png', fullPage, animations: 'disabled' });
}
const output = page => page.locator('#result-title').innerText();
const dialog = page => page.locator('#place-dialog');
const canvasPosition = async (page, coordinates) => page.evaluate(coordinates => {
  const point = window.__historyTestMap.project(coordinates);
  return { x: point.x, y: point.y };
}, coordinates);
const camera = page => page.evaluate(() => {
  const map = window.__historyTestMap;
  return [map.getCenter().toArray(), map.getZoom()];
});
const center = page => camera(page).then(([coordinates]) => coordinates);
const waitMap = async page => {
  await page.waitForFunction(() => window.__historyTestMap?.isStyleLoaded() &&
    document.querySelector('#map').getAttribute('aria-busy') === 'false' && document.querySelector('#map-alert').hidden,
    undefined, { timeout: 25000 });
};
const streetPopup = page => page.locator('.map-person-popup');
const closeDialog = async (page, useEscape = false) => {
  if (useEscape) await page.keyboard.press('Escape');
  else await dialog(page).getByRole('button', { name: 'Đóng địa danh' }).click();
  await dialog(page).waitFor({ state: 'hidden' });
};
const setRadius = (page, radius) => page.locator(`[data-radius="${radius}"]`).click();

try {
  for (let attempt = 0; attempt < 100; attempt++) {
    try { if ((await fetch(base)).ok) break; } catch { /* Vite starting */ }
    if (attempt === 99 || server.exitCode !== null) throw new Error('Máy chủ kiểm thử chưa sẵn sàng.');
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? await access(chromium.executablePath()).then(() => undefined).catch(async () =>
    access(edge).then(() => edge).catch(() => undefined));
  browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const { page, context } = await newPage({ permissions: ['clipboard-read','clipboard-write'] });

  await test('IN-03 · Chuyển trang giữ nguyên tài liệu và bản đồ tải độc lập', async () => {
    await goto(page, '/');
    await page.evaluate(() => { window.__historyNavigationToken = 'cung-tai-lieu'; });
    await page.getByRole('navigation', { name: 'Điều hướng chính' }).getByRole('link', { name: 'Nhân vật' }).click();
    await page.locator('#people-filters').waitFor();
    await page.goBack();
    await page.getByRole('heading', { name: 'Lịch sử chưa bao giờ ở xa bạn.' }).waitFor();
    await page.getByRole('link', { name: 'Mở tìm kiếm' }).click();
    await page.getByRole('searchbox').fill('van mieu');
    await page.getByRole('searchbox').press('Enter');
    await page.locator('#search-results').getByRole('button', { name: /Văn Miếu/ }).first().click();
    await dialog(page).waitFor();
    await closeDialog(page, true);
    assert.equal(await page.evaluate(() => window.__historyNavigationToken), 'cung-tai-lieu');

    const slow = await newPage();
    let takeEngineRoute;
    const pendingEngineRoute = new Promise(resolve => { takeEngineRoute = resolve; });
    try {
      await slow.page.addInitScript(() => {
        Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
      });
      await slow.page.route('**/quanh-ta/map.js*', route => takeEngineRoute(route), { times: 1 });
      await goto(slow.page, '/');
      await slow.page.locator('#sq-navigation a[href="/quanh-ta/"]').click();
      await slow.page.waitForFunction(() => {
        const topbar = document.querySelector('.topbar');
        return topbar && getComputedStyle(topbar).display === 'grid';
      });
      assert.equal(await slow.page.locator('.legend').evaluate(element => getComputedStyle(element).position), 'absolute');
      assert.match(await slow.page.locator('.topbar').evaluate(element => getComputedStyle(element).fontFamily), /Be Vietnam Pro/);
      assert.equal(await slow.page.locator('.map-preview').count(), 0);
      await slow.page.locator('#map-loading').waitFor();
      assert.equal(await slow.page.locator('#map-progress').getAttribute('value'), '0');
      assert.equal(await slow.page.locator('#map-loading-label').innerText(), 'Đang mở bản đồ…');
      await slow.page.locator('[data-place="ngoc-son"]').waitFor();
      await (await pendingEngineRoute).abort();
      await slow.page.locator('#map-alert').waitFor();
      await slow.page.locator('#map-loading').waitFor({ state: 'hidden' });
      await slow.page.locator('[data-place="ngoc-son"]').click();
      await dialog(slow.page).waitFor();
      assert.equal(await dialog(slow.page).locator('h2').innerText(), 'Đền Ngọc Sơn');
    } finally { await slow.context.close(); }
  });

  await test('TC-01, TC-25 · Trang chủ, bốn lối vào, phạm vi Cổ Loa', async () => {
    await goto(page, '/');
    assert.match(await page.locator('h1:visible').innerText(), /Lịch sử chưa bao giờ\s+ở xa\s+bạn/);
    assert.equal(await page.locator('.sq-exhibit-entries a').count(), 3);
    assert(await page.locator('.sq-exhibit-then').evaluate(image => image.decode().then(() => true)));
    await screenshot(page, '01-trang-chu', true);
    await page.locator('#sq-navigation').getByRole('link', { name: 'Bản đồ lịch sử' }).click();
    await page.waitForURL('**/quanh-ta/');
    await page.locator('[data-place]').first().waitFor();
    await goto(page, '/bach-khoa');
    assert.match(await page.locator('h1').innerText(), /Không tìm thấy trang/);
    await goto(page, '/ban-do');
    await page.waitForURL('**/quanh-ta/');
    await page.locator('[data-place="co-loa"]').waitFor({ state: 'detached' });
    await setRadius(page, 'all');
    await page.locator('[data-place="co-loa"]').waitFor();
  });

  await test('Trang chủ · bàn phím, bưu thiếp, mốc lịch sử và khung nhìn nhỏ', async () => {
    for (const width of [1440, 390]) {
      const demo = await newPage({ viewport: { width, height: 850 }, hasTouch: width < 500,
        reducedMotion: width < 500 ? 'reduce' : 'no-preference' });
      try {
        const { page } = demo;
        await goto(page, '/');
        const start = page.getByRole('link', { name: 'Khám phá Văn Miếu' });
        if (width < 500) {
          await page.getByRole('button', { name: 'Menu' }).click();
          await page.getByRole('navigation', { name: 'Điều hướng chính' }).getByRole('link', { name: 'Bản đồ lịch sử' }).waitFor();
          await page.keyboard.press('Escape');
        }
        await start.focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.activeElement?.id === 'xua-va-nay');
        const composite = page.locator('.sq-exhibit-composite');
        await composite.waitFor();
        assert.equal(await composite.evaluate(image => image.naturalWidth / image.naturalHeight), 16 / 9);
        await page.locator('[data-caption=now]').waitFor();
        assert.match(await page.locator('[data-caption=now]').innerText(), /2014.*Văn Miếu/);
        assert.equal(await page.locator('.sq-exhibit-range').count(), 0);
        await page.getByRole('button', { name: 'Thế kỷ XIV' }).click();
        await page.getByRole('heading', { name: 'Chu Văn An và giáo dục thời Trần' }).waitFor();
        const reading = page.getByRole('button', { name: 'Đọc hồ sơ' });
        await reading.scrollIntoViewIfNeeded();
        const savedScroll = await page.evaluate(() => scrollY);
        await reading.click();
        await dialog(page).waitFor();
        await closeDialog(page, true);
        assert(await reading.evaluate(button => document.activeElement === button));
        assert(Math.abs(await page.evaluate(() => scrollY) - savedScroll) < 3);
        assert.equal(await page.getByRole('button', { name: 'Thế kỷ XIV' }).getAttribute('aria-pressed'), 'true');
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (width < 500) await page.getByRole('button', { name: 'Menu' }).click();
        await page.locator('.sq-chapter-menu summary').click();
        await page.locator('#sq-navigation').getByRole('link', { name: 'Khám phá tiếp' }).click();
        await page.waitForURL('**/#kham-pha-tiep');
        assert(await page.locator('#kham-pha-tiep').evaluate(heading => document.activeElement === heading));
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.getByRole('heading', { name: 'Lịch sử chưa bao giờ ở xa bạn.' }).waitFor();
        await screenshot(page, 'trien-lam-' + width, true);
      } finally { await demo.context.close(); }
    }
  });

  await test('Bản đồ · đo mở lần đầu, giữ thể hiện, điều hướng và phục hồi Văn Miếu', async () => {
    const demo = await newPage();
    try {
      const { context, page } = demo;
      await stubBasemap(context, 350);
      await goto(page, '/');
      assert.equal(await page.evaluate(() => window.__historyTestMapCount || 0), 0);
      const mapLink = page.locator('#sq-navigation').getByRole('link', { name: 'Bản đồ lịch sử' });
      await page.evaluate(() => {
        document.addEventListener('click', event => {
          if (!event.target.closest('#sq-navigation a[href="/quanh-ta/"]')) return;
          const started = performance.now();
          window.__mapReadyMs = new Promise(resolve => {
            function painted() {
              const node = document.querySelector('#map');
              if (node?.querySelector('canvas') && node.getAttribute('aria-busy') === 'false' &&
                  document.querySelector('#map-alert').hidden) resolve(performance.now() - started);
              else requestAnimationFrame(painted);
            }
            requestAnimationFrame(painted);
          });
        }, true);
      });
      await mapLink.click();
      await waitMap(page);
      const cold = await page.evaluate(() => window.__mapReadyMs);
      await page.locator('#zoom-in').click();
      await page.locator('[data-layer="streets"]').check();
      await setRadius(page, 10);
      await page.waitForFunction(() => !window.__historyTestMap.isMoving());
      const saved = await camera(page);
      await page.locator('.topbar .brand').click();
      await mapLink.click();
      const warm = await page.evaluate(() => window.__mapReadyMs);
      assert.deepEqual(await camera(page), saved);
      assert(await page.locator('[data-layer="streets"]').isChecked());
      assert.equal(await page.locator('[data-radius="10"]').getAttribute('aria-pressed'), 'true');
      assert(await page.locator('#map-loading').isHidden());
      await page.locator('.topbar .brand').click();
      await page.getByRole('link', { name: 'Khám phá Văn Miếu' }).click();
      await page.locator('.sq-exhibit-composite').waitFor();
      await page.getByRole('button', { name: '1484' }).click();
      const deepLink = page.getByRole('link', { name: 'Xem trên bản đồ' });
      await deepLink.scrollIntoViewIfNeeded();
      const scroll = await page.evaluate(() => scrollY);
      await deepLink.click();
      await page.waitForURL('**/quanh-ta/?vi-tri=van-mieu');
      await page.waitForFunction(() => !window.__historyTestMap.isMoving());
      const [target] = await camera(page);
      assert(target.every((value, index) => Math.abs(value - byPlace['van-mieu'].coordinates[index]) < 0.00001));
      await page.locator('.focus-marker-selected').waitFor();
      await page.goBack();
      assert(Math.abs(await page.evaluate(() => scrollY) - scroll) < 3);
      assert.equal(await page.getByRole('button', { name: '1484' }).getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.sq-exhibit-composite').count(), 1);
      await page.goForward();
      await page.locator('.focus-marker-selected').waitFor();
      assert.equal(await page.evaluate(() => window.__historyTestMapCount), 1);
      console.log('MAP_TIMING (ô vector mô phỏng, TileJSON chậm 350 ms, một MapLibre)', {
        coldMs: Math.round(cold), warmMs: Math.round(warm),
      });
    } finally { await demo.context.close(); }
  });

  await test('TC-04–08 · Địa phương, bán kính và các lớp', async () => {
    const basemapExtras = [];
    const recordBasemapExtras = request => {
      if (/^https:\/\/tiles\.openfreemap\.org\/(?:sprites|fonts|styles)\//.test(request.url())) basemapExtras.push(request.url());
    };
    page.on('request', recordBasemapExtras);
    await goto(page, mapPath);
    const initial = await output(page);
    await setRadius(page, 1);
    assert.notEqual(await output(page), initial);
    await page.locator('#change-origin').click();
    await page.locator('#choices').waitFor();
    await screenshot(page, '03-chon-dia-phuong');
    await page.locator('[data-region="ninh-binh"]').click();
    assert.equal(await page.locator('#area-label').innerText(), 'Ninh Bình');
    await setRadius(page, 'all');
    await page.locator('[data-place="hoa-lu"]').waitFor();
    assert.equal(await page.locator('[data-place="ngoc-son"]').count(), 0);
    assert.match(await page.locator('#result-caption').innerText(), /tâm khám phá/);
    await page.locator('[data-layer="events"]').check();
    assert(await page.locator('[data-event]').count() > 0);
    await page.locator('[data-layer="events"]').uncheck();
    assert.equal(await page.locator('[data-event]').count(), 0);
    await page.locator('[data-layer="events"]').check();
    await page.locator('[data-layer="streets"]').check();
    await page.locator('[data-street="ninh-binh-dinh-tien-hoang"]').waitFor();
    assert.equal(await page.locator('[data-street="ha-noi-dinh-tien-hoang"]').count(), 0);
    await page.locator('[data-layer="places"]').uncheck();
    assert.equal(await page.locator('[data-place]').count(), 0);
    await page.locator('#change-origin').click();
    await page.locator('[data-region="ha-noi"]').click();
    await page.locator('[data-street="ha-noi-dinh-tien-hoang"]').waitFor();
    assert.equal(await page.locator('#area-label').innerText(), 'Hà Nội');
    assert.equal(await page.locator('[data-street="ninh-binh-dinh-tien-hoang"]').count(), 0);
    if (!allowOffline) {
      await waitMap(page);
      const style = await page.evaluate(() => window.__historyTestMap.getStyle());
      const ids = style.layers.map(layer => layer.id);
      assert(ids.includes('street-line') && ids.includes('event-area') && ids.includes('place-area'));
      assert(ids.includes('highway-name-minor') && ids.includes('label_country_1') && ids.includes('building'));
      assert(!style.layers.some(layer => layer.type === 'fill-extrusion' || layer['source-layer'] === 'poi'));
      assert(style.layers.filter(layer => layer.source === 'openmaptiles').length < 25);
      assert.equal(style.sprite, undefined);
      assert.equal(style.glyphs, undefined);
      assert.deepEqual(basemapExtras, []);
    }
    page.off('request', recordBasemapExtras);
  });

  await test('TC-09–11, TC-19–20 · Tuyến đường, nhấn trực tiếp và URL nhân vật', async () => {
    await goto(page, '/tim-kiem?q=dinh%20tien%20hoang');
    await page.locator('.sq-search-group a[href="/quanh-ta/?duong=ha-noi-dinh-tien-hoang"]').click();
    await streetPopup(page).waitFor();
    assert.match(await streetPopup(page).innerText(), /Đinh Tiên Hoàng/);
    const profileUrl = await streetPopup(page).getByRole('link', { name: 'Khám phá cuộc đời' }).getAttribute('href');
    assert.equal(profileUrl, '/nhan-vat/dinh-tien-hoang');
    if (!allowOffline) {
      await waitMap(page);
      await page.waitForFunction(() => !window.__historyTestMap.isMoving());
      assert.deepEqual(await page.evaluate(() => window.__historyTestMap.getFilter('street-selected')), ['==',['get','id'],'ha-noi-dinh-tien-hoang']);
      await screenshot(page, '04-tuyen-pho');
      await streetPopup(page).getByRole('button', { name: 'Đóng tuyến đường' }).click();
      const line = linesOf(byStreet['ha-noi-dinh-tien-hoang'].geometry).toSorted((a,b) => b.length - a.length)[0];
      const point = await canvasPosition(page, line[Math.floor(line.length / 2)]);
      const canvas = page.locator('#map canvas');
      const box = await canvas.boundingBox();
      await page.mouse.move(box.x + point.x, box.y + point.y);
      await page.waitForFunction(() => window.__historyTestMap.getFilter('street-hover')?.at(-1) === 'ha-noi-dinh-tien-hoang');
      await canvas.click({ position: point });
      await streetPopup(page).waitFor();
      assert.deepEqual(await page.evaluate(() => window.__historyTestMap.getFilter('street-selected')), ['==',['get','id'],'ha-noi-dinh-tien-hoang']);
    }
    await streetPopup(page).getByRole('link', { name: 'Khám phá cuộc đời' }).click();
    await page.waitForURL('**' + profileUrl);
    await page.locator('.reader-title').filter({ hasText: 'Đinh Tiên Hoàng' }).waitFor();
    assert.equal(await page.locator('main a[href*="?duong="]').count(), 0);
    await screenshot(page, '05-ho-so', true);
    await goto(page, '/tim-kiem?q=DINH%20BO%20LINH');
    const result = page.locator('#search-results a[href="' + profileUrl + '"]');
    await result.waitFor();
    await screenshot(page, '10-tim-kiem');
    await result.click();
    await page.reload();
    await page.locator('.reader-title').filter({ hasText: 'Đinh Tiên Hoàng' }).waitFor();
  });

  await test('TC-12–13, TC-17–18 · Ghim, tự động đưa camera tới địa danh và Back', async () => {
    await goto(page, mapPath + '?vi-tri=ngoc-son');
    if (!allowOffline) {
      await waitMap(page);
      await page.evaluate(() => window.__historyTestMap.jumpTo({ zoom: 15, center: [105.853, 21.031] }));
      await waitMap(page);
      await page.waitForFunction(() => !window.__historyTestMap.isMoving());
      await screenshot(page, '02-ban-do');
      const before = await camera(page);
      const point = await canvasPosition(page, byPlace['ngoc-son'].coordinates);
      await page.locator('#map canvas').click({ position: point });
      await dialog(page).waitFor();
      assert.equal(await dialog(page).locator('h2').innerText(),'Đền Ngọc Sơn');
      await screenshot(page, '06-dia-danh');
      await closeDialog(page, true);
      const [target, zoom] = await camera(page);
      assert(target.every((value, index) => Math.abs(value - byPlace['ngoc-son'].coordinates[index]) < 0.00001));
      assert(zoom > before[1] && zoom >= 15.2);
      assert.equal(await page.locator('[data-radius="all"]').getAttribute('aria-pressed'), 'true');
    }
    const row = page.locator('[data-place="ngoc-son"]');
    await row.click();
    await page.waitForURL('**dia-danh=ngoc-son');
    assert.equal(await dialog(page).locator('[aria-selected="true"]').innerText(), 'Tổng quan');
    await dialog(page).getByRole('tab', { name: 'Dòng thời gian' }).click();
    await dialog(page).getByRole('link', { name: 'Trùng tu đền Ngọc Sơn' }).waitFor();
    const directions = new URL(await dialog(page).getByRole('link', { name: 'Chỉ đường' }).getAttribute('href'));
    const target = directions.searchParams.get('destination').split(',').map(Number);
    assert.deepEqual(target, [...byPlace['ngoc-son'].coordinates].reverse());
    await dialog(page).getByRole('button', { name: 'Chia sẻ' }).click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), base + mapPath + '?dia-danh=ngoc-son');
    await page.goBack();
    await dialog(page).waitFor({ state: 'hidden' });
    assert(await row.evaluate(element => document.activeElement === element));
    if (!allowOffline) {
      await page.locator('[data-place="van-mieu"]').click();
      await dialog(page).waitFor();
      await closeDialog(page);
      const target = await center(page);
      assert(target.every((value, index) => Math.abs(value - byPlace['van-mieu'].coordinates[index]) < 0.00001));
    }
    await goto(page, mapPath + '?dia-danh=van-mieu');
    await dialog(page).waitFor();
    assert.match(await dialog(page).locator('h2').innerText(), /Văn Miếu/);
    await closeDialog(page);
    assert(!page.url().includes('dia-danh='));
    await goto(page, mapPath + '?dia-danh=khong-ton-tai');
    await page.locator('#location-status').waitFor();
    assert.match(await page.locator('#location-status').innerText(), /Không tìm thấy/);
  });

  await test('TC-14–16 · Bộ sưu tập, chuột, bàn phím và hồ sơ dùng chung', async () => {
    await goto(page, '/xua-va-nay');
    await screenshot(page, '07-xua-va-nay', true);
    const composite = page.locator('[data-compare] img.sq-composite').first();
    await composite.scrollIntoViewIfNeeded(); await composite.evaluate(image => image.decode());
    assert.equal(await composite.evaluate(image => image.naturalWidth / image.naturalHeight), 16 / 9);
    assert.equal(await page.locator('input[data-divide]').count(), 0);
    const card = page.locator('[data-open-place="van-mieu"]').last();
    await card.scrollIntoViewIfNeeded();
    await card.focus();
    const position = await page.evaluate(() => scrollY);
    await card.click();
    await dialog(page).waitFor();
    assert.equal(await page.locator('dialog[open]').count(), 1);
    assert.equal(await dialog(page).locator('img.sq-composite').count(), 1);
    await screenshot(page, '08-so-sanh');
    await closeDialog(page, true);
    assert(await card.evaluate(element => document.activeElement === element));
    assert(Math.abs(await page.evaluate(() => scrollY) - position) < 3);
    await page.locator('[name="theme"]').selectOption('Giao thông');
    assert.equal(await page.locator('.sq-gallery-card').count(), 1);
    await page.locator('.sq-map-link').click();
    await page.locator('[data-place="long-bien"]').waitFor();
    assert.equal(await page.locator('[data-place]').count(), 1);
    assert.equal(await page.locator('[data-place="long-bien"]').count(), 1);
  });

  await test('IN-01 · Câu chuyện, sự kiện, vai trò địa danh và nguồn', async () => {
    await goto(page, '/chuyen-lich-su');
    await screenshot(page, '09-chuyen-lich-su', true);
    await page.locator('a[href="/chuyen-lich-su/vi-sao-doi-do"]').click();
    await page.locator('.reader a[href="/ho-so/su-kien/doi-do"]').first().click();
    await page.locator('.reader-map').first().waitFor();
    assert.equal(await page.locator('.reader-map').count(), 2);
    assert.match(await page.locator('.reader-body').innerText(), /Điểm đại diện/);
    await page.locator('[data-open-place="hoa-lu"]').click();
    assert.equal(await dialog(page).locator('[aria-selected="true"]').innerText(), 'Dòng thời gian');
    await closeDialog(page);
    await goto(page, '/su-kien/ngoc-hoi-dong-da');
    assert.match(await page.locator('.reader-body').innerText(), /Điểm tưởng niệm/);
    await goto(page, '/su-kien/giai-oan-nguyen-trai');
    assert.match(await page.locator('.reader-body').innerText(), /Vị trí ước lượng/);
    await goto(page, '/su-kien/tong-khoi-nghia');
    assert.match(await page.locator('.reader-body').innerText(), /Nơi diễn ra sự kiện/);
    assert(await page.locator('.source-list a').count() > 0);
  });

  await test('Sự kiện nòng cốt · tìm kiếm và bản đồ liên vùng', async () => {
    await goto(page, '/su-kien/bach-dang-1288');
    await page.locator('.reader-map').first().waitFor();
    await page.locator('.reader-map a[href*="vi-tri=bai-coc-yen-giang"]').click();
    await page.locator('#area-label').filter({ hasText: 'Quảng Ninh' }).waitFor();
    assert(await page.locator('[data-event]').count() > 0);
    await page.goBack();
    await page.locator('.reader-map a[href*="vi-tri=bach-dang-giang"]').click();
    await page.locator('#area-label').filter({ hasText: 'Hải Phòng' }).waitFor();
    assert(await page.locator('[data-event]').count() > 0);
    for (const query of ['Điện Biên Phủ', 'dien bien phu']) {
      await goto(page, '/tim-kiem?q=' + encodeURIComponent(query));
      await page.locator('#search-results a[href="/ho-so/su-kien/dien-bien-phu"]').waitFor();
    }
  });

  await test('TC-02–03 · GPS chủ động, cấp quyền mô phỏng và từ chối', async () => {
    const sample = { latitude: 20.2708912, longitude: 105.970031, accuracy: 20 };
    const granted = await newPage({ geolocation: sample, permissions: ['geolocation'] });
    try {
      await goto(granted.page, mapPath + '?kham-pha=1');
      assert.equal(await granted.page.locator('.focus-marker-user').count(), 0);
      await granted.page.locator('#locate').click();
      await granted.page.locator('.focus-marker-user').waitFor();
      assert.equal(await granted.page.locator('#area-label').innerText(), 'Vị trí của bạn');
      assert.equal(await granted.page.locator('#result-caption').innerText(), 'Cách bạn');
      assert(!granted.page.url().includes(String(sample.latitude)));
      assert.deepEqual(await granted.page.evaluate(() => [localStorage.length, sessionStorage.length]), [0,0]);
      await granted.page.waitForFunction(() => !window.__historyTestMap.isMoving());
      const [lng, lat] = await center(granted.page);
      assert(Math.abs(lng - sample.longitude) < 0.01 && Math.abs(lat - sample.latitude) < 0.01);
    } finally { await granted.context.close(); }
    const denied = await newPage();
    try {
      await denied.page.addInitScript(() => {
        navigator.geolocation.getCurrentPosition = (_, reject) => reject({ code: 1 });
      });
      await goto(denied.page, mapPath);
      await denied.page.locator('#locate').click();
      await denied.page.locator('#choices').waitFor();
      assert.match(await denied.page.locator('#location-status').innerText(), /từ chối/);
      await denied.page.locator('[data-region="ninh-binh"]').click();
      assert.equal(await denied.page.locator('#area-label').innerText(), 'Ninh Bình');
    } finally { await denied.context.close(); }
  });

  await test('IN-02 · GPS hết giờ, không hỗ trợ, sai số lớn', async () => {
    const sample = { latitude: 20.2708912, longitude: 105.970031, accuracy: 850 };
    for (const [mode, label] of [['timeout', /quá nhiều thời gian/], ['unavailable', /không dùng được định vị/], ['coarse', /sai số/]]) {
      const { page, context } = await newPage();
      try {
        await page.addInitScript(({ mode, sample }) => {
          if (mode === 'unavailable') Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
          else navigator.geolocation.getCurrentPosition = (resolve, reject) => mode === 'timeout' ? reject({ code: 3 }) : resolve({ coords: sample });
        }, { mode, sample });
        await goto(page, mapPath);
        await page.locator('#locate').click();
        assert.match(await page.locator('#location-status').innerText(), label);
        if (mode !== 'coarse') await page.locator('#choices').waitFor();
        else await page.locator('.focus-marker-user').waitFor();
      } finally { await context.close(); }
    }
  });

  await test('TC-21–22 · Thiếu ảnh, lỗi mạng, tiếp tục đọc nội dung', async () => {
    const broken = await newPage();
    try {
      await broken.context.route('https://tiles.openfreemap.org/**', route => route.abort());
      await broken.context.route('**/media/comparisons/van-mieu.jpg', route => route.abort());
      await goto(broken.page, '/xua-va-nay');
      await broken.page.locator('.media-missing').first().waitFor();
      assert.match(await broken.page.locator('h1').innerText(), /hai thời đại/);
      await goto(broken.page, mapPath);
      await broken.page.locator('#map-alert').waitFor({ timeout: 25000 });
      await broken.page.locator('[data-place="ngoc-son"]').click();
      await dialog(broken.page).waitFor();
      assert.match(await dialog(broken.page).innerText(), /Đền Ngọc Sơn/);
      await closeDialog(broken.page);
      if (!allowOffline) {
        await broken.context.unroute('https://tiles.openfreemap.org/**');
        if (mockTiles) await stubBasemap(broken.context);
        await broken.page.locator('#reload-map').click();
        await waitMap(broken.page);
      }
      await broken.context.setOffline(true);
      await broken.page.waitForFunction(() => document.querySelector('#map-message').textContent.includes('mất mạng'));
    } finally { await broken.context.close(); }
  });

  await test('TC-23 · Thêm bản ghi trong nguồn dữ liệu, giao diện tự cập nhật', async () => {
    const fixture = await newPage();
    try {
      await fixture.context.route('**/src/history/data/editorial.js*', async route => {
        const response = await route.fetch();
        const original = await response.text();
        const body = original.replace('export const people = [', `export const people = [
          person('ban-ghi-kiem-thu','Bản ghi kiểm thử','1900–1950','can-dai','Canh tân',[], 'Câu hỏi kiểm thử?', 'Dữ liệu kiểm thử.', [['1900','Mốc kiểm thử.']], 'Kiểm thử.', [], ['dongDu']),`);
        assert.notEqual(body, original);
        await route.fulfill({ response, body });
      });
      await goto(fixture.page, '/nhan-vat');
      await fixture.page.locator('[name="person-query"]').fill('ban ghi kiem thu');
      const link = fixture.page.locator('a[href="/nhan-vat/ban-ghi-kiem-thu"]');
      await link.waitFor();
      await link.click();
      await fixture.page.getByRole('heading', { name: 'Bản ghi kiểm thử', exact: true }).waitFor();
      await goto(fixture.page, '/tim-kiem?q=ban+ghi+kiem+thu');
      await fixture.page.locator('#search-results a[href="/nhan-vat/ban-ghi-kiem-thu"]').waitFor();
    } finally { await fixture.context.close(); }
  });

  await test('TC-24 · 360, 768, 1440 px và thao tác cảm ứng', async () => {
    for (const width of [360, 768, 1440]) {
      const mobile = await newPage({ viewport: { width, height: 850 }, isMobile: width === 360, hasTouch: width === 360 });
      try {
        for (const path of ['/', '/xua-va-nay', '/nhan-vat/chu-van-an', '/tim-kiem?q=ha+noi', mapPath + '?dia-danh=van-mieu']) {
          await goto(mobile.page, path);
          assert(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' ' + width);
          if (path === '/') await screenshot(mobile.page, '11-trang-chu-' + width);
          if (path.startsWith(mapPath)) {
            await dialog(mobile.page).waitFor();
            assert.equal(await mobile.page.locator('.topbar .brand').innerText(), 'Sử Quán');
            assert(await mobile.page.evaluate(() => document.documentElement.scrollHeight <= innerHeight));
            assert(await dialog(mobile.page).evaluate(node => node.scrollWidth <= node.clientWidth + 1));
            if (width === 360) {
              const image = dialog(mobile.page).locator('img.sq-composite');
              await image.evaluate(node => node.decode());
              assert.equal(await image.evaluate(node => node.naturalWidth / node.naturalHeight), 16 / 9);
              await screenshot(mobile.page, '12-dia-danh-360');
            }
            await closeDialog(mobile.page);
            await screenshot(mobile.page, '13-ban-do-' + width);
          }
        }
      } finally { await mobile.context.close(); }
    }
  });

  await context.close();
  assert.deepEqual(pageErrors, [], 'Lỗi JavaScript trong trình duyệt');
  console.log('E2E', JSON.stringify(results));
  assert.equal(failures.length, 0, 'Kịch bản thất bại: ' + failures.join(', '));
} finally {
  await browser?.close();
  server.kill();
}
