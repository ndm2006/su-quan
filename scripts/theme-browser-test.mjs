import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const base = process.argv[2] || 'http://127.0.0.1:4182';
const screenshots = process.argv.includes('--screenshots');
const screenshotDir = '.data/theme-check';
if (screenshots) await mkdir(screenshotDir, { recursive: true });
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? await access(chromium.executablePath()).then(() => undefined).catch(async () => (await access(edge), edge));
const browser = await chromium.launch({ headless: true, executablePath, args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const palette = { paper:'rgb(247, 247, 245)', white:'rgb(255, 255, 255)', ink:'rgb(27, 27, 27)', primary:'rgb(32, 32, 32)', subtle:'rgb(238, 238, 235)' };
async function color(selector, property, expected) {
  const element = page.locator(selector).first();
  await element.waitFor();
  assert.equal(await element.evaluate((node, prop) => getComputedStyle(node)[prop], property), expected, selector + ' ' + property);
}
async function checkContrast(selector) {
  const contrast = await page.locator(selector).first().evaluate(node => {
    const rgba = str => str.match(/[\d.]+/g).map(Number);
    const luma = value => value.slice(0,3).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
    const text = rgba(getComputedStyle(node).color);
    let parent = node, background;
    while (parent) {
      const value = rgba(getComputedStyle(parent).backgroundColor);
      if (value.length===3 || value[3]===1) { background=value; break; }
      parent=parent.parentElement;
    }
    const values=[luma(text),luma(background||[255,255,255])];
    return (Math.max(...values)+.05)/(Math.min(...values)+.05);
  });
  assert(contrast >= 4.5, selector + ' contrast ' + contrast.toFixed(2));
}
async function capture(name, width) {
  if (!screenshots) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: screenshotDir + '/' + name + '-' + width + '.png' });
}
const pages = [
  ['home','/','.sq-exhibit-main'],
  ['map','/quanh-ta/','#workspace'],
  ['gallery','/xua-va-nay','.sq-gallery-card'],
  ['places','/dia-danh','#directory-results article'],
  ['streets','/ten-duong','#directory-results article'],
  ['people','/nhan-vat','#people-results article'],
  ['stories','/chuyen-lich-su','#cms-recent article'],
  ['search','/tim-kiem?q=hoa%20lu','#search-results .sq-search-group'],
  ['reader','/ho-so/dia-danh/van-mieu','.reader-body'],
  ['period','/ho-so/thoi-ky/ly-tran','.reader-body']
];
try {
  for (const width of [1280,390]) {
    await page.setViewportSize({ width, height: width>600?900:844 });
    for (const [name,path,ready] of pages) {
      await page.goto(base+path);
      await page.locator(ready).first().waitFor({timeout:30000});
      if(name==='map') {
        await color('#sq-map-view','backgroundColor',palette.paper);
        await color('.topbar','backgroundColor',palette.white);
        await checkContrast('.intro-line > span');
        await color('.intro','backgroundColor',palette.subtle);
      } else {
        await color('body','backgroundColor',palette.paper);
        await color('.sq-header','backgroundColor',palette.white);
        await color('.sq-footer','backgroundColor',palette.subtle);
        await checkContrast('.sq-brand');
      }
      if(name==='home') {
        await color('.sq-exhibit-main','backgroundColor',palette.white);
        await color('.sq-exhibit-intro h1','color',palette.ink);
        await color('.sq-exhibit-action','backgroundColor',palette.primary);
        await checkContrast('.sq-exhibit-lead');
        await checkContrast('.sq-exhibit-action');
      } else if(name==='reader'||name==='period') {
        await color('.reader','backgroundColor',palette.white);
        await checkContrast('.reader-summary');
        await checkContrast('.reader-body > p');
      } else if(['places','streets','people','stories'].includes(name)) {
        await color(ready,'backgroundColor',palette.white);
        await checkContrast(ready+' p');
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' horizontal overflow '+width);
      if(name!=='map') await capture(name,width);
      else await capture('map',width);
    }
    await page.goto(base+'/admin/');
    await page.locator('#admin-login-form').waitFor();
    await color('.admin-login-card','backgroundColor',palette.white);
    await color('.admin-primary','backgroundColor',palette.primary);
    await checkContrast('.admin-primary');
    await capture('login',width);
  }
  await page.setViewportSize({width:1280,height:900});
  await page.locator('[name="username"]').fill(process.env.SU_QUAN_ADMIN_USER || 'admin');
  await page.locator('[name="password"]').fill(process.env.SU_QUAN_ADMIN_PASSWORD || readFileSync('.data/admin-password.txt','utf8').trim());
  await page.getByRole('button',{name:'Đăng nhập ↗'}).click();
  await page.locator('.admin-form').waitFor();
  await color('.admin-header','backgroundColor',palette.white);
  await color('.admin-sidebar','backgroundColor',palette.white);
  await color('.admin-form > section','backgroundColor',palette.white);
  await color('#new-content','backgroundColor',palette.primary);
  await checkContrast('.admin-list-row strong');
  await capture('admin',1280);
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Admin mobile horizontal overflow');
  await capture('admin',390);
  await page.locator('#logout').click();
  assert.deepEqual(errors,[]);
  console.log('LIGHT THEME PASS · 10 public views, Admin, 1280/390 px, contrast and overflow checks');
} finally {
  await browser.close();
}
