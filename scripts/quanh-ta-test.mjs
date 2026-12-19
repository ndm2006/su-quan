import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { access, readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { circle, HANOI, haversine, nearby, normalize } from '../quanh-ta/geography.js';

const records = JSON.parse(await readFile(new URL('../quanh-ta/places.json', import.meta.url), 'utf8'));
const port = process.env.QUANH_TA_TEST_PORT || 4189;
const base = `http://127.0.0.1:${port}`;
const route = '/quanh-ta/';
const evidence = process.env.QUANH_TA_SCREENSHOTS;
const fromHanoi = radius => records.filter(place => haversine(HANOI, place.coordinates) <= radius).length;
assert.equal(records.length, 20);
assert.equal(new Set(records.map(place => place.id)).size, 20);
assert(records.filter(place => place.city === 'Hà Nội').length >= 15);
for (const place of records) {
  const [lng, lat] = place.coordinates;
  assert(lng > 102 && lng < 110 && lat > 8 && lat < 24, place.id);
  assert(place.historicPlace && place.summary && place.context && place.today && place.date && place.category && place.event);
  assert(place.sources.every(source => source.label && new URL(source.url).protocol === 'https:'));
  assert(place.location.note && place.location.kind && new URL(place.location.source).protocol === 'https:');
  for (const picture of [place.photo, place.archive].filter(item => item?.file)) {
    assert(picture.author && picture.license && picture.source);
    await access(new URL(`../public${picture.file.startsWith('media/') ? '/' : '/quanh-ta-media/'}${picture.file}`, import.meta.url));
  }
}
assert.equal(normalize('  ĐỀN Ngọc-Sơn '), 'den ngoc son');
assert.equal(haversine(HANOI, HANOI), 0);
assert(Math.abs(haversine([0, 0], [1, 0]) - 111.195) < .001);
assert(Math.abs(haversine([179.5, 0], [-179.5, 0]) - 111.195) < .001);
assert(circle(HANOI, 5).every(coord => Math.abs(haversine(HANOI, coord) - 5) < 0.001));
const nearbyPlaces = nearby(records, HANOI, 5, '');
assert(nearbyPlaces.every((place, index) => !index || place.distance >= nearbyPlaces[index - 1].distance));

const server = !process.env.QUANH_TA_TEST_URL && spawn(process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', port, '--strictPort', '--bypass-lock'],
  { stdio: 'inherit', windowsHide: true });
const origin = process.env.QUANH_TA_TEST_URL || base;
const errors = [];
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 75; attempt++) {
    if (server && server.exitCode !== null) throw new Error('Vite đã dừng. Chạy npm run build trước.');
    try { if ((await fetch(origin + route)).ok) return; } catch { /* localhost starting */ }
    await new Promise(resolve => setTimeout(resolve, 160));
  }
  throw new Error('Không kết nối được máy chủ kiểm thử.');
}

async function available(file) {
  try { await access(file); return true; } catch { return false; }
}

async function newPage(options = {}, prepare) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
  if (prepare) await prepare(context);
  const page = await context.newPage();
  const tiles = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    const url = response.url();
    if (response.ok() && url.includes('tiles.openfreemap.org/planet/') && url.includes('.pbf')) tiles.push(url);
    if (response.status() >= 400 && url.startsWith(origin)) errors.push(`${response.status()} ${url}`);
  });
  await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 25000 });
  await page.locator('[data-place]').first().waitFor({ timeout: 15000 });
  return { page, context, tiles };
}

