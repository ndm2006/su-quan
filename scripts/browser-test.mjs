import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { access, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const port = Number(process.env.SU_QUAN_TEST_PORT || 4181);
const base = `http://127.0.0.1:${port}`;
const existing = process.env.SU_QUAN_TEST_URL;
const origin = existing || base;
const screenshot = process.env.SU_QUAN_SCREENSHOTS;
let server, browser;
const errors = [];
const expectedRoutes = ['/','/dong-thoi-gian','/ban-do','/bach-khoa','/trien-lam','/hoc-lieu','/nguon','/tim-kiem'];

async function available(path) {
  try { await access(path); return true; } catch { return false; }
}
async function start() {
  if (existing) return;
  server = spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort','--bypass-lock'],{stdio:'inherit',windowsHide:true});
  for(let count=0;count<120;count++) {
    if(server.exitCode!==null) throw new Error('Vite không khởi động được.');
    try { if((await fetch(base)).ok) return; } catch { /* Vite đang khởi động */ }
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw new Error('Vite không trả lời.');
}
function watch(page) {
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{ if(message.type()==='error') errors.push(message.text()+' '+(message.location().url||'')); });
  page.on('response',response=>{ if(response.status()>=400 && response.url().startsWith(origin)) errors.push(response.status()+' '+response.url()); });
}
async function capture(page,name) {
  if(!screenshot) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image=>{image.loading='eager';return image.decode().catch(()=>{});}));
  });
  await page.screenshot({path:`${screenshot}/${name}.png`,fullPage:true,animations:'disabled'});
}
async function has(locator,text) {
  await locator.waitFor();
  assert.match(await locator.innerText(),text);
}
async function go(page,path) {
  await page.goto(origin+path);
  await page.locator('main h1').waitFor();
}

