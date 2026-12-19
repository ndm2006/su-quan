import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { labels, search } from '../src/catalog.js';

const data = JSON.parse(await readFile(new URL('../public/lich-su.json',import.meta.url),'utf8'));
const {entities,sources,media,relations,quizzes,featured,eras} = data;
const byId = new Map(entities.map(item => [item.id,item]));
assert.equal(byId.size,entities.length,'ID tư liệu phải duy nhất');
const eraIds = new Set(eras.map(era => era.id));
assert.equal(eraIds.size,eras.length);
for (const item of entities) {
  assert.match(item.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert(labels[item.type] && item.title && item.date && item.summary);
  assert(item.sections?.length && item.sources?.length);
  assert(item.sections.every(section => section.length===2 && section.every(Boolean)));
  assert(item.sources.every(id => sources[id]?.url.startsWith('https://')));
  if (item.media) assert(media[item.media]);
  if (item.place) assert(byId.get(item.place)?.coords);
  if (item.coords) {
    assert(Number.isFinite(item.coords[0]) && Math.abs(item.coords[0]) <= 90);
    assert(Number.isFinite(item.coords[1]) && Math.abs(item.coords[1]) <= 180);
    assert(['verified','representative'].includes(item.precision) && item.mapName);
  }
  if (item.year !== undefined) assert(Number.isInteger(item.year) && item.year!==0 && eraIds.has(item.era) && ['vn','world'].includes(item.lane));
  if (item.model) assert(['temple','drum'].includes(item.model) && item.hotspots?.length===3);
}
for (const entry of Object.values(featured)) assert(byId.has(entry));
const edges = new Set();
for (const [from,to] of relations) {
  assert(byId.has(from) && byId.has(to) && from !== to);
  const key = [from,to].sort().join('/');
  assert(!edges.has(key));
  edges.add(key);
}
for (const [id,questions] of Object.entries(quizzes)) {
  assert.equal(byId.get(id)?.type,'lesson');
  assert(questions.length);
  for(const {prompt,options,correct,explain} of questions) {
    assert(prompt && explain && Array.isArray(options) && options.length>1 && Number.isInteger(correct) && options[correct]);
  }
}
for(const item of Object.values(media)) {
  assert(item.credit && item.alt && item.url.startsWith('https://'));
  await access(new URL('../public'+item.src,import.meta.url));
}
assert.deepEqual(search(entities,'Co Loa').map(item=>item.id),search(entities,'Cổ Loa').map(item=>item.id));
assert.equal(search(entities,'thuc phan','person')[0]?.id,'an-duong-vuong');
assert.equal(search(entities,'khong-the-co-tu-khoa-nay').length,0);
const basemap = JSON.parse(await readFile(new URL('../public/media/coloa.geojson',import.meta.url),'utf8'));
assert(basemap.features.length>50 && basemap.attribution.includes('OpenStreetMap'));
console.log(`OK · ${entities.length} tư liệu, ${edges.size} liên kết, ${Object.keys(sources).length} nguồn và ${basemap.features.length} đối tượng bản đồ.`);
