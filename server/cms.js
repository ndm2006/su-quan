import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { places, people, events, streets, stories, periods, pairs, byPlace, byPerson, storySources, comparisonPhoto, positionRoles, eventsForPerson, eventsForPlace, placesForPerson } from '../src/history/catalog.js';
import { vanMieu } from './van-mieu.js';
import { coreEvents, coreEventIds } from '../src/history/data/core-events.js';
import { articleReferenceIds, normalizeRelated, readingDocument } from '../src/history/article-document.js';

const types = { places: 'dia-danh', people: 'nhan-vat', events: 'su-kien', streets: 'ten-duong', stories: 'bai-viet', periods: 'thoi-ky' };
const blockTypes = new Set(['heading', 'paragraph', 'quote', 'timeline', 'related', 'comparison', 'map', 'image']);
const slugify = value => value.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hrefFor = row => `/ho-so/${types[row.kind]}/${row.slug}`;
const parse = text => text ? JSON.parse(text) : null;
const now = () => new Date().toISOString();
const cleanText = (value, size = 20000) => typeof value === 'string' ? value.trim().slice(0, size) : '';
const digest = value => createHash('sha256').update(value).digest();
const photoPath = photo => '/' + (photo.file.startsWith('media/') ? photo.file : `quanh-ta-media/${photo.file}`);
const mediaCredit = (item, label) => ({ label, name: item.name, source: item.source, author: item.author, license: item.license });
function jpegSize(bytes) {
  if (!bytes.subarray(0, 2).equals(Buffer.from([255,216]))) return null;
  let offset = 2;
  while (offset + 9 < bytes.length && bytes[offset] === 255) {
    const marker = bytes[offset + 1], size = bytes.readUInt16BE(offset + 2);
    if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)) return [bytes.readUInt16BE(offset + 7), bytes.readUInt16BE(offset + 5)];
    if (size < 2) break;
    offset += 2 + size;
  }
  return null;
}

function originalContent(kind, row) {
  const title = row.place ?? row.name ?? row.title;
  const summary = row.summary ?? row.intro ?? row.context ?? row.description ?? (kind === 'streets' ? `Tìm hiểu ${row.name} và nhân vật được đặt tên cho tuyến đường.` : '');
  const blocks = [];
  const paragraph = text => { if (text) blocks.push({ type: 'paragraph', text }); };
  if (kind === 'places') { paragraph(row.context); paragraph(row.today); if (row.id === 'van-mieu') blocks.push({ type: 'comparison', text: row.id }); blocks.push({ type: 'map', text: row.id }); }
  if (kind === 'people') { for (const [heading, body] of row.stages) { blocks.push({ type: 'heading', text: heading }); paragraph(body); } paragraph(row.legacy); }
  if (kind === 'events') { paragraph(row.significance); for (const [id] of row.locations) blocks.push({ type: 'map', text: id }); }
  if (kind === 'streets') { paragraph(`Tuyến đường gắn với tên [[people:${row.person}|${byPerson[row.person].name}]].`); }
  if (kind === 'stories') { for (const [heading, body] of row.sections) { blocks.push({ type: 'heading', text: heading }); paragraph(body); } paragraph(row.today); }
  if (kind === 'periods') paragraph(row.description);
  const sources = kind === 'stories' ? storySources(row) : row.sources ?? [];
  return { title, headline: row.question ?? title, summary, meta: row.city ?? row.years ?? row.date ?? row.topic ?? row.area ?? '', aliases: row.aliases ?? [], cover: kind === 'places' ? row.id : row.cover ?? '', blocks, sources };
}