try {
  await start();
  if(screenshot) await mkdir(screenshot,{recursive:true});
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const cachedWindows = process.env.LOCALAPPDATA + '/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-win64/chrome-headless-shell.exe';
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
    ((await available(chromium.executablePath())) ? undefined : (await available(edge)) ? edge : (await available(cachedWindows)) ? cachedWindows : undefined);
  browser = await chromium.launch({executablePath,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  watch(page);
  await go(page,'/');
  await has(page.locator('h1'),/thành Cổ Loa/);
  await capture(page,'01-trang-chu');
  await page.keyboard.press('/');
  const searchInput = page.getByRole('searchbox',{name:'Từ khóa tìm kiếm'});
  await searchInput.fill('thuc phan');
  await page.getByRole('dialog').getByRole('link',{name:/An Dương Vương/}).click();
  await has(page.locator('h1'),/An Dương Vương/);
  await page.getByRole('link',{name:/Âu Lạc định đô ở Cổ Loa/}).click();
  await has(page.locator('h1'),/Âu Lạc định đô/);
  await capture(page,'02-bai-viet');
  await page.getByRole('link',{name:'Xem trên dòng thời gian'}).click();
  await has(page.locator('.timeline-detail h2'),/Âu Lạc định đô/);
  await page.getByRole('checkbox',{name:'Đối chiếu với thế giới'}).uncheck();
  assert.equal(await page.getByRole('button',{name:/Nhà Tần/}).count(),0);
  await page.getByRole('checkbox',{name:'Đối chiếu với thế giới'}).check();
  await page.getByRole('button',{name:/Nhà Tần/}).click();
  await has(page.locator('.timeline-detail h2'),/Nhà Tần/);
  const ruler = await page.locator('.time-ruler').innerText();
  await page.getByRole('button',{name:'Thu hẹp khoảng'}).click();
  assert.notEqual(await page.locator('.time-ruler').innerText(),ruler);
  await page.getByRole('button',{name:'Mở rộng khoảng'}).click();
  await page.getByRole('button',{name:'Khoảng sau'}).click();
  await page.getByLabel('Thời kỳ',{exact:true}).selectOption('modern');
  await has(page.locator('.timeline-detail h2'),/Phát hiện trống/);
  await page.getByLabel('Thời kỳ',{exact:true}).selectOption('ancient');
  await capture(page,'03-dong-thoi-gian');
  await page.locator('.timeline-detail').getByRole('link',{name:'Xem bản đồ'}).click();
  await has(page.locator('#map-info h2'),/Âu Lạc định đô/);
  await page.locator('.leaflet-overlay-pane path').first().waitFor();
  await capture(page,'04-ban-do');
  await page.getByLabel('Tìm sự kiện hoặc địa danh').fill('ma tre');
  assert.equal(await page.locator('#map-results button').count(),2);
  await page.locator('#map-results').getByRole('button',{name:/Mả Tre/}).click();
  await has(page.locator('#map-info'),/Vị trí đại diện/i);
  await page.getByLabel('Loại',{exact:true}).selectOption('event');
  await page.getByLabel('Thời kỳ sự kiện').selectOption('ancient');
  await has(page.locator('#map-results'),/Không có điểm/);
  await page.getByLabel('Thời kỳ sự kiện').selectOption('modern');
  await page.locator('.leaflet-marker-pane .map-pin').click();
  await has(page.locator('#map-info h2'),/Phát hiện trống/);

  await go(page,'/trien-lam');
  await page.getByRole('button',{name:'Hiện vật',exact:true}).click();
  await page.getByLabel('Chất liệu').selectOption('Đồng');
  await page.getByRole('link',{name:/Trống đồng Cổ Loa/}).click();
  await page.locator('.model-stage canvas').waitFor({timeout:15000});
  await page.locator('.model-notes').getByRole('button',{name:/Thân trống/}).click();
  await has(page.locator('#hotspot-copy'),/Thân trống/);
  const pixels = async () => {
    const image = await page.locator('.model-stage canvas').screenshot({animations:'disabled'});
    return image.toString('base64');
  };
  const before = await pixels();
  await page.getByRole('button',{name:'Phóng to',exact:true}).click();
  assert.notEqual(await pixels(),before);
  const stage = page.locator('.model-stage');
  const area = await stage.boundingBox();
  await page.mouse.move(area.x+area.width*.7,area.y+area.height*.45);
  await page.mouse.down();
  await page.mouse.move(area.x+area.width*.84,area.y+area.height*.54,{steps:8});
  await page.mouse.up();
  assert.notEqual(await pixels(),before);
  await stage.press('ArrowRight');
  await page.getByRole('button',{name:'Đặt lại góc nhìn'}).click();
  await capture(page,'05-trong-dong-3d');
  await go(page,'/tu-lieu/den-thuong');
  await page.locator('.model-stage canvas').waitFor({timeout:15000});
  await page.locator('.model-notes').getByRole('button',{name:/Hệ mái/}).click();
  await has(page.locator('#hotspot-copy'),/Hệ mái/);
  await capture(page,'06-den-thuong-3d');
  await go(page,'/hoc-lieu');
  await page.getByRole('link',{name:/Đọc dấu tích Cổ Loa/}).click();
  await page.getByRole('button',{name:'B. Cổ Loa'}).click();
  await has(page.locator('.feedback'),/Chính xác/);
  await page.getByRole('button',{name:'Câu tiếp theo'}).click();
  await page.getByRole('button',{name:'A. Năm đúc trống'}).click();
  await has(page.locator('.feedback'),/Chưa chính xác/);
  await page.getByRole('button',{name:'Câu tiếp theo'}).click();
  await page.getByRole('button',{name:/Ghim cho biết khu vực/}).click();
  await page.getByRole('button',{name:'Xem kết quả'}).click();
  await has(page.locator('.quiz h2'),/2\/3 câu đúng/);
  await capture(page,'07-ket-qua-hoc-lieu');
  await page.getByRole('button',{name:'Làm lại'}).click();
  await has(page.locator('.quiz h2'),/định đô/);

  await go(page,'/tim-kiem?q=co+loa');
  await page.getByRole('button',{name:'Không gian 3D'}).click();
  await has(page.locator('.results-count'),/1 kết quả/);
  await go(page,'/tim-kiem?q=xyz123');
  await has(page.locator('.empty'),/Không tìm thấy/);
  await go(page,'/tu-lieu/muc-khong-ton-tai');
  await has(page.locator('h1'),/Tư liệu chưa tìm thấy/);

  for(const [width,height] of [[390,844],[768,1024]]) {
    const mobile = await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
    watch(mobile);
    for(const route of [...expectedRoutes,'/tu-lieu/den-thuong','/tu-lieu/dinh-do-co-loa']) {
      await go(mobile,route);
      const fits = await mobile.evaluate(()=> document.documentElement.scrollWidth <= innerWidth);
      assert(fits,`Tràn ngang tại ${width}px: ${route}`);
    }
    await go(mobile,'/');
    await mobile.getByRole('button',{name:'Mở điều hướng'}).click();
    await mobile.getByRole('navigation',{name:'Điều hướng chính'}).getByRole('link',{name:'Bản đồ'}).click();
    await has(mobile.locator('h1'),/Bản đồ lịch sử/);
    await mobile.locator('#map-info h2').waitFor();
    if(width===390) {
      await capture(mobile,'08-ban-do-dien-thoai');
      await go(mobile,'/');
      await capture(mobile,'09-trang-chu-dien-thoai');
    }
    await mobile.close();
  }
  assert.deepEqual(errors,[]);
  console.log('OK · tìm kiếm, bài viết, timeline, bản đồ, 2 trình xem 3D, bài kiểm tra, lỗi 404, 390/768/1440 px và console.');
} finally {
  await browser?.close();
  server?.kill();
}
