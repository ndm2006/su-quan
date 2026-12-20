import { places, byPlace, byEvent, periods, positionRoles } from '../src/history/catalog.js';
import { coreEventIds } from '../src/history/data/core-events.js';
import { articleReferenceIds, normalizeRelated, readingDocument } from '../src/history/article-document.js';

export const types = { places: 'dia-danh', people: 'nhan-vat', events: 'su-kien', streets: 'ten-duong', stories: 'bai-viet', periods: 'thoi-ky' };
const blockTypes = new Set(['heading', 'paragraph', 'quote', 'timeline', 'related', 'comparison', 'map', 'image']);
export const slugify = value => value.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hrefFor = row => `/ho-so/${types[row.kind]}/${row.slug}`;
export const parse = text => text ? JSON.parse(text) : null;
export const cleanText = (value, size = 20000) => typeof value === 'string' ? value.trim().slice(0, size) : '';
export const fail = (message, status = 400) => Object.assign(new Error(message), { status });

export function cmsDomain({ entityById, allRows, mediaById }) {
  const libraryItem = row => ({ id: Number(row.id), name: row.name, source: row.source, author: row.author, license: row.license, mime: row.mime, token: `media:${row.id}`, url: row.asset_url || `/api/media/${row.id}`, assetKey: row.asset_key, comparison: parse(row.comparison_json) });
  const customMedia = value => /^media:\d+$/.test(value) ? mediaById.get(Number(value.slice(6))) : null;
  const mediaTokens = doc => [doc.cover, ...doc.blocks.filter(block => ['image','comparison'].includes(block.type)).map(block => block.text)].filter(value => /^media:\d+$/.test(value));
  const hasCredit = item => Boolean(item?.name && item.author && item.license && /^https?:\/\//i.test(item.source));
  const creditedMedia = (doc, item) => ({ ...libraryItem(item), ...(!hasCredit(item) && !item.comparison_json ? (doc.mediaCredits?.[`media:${item.id}`] ?? {}) : {}) });
  const summary = (row, admin = false) => {
    const doc = parse(admin ? row.draft : row.published);
    const cover = customMedia(doc.cover);
    return { id: Number(row.id), kind: row.kind, slug: row.slug, href: hrefFor(row), title: doc.title, headline: doc.headline, summary: doc.summary, cover: doc.cover, ...(cover ? { coverMedia: creditedMedia(doc, cover) } : {}), meta: doc.meta, aliases: doc.aliases ?? [], updated: row.updated, customized: !!row.customized, core: row.kind === 'events' && coreEventIds.includes(row.slug), ...(row.kind === 'events' ? { period: byEvent[row.slug]?.period ?? '' } : {}), ...(admin ? { published: !!row.published, publishedTitle: parse(row.published)?.title ?? '', changed: row.draft !== row.published, draftWriter: row.draft_writer, draftSequence: row.draft_sequence } : {}) };
  };
  const periodEvents = (slug, admin = false) => {
    const events = allRows.all().filter(row => row.kind === 'events' && byEvent[row.slug]?.period === slug && (admin || row.published));
    const rank = row => row.legacy_key ? coreEventIds.indexOf(row.slug) : -1;
    return events.sort((a, b) => (rank(a) < 0 ? Infinity : rank(a)) - (rank(b) < 0 ? Infinity : rank(b)) || a.id - b.id).map(row => summary(row, admin));
  };
  const periodOverview = () => {
    const rows = allRows.all();
    return periods.flatMap(period => {
      const row = rows.find(item => item.legacy_key === `periods:${period.id}` && item.published);
      return row ? [{ ...summary(row), events: periodEvents(period.id).filter(event => event.core) }] : [];
    });
  };
  const references = articleReferenceIds;
  const backlinksFor = row => allRows.all().filter(target => target.published && target.id !== row.id && references(parse(target.published)).includes(Number(row.id))).map(target => summary(target));
  const publicDocument = (row, source = parse(row.published)) => {
    const doc = readingDocument(source);
    const links = {};
    for (const id of references(doc)) { const target = entityById.get(id); if (target?.published && id !== Number(row.id)) links[id] = summary(target); }
    const backlinks = backlinksFor(row);
    const media = Object.fromEntries(mediaTokens(doc).map(token => [token, customMedia(token)]).filter(([, item]) => item).map(([token, item]) => [token, creditedMedia(doc, item)]));
    return { ...summary({ ...row, published: JSON.stringify(doc) }), document: doc, links, backlinks, media, ...(row.kind === 'periods' ? { periodEvents: periodEvents(row.slug) } : {}) };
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
  return { libraryItem, mediaTokens, summary, backlinksFor, publicDocument, periodEvents, periodOverview, validate };
}