async function screenshot(page, name) {
  if (!evidence) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${evidence}/${name}.png`, animations: 'disabled' });
}

async function findText(page, selector, text) {
  await page.locator(selector).filter({ hasText: text }).waitFor({ timeout: 12000 });
}

function mercator(lng, lat, zoom) {
  const angle = lat * Math.PI / 180;
  const world = 512 * 2 ** zoom;
  return [(lng + 180) / 360 * world, (1 - Math.log(Math.tan(angle) + 1 / Math.cos(angle)) / Math.PI) / 2 * world];
}

try {
  await waitForServer();
  if (evidence) await mkdir(evidence, { recursive: true });
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
    ((await available(chromium.executablePath())) ? undefined : (await available(edge)) ? edge : undefined);
  browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

  const active = await newPage();
  const { page, tiles } = active;
  assert.equal(await page.locator('[data-place]').count(), fromHanoi(5));
  await page.locator('.maplibregl-ctrl-attrib a[href*="openstreetmap"]').first().waitFor({ timeout: 25000 });
  if (!tiles.length) await page.waitForResponse(response => response.ok() && response.url().includes('/planet/') && response.url().includes('.pbf'), { timeout: 25000 });
  await page.locator('#map[aria-busy=false]').waitFor({ timeout: 25000 });
  assert(tiles.length > 0);
  await page.waitForTimeout(700);
  await screenshot(page, '01-desktop');
  const map = await page.locator('.maplibregl-canvas').boundingBox();

  await page.getByRole('searchbox').fill('den ngoc son');
  assert.deepEqual(await page.locator('[data-place]').evaluateAll(list => list.map(item => item.dataset.place)), ['ngoc-son']);
  const [homeX, homeY] = mercator(...HANOI, 12.9);
  const [x, y] = mercator(...records.find(place => place.id === 'ngoc-son').coordinates, 12.9);
  const pinX = map.x + map.width / 2 + x - homeX;
  const pinY = map.y + map.height / 2 + y - homeY;
  for (let retry = 0; retry < 18; retry++) {
    await page.mouse.move(pinX + retry % 2, pinY);
    if (await page.locator('.maplibregl-canvas').evaluate(canvas => canvas.style.cursor === 'pointer')) break;
    await page.waitForTimeout(200);
  }
  await page.mouse.click(pinX, pinY);
  await findText(page, '#detail h2', 'Đền Ngọc Sơn');
  await page.locator('#back').click();
  await page.getByRole('searchbox').fill('chua mot cot');
  await page.locator('[data-place="mot-cot"]').click();
  await findText(page, '#detail h2', 'Chùa Một Cột');
  assert.equal(await page.locator('.focus-marker-selected').getAttribute('aria-label'), 'Chùa Một Cột');
  await page.locator('#open-photo').click();
  assert(await page.locator('#photo-dialog').isVisible());
  await page.locator('#photo-dialog input[type=range]').fill('70');
  assert.equal(await page.locator('.comparison').evaluate(node => node.style.getPropertyValue('--divide')), '70%');
  await page.locator('#photo-dialog button').click();
  await screenshot(page, '02-chi-tiet');
  await page.locator('#back').click();
  await page.getByRole('searchbox').fill('Mỹ Sơn');
  await page.locator('[data-place="my-son"]').click();
  await findText(page, '#detail h2', 'Thánh địa Mỹ Sơn');
  await page.locator('#back').click();
  await page.getByRole('searchbox').fill('');
  for (const radius of [1, 5, 10, 20, 50]) {
    await page.locator(`[data-radius="${radius}"]`).click();
    assert.equal(await page.locator('[data-place]').count(), fromHanoi(radius));
  }
  await page.locator('#collapse').click();
  assert(await page.locator('#reopen').isVisible());
  await page.locator('#reopen').click();
  await page.locator('#change-origin').click();
  await page.locator('#hanoi').click();
  await page.waitForTimeout(420);
  const scale = await page.locator('.maplibregl-ctrl-scale').innerText();
  const zoomIn = page.getByRole('button', { name: 'Phóng to', exact: true });
  await zoomIn.click();
  await zoomIn.click();
  await page.waitForTimeout(520);
  assert.notEqual(await page.locator('.maplibregl-ctrl-scale').innerText(), scale);
  await page.locator('#change-origin').click();
  await page.locator('#pick').click();
  const canvas = await page.locator('.maplibregl-canvas').boundingBox();
  await page.mouse.click(canvas.x + canvas.width * 0.5, canvas.y + canvas.height * 0.5);
  await findText(page, '#origin-label', 'điểm bạn chọn');
  await page.waitForTimeout(500);
  const markerX = (await page.locator('.focus-marker-origin').boundingBox()).x;
  await page.mouse.move(canvas.x + canvas.width * 0.55, canvas.y + canvas.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(canvas.x + canvas.width * 0.16, canvas.y + canvas.height * 0.56, { steps: 9 });
  await page.mouse.up();
  assert(Math.abs((await page.locator('.focus-marker-origin').boundingBox()).x - markerX) > 100, 'Kéo bản đồ phải đổi vị trí ghim trên màn hình');
  await active.context.close();

  const mobile = await newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    permissions: ['geolocation'], geolocation: { latitude: HANOI[1], longitude: HANOI[0], accuracy: 24 } });
  await mobile.page.locator('#map-locate').click();
  await findText(mobile.page, '#origin-label', 'vị trí của bạn');
  assert(await mobile.page.locator('#legend-location').isVisible());
  assert(await mobile.page.locator('.focus-marker-user').isVisible());
  await mobile.page.locator('.maplibregl-ctrl-attrib a[href*="openstreetmap"]').first().waitFor({ state: 'attached', timeout: 20000 });
  await mobile.page.locator('#map[aria-busy=false]').waitFor({ timeout: 25000 });
  await mobile.page.waitForTimeout(800);
  assert(await mobile.page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth));
  const mobileAttribution = await mobile.page.locator('.maplibregl-ctrl-attrib').boundingBox();
  const mobileSheet = await mobile.page.locator('.sheet').boundingBox();
  assert(mobileAttribution.y + mobileAttribution.height <= mobileSheet.y, 'Ghi công bản đồ phải nằm trên bảng thông tin');
  const mobileScale = await mobile.page.locator('.maplibregl-ctrl-scale').boundingBox();
  assert(mobileScale.y + mobileScale.height <= mobileAttribution.y, 'Thước tỷ lệ không được che dòng ghi công');
  await screenshot(mobile.page, '03-mobile');
  const grip = await mobile.page.locator('#sheet-grip').boundingBox();
  await mobile.page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await mobile.page.mouse.down();
  await mobile.page.mouse.move(grip.x + grip.width / 2, grip.y - 120, { steps: 7 });
  await mobile.page.mouse.up();
  assert.equal(await mobile.page.locator('#workspace').getAttribute('data-sheet'), 'expanded');
  await mobile.page.locator('[data-place]').first().click();
  assert(await mobile.page.locator('#detail').isVisible());
  const mobileDetail = await mobile.page.locator('#detail h2').boundingBox();
  assert(mobileDetail.y + mobileDetail.height <= 844, 'Tên địa danh phải nằm trong vùng màn hình khi mở hồ sơ');
  await screenshot(mobile.page, '04-mobile-chi-tiet');
  const stored = await mobile.page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]);
  assert.deepEqual(stored, [0, 0, '']);
  await mobile.context.setGeolocation({ latitude: 18, longitude: 106, accuracy: 1800 });
  await mobile.page.locator('#map-locate').click();
  await findText(mobile.page, '#location-status', 'sai số khoảng');
  await findText(mobile.page, '#results', 'Chưa có địa điểm');
  await mobile.page.getByText('Mở rộng lên 10 km').click();
  assert.equal(await mobile.page.locator('[data-radius="10"]').getAttribute('aria-pressed'), 'true');
  await mobile.context.close();

  const compact = await newPage({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true });
  await compact.page.locator('.maplibregl-ctrl-attrib a[href*="openstreetmap"]').first().waitFor({ state: 'attached', timeout: 25000 });
  const compactAttribution = await compact.page.locator('.maplibregl-ctrl-attrib').boundingBox();
  const compactScale = await compact.page.locator('.maplibregl-ctrl-scale').boundingBox();
  const compactSheet = await compact.page.locator('.sheet').boundingBox();
  assert(compactAttribution.x >= 0 && compactAttribution.x + compactAttribution.width <= 320);
  assert(compactScale.y + compactScale.height <= compactAttribution.y && compactAttribution.y + compactAttribution.height <= compactSheet.y,
    JSON.stringify({ compactScale, compactAttribution, compactSheet }));
  assert.equal(await compact.page.evaluate(() => document.documentElement.scrollWidth), 320);
  await compact.context.close();

  const cases = [
    ['từ chối', 'Quyền định vị đã bị từ chối', 1],
    ['không xác định', 'chưa xác định được vị trí', 2],
    ['hết thời gian', 'Định vị mất quá nhiều thời gian', 3],
    ['không hỗ trợ', 'không thể dùng định vị', 0],
  ];
  for (const [name, message, code] of cases) {
    const casePage = await newPage({}, async context => {
      await context.route('https://tiles.openfreemap.org/**', request => request.abort());
      await context.addInitScript(failure => Object.defineProperty(navigator, 'geolocation', {
        value: failure ? { getCurrentPosition: (_, reject) => reject({ code: failure }) } : undefined,
      }), code);
    });
    await casePage.page.locator('#locate').click();
    await findText(casePage.page, '#location-status', message);
    assert(!(await casePage.page.locator('#legend-location').isVisible()), name);
    if (code === 1) {
      await casePage.page.locator('#pick').click();
      await casePage.page.locator('.maplibregl-canvas').click({ position: { x: 220, y: 300 } });
      await findText(casePage.page, '#origin-label', 'điểm bạn chọn');
      await casePage.page.locator('#change-origin').click();
      await casePage.page.locator('#hanoi').click();
      await findText(casePage.page, '#origin-label', 'Hồ Hoàn Kiếm');
      await findText(casePage.page, '#map-alert', 'bản đồ');
      await casePage.context.setOffline(true);
      await findText(casePage.page, '#map-alert', 'mất mạng');
      assert(await casePage.page.locator('[data-place]').first().isVisible());
    }
    await casePage.context.close();
  }
  assert.deepEqual(errors, []);
  console.log(`PASS · Dữ liệu: ${records.length} câu chuyện | OpenFreeMap: ${tiles.length} phản hồi ô bản đồ | Desktop, mobile, quyền vị trí và ngoại lệ.`);
} finally {
  await browser?.close();
  server?.kill();
}
