import { Buffer } from 'node:buffer';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { coreEventIds } from '../src/history/data/core-events.js';
import { normalizeRelated } from '../src/history/article-document.js';
import { cmsDomain, types, slugify, parse, cleanText, fail } from './cms-domain.js';

const digest = value => createHash('sha256').update(value).digest();
const tokenHash = value => digest(value).toString('hex');
const now = () => new Date().toISOString();
const mediaFields = 'id,name,source,author,license,mime,asset_key,asset_url,comparison_json';
const mediaCredit = (item, label) => ({ label, name: item.name, source: item.source, author: item.author, license: item.license });
const json = (status, data, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });

function jpegSize(bytes) {
  let offset = 2;
  while (offset + 9 < bytes.length && bytes[offset] === 255) {
    const marker = bytes[offset + 1], size = bytes.readUInt16BE(offset + 2);
    if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)) return [bytes.readUInt16BE(offset + 7), bytes.readUInt16BE(offset + 5)];
    if (size < 2) break;
    offset += 2 + size;
  }
  return null;
}

async function readBody(request, limit = 500000) {
  if (Number(request.headers.get('Content-Length')) > limit) throw fail('Nội dung vượt quá giới hạn.', 413);
  if (!request.body) return {};
  const reader = request.body.getReader(), decoder = new TextDecoder();
  let body = '', size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); throw fail('Nội dung vượt quá giới hạn.', 413); }
    body += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(body + decoder.decode() || '{}'); } catch { throw fail('Dữ liệu không hợp lệ.'); }
}

