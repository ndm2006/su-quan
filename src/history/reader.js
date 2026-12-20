import { byPlace, byStreet, positionRoles } from './catalog.js';
import { comparison, credit, escape as e, photoMarkup, placeButton } from './components.js';

export const readerKinds = { places: 'Địa danh', people: 'Nhân vật', events: 'Sự kiện', streets: 'Tên đường', stories: 'Bài viết', periods: 'Thời kỳ' };
export function libraryPhoto(item, className = '', loading = 'lazy') {
  return `<img class="${e(className)}" src="${e(item.url)}" alt="${e(item.name)}" loading="${loading}" decoding="async" data-history-image>`;
}
const creditLine = item => `${e(item.name)} · ${/^https?:\/\//i.test(item.source) ? `<a href="${e(item.source)}" target="_blank" rel="noopener noreferrer">${e(item.author)}</a>` : e(item.author || 'Chưa bổ sung nguồn')} · ${e(item.license)}`;
const libraryCredit = item => item.comparison ? item.comparison.credits.map(credit => `<span>${e(credit.label)} · ${creditLine(credit)}</span>`).join('<br>') : creditLine(item);

function linkedText(text, links, seen, sectionLinks) {
  const pieces = String(text).split(/(\[\[\d+\|[^\]]+\]\])/g);
  return pieces.map(piece => {
    const match = piece.match(/^\[\[(\d+)\|([^\]]+)\]\]$/);
    if (!match) return e(piece).replace(/\n/g, '<br>');
    const target = links[match[1]];
    if (!target) return e(match[2]);
    sectionLinks?.add(match[1]);
    if (seen.has(match[1])) return e(match[2]);
    seen.add(match[1]);
    const description = target.summary || target.headline || readerKinds[target.kind];
    return `<a class="reader-entity" href="${e(target.href)}" data-entity-title="${e(target.title)}" data-entity-summary="${e(description)}" aria-label="${e(match[2])}, mở hồ sơ ${e(target.title)}">${e(match[2])}</a>`;
  }).join('');
}

