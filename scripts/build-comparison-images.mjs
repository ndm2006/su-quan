import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { chromium } from 'playwright';
import { pairs, byPlace, comparisonPhoto } from '../src/history/catalog.js';
import { composePhotoComparison } from '../src/history/compose-image.js';

const folder = 'public/media/comparisons';
await mkdir(folder, { recursive: true });
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? await access(chromium.executablePath()).then(() => undefined).catch(async () => (await access(edge), edge));
const browser = await chromium.launch({ executablePath, headless: true });
try {
  const page = await browser.newPage();
  const dataUrl = async photo => {
    const mime = /\.webp$/i.test(photo.file) ? 'image/webp' : /\.png$/i.test(photo.file) ? 'image/png' : 'image/jpeg';
    const file = photo.file.startsWith('media/') ? `public/${photo.file}` : `public/quanh-ta-media/${photo.file}`;
    return `data:${mime};base64,${(await readFile(file)).toString('base64')}`;
  };
  for (const pair of pairs) {
    const place = byPlace[pair.place];
    const data = await page.evaluate(composePhotoComparison, { before: await dataUrl(place.archive), after: await dataUrl(comparisonPhoto(place)), beforeLabel: `Xưa · ${pair.then}`, afterLabel: `Nay · ${pair.now}` });
    const bytes = Buffer.from(data.split(',')[1], 'base64');
    await writeFile(`${folder}/${place.id}.jpg`, bytes);
    console.log(`${place.id}: ${Math.round(bytes.length / 1024)} KB · 1600×900`);
  }
} finally { await browser.close(); }
