import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { readingDocument, normalizeRelated } from '../src/history/article-document.js';
import { coreEventIds } from '../src/history/data/core-events.js';
import { byEvent, periods } from '../src/history/catalog.js';

const base = process.argv[2] || 'http://127.0.0.1:8787';
const writeTest = process.argv.includes('--write-test');
if (writeTest && !['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Write tests require a disposable local D1 instance.');
const directory = resolve(process.env.SU_QUAN_DATA_DIR || '.data');
const password = process.env.SU_QUAN_ADMIN_PASSWORD || readFileSync(resolve(directory, 'admin-password.txt'), 'utf8').trim();
const db = new DatabaseSync(resolve(directory, 'history.sqlite'), { readOnly: true });
let cookie = '';
const request = async (path, method = 'GET', body, withAuth = false, expected = 200) => {
  const response = await fetch(base + path, { method, headers: { ...(withAuth && cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  assert.equal(response.status, expected, `${method} ${path} (${response.status}): ${response.status === expected ? '' : await response.text()}`);
  return response;
};
const api = async (...args) => (await request(...args)).json();
try {
  for (const path of ['/', '/admin/', '/su-kien', '/quanh-ta/', '/ho-so/su-kien/bach-dang-938']) {
    const response = await request(path);
    assert.match(response.headers.get('content-type'), /text\/html/);
    const html = await response.text();
    const script = html.match(/<script[^>]+src="([^"]+)"/)[1];
    await request(script);
  }
  await request('/api/admin/entities', 'GET', undefined, false, 401);
  const session = await request('/api/admin/login', 'POST', { username: process.env.SU_QUAN_ADMIN_USER || 'admin', password });
  const cookieHeader = session.headers.get('set-cookie');
  assert.match(cookieHeader, /HttpOnly; SameSite=Strict/);
  if (base.startsWith('https:')) assert.match(cookieHeader, /; Secure/);
  cookie = cookieHeader.split(';')[0];
  const admin = await api('/api/admin/entities', 'GET', undefined, true);
  const existing = db.prepare('SELECT * FROM entities ORDER BY id').all();
  assert.deepEqual(admin.slice(0, existing.length).map(({ id, slug }) => [id, slug]), existing.map(({ id, slug }) => [id, slug]));
  const core = await api('/api/events/core');
  assert.deepEqual(core.map(row => row.slug), coreEventIds);
  const periodOverview = await api('/api/periods');
  assert.deepEqual(periodOverview.map(row => row.slug), periods.map(period => period.id));
  assert.equal(periodOverview.flatMap(period => period.events).length, coreEventIds.length);
  for (const period of periodOverview) {
    const expected = core.filter(event => byEvent[event.slug].period === period.slug);
    assert.deepEqual(period.events.map(event => event.id), expected.map(event => event.id));
    const publicPeriod = await api(`/api/content/thoi-ky/${period.slug}`);
    const adminPeriod = await api(`/api/admin/entities/${period.id}`, 'GET', undefined, true);
    assert.deepEqual(publicPeriod.periodEvents.filter(event => event.core).map(event => event.id), expected.map(event => event.id));
    assert.deepEqual(adminPeriod.periodEvents.filter(event => event.core).map(event => event.id), expected.map(event => event.id));
  }
  for (const row of core) {
    const original = existing.find(item => item.id === row.id);
    const publicDoc = await api(`/api/content/su-kien/${row.slug}`);
    const adminDoc = await api(`/api/admin/entities/${row.id}`, 'GET', undefined, true);
    assert.equal(publicDoc.id, adminDoc.id);
    assert.deepEqual(publicDoc.document, readingDocument(JSON.parse(original.published)));
    assert.deepEqual(adminDoc.document, normalizeRelated(JSON.parse(original.draft)));
  }
  const library = await api('/api/admin/media', 'GET', undefined, true);
  for (const row of db.prepare('SELECT id,bytes,asset_url FROM media WHERE length(bytes)>0').all()) {
    const item = library.find(item => item.id === row.id);
    const response = await request(item.url, 'GET', undefined, true);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), Buffer.from(row.bytes));
  }
  console.log(`CLOUDFLARE PASS · ${core.length} core profiles, ${admin.length} CMS entries, ${library.length} media records and public routes`);

  if (writeTest) {
    const title = `D1 test ${crypto.randomUUID()}`;
    const created = await api('/api/admin/entities', 'POST', { title, kind: 'stories' }, true, 201);
    const path = `/api/admin/entities/${created.id}`, publicPath = `/api/content/bai-viet/${created.slug}`;
    const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1rMAAAAASUVORK5CYII=', 'base64');
    const media = await api('/api/admin/media', 'POST', { name: 'Local test image', author: 'Test', source: 'https://example.com', license: 'Test', data: bytes.toString('base64') }, true, 201);
    await request(media.url, 'GET', undefined, false, 404);
    assert.deepEqual(Buffer.from(await (await request(media.url, 'GET', undefined, true)).arrayBuffer()), bytes);
    const document = { title, headline: title, summary: 'Draft summary', cover: media.token, blocks: [{ type: 'paragraph', text: 'Draft body', citations: [1] }], sources: [{ label: 'Test', url: 'https://example.com' }] };
    const saved = await api(path, 'PUT', { action: 'draft', document, updated: created.updated, writer: 'local-test', sequence: 1 }, true);
    await request(publicPath, 'GET', undefined, false, 404);
    await request(path, 'PUT', { action: 'draft', document, updated: created.updated, writer: 'other-test', sequence: 1 }, true, 409);
    const published = await api(path, 'PUT', { action: 'publish', document, updated: saved.updated, writer: 'local-test', sequence: 2 }, true);
    assert.equal(published.published, true);
    assert.equal((await api(publicPath)).document.summary, document.summary);
    assert.deepEqual(Buffer.from(await (await request(media.url)).arrayBuffer()), bytes);
    const revisions = await api(`${path}/revisions`, 'GET', undefined, true);
    assert.equal(revisions.length, 2);
    console.log('D1 WRITE PASS · create, private media, autosave, stale-write protection, publish, public media, revisions');
  }
} finally {
  if (cookie) await request('/api/admin/logout', 'POST', undefined, true);
  db.close();
}
await request('/api/admin/entities', 'GET', undefined, true, 401);