export function readerMarkup(record, preview = false) {
  const doc = record.document, links = record.links ?? {};
  const seen = new Set(), sectionLinks = new Set();
  const text = value => linkedText(value, links, seen, sectionLinks);
  const image = byPlace[doc.cover];
  const mapPlace = doc.mapPlace !== undefined ? byPlace[doc.mapPlace] : image ?? (record.kind === 'places' ? byPlace[record.slug] : undefined);
  const mapQuery = record.kind === 'streets' && (byStreet[record.slug] || doc.geo?.geometry) ? `duong=${e(record.slug)}&lop=duong` : mapPlace && (record.kind === 'events' ? `su-kien=${e(record.slug)}&vi-tri=${e(mapPlace.id)}` : `vi-tri=${e(mapPlace.id)}&dia-danh=${e(mapPlace.id)}`);
  const coverMedia = record.media?.[doc.cover];
  const minutes = Math.max(1, Math.ceil([doc.summary, ...doc.blocks.filter(block => ['heading','paragraph','quote','timeline'].includes(block.type)).map(block => block.text), doc.conclusion].join(' ').trim().split(/\s+/).length / 185));
  const citations = block => (block.citations ?? []).map(number => `<a class="reader-citation" href="#nguon-${number}" aria-label="Nguồn ${number}">[${number}]</a>`).join('');
  function blockMarkup(block, index) {
    const cited = citations(block), place = byPlace[block.text];
    if (block.type === 'heading') return `<h2 id="chuong-${index}">${text(block.text)}${cited}</h2>`;
    if (block.type === 'quote') return `<blockquote>${text(block.text)}${cited}</blockquote>`;
    if (block.type === 'timeline') return `<ol class="reader-timeline">${block.text.split('\n').filter(Boolean).map(line => { const [date, ...description] = line.split('|'); return `<li><strong>${text(date.trim())}</strong><span>${text(description.join('|').trim())}</span></li>`; }).join('')}</ol>${cited}`;
    if (block.type === 'related') return '';
    if (block.type === 'comparison' && record.media?.[block.text]) { const item = record.media[block.text]; return `<figure class="sq-figure reader-media reader-comparison">${libraryPhoto(item)}<figcaption>${libraryCredit(item)}</figcaption></figure>`; }
    if (block.type === 'comparison' && place) return `<div class="reader-media"><h3>${e(place.place)} xưa và nay</h3>${comparison(place)}</div>`;
    if (block.type === 'image' && record.media?.[block.text]) { const item = record.media[block.text]; return `<figure class="sq-figure reader-media">${libraryPhoto(item)}<figcaption>${libraryCredit(item)}</figcaption></figure>`; }
    if (block.type === 'image' && place) return `<figure class="sq-figure reader-media">${photoMarkup(place.photo, place.place)}${place.photo ? `<figcaption>${e(place.place)} · ${credit(place.photo)}</figcaption>` : ''}</figure>`;
    if (block.type === 'map' && place) {
      const query = record.kind === 'events' ? `su-kien=${e(record.slug)}&vi-tri=${e(place.id)}` : `vi-tri=${e(place.id)}&dia-danh=${e(place.id)}`;
      return `<aside class="reader-map"><div><p class="sq-eyebrow">${e(positionRoles[block.mapRole] ?? 'Khám phá địa danh')}</p><h3>${placeButton(place.id, place.place, record.kind === 'events' ? 'event' : 'general')}</h3><p>${e(place.address ?? place.city)}</p></div><a class="sq-button" href="/quanh-ta/?${query}">Xem trên bản đồ ↗</a></aside>`;
    }
    return `<p>${text(block.text)}${cited}</p>`;
  }
  const chips = (targets, label) => targets.length ? `<aside class="reader-chips" aria-label="${e(label)}"><span>${e(label)}</span><div>${targets.map(target => `<a href="${e(target.href)}">${e(target.title)} <span aria-hidden="true">↗</span></a>`).join('')}</div></aside>` : '';
  let blockCount = 0;
  const flushSection = () => { const result = blockCount >= 3 && sectionLinks.size >= 2 ? chips([...sectionLinks].map(id => links[id]).filter(Boolean), 'Liên quan trong phần này') : ''; sectionLinks.clear(); blockCount = 0; return result; };
  let body = '';
  for (const [index, block] of doc.blocks.entries()) { if (block.type === 'heading' && blockCount) body += flushSection(); body += blockMarkup(block, index); if (block.type !== 'related') blockCount++; }
  body += flushSection();
  const periodEvents = record.periodEvents ?? [];
  const eventList = (events, heading) => events.length ? `<section class="reader-period-events"><h2>${e(heading)}</h2><ol class="reader-timeline">${events.map(event => `<li data-event-id="${event.id}"><strong>${e(event.meta)}</strong><span><a href="${e(event.href)}">${e(event.title)}</a>${event.summary ? `<p>${e(event.summary)}</p>` : ''}</span></li>`).join('')}</ol></section>` : '';
  const milestones = record.kind === 'periods' ? eventList(periodEvents.filter(event => event.core), 'Các sự kiện chính') + eventList(periodEvents.filter(event => !event.core), 'Sự kiện liên quan') : '';
  const conclusion = doc.conclusion ? `<section class="reader-conclusion"><h2>Kết luận</h2><p>${text(doc.conclusion)}</p></section>` : '';
  const allRelated = [...new Map([...Object.values(links), ...(record.backlinks ?? [])].filter(item => item.id !== record.id).map(item => [item.id, item])).values()];
  const concepts = allRelated.filter(item => item.kind !== 'stories' && !periodEvents.some(event => event.id === item.id));
  const conceptGroups = Object.keys(readerKinds).filter(kind => kind !== 'stories').map(kind => chips(concepts.filter(item => item.kind === kind), readerKinds[kind])).join('');
  const relatedNotes = (doc.relatedNotes ?? '').split('\n').filter(line => line.trim());
  const articles = allRelated.filter(item => item.kind === 'stories');
  const relatedCards = articles.length ? `<section class="reader-related-articles"><h2>Bài viết liên quan</h2><div>${articles.map(item => `<a href="${e(item.href)}">${item.coverMedia ? libraryPhoto(item.coverMedia) : byPlace[item.cover]?.photo ? photoMarkup(byPlace[item.cover].photo, item.title) : ''}<span><small>Bài viết</small><strong>${e(item.title)}</strong><span>${e(item.summary || item.headline)}</span></span></a>`).join('')}</div></section>` : '';
  return `<article class="reader" data-reader data-share-href="${e(record.href)}">
    ${preview ? '' : '<div class="reader-progress" aria-hidden="true"><span></span></div>'}
    <header class="reader-hero sq-wrap"><a class="reader-back" href="/chuyen-lich-su">← Khám phá lịch sử</a><p class="sq-eyebrow">${e(doc.meta || readerKinds[record.kind])}</p>${doc.headline !== doc.title ? `<p class="reader-title">${e(doc.title)}</p>` : ''}<h1>${e(doc.headline || doc.title)}</h1><p class="reader-summary">${e(doc.summary)}</p><div class="reader-meta"><span>${minutes} phút đọc</span>${mapQuery ? `<a href="/quanh-ta/?${mapQuery}">Xem trên bản đồ ↗</a>` : ''}<button type="button" data-reader-share>Chia sẻ ↗</button></div>${coverMedia ? `<figure>${libraryPhoto(coverMedia,'reader-cover','eager')}<figcaption>${libraryCredit(coverMedia)}</figcaption></figure>` : image?.photo ? `<figure>${photoMarkup(image.photo, image.place, 'reader-cover', 'eager')}<figcaption>${e(image.place)} · ${credit(image.photo)}</figcaption></figure>` : ''}</header>
    <div class="reader-layout sq-wrap" id="noi-dung-bai-viet"><div class="reader-body">${body}${milestones}${conclusion}${concepts.length || relatedNotes.length ? `<section class="reader-more"><h2>Tìm hiểu thêm</h2>${conceptGroups}${relatedNotes.map(note => `<p>${e(note)}</p>`).join('')}</section>` : ''}${relatedCards}
    <section id="nguon-tu-lieu" class="reader-sources"><h2>Nguồn tư liệu</h2>${doc.sources.length ? `<ol class="source-list">${doc.sources.map((source, index) => `<li id="nguon-${index + 1}">${/^https?:\/\//i.test(source.url) ? `<a href="${e(source.url)}" target="_blank" rel="noopener noreferrer">${e(source.label)} ↗</a>` : e(source.label || 'Nguồn đang bổ sung')}</li>`).join('')}</ol>` : '<p>Đang bổ sung nguồn tư liệu.</p>'}</section></div></div></article>`;
}

