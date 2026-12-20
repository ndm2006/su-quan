import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { access } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.argv[2] || 'http://127.0.0.1:4173';
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? await access(chromium.executablePath()).then(() => undefined).catch(async () => (await access(edge), edge));
const browser = await chromium.launch({headless:true,executablePath});
const page = await browser.newPage({viewport:{width:1280,height:800}});
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  for (const [path, count] of [['/dia-danh',40],['/ten-duong',21]]) {
    await page.goto(base + path);
    await page.waitForFunction(expected => document.querySelectorAll('#directory-results article').length === expected,count);
    await page.locator('#directory-filters select').selectOption('priority');
    assert.equal(await page.locator('#directory-results article').count(),path === '/dia-danh' ? 25 : 13);
    await page.locator('#directory-filters select').selectOption('');
  }
  await page.goto(base + '/nhan-vat');
  await page.waitForFunction(() => document.querySelectorAll('#people-results article').length === 18);
  await page.locator('[name="person-query"]').fill('tran hung dao');
  await page.getByRole('link',{name:/Trần Hưng Đạo/}).click();
  await page.locator('[data-reader]').waitFor();
  assert(await page.locator('.reader-sources li').count() >= 2);
  await page.goto(base + '/chuyen-lich-su');
  await page.waitForFunction(() => document.querySelectorAll('#cms-recent article').length === 10);
  await page.waitForFunction(() => document.querySelectorAll('#period-event-list li').length === 25);
  for (const path of ['/ho-so/dia-danh/lam-kinh','/ho-so/dia-danh/nui-ban','/ho-so/ten-duong/ha-noi-tran-hung-dao','/ho-so/ten-duong/hcm-cach-mang-thang-tam','/chuyen-lich-su/hai-tran-bach-dang','/ho-so/thoi-ky/ly-tran']) {
    await page.goto(base+path);
    await page.locator('[data-reader]').waitFor();
    assert(await page.locator('.reader-sources li').count() >= 2);
    if (path.includes('/dia-danh/') || path.includes('/ten-duong/')) await page.getByRole('link',{name:'Xem trên bản đồ ↗'}).first().waitFor();
  }
  await page.setViewportSize({width:390,height:844});
  await page.goto(base + '/dia-danh');
  await page.waitForFunction(() => document.querySelectorAll('#directory-results article').length === 40);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.setViewportSize({width:1280,height:800});
  await page.goto(base + '/admin/');
  await page.locator('[name="username"]').fill(process.env.SU_QUAN_ADMIN_USER || 'admin');
  await page.locator('[name="password"]').fill(process.env.SU_QUAN_ADMIN_PASSWORD || readFileSync('.data/admin-password.txt','utf8').trim());
  await page.getByRole('button',{name:'Đăng nhập ↗'}).click();
  await page.locator('#new-content').click();
  assert.equal(await page.locator('#create-form [name="kind"] option').count(),6);
  await page.locator('#create-form [name="kind"]').selectOption('events');
  await page.locator('#create-form [name="period"]').selectOption('ly-tran');
  await page.locator('#admin-modal').evaluate(dialog => dialog.close());
  await page.locator('#admin-query').fill('Lam Kinh');
  await page.locator('#admin-list [data-edit]').first().click();
  await page.locator('#admin-edit-title').filter({hasText:'Lam Kinh'}).waitFor();
  await page.locator('[data-action="geography"]').click();
  assert.equal(await page.locator('#admin-modal [name="region"]').inputValue(),'thanh-hoa');
  await page.locator('#admin-modal').evaluate(dialog => dialog.close());
  await page.locator('#logout').click();
  await page.locator('#admin-login-form').waitFor();
  assert.deepEqual(errors, []);
  console.log('PROFILE UI PASS · directories, filters, people, ten stories, periods, map links, mobile, Admin create/geo controls, zero JS errors');
} finally {
  await browser.close();
}