export function cmsMiddleware() {
  const directory = resolve(process.env.SU_QUAN_DATA_DIR || '.data');
  mkdirSync(directory, { recursive: true });
  let password = process.env.SU_QUAN_ADMIN_PASSWORD;
  const passwordFile = resolve(directory, 'admin-password.txt');
  if (!password) {
    try { password = readFileSync(passwordFile, 'utf8').trim(); }
    catch (error) { if (error.code !== 'ENOENT') throw error; password = randomBytes(15).toString('base64url'); writeFileSync(passwordFile, password, { flag: 'wx', mode: 0o600 }); }
  }
  const username = process.env.SU_QUAN_ADMIN_USER || 'admin';
  const passwordHash = digest(password);
  const db = new DatabaseSync(resolve(directory, 'history.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS entities (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, slug TEXT NOT NULL, legacy_key TEXT UNIQUE, draft TEXT NOT NULL, published TEXT, customized INTEGER NOT NULL DEFAULT 0, updated TEXT NOT NULL, UNIQUE(kind, slug));
    CREATE TABLE IF NOT EXISTS revisions (id INTEGER PRIMARY KEY AUTOINCREMENT, entity_id INTEGER NOT NULL REFERENCES entities(id), document TEXT NOT NULL, action TEXT NOT NULL, created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS media (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, source TEXT NOT NULL, author TEXT NOT NULL, license TEXT NOT NULL, mime TEXT NOT NULL, bytes BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY);`);
  const entityColumns = db.prepare('PRAGMA table_info(entities)').all();
  if (!entityColumns.some(column => column.name === 'draft_writer')) db.exec("ALTER TABLE entities ADD COLUMN draft_writer TEXT NOT NULL DEFAULT ''; ALTER TABLE entities ADD COLUMN draft_sequence INTEGER NOT NULL DEFAULT 0;");
  const mediaColumns = db.prepare('PRAGMA table_info(media)').all();
  if (!mediaColumns.some(column => column.name === 'asset_key')) db.exec("ALTER TABLE media ADD COLUMN asset_key TEXT; ALTER TABLE media ADD COLUMN asset_url TEXT; ALTER TABLE media ADD COLUMN comparison_json TEXT; CREATE UNIQUE INDEX IF NOT EXISTS media_asset_key ON media(asset_key);");
  const seedMedia = db.prepare('INSERT OR IGNORE INTO media(name,source,author,license,mime,bytes,asset_key,asset_url,comparison_json) VALUES(?,?,?,?,?,?,?,?,?)');
  const assetByKey = db.prepare('SELECT * FROM media WHERE asset_key=?');
  function registerPhoto(photo, name) {
    if (!photo?.file) return null;
    const url = photoPath(photo), key = `photo:${url}`;
    if (!assetByKey.get(key)) seedMedia.run(photo.caption ?? photo.description ?? name, photo.source ?? '', photo.author ?? '', photo.license ?? '', /\.webp$/i.test(url) ? 'image/webp' : /\.png$/i.test(url) ? 'image/png' : 'image/jpeg', Buffer.alloc(0), key, url, null);
    return assetByKey.get(key);
  }
  for (const place of places) { registerPhoto(place.photo, place.place); registerPhoto(place.archive, `${place.place} xưa`); }
  for (const person of people) registerPhoto(person.photo, person.name);
  for (const pair of pairs) {
    const place = byPlace[pair.place], before = registerPhoto(place.archive, `${place.place} xưa`), after = registerPhoto(comparisonPhoto(place), `${place.place} nay`);
    const key = `comparison:${place.id}`;
    if (before && after && !assetByKey.get(key)) seedMedia.run(`${place.place} xưa và nay`, before.source, `${before.author} / ${after.author}`, `${before.license} / ${after.license}`, 'image/jpeg', Buffer.alloc(0), key, `/media/comparisons/${place.id}.jpg`, JSON.stringify({ beforeId: Number(before.id), afterId: Number(after.id), credits: [mediaCredit(before, `Xưa · ${pair.then}`), mediaCredit(after, `Nay · ${pair.now}`)], width: 1600, height: 900 }));
  }
  const entityById = db.prepare('SELECT * FROM entities WHERE id=?');
  const entityByKey = db.prepare('SELECT * FROM entities WHERE legacy_key=?');
  const allRows = db.prepare('SELECT * FROM entities ORDER BY id');
  const insert = db.prepare('INSERT OR IGNORE INTO entities(kind,slug,legacy_key,draft,published,updated) VALUES (?,?,?,?,?,?)');
  const resolveSeedLinks = value => JSON.parse(JSON.stringify(value).replace(/\[\[(\w+:[a-z0-9-]+)\|/g, (match, key) => {
    const target = entityByKey.get(key); return target ? `[[${target.id}|` : match;
  }));
  db.exec('BEGIN');
  try {
    const groups = { places, people, events, streets, stories, periods };
    for (const [kind, rows] of Object.entries(groups)) for (const row of rows) {
      if (entityByKey.get(`${kind}:${row.id}`)) continue;
      const document = JSON.stringify(originalContent(kind, row));
      insert.run(kind, row.id, `${kind}:${row.id}`, document, document, now());
    }
    if (!db.prepare("SELECT key FROM metadata WHERE key='seed-v1'").get()) {
      for (const row of allRows.all()) {
        const document = JSON.stringify(resolveSeedLinks(parse(row.draft)));
        db.prepare('UPDATE entities SET draft=?,published=? WHERE id=?').run(document, document, row.id);
      }
      const sample = JSON.stringify(resolveSeedLinks(vanMieu));
      db.prepare('UPDATE entities SET draft=?,published=?,customized=1,updated=? WHERE legacy_key=?').run(sample, sample, now(), 'places:van-mieu');
      db.prepare("INSERT INTO metadata VALUES('seed-v1')").run();
    }
    if (!db.prepare("SELECT key FROM metadata WHERE key='seed-v2'").get()) {
      const revisions = db.prepare('SELECT 1 FROM revisions WHERE entity_id=? LIMIT 1');
      const update = db.prepare('UPDATE entities SET draft=?,published=? WHERE id=?');
      for (const [kind, rows] of Object.entries(groups)) for (const item of rows) {
        const row = entityByKey.get(`${kind}:${item.id}`);
        if (revisions.get(row.id)) continue;
        const document = JSON.stringify(resolveSeedLinks(row.legacy_key === 'places:van-mieu' ? vanMieu : originalContent(kind, item)));
        update.run(document, document, row.id);
      }
      db.prepare("INSERT INTO metadata VALUES('seed-v2')").run();
    }
    if (!db.prepare("SELECT key FROM metadata WHERE key='seed-v3'").get()) {
      const row = entityByKey.get('places:van-mieu');
      if (!db.prepare('SELECT 1 FROM revisions WHERE entity_id=? LIMIT 1').get(row.id)) {
        const document = JSON.stringify(resolveSeedLinks(vanMieu));
        db.prepare('UPDATE entities SET draft=?,published=? WHERE id=?').run(document, document, row.id);
      }
      db.prepare("INSERT INTO metadata VALUES('seed-v3')").run();
    }
    if (!db.prepare("SELECT key FROM metadata WHERE key='media-library-v1'").get()) {
      const update = db.prepare('UPDATE entities SET draft=?,published=? WHERE id=?');
      const completeOldCredit = db.prepare("UPDATE media SET name=?,source=?,author=?,license=? WHERE id=? AND (source='' OR author='' OR license='')");
      const revisions = db.prepare('SELECT 1 FROM revisions WHERE entity_id=? LIMIT 1');
      const convert = (value, row) => {
        if (!value) return null;
        const document = parse(value);
        for (const [token, credit] of Object.entries(document.mediaCredits ?? {})) {
          if (/^media:\d+$/.test(token) && credit.name && credit.author && credit.license && /^https?:\/\//i.test(credit.source)) completeOldCredit.run(credit.name, credit.source, credit.author, credit.license, Number(token.slice(6)));
        }
        const cover = byPlace[document.cover]?.photo;
        if (cover) { const asset = assetByKey.get(`photo:${photoPath(cover)}`); if (asset) document.cover = `media:${asset.id}`; }
        if (!document.cover && row.kind === 'people' && !row.customized && !revisions.get(row.id)) { const photo = byPerson[row.slug]?.photo; if (photo) { const asset = assetByKey.get(`photo:${photoPath(photo)}`); if (asset) document.cover = `media:${asset.id}`; } }
        for (const block of document.blocks) {
          const place = byPlace[block.text];
          const key = block.type === 'comparison' && place ? `comparison:${place.id}` : block.type === 'image' && place?.photo ? `photo:${photoPath(place.photo)}` : '';
          if (key) { const asset = assetByKey.get(key); if (asset) block.text = `media:${asset.id}`; }
        }
        if (row.legacy_key === 'places:van-mieu' && !document.conclusion && !revisions.get(row.id)) {
          const start = document.blocks.findIndex(block => block.type === 'heading' && block.text === 'Nơi lịch sử gặp gỡ hiện tại');
          if (start >= 0) {
            let end = start + 1;
            while (document.blocks[end]?.type === 'paragraph' && !document.blocks[end].citations?.length) end++;
            if (end > start + 1) { document.conclusion = document.blocks.slice(start + 1, end).map(block => block.text).join('\n\n'); document.blocks.splice(start, end - start); }
          }
        }
        return JSON.stringify(document);
      };
      for (const row of allRows.all()) update.run(convert(row.draft, row), convert(row.published, row), row.id);
      db.prepare("INSERT INTO metadata VALUES('media-library-v1')").run();
    }
    if (!db.prepare("SELECT key FROM metadata WHERE key='article-layout-v1'").get()) {
      const update = db.prepare('UPDATE entities SET draft=?,published=? WHERE id=?');
      const conclusionFor = (value, row) => {
        if (!value) return null;
        const document = parse(value);
        if (document.conclusion) return value;
        if (row.legacy_key === 'places:van-mieu') {
          const start = document.blocks.findIndex(block => block.type === 'heading' && block.text === 'Nơi lịch sử gặp gỡ hiện tại');
          if (start >= 0) {
            let end = start + 1;
            while (document.blocks[end]?.type === 'paragraph' && !document.blocks[end].citations?.length) end++;
            if (end > start + 1) { document.conclusion = document.blocks.slice(start + 1, end).map(block => block.text).join('\n\n'); document.blocks.splice(start, end - start); }
          }
        } else if (!row.customized && row.legacy_key) {
          const original = row.kind === 'places' ? byPlace[row.slug]?.today : row.kind === 'people' ? byPerson[row.slug]?.legacy : row.kind === 'stories' ? stories.find(story => story.id === row.slug)?.today : '';
          const index = document.blocks.findIndex(block => block.type === 'paragraph' && block.text === original && !block.citations?.length);
          if (original && index >= 0) { document.conclusion = original; document.blocks.splice(index, 1); }
        }
        return JSON.stringify(document);
      };
      for (const row of allRows.all()) update.run(conclusionFor(row.draft, row), conclusionFor(row.published, row), row.id);
      db.prepare("INSERT INTO metadata VALUES('article-layout-v1')").run();
    }
    if (!db.prepare("SELECT key FROM metadata WHERE key='article-relations-v1'").get()) {
      const update = db.prepare('UPDATE entities SET draft=?,published=? WHERE id=?');
      const revisions = db.prepare('SELECT 1 FROM revisions WHERE entity_id=? LIMIT 1');
      const entityId = (kind, key) => entityByKey.get(`${kind}:${key}`)?.id;
      for (const row of allRows.all()) {
        if (row.customized || !row.legacy_key || revisions.get(row.id) || row.draft !== row.published) continue;
        const doc = normalizeRelated(parse(row.draft));
        const item = groups[row.kind].find(candidate => candidate.id === row.slug);
        if (!item) continue;
        const add = (kind, keys) => doc.relatedIds.push(...keys.map(key => entityId(kind, key)).filter(Boolean));
        if (row.kind === 'places') add('events', eventsForPlace(item.id).map(location => location.event));
        if (row.kind === 'people') {
          add('people', item.related); add('events', eventsForPerson(item.id).map(event => event.id)); add('places', placesForPerson(item.id)); add('periods', [item.period]);
        }
        if (row.kind === 'events') {
          add('people', item.people); add('periods', [item.period]); add('places', item.locations.map(([id]) => id));
          for (const block of doc.blocks.filter(block => block.type === 'map')) block.mapRole = item.locations.find(([id]) => id === block.text)?.[1] ?? '';
        }
        if (row.kind === 'stories') { add('people', item.people); add('places', item.places); add('events', item.events); }
        if (row.kind === 'periods') {
          const milestones = events.filter(event => event.period === item.id);
          add('people', people.filter(person => person.period === item.id).map(person => person.id)); add('events', milestones.map(event => event.id)); add('places', milestones.flatMap(event => event.locations.map(([id]) => id)));
          if (milestones.length) doc.blocks.push({ type: 'heading', text: 'Các dấu mốc' }, { type: 'timeline', text: milestones.map(event => `${event.date} | [[${entityId('events', event.id)}|${event.name}]]`).join('\n') });
        }
        doc.relatedIds = [...new Set(doc.relatedIds)].filter(id => id !== Number(row.id));
        const content = JSON.stringify(doc); update.run(content, content, row.id);
      }
      db.prepare("INSERT INTO metadata VALUES('article-relations-v1')").run();
    }
    if (!db.prepare("SELECT key FROM metadata WHERE key='core-events-v3'").get()) {
      const hasRevision = db.prepare('SELECT 1 FROM revisions WHERE entity_id=? LIMIT 1');
      const update = db.prepare('UPDATE entities SET draft=?,published=?,updated=? WHERE id=?');
      for (const event of coreEvents) {
        const row = entityByKey.get(`events:${event.id}`);
        if (!row || row.customized || hasRevision.get(row.id) || row.draft !== row.published || !row.published) continue;
        const mapPlace = event.locations[0]?.[0] ?? '';
        const coverPhoto = byPlace[mapPlace]?.photo;
        const coverAsset = coverPhoto && assetByKey.get(`photo:${photoPath(coverPhoto)}`);
        const blocks = event.sections.flatMap(([heading, body, citations]) => [
          { type: 'heading', text: heading, citations: [] },
          ...body.split('\n\n').map(text => ({ type: 'paragraph', text, citations })),
        ]);
        blocks.push({ type: 'heading', text: 'Các mốc chính', citations: [] },
          { type: 'timeline', text: event.timeline, citations: event.sources.map((_, index) => index + 1) });
        blocks.push(...event.locations.map(([text, mapRole]) => ({ type: 'map', text, mapRole, citations: [] })));
        const keys = [...event.related, ...event.people.map(id => `people:${id}`),
          ...event.locations.map(([id]) => `places:${id}`), `periods:${event.period}`];
        const relatedIds = [...new Set(keys.map(key => entityByKey.get(key)).filter(target => target?.published).map(target => Number(target.id)))].filter(id => id !== Number(row.id));
        const doc = resolveSeedLinks({ title: event.title, headline: event.headline, summary: event.summary,
          conclusion: event.conclusion, meta: event.date, aliases: event.aliases,
          cover: coverAsset?.source && coverAsset?.author && coverAsset?.license ? `media:${coverAsset.id}` : '',
          mapPlace, blocks, sources: event.sources, relatedIds, relatedNotes: '', mediaCredits: {} });
        if (/\[\[\w+:[a-z0-9-]+\|/.test(JSON.stringify(doc))) throw new Error(`Unresolved event link: ${event.id}`);
        const content = JSON.stringify(doc);
        update.run(content, content, now(), row.id);
      }
      // Keep the earlier Hàng Ngang record and URL, and connect it to the expanded profile.
      const previous = entityByKey.get('events:soan-tuyen-ngon');
      const combined = entityByKey.get('events:cong-bo-tuyen-ngon');
      if (previous && combined?.published && !previous.customized && !hasRevision.get(previous.id) && previous.draft === previous.published) {
        const doc = normalizeRelated(parse(previous.draft));
        doc.relatedIds = [...new Set([...doc.relatedIds, Number(combined.id)])];
        const content = JSON.stringify(doc);
        update.run(content, content, now(), previous.id);
      }
      db.prepare("INSERT INTO metadata VALUES('core-events-v3')").run();
    }
    db.exec('COMMIT');
  } catch (error) { db.exec('ROLLBACK'); throw error; }

  const sessions = new Map();
  const attempts = new Map();
  const sessionKey = req => req.headers.cookie?.match(/(?:^|;\s*)sq_admin=([A-Za-z0-9_-]+)/)?.[1];
  const authenticated = req => (sessions.get(sessionKey(req)) ?? 0) > Date.now();
  const cookie = (req, token, age) => `sq_admin=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;
  const send = (res, status, data) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.end(JSON.stringify(data)); };
  const fail = (message, status = 400) => Object.assign(new Error(message), { status });
  const readBody = async (req, limit = 500000) => {
    let body = '';
    for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body) > limit) throw fail('Nội dung vượt quá giới hạn.', 413); }
    try { return JSON.parse(body || '{}'); } catch { throw fail('Dữ liệu không hợp lệ.'); }
  };
  const getRow = id => { const row = entityById.get(Number(id)); if (!row) throw fail('Không tìm thấy nội dung.', 404); return row; };
  const mediaRows = db.prepare('SELECT id,name,source,author,license,mime,asset_key,asset_url,comparison_json FROM media ORDER BY id DESC');
  const mediaById = db.prepare('SELECT id,name,source,author,license,mime,asset_key,asset_url,comparison_json FROM media WHERE id=?');
  const libraryItem = row => ({ id: Number(row.id), name: row.name, source: row.source, author: row.author, license: row.license, mime: row.mime, token: `media:${row.id}`, url: row.asset_url || `/api/media/${row.id}`, assetKey: row.asset_key, comparison: parse(row.comparison_json) });
  const customMedia = value => /^media:\d+$/.test(value) ? mediaById.get(Number(value.slice(6))) : null;
  const mediaTokens = doc => [doc.cover, ...doc.blocks.filter(block => ['image','comparison'].includes(block.type)).map(block => block.text)].filter(value => /^media:\d+$/.test(value));
  const hasCredit = item => Boolean(item?.name && item.author && item.license && /^https?:\/\//i.test(item.source));
  const creditedMedia = (doc, item) => ({ ...libraryItem(item), ...(!hasCredit(item) && !item.comparison_json ? (doc.mediaCredits?.[`media:${item.id}`] ?? {}) : {}) });
  const summary = (row, admin = false) => {
    const doc = parse(admin ? row.draft : row.published);
    const cover = customMedia(doc.cover);
    return { id: Number(row.id), kind: row.kind, slug: row.slug, href: hrefFor(row), title: doc.title, headline: doc.headline, summary: doc.summary, cover: doc.cover, ...(cover ? { coverMedia: creditedMedia(doc, cover) } : {}), meta: doc.meta, aliases: doc.aliases ?? [], updated: row.updated, customized: !!row.customized, core: row.kind === 'events' && coreEventIds.includes(row.slug), ...(admin ? { published: !!row.published, publishedTitle: parse(row.published)?.title ?? '', changed: row.draft !== row.published, draftWriter: row.draft_writer, draftSequence: row.draft_sequence } : {}) };
  };
  const references = articleReferenceIds;
  const backlinksFor = row => allRows.all().filter(target => target.published && target.id !== row.id && references(parse(target.published)).includes(Number(row.id))).map(target => summary(target));
  const publicDocument = (row, source = parse(row.published)) => {
    const doc = readingDocument(source);
    const links = {};
    for (const id of references(doc)) { const target = entityById.get(id); if (target?.published && id !== Number(row.id)) links[id] = summary(target); }
    const backlinks = backlinksFor(row);
    const media = Object.fromEntries(mediaTokens(doc).map(token => [token, customMedia(token)]).filter(([, item]) => item).map(([token, item]) => [token, creditedMedia(doc, item)]));
    return { ...summary({ ...row, published: JSON.stringify(doc) }), document: doc, links, backlinks, media };
  };
  function validate(data, publishing) {
    const textField = (value, size = 50000) => {
      if (typeof value !== 'string') return '';
      if (value.length > size) throw fail('Nội dung vượt quá giới hạn cho phép.');
      return publishing ? value.trim() : value;
    };
    if (!Array.isArray(data.blocks) || data.blocks.length > 500 || !Array.isArray(data.sources) || data.sources.length > 80) throw fail('Danh sách khối hoặc nguồn không hợp lệ.');
    if (data.relatedIds !== undefined && (!Array.isArray(data.relatedIds) || data.relatedIds.length > 150 || data.relatedIds.some(id => !Number.isSafeInteger(id) || id <= 0))) throw fail('Danh sách hồ sơ liên quan không hợp lệ.');
    data = normalizeRelated(data);
    const document = { title: textField(data.title, 180), headline: textField(data.headline, 250), summary: textField(data.summary, 3000), conclusion: textField(data.conclusion, 10000), meta: textField(data.meta, 240), cover: textField(data.cover, 100), aliases: Array.isArray(data.aliases) ? data.aliases.map(value => textField(value, 100)).filter(Boolean).slice(0, 30) : [], blocks: [], sources: [], mediaCredits: {}, relatedIds: [...new Set(data.relatedIds)], relatedNotes: textField(data.relatedNotes, 10000) };
    if (data.mapPlace !== undefined) {
      document.mapPlace = textField(data.mapPlace, 100);
      if (document.mapPlace && !byPlace[document.mapPlace]) throw fail('Địa danh bản đồ không hợp lệ.');
    }
    if (publishing && !document.title) throw fail('Hãy nhập tên nội dung.');
    if (document.cover && !places.some(place => place.id === document.cover) && !customMedia(document.cover)) throw fail('Ảnh bìa không hợp lệ.');
    if (!Array.isArray(data.blocks) || data.blocks.length > 500 || !Array.isArray(data.sources) || data.sources.length > 80) throw fail('Danh sách khối hoặc nguồn không hợp lệ.');
    const sourceIndexes = new Map();
    for (const source of data.sources) {
      const label = textField(source.label, 300), url = textField(source.url, 1500);
      const index = data.sources.indexOf(source) + 1;
      if (publishing && !label && !url) continue;
      if (publishing && (!label || !/^https?:\/\//i.test(url))) throw fail('Mỗi nguồn cần tên và URL http hoặc https.');
      document.sources.push({ label, url });
      sourceIndexes.set(index, document.sources.length);
    }
    for (const block of data.blocks) {
      const text = textField(block.text), type = block.type;
      if (!blockTypes.has(type)) throw fail('Loại khối không hợp lệ.');
      if (publishing && !text) continue;
      const citations = Array.isArray(block.citations) ? [...new Set(block.citations.map(Number))] : [];
      if (publishing && citations.some(n => !Number.isInteger(n) || n < 1 || !sourceIndexes.has(n))) throw fail('Số nguồn trong nội dung không hợp lệ.');
      if (text && ['map', 'comparison', 'image'].includes(type) && !places.some(place => place.id === text) && !(type === 'image' && customMedia(text)) && !(type === 'comparison' && customMedia(text)?.comparison_json)) throw fail('Chọn địa danh hoặc ảnh từ danh mục.');
      const mapRole = type === 'map' && Object.hasOwn(positionRoles, block.mapRole) ? block.mapRole : '';
      document.blocks.push({ type, text, citations: publishing ? citations.map(n => sourceIndexes.get(n)) : citations.filter(Number.isFinite), ...(mapRole ? { mapRole } : {}) });
    }
    for (const token of new Set(mediaTokens(document))) {
      const item = customMedia(token);
      if (item?.comparison_json) continue;
      const stored = hasCredit(item) ? item : data.mediaCredits?.[token] ?? item;
      const credits = { name: textField(stored?.name, 180), author: textField(stored?.author, 180), source: textField(stored?.source, 1500), license: textField(stored?.license, 180) };
      if (publishing && (!credits.name || !credits.author || !/^https?:\/\//i.test(credits.source) || !credits.license)) throw fail(`Hãy bổ sung tên, tác giả, đường dẫn nguồn và quyền sử dụng cho ảnh “${credits.name || item?.name || token}”.`);
      document.mediaCredits[token] = credits;
    }
    if (publishing && (!document.headline || !document.summary || !document.blocks.length || !document.sources.length)) throw fail('Xuất bản cần tiêu đề mở đầu, dẫn nhập, nội dung và ít nhất một nguồn.');
    if (publishing) {
      for (const id of references(document)) { const target = entityById.get(id); if (!target?.published) throw fail('Liên kết đối tượng chưa tồn tại hoặc chưa xuất bản.'); }
      const destinations = new Map();
      for (const text of [...document.blocks.map(block => block.text), document.conclusion]) for (const match of text.matchAll(/\[\[(\d+)\|([^\]]+)\]\]/g)) {
        const keyword = match[2].normalize('NFC').trim().toLocaleLowerCase('vi');
        if (destinations.has(keyword) && destinations.get(keyword) !== match[1]) throw fail(`Từ khóa “${match[2]}” đang dẫn đến nhiều hồ sơ. Hãy chọn một đích.`);
        destinations.set(keyword, match[1]);
      }
    }
    return document;
  }
  return async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/admin') { res.statusCode = 302; res.setHeader('Location', '/admin/'); res.end(); return; }
    if (!url.pathname.startsWith('/api/')) return next();
    const path = url.pathname, method = req.method;
    try {
      if (method === 'GET' && path === '/api/content') return send(res, 200, allRows.all().filter(row => row.published && (row.customized || (row.kind === 'events' && coreEventIds.includes(row.slug)))).map(row => summary(row)));
      if (method === 'GET' && path === '/api/events/core') return send(res, 200, coreEventIds.map(slug => entityByKey.get(`events:${slug}`)).filter(row => row?.published).map(row => summary(row)));
      const publicMatch = path.match(/^\/api\/content\/([^/]+)\/([a-z0-9-]+)$/);
      if (method === 'GET' && publicMatch) {
        const kind = Object.keys(types).find(key => types[key] === publicMatch[1]);
        const row = kind && db.prepare('SELECT * FROM entities WHERE kind=? AND slug=?').get(kind, publicMatch[2]);
        return row?.published ? send(res, 200, publicDocument(row)) : send(res, 404, { error: 'Không tìm thấy hồ sơ.' });
      }
      const mediaMatch = path.match(/^\/api\/media\/(\d+)$/);
      if (method === 'GET' && mediaMatch) {
        const id = Number(mediaMatch[1]);
        const isPublic = allRows.all().some(row => row.published && mediaTokens(parse(row.published)).includes(`media:${id}`));
        if (!isPublic && !authenticated(req)) throw fail('Không tìm thấy ảnh.', 404);
        const item = db.prepare('SELECT mime,bytes,asset_url FROM media WHERE id=?').get(id);
        if (!item) throw fail('Không tìm thấy ảnh.', 404);
        if (item.asset_url) { res.statusCode = 302; res.setHeader('Location', item.asset_url); res.end(); return; }
        res.setHeader('Content-Type', item.mime); res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', isPublic ? 'public, max-age=3600' : 'private, no-store'); res.end(item.bytes); return;
      }
      if (!path.startsWith('/api/admin/')) return send(res, 404, { error: 'Không tìm thấy API.' });
      if (method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) throw fail('Yêu cầu không hợp lệ.', 403);
      if (path === '/api/admin/session' && method === 'GET') return send(res, 200, { authenticated: authenticated(req), username: authenticated(req) ? username : null });
      if (path === '/api/admin/login' && method === 'POST') {
        const address = req.socket.remoteAddress; const attempt = attempts.get(address);
        if (attempt?.until > Date.now() && attempt.count >= 8) throw fail('Thử lại sau 5 phút.', 429);
        const data = await readBody(req);
        if (data.username !== username || typeof data.password !== 'string' || !timingSafeEqual(digest(data.password), passwordHash)) {
          attempts.set(address, { count: attempt?.until > Date.now() ? attempt.count + 1 : 1, until: Date.now() + 300000 }); throw fail('Tài khoản hoặc mật khẩu không đúng.', 401);
        }
        attempts.delete(address); const token = randomBytes(32).toString('base64url'); sessions.set(token, Date.now() + 28800000);
        res.setHeader('Set-Cookie', cookie(req, token, 28800)); return send(res, 200, { authenticated: true, username });
      }
      if (!authenticated(req)) throw fail('Vui lòng đăng nhập.', 401);
      if (path === '/api/admin/logout' && method === 'POST') { sessions.delete(sessionKey(req)); res.setHeader('Set-Cookie', cookie(req, '', 0)); return send(res, 200, { ok: true }); }
      if (path === '/api/admin/media' && method === 'GET') return send(res, 200, mediaRows.all().map(libraryItem));
      const updateMedia = path.match(/^\/api\/admin\/media\/(\d+)$/);
      if (updateMedia && method === 'PUT') {
        const item = mediaById.get(Number(updateMedia[1])), body = await readBody(req);
        if (!item || item.comparison_json || item.asset_key) throw fail('Không thể sửa tư liệu này.', 404);
        const name = cleanText(body.name, 180), source = cleanText(body.source, 1500), author = cleanText(body.author, 180), license = cleanText(body.license, 180);
        if (!name || !author || !license || !/^https?:\/\//i.test(source)) throw fail('Ảnh cần đủ tên, tác giả, nguồn và quyền sử dụng.');
        db.prepare('UPDATE media SET name=?,source=?,author=?,license=? WHERE id=?').run(name, source, author, license, item.id);
        return send(res, 200, libraryItem(mediaById.get(item.id)));
      }
      if (path === '/api/admin/media' && method === 'POST') {
        const body = await readBody(req, 7600000), name = cleanText(body.name, 180), source = cleanText(body.source, 1500), author = cleanText(body.author, 180), license = cleanText(body.license, 180);
        if (!name || typeof body.data !== 'string') throw fail('Hãy chọn ảnh hợp lệ.');
        const bytes = Buffer.from(body.data, 'base64');
        if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw fail('Ảnh tối đa 5 MB.');
        const mime = bytes.subarray(0, 3).equals(Buffer.from([255,216,255])) ? 'image/jpeg' : bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'image/png' : bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP' ? 'image/webp' : '';
        if (!mime) throw fail('Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.');
        let result;
        if (body.comparison) {
          const before = mediaById.get(Number(body.comparison.beforeId)), after = mediaById.get(Number(body.comparison.afterId));
          if (!before || !after || before.id === after.id || before.comparison_json || after.comparison_json) throw fail('Chọn hai ảnh nguồn khác nhau.');
          if ([before, after].some(item => !item.author || !item.license || !/^https?:\/\//i.test(item.source))) throw fail('Cả hai ảnh nguồn cần đầy đủ tác giả, nguồn và quyền sử dụng.');
          if (mime !== 'image/jpeg' || jpegSize(bytes)?.join('x') !== '1600x900') throw fail('Ảnh so sánh phải có kích thước 1600×900 (16:9).');
          const details = { beforeId: Number(before.id), afterId: Number(after.id), credits: [mediaCredit(before, cleanText(body.comparison.beforeLabel, 80) || 'Xưa'), mediaCredit(after, cleanText(body.comparison.afterLabel, 80) || 'Nay')], width: 1600, height: 900 };
          result = db.prepare('INSERT INTO media(name,source,author,license,mime,bytes,comparison_json) VALUES(?,?,?,?,?,?,?)').run(name, before.source, `${before.author} / ${after.author}`, `${before.license} / ${after.license}`, mime, bytes, JSON.stringify(details));
        } else {
          if (!author || !license || !/^https?:\/\//i.test(source)) throw fail('Ảnh cần có tên tác giả, nguồn (URL) và quyền sử dụng trước khi lưu vào kho.');
          result = db.prepare('INSERT INTO media(name,source,author,license,mime,bytes) VALUES(?,?,?,?,?,?)').run(name, source, author, license, mime, bytes);
        }
        return send(res, 201, libraryItem(mediaById.get(result.lastInsertRowid)));
      }
      if (path === '/api/admin/entities' && method === 'GET') return send(res, 200, allRows.all().map(row => summary(row, true)));
      if (path === '/api/admin/entities' && method === 'POST') {
        const data = await readBody(req), title = cleanText(data.title, 180), kind = data.kind;
        if (!types[kind] || !title) throw fail('Hãy chọn loại và tên nội dung.');
        const base = slugify(title); if (!base) throw fail('Tên cần có chữ hoặc số.');
        let slug = base; for (let suffix = 2; db.prepare('SELECT id FROM entities WHERE kind=? AND slug=?').get(kind, slug); suffix++) slug = `${base}-${suffix}`;
        const document = JSON.stringify({ title, headline: '', summary: '', meta: '', cover: '', aliases: [], blocks: [], sources: [] });
        const result = insert.run(kind, slug, null, document, null, now()); return send(res, 201, summary(getRow(result.lastInsertRowid), true));
      }
      const match = path.match(/^\/api\/admin\/entities\/(\d+)(?:\/(preview|revisions))?$/);
      if (match) {
        const row = getRow(match[1]);
        if (method === 'GET' && match[2] === 'preview') return send(res, 200, publicDocument(row, parse(row.draft)));
        if (method === 'POST' && match[2] === 'preview') return send(res, 200, publicDocument(row, validate((await readBody(req)).document ?? {}, false)));
        if (method === 'GET' && match[2] === 'revisions') return send(res, 200, db.prepare('SELECT id,action,created,document FROM revisions WHERE entity_id=? ORDER BY id DESC').all(row.id).map(revision => ({ ...revision, document: parse(revision.document) })));
        if (method === 'GET' && !match[2]) return send(res, 200, { ...summary(row, true), document: normalizeRelated(parse(row.draft)), backlinks: backlinksFor(row) });
        if (method === 'PUT' && !match[2]) {
          const data = await readBody(req), publishing = data.action === 'publish', document = validate(data.document ?? {}, publishing), serialized = JSON.stringify(document);
          const writer = typeof data.writer === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(data.writer) ? data.writer : '';
          const sequence = Number.isSafeInteger(data.sequence) && data.sequence > 0 ? data.sequence : 0;
          db.exec('BEGIN');
          try {
            const current = getRow(row.id);
            const sameWriter = Boolean(writer && sequence && current.draft_writer === writer);
            if (sameWriter && sequence <= current.draft_sequence) {
              db.exec('COMMIT'); return send(res, 200, { ...summary(current, true), document: parse(current.draft) });
            }
            if (!sameWriter && data.updated !== current.updated) throw fail('Nội dung đã được cập nhật ở nơi khác. Bản đang viết được giữ trên thiết bị.', 409);
            const updated = new Date(Math.max(Date.now(), Date.parse(current.updated) + 1)).toISOString();
            const lastRevision = db.prepare('SELECT created FROM revisions WHERE entity_id=? ORDER BY id DESC LIMIT 1').get(row.id);
            if (publishing || data.action === 'draft' || !lastRevision || Date.now() - Date.parse(lastRevision.created) > 60000) db.prepare('INSERT INTO revisions(entity_id,document,action,created) VALUES(?,?,?,?)').run(row.id, current.draft, publishing ? 'publish' : 'draft', updated);
            db.prepare('UPDATE entities SET draft=?,published=?,customized=?,updated=?,draft_writer=?,draft_sequence=? WHERE id=?').run(serialized, publishing ? serialized : current.published, publishing ? 1 : current.customized, updated, writer, sequence, row.id);
            db.exec('COMMIT');
          } catch (error) { db.exec('ROLLBACK'); throw error; }
          return send(res, 200, { ...summary(getRow(row.id), true), document });
        }
      }
      return send(res, 404, { error: 'Không tìm thấy API.' });
    } catch (error) { if (!error.status) console.error(error); return send(res, error.status ?? 500, { error: error.status ? error.message : 'Lỗi máy chủ.' }); }
  };
}