export function bindReader(root) {
  const reader = root.querySelector('[data-reader]');
  if (!reader) return;
  const progress = reader.querySelector('.reader-progress span');
  const update = () => {
    if (!reader.isConnected) { window.removeEventListener('scroll', update); return; }
    if (progress) progress.style.width = `${Math.max(0, Math.min(100, -reader.getBoundingClientRect().top / Math.max(1, reader.offsetHeight - innerHeight) * 100))}%`;
  };
  window.addEventListener('scroll', update, { passive: true }); update();
  const quick = document.createElement('div'); quick.className = 'reader-link-preview'; quick.setAttribute('role', 'tooltip'); quick.hidden = true; reader.append(quick);
  let active;
  const showQuick = anchor => {
    active = anchor;
    quick.innerHTML = `<strong>${e(anchor.dataset.entityTitle)}</strong><p>${e(anchor.dataset.entitySummary)}</p>`;
    quick.hidden = false;
    const bounds = anchor.getBoundingClientRect(), width = quick.offsetWidth;
    quick.style.left = `${Math.max(12, Math.min(bounds.left, innerWidth - width - 12))}px`;
    quick.style.top = `${bounds.bottom + quick.offsetHeight + 12 > innerHeight ? Math.max(10, bounds.top - quick.offsetHeight - 8) : bounds.bottom + 8}px`;
  };
  const hideQuick = () => { quick.hidden = true; active = null; };
  reader.addEventListener('pointerover', event => { const anchor = event.target.closest('.reader-entity'); if (anchor && event.pointerType !== 'touch' && matchMedia('(hover: hover)').matches) showQuick(anchor); });
  reader.addEventListener('pointerout', event => { if (active && !active.contains(event.relatedTarget)) hideQuick(); });
  reader.addEventListener('focusin', event => { if (event.target.matches('.reader-entity') && matchMedia('(hover: hover)').matches) showQuick(event.target); });
  reader.addEventListener('focusout', hideQuick);
  reader.addEventListener('keydown', event => { if (event.key === 'Escape') hideQuick(); });
  reader.addEventListener('click', hideQuick);
  const hideOnScroll = () => { if (!reader.isConnected) window.removeEventListener('scroll', hideOnScroll); else if (active) hideQuick(); };
  window.addEventListener('scroll', hideOnScroll, { passive: true });
  reader.querySelector('[data-reader-share]')?.addEventListener('click', async event => {
    try { await navigator.clipboard.writeText(new URL(reader.dataset.shareHref || location.href, location.origin).href); event.target.textContent = 'Đã sao chép liên kết'; }
    catch { event.target.textContent = 'Sao chép địa chỉ trên trình duyệt'; }
  });
}
