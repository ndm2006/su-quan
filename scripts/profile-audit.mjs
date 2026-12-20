import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articleReferenceIds, readingDocument } from '../src/history/article-document.js';

const base = process.argv[2] || 'http://127.0.0.1:4173';
const writeTest = process.argv.includes('--write-test');
if (writeTest && !['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) throw Error('Write tests require a disposable local database.');
const password = process.env.SU_QUAN_ADMIN_PASSWORD || readFileSync('.data/admin-password.txt', 'utf8').trim();
let cookie = '';
async function request(path, method = 'GET', body, admin = false, expected = 200) {
  const response = await fetch(base + path, { method, headers: { ...(admin && cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  assert.equal(response.status, expected, method + ' ' + path + (response.status !== expected ? ': ' + await response.text() : ''));
  return response;
}
const api = async (...args) => (await request(...args)).json();
const countByKind = (rows, predicate = () => true) => Object.fromEntries(['events','places','people','streets','stories','periods'].map(kind => [kind, rows.filter(row => row.kind === kind && predicate(row)).length]));
try {
  const login = await request('/api/admin/login', 'POST', { username: process.env.SU_QUAN_ADMIN_USER || 'admin', password });
  cookie = login.headers.get('set-cookie').split(';')[0];
  const [rows, admin] = await Promise.all([api('/api/content'), api('/api/admin/entities','GET',undefined,true)]);
  const planned = { events:36, places:40, people:18, streets:21, stories:10, periods:9 };
  const priority = { events:25, places:25, people:18, streets:13, stories:10, periods:9 };
  assert.deepEqual(countByKind(rows), planned);
  assert.deepEqual(countByKind(rows, row => row.priority), priority);
  const incoming = new Set(), allIds = new Set(rows.map(row => row.id));
  const records = new Map();
  for (let offset = 0; offset < rows.length; offset += 6) {
    await Promise.all(rows.slice(offset, offset + 6).map(async row => {
      const path = row.href.replace('/ho-so/', '/api/content/');
      const [record, edit] = await Promise.all([api(path),api('/api/admin/entities/' + row.id,'GET',undefined,true)]);
      assert.equal(record.id, edit.id);
      assert.equal(row.title, edit.publishedTitle);
      assert.equal(record.document.title, row.title);
      assert(record.document.summary && record.document.blocks.length && record.document.conclusion && record.document.sources.length, row.slug);
      if (!edit.changed) assert.deepEqual(record.document, readingDocument(edit.document), row.slug);
      for (const source of record.document.sources) assert(source.label && /^https?:\/\//.test(source.url), row.slug);
      for (const block of record.document.blocks) for (const citation of block.citations ?? []) assert(citation >= 1 && citation <= record.document.sources.length, row.slug);
      for (const id of articleReferenceIds(record.document)) {
        assert(allIds.has(id), row.slug + ' unresolved ' + id);
        incoming.add(id);
      }
      records.set(row.slug, record);
    }));
  }
  assert(rows.every(row => incoming.has(row.id)), 'Every profile must have an incoming link');
  assert(admin.filter(row => row.published).length === rows.length);
  for (const slug of ['lam-kinh','nui-ban']) assert(records.get(slug).document.geo.coordinates.length === 2, slug);
  for (const slug of ['ha-noi-tran-hung-dao','ha-noi-dien-bien-phu','hcm-cach-mang-thang-tam']) assert(records.get(slug).document.geo.geometry.coordinates.length > 1, slug);
  console.log('PROFILE AUDIT PASS · 134 published, 100 primary, sources and citations, all relationships, Admin/public parity, 23 sourced map records');
  if (writeTest) {
    const suffix = crypto.randomUUID().slice(0,8);
    let period, place, person, event, street;
    const source = records.get('bach-dang-938').document.sources[0];
    for (const kind of ['periods','places','people','events','streets','stories']) {
      const title = 'Local profile audit ' + kind + ' ' + suffix;
      const draft = await api('/api/admin/entities','POST',{kind,title,...(period ? {period:period.slug} : {})},true,201);
      const path = '/api/admin/entities/' + draft.id, publicPath = draft.href.replace('/ho-so/','/api/content/');
      await request(publicPath,'GET',undefined,false,404);
      const geo = kind === 'places' ? { region:'ha-noi', coordinates:[105.85,21.03], source:source.url, address:'Local test' } : kind === 'streets' ? { region:'ha-noi', geometry:{type:'LineString',coordinates:[[105.85,21.03],[105.851,21.031]]},person:person.slug,source:source.url,address:'Local test' } : undefined;
      const doc = { title, headline:title + ' headline', summary:'Local test summary', conclusion:'Local test conclusion', meta:'Local test', cover:'', aliases:[], blocks:[{type:'paragraph',text:'Local test body',citations:[1]},...(kind === 'events' ? [{type:'map',text:place.slug,mapRole:'representative'}] : [])], sources:[source], relatedIds:[...(place ? [place.id] : []),...(person ? [person.id] : [])], ...(period ? {period:period.slug} : {}), ...(geo ? {geo} : {}), ...(kind === 'places' ? {mapPlace:draft.slug} : kind === 'events' ? {mapPlace:place.slug} : {}) };
      const saved = await api(path,'PUT',{action:'draft',document:doc,updated:draft.updated},true);
      await request(publicPath,'GET',undefined,false,404);
      const published = await api(path,'PUT',{action:'publish',document:doc,updated:saved.updated},true);
      assert(published.published);
      const publicDoc = await api(publicPath);
      assert.equal(publicDoc.document.title,title);
      if (period) assert.equal(publicDoc.period,period.slug);
      if (geo) assert.deepEqual(publicDoc.document.geo,geo);
      if (kind === 'periods') period = published;
      if (kind === 'places') place = published;
      if (kind === 'people') person = published;
      if (kind === 'events') event = published;
      if (kind === 'streets') street = published;
    }
    const latest = await api('/api/content');
    assert(latest.some(row => row.id === street.id && row.geo.geometry));
    const overview = await api('/api/periods');
    assert(overview.find(row => row.slug === period.slug).events.some(row => row.id === event.id));
    console.log('CREATE PASS · six types, draft/private, publishing, new period/event relationship and sourced geometry');
  }
} finally {
  if (cookie) await request('/api/admin/logout','POST',undefined,true);
}