function sessionCookie(request, token, age) {
  return `sq_admin=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}

async function handleApi(request, env) {
  const { pathname: path, host } = new URL(request.url), { method } = request;
  const db = env.DB;
  const stmt = (sql, ...args) => db.prepare(sql).bind(...args);
  const first = (sql, ...args) => stmt(sql, ...args).first();
  const all = async (sql, ...args) => (await stmt(sql, ...args).all()).results;
  const run = (sql, ...args) => stmt(sql, ...args).run();
  const token = request.headers.get('Cookie')?.match(/(?:^|;\s*)sq_admin=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1];
  const hashedToken = token ? tokenHash(token) : null;
  const authenticated = async () => Boolean(hashedToken && await first('SELECT token FROM admin_sessions WHERE token=? AND expires>?', hashedToken, Date.now()));
  const admin = path.startsWith('/api/admin/');
  const username = env.SU_QUAN_ADMIN_USER || 'admin';
  if (admin) {
    const origin = request.headers.get('Origin');
    if (method !== 'GET' && origin && new URL(origin).host !== host) throw fail('Yêu cầu không hợp lệ.', 403);
    if (path === '/api/admin/session' && method === 'GET') {
      const loggedIn = await authenticated();
      return json(200, { authenticated: loggedIn, username: loggedIn ? username : null });
    }
    if (path === '/api/admin/login' && method === 'POST') {
      if (!env.SU_QUAN_ADMIN_PASSWORD) throw fail('Máy chủ chưa cấu hình tài khoản.', 503);
      const address = request.headers.get('CF-Connecting-IP') || 'local', time = Date.now();
      const attempt = await first('SELECT count,expires FROM login_attempts WHERE address=?', address);
      if (attempt?.expires > time && attempt.count >= 8) throw fail('Thử lại sau 5 phút.', 429);
      const data = await readBody(request);
      if (data.username !== username || typeof data.password !== 'string' || !timingSafeEqual(digest(data.password), digest(env.SU_QUAN_ADMIN_PASSWORD))) {
        await run(`INSERT INTO login_attempts(address,count,expires) VALUES(?,1,?) ON CONFLICT(address) DO UPDATE SET count=CASE WHEN expires>? THEN count+1 ELSE 1 END,expires=excluded.expires`, address, time + 300000, time);
        throw fail('Tài khoản hoặc mật khẩu không đúng.', 401);
      }
      const session = randomBytes(32).toString('base64url');
      await db.batch([stmt('DELETE FROM login_attempts WHERE address=? OR expires<=?', address, time), stmt('DELETE FROM admin_sessions WHERE expires<=?', time), stmt('INSERT INTO admin_sessions VALUES(?,?)', tokenHash(session), time + 28800000)]);
      return json(200, { authenticated: true, username }, { 'Set-Cookie': sessionCookie(request, session, 28800) });
    }
    if (!await authenticated()) throw fail('Vui lòng đăng nhập.', 401);
    if (path === '/api/admin/logout' && method === 'POST') {
      await run('DELETE FROM admin_sessions WHERE token=?', hashedToken);
      return json(200, { ok: true }, { 'Set-Cookie': sessionCookie(request, '', 0) });
    }
  }

  // Load related records and media metadata in batches. Public responses never load drafts.
  const publicMatch = path.match(/^\/api\/content\/([^/]+)\/([a-z0-9-]+)$/);
  const mediaMatch = path.match(/^\/api\/media\/(\d+)$/);
  if (!admin && !(method === 'GET' && (path === '/api/content' || path === '/api/events/core' || path === '/api/periods' || publicMatch || mediaMatch))) throw fail('Không tìm thấy API.', 404);
  if (mediaMatch && method === 'GET') {
    const id = Number(mediaMatch[1]), value = `media:${id}`;
    const item = await first('SELECT mime,bytes,asset_url FROM media WHERE id=?', id);
    if (!item) throw fail('Không tìm thấy ảnh.', 404);
    const isPublic = Boolean(await first(`SELECT id FROM entities WHERE published IS NOT NULL AND (json_extract(published,'$.cover')=? OR EXISTS (SELECT 1 FROM json_each(published,'$.blocks') WHERE json_extract(value,'$.type') IN ('image','comparison') AND json_extract(value,'$.text')=?)) LIMIT 1`, value, value));
    if (!isPublic && !await authenticated()) throw fail('Không tìm thấy ảnh.', 404);
    if (item.asset_url) return Response.redirect(new URL(item.asset_url, request.url), 302);
    const chunks = await all('SELECT bytes FROM media_chunks WHERE media_id=? ORDER BY segment', id);
    const bytes = chunks.length ? Buffer.concat(chunks.map(row => Buffer.from(row.bytes))) : Buffer.from(item.bytes);
    return new Response(bytes, { headers: { 'Content-Type': item.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': isPublic ? 'public, max-age=3600' : 'private, no-store' } });
  }

  const publishedFields = 'id,kind,slug,legacy_key,published,customized,updated';
  const [entitiesResult, mediaResult] = await db.batch([
    stmt(admin ? 'SELECT * FROM entities ORDER BY id' : `SELECT ${publishedFields} FROM entities WHERE published IS NOT NULL ORDER BY id`),
    stmt(`SELECT ${mediaFields} FROM media ORDER BY id DESC`),
  ]);
  const entities = entitiesResult.results, media = mediaResult.results;
  const entityById = new Map(entities.map(row => [row.id, row])), mediaById = new Map(media.map(row => [row.id, row]));
  const { libraryItem, summary, backlinksFor, publicDocument, periodEvents, periodOverview, validate } = cmsDomain({ entityById, allRows: { all: () => entities }, mediaById });
  const getRow = id => { const row = entityById.get(Number(id)); if (!row) throw fail('Không tìm thấy nội dung.', 404); return row; };
  if (path === '/api/content') return json(200, entities.map(row => summary(row)));
  if (path === '/api/events/core') return json(200, coreEventIds.map(slug => entities.find(row => row.legacy_key === `events:${slug}`)).filter(Boolean).map(row => summary(row)));
  if (path === '/api/periods') return json(200, periodOverview());
  if (publicMatch) {
    const kind = Object.keys(types).find(key => types[key] === publicMatch[1]);
    const row = entities.find(row => row.kind === kind && row.slug === publicMatch[2]);
    if (!row) throw fail('Không tìm thấy hồ sơ.', 404);
    return json(200, publicDocument(row));
  }
  if (path === '/api/admin/media' && method === 'GET') return json(200, media.map(libraryItem));
  const updateMedia = path.match(/^\/api\/admin\/media\/(\d+)$/);
  if (updateMedia && method === 'PUT') {
    const item = mediaById.get(Number(updateMedia[1])), body = await readBody(request);
    if (!item || item.comparison_json || item.asset_key) throw fail('Không thể sửa tư liệu này.', 404);
    const name = cleanText(body.name, 180), source = cleanText(body.source, 1500), author = cleanText(body.author, 180), license = cleanText(body.license, 180);
    if (!name || !author || !license || !/^https?:\/\//i.test(source)) throw fail('Ảnh cần đủ tên, tác giả, nguồn và quyền sử dụng.');
    await run('UPDATE media SET name=?,source=?,author=?,license=? WHERE id=?', name, source, author, license, item.id);
    return json(200, libraryItem({ ...item, name, source, author, license }));
  }
  if (path === '/api/admin/media' && method === 'POST') {
    const body = await readBody(request, 7600000), name = cleanText(body.name, 180);
    let source = cleanText(body.source, 1500), author = cleanText(body.author, 180), license = cleanText(body.license, 180), comparison = null;
    if (!name || typeof body.data !== 'string') throw fail('Hãy chọn ảnh hợp lệ.');
    const bytes = Buffer.from(body.data, 'base64');
    if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw fail('Ảnh tối đa 5 MB.');
    const mime = bytes.subarray(0, 3).equals(Buffer.from([255,216,255])) ? 'image/jpeg' : bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'image/png' : bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP' ? 'image/webp' : '';
    if (!mime) throw fail('Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.');
    if (body.comparison) {
      const before = mediaById.get(Number(body.comparison.beforeId)), after = mediaById.get(Number(body.comparison.afterId));
      if (!before || !after || before.id === after.id || before.comparison_json || after.comparison_json) throw fail('Chọn hai ảnh nguồn khác nhau.');
      if ([before, after].some(item => !item.author || !item.license || !/^https?:\/\//i.test(item.source))) throw fail('Cả hai ảnh nguồn cần đầy đủ tác giả, nguồn và quyền sử dụng.');
      if (mime !== 'image/jpeg' || jpegSize(bytes)?.join('x') !== '1600x900') throw fail('Ảnh so sánh phải có kích thước 1600×900 (16:9).');
      comparison = JSON.stringify({ beforeId: before.id, afterId: after.id, credits: [mediaCredit(before, cleanText(body.comparison.beforeLabel, 80) || 'Xưa'), mediaCredit(after, cleanText(body.comparison.afterLabel, 80) || 'Nay')], width: 1600, height: 900 });
      source = before.source; author = `${before.author} / ${after.author}`; license = `${before.license} / ${after.license}`;
    } else if (!author || !license || !/^https?:\/\//i.test(source)) throw fail('Ảnh cần có tên tác giả, nguồn (URL) và quyền sử dụng trước khi lưu vào kho.');
    const key = crypto.randomUUID(), statements = [stmt('INSERT INTO media(name,source,author,license,mime,bytes,comparison_json,upload_key) VALUES(?,?,?,?,?,X\'\',?,?)', name, source, author, license, mime, comparison, key)];
    // D1 limits one binary column to 2 MB. Keep uploads atomic and within row limits.
    const chunkSize = 512 * 1024;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) statements.push(stmt('INSERT INTO media_chunks SELECT id,?,? FROM media WHERE upload_key=?', offset / chunkSize, bytes.subarray(offset, offset + chunkSize), key));
    await db.batch(statements);
    return json(201, libraryItem(await first(`SELECT ${mediaFields} FROM media WHERE upload_key=?`, key)));
  }
  if (path === '/api/admin/entities' && method === 'GET') return json(200, entities.map(row => summary(row, true)));
  if (path === '/api/admin/entities' && method === 'POST') {
    const data = await readBody(request), title = cleanText(data.title, 180), kind = data.kind;
    if (!Object.hasOwn(types, kind) || !title) throw fail('Hãy chọn loại và tên nội dung.');
    const base = slugify(title); if (!base) throw fail('Tên cần có chữ hoặc số.');
    const draft = { title, headline: '', summary: '', meta: '', cover: '', aliases: [], blocks: [], sources: [], ...(kind !== 'periods' && data.period ? { period: data.period } : {}) };
    const document = JSON.stringify(validate(draft, false));
    let slug = base, suffix = 2;
    while (entities.some(row => row.kind === kind && row.slug === slug)) slug = `${base}-${suffix++}`;
    for (let retry = 0; retry < 8; retry++) {
      const row = await first('INSERT INTO entities(kind,slug,draft,updated) VALUES(?,?,?,?) ON CONFLICT(kind,slug) DO NOTHING RETURNING *', kind, slug, document, now());
      if (row) return json(201, summary(row, true));
      slug = `${base}-${suffix++}`;
    }
    throw fail('Không thể tạo hồ sơ. Hãy thử lại.', 409);
  }
  const match = path.match(/^\/api\/admin\/entities\/(\d+)(?:\/(preview|revisions))?$/);
  if (match) {
    const row = getRow(match[1]);
    if (method === 'GET' && match[2] === 'preview') return json(200, publicDocument(row, parse(row.draft)));
    if (method === 'POST' && match[2] === 'preview') return json(200, publicDocument(row, validate((await readBody(request)).document ?? {}, false, row)));
    if (method === 'GET' && match[2] === 'revisions') return json(200, (await all('SELECT id,action,created,document FROM revisions WHERE entity_id=? ORDER BY id DESC', row.id)).map(revision => ({ ...revision, document: parse(revision.document) })));
    if (method === 'GET' && !match[2]) return json(200, { ...summary(row, true), document: normalizeRelated(parse(row.draft)), backlinks: backlinksFor(row), ...(row.kind === 'periods' ? { periodEvents: periodEvents(row.slug, true) } : {}) });
    if (method === 'PUT' && !match[2]) {
      const data = await readBody(request), publishing = data.action === 'publish', document = validate(data.document ?? {}, publishing, row), serialized = JSON.stringify(document);
      const writer = typeof data.writer === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(data.writer) ? data.writer : '';
      const sequence = Number.isSafeInteger(data.sequence) && data.sequence > 0 ? data.sequence : 0;
      // Optimistic version check plus atomic revision/update batch prevents concurrent stale writes.
      let current = row;
      for (let retry = 0; retry < 8; retry++) {
        const sameWriter = Boolean(writer && sequence && current.draft_writer === writer);
        if (sameWriter && sequence <= current.draft_sequence) return json(200, { ...summary(current, true), document: parse(current.draft) });
        if (!sameWriter && data.updated !== current.updated) throw fail('Nội dung đã được cập nhật ở nơi khác. Bản đang viết được giữ trên thiết bị.', 409);
        const updated = new Date(Math.max(Date.now(), Date.parse(current.updated) + 1)).toISOString();
        const statements = [];
        const lastRevision = await first('SELECT created FROM revisions WHERE entity_id=? ORDER BY id DESC LIMIT 1', row.id);
        if (publishing || data.action === 'draft' || !lastRevision || Date.now() - Date.parse(lastRevision.created) > 60000) statements.push(stmt('INSERT INTO revisions(entity_id,document,action,created) SELECT id,draft,?,? FROM entities WHERE id=? AND updated=?', publishing ? 'publish' : 'draft', updated, row.id, current.updated));
        statements.push(stmt('UPDATE entities SET draft=?,published=?,customized=?,updated=?,draft_writer=?,draft_sequence=? WHERE id=? AND updated=? RETURNING *', serialized, publishing ? serialized : current.published, publishing ? 1 : current.customized, updated, writer, sequence, row.id, current.updated));
        const result = (await db.batch(statements)).at(-1).results[0];
        if (result) return json(200, { ...summary(result, true), document });
        current = await first('SELECT * FROM entities WHERE id=?', row.id);
      }
      throw fail('Nội dung đã được cập nhật ở nơi khác. Bản đang viết được giữ trên thiết bị.', 409);
    }
  }
  throw fail('Không tìm thấy API.', 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/admin') return Response.redirect(new URL('/admin/', url), 302);
    if (url.pathname === '/su-kien' || url.pathname === '/su-kien/') return Response.redirect(new URL('/chuyen-lich-su#su-kien-theo-thoi-ky', url), 302);
    if (!url.pathname.startsWith('/api/')) {
      if (/^\/(ho-so|su-kien|dia-danh|nhan-vat|ten-duong|bai-viet|thoi-ky|ban-do|xua-va-nay|chuyen-lich-su|tim-kiem)(\/|$)/.test(url.pathname)) return env.ASSETS.fetch(new URL('/', url));
      return env.ASSETS.fetch(request);
    }
    try { return await handleApi(request, env); }
    catch (error) { if (!error.status) console.error(error); return json(error.status ?? 500, { error: error.status ? error.message : 'Lỗi máy chủ.' }); }
  },
};
