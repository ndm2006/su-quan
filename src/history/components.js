import { byEvent, byPair, byPerson, byPlace, comparisonPhoto, eventsForPlace, pathFor, positionRoles } from './catalog.js';

export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const media = file => '/' + (file.startsWith('media/') ? file : 'quanh-ta-media/' + file);
export const external = (href, label) => `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
export const credit = photo => `${external(photo.source, photo.author)} · ${photo.licenseUrl ? external(photo.licenseUrl, photo.license) : escape(photo.license)}`;
export const sourcesMarkup = sources => sources?.length
  ? `<ul class="source-list">${sources.map(source => `<li>${external(source.url, source.label)}</li>`).join('')}</ul>`
  : '<p>Đang bổ sung nguồn tư liệu.</p>';
export const photoMarkup = (photo, alt, className = '', loading = 'lazy') => {
  if (!photo?.file) return `<span class="media-missing ${className}" role="img" aria-label="Chưa có hình ảnh">Chưa có hình ảnh</span>`;
  return `<img class="${className}" src="${escape(media(photo.file))}" alt="${escape(photo.caption ?? alt)}" loading="${loading}" decoding="async" data-history-image>`;
};
export const placeButton = (id, label = byPlace[id]?.place, context = 'general', className = 'sq-text') =>
  `<button type="button" class="${className}" data-open-place="${escape(id)}" data-context="${escape(context)}">${escape(label)}</button>`;
export const personLink = id => `<a href="${pathFor.people(id)}">${escape(byPerson[id].name)}</a>`;
export const eventLink = id => `<a href="${pathFor.events(id)}">${escape(byEvent[id].name)}</a>`;

export function comparison(place) {
  const now = comparisonPhoto(place);
  const then = place.archive;
  const pair = byPair[place.id];
  if (!now || !then?.file || !pair) {
    const photo = now || then;
    return `<figure class="sq-figure">${photoMarkup(photo, place.place)}
      ${photo ? `<figcaption>${escape(photo.caption ?? photo.description ?? place.place)} · ${credit(photo)}</figcaption>` : ''}</figure>`;
  }
  return `<figure class="sq-comparison" data-compare>
    <img class="sq-composite" src="/media/comparisons/${escape(place.id)}.jpg" alt="${escape(place.place + ' xưa và nay')}" width="1600" height="900" loading="lazy" decoding="async" data-history-image>
    <figcaption><span>${escape(pair.then)} · ${escape(then.caption)} ${credit(then)}</span>
      <span>${escape(pair.now)} · ${escape(now.description)} ${credit(now)}</span></figcaption></figure>`;
}

export function bindSharedControls() {
  document.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.matches('[data-history-image]')) return;
    const replacement = document.createElement('span');
    replacement.className = `media-missing ${image.className}`;
    replacement.textContent = 'Không tải được ảnh';
    replacement.setAttribute('role', 'img');
    replacement.setAttribute('aria-label', image.alt || 'Không tải được ảnh');
    image.replaceWith(replacement);
  }, true);
}

const tabs = { overview: 'Tổng quan', timeline: 'Dòng thời gian', people: 'Nhân vật', sources: 'Tư liệu' };
function placeContent(place, tab) {
  const locations = eventsForPlace(place.id);
  if (tab === 'timeline') {
    return locations.length ? `<ol class="sq-timeline">${locations.map(({ event, role }) =>
      `<li><span>${escape(byEvent[event].date)}</span><div>${eventLink(event)}<small>${escape(positionRoles[role])}</small></div></li>`).join('')}</ol>` : '<p>Đang bổ sung sự kiện cho địa danh này.</p>';
  }
  if (tab === 'people') {
    const related = [...new Set(locations.flatMap(location => byEvent[location.event].people))];
    return related.length || place.people?.length ? `<ul class="sq-links">${related.map(id => `<li>${personLink(id)}</li>`).join('')}
      ${(place.people ?? []).filter(name => !related.some(id => [byPerson[id].name, ...byPerson[id].aliases].includes(name))).map(name => `<li>${escape(name)}</li>`).join('')}</ul>`
      : '<p>Đang bổ sung nhân vật liên quan.</p>';
  }
  if (tab === 'sources') {
    const location = place.location;
    const rows = location.source ? [...place.sources, { url: location.source, label: location.label }] : place.sources;
    return `${sourcesMarkup(rows)}${place.archive?.source && !byPair[place.id] ? `<p>${external(place.archive.source, 'Tư liệu hình ảnh')}${place.archive.license ? ` · ${escape(place.archive.license)}` : ''}</p>` : ''}`;
  }
  return `<p>${escape(place.context ?? place.summary)}</p>
    ${place.today ? `<h3>Dấu ấn hôm nay</h3><p>${escape(place.today)}</p>` : ''}
    ${place.location?.note && place.location.note !== place.today ? `<p class="sq-note">${escape(place.location.note)}</p>` : ''}`;
}

async function copy(value, status, success) {
  try {
    await navigator.clipboard.writeText(value);
    status.textContent = success;
  } catch {
    status.textContent = value;
    status.focus();
  }
}

export function mountPlaceDialog({ getDistance, onMapFocus, isMap = () => false, onChange, onUnknown } = {}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sq-place-dialog';
  dialog.id = 'place-dialog';
  dialog.setAttribute('aria-labelledby', 'sq-place-title');
  document.body.append(dialog);

  let active;
  let trigger;
  let goingBack = false;
  const locationId = () => new URLSearchParams(location.search).get('dia-danh');
  const urlFor = id => {
    const url = new URL(location.href);
    if (id) url.searchParams.set('dia-danh', id);
    else url.searchParams.delete('dia-danh');
    return url;
  };
  const tabPanel = () => dialog.querySelector('[role="tabpanel"]');

  function show(place, context) {
    active = place;
    const initial = context === 'person' ? 'people' : context === 'event' ? 'timeline' : 'overview';
    const distance = getDistance?.(place);
    const coordinates = [...place.coordinates].reverse().map(value => value.toFixed(6)).join(', ');
    const directions = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(coordinates);
    dialog.innerHTML = `<div class="sq-dialog-head"><div><p class="sq-eyebrow">${escape(place.city)} · ${escape(place.category)}</p><h2 id="sq-place-title">${escape(place.place)}</h2></div>
      <button type="button" class="sq-dclose" aria-label="Đóng địa danh" data-dialog-action="close" autofocus>×</button></div>
      <div class="sq-dialog-grid ${context === 'compare' ? 'sq-image-first' : ''}">${comparison(place)}
      <div class="sq-dialog-intro"><p class="sq-lede">${escape(place.summary)}</p>
        ${place.historicPlace !== place.place ? `<p><strong>Tên lịch sử</strong><br>${escape(place.historicPlace)}</p>` : ''}
        ${place.address ? `<p><strong>Địa chỉ</strong><br>${escape(place.address)} <button type="button" class="sq-text" data-dialog-action="address">Sao chép</button></p>` : ''}
        <p><strong>Tọa độ tham khảo</strong><br>${coordinates}</p>${distance ? `<p>${escape(distance)}</p>` : ''}
        <p class="sq-note">${escape(place.visit ?? 'Chưa xác minh giờ mở cửa, giá vé và tình trạng tham quan.')}</p></div></div>
      <div class="sq-dialog-body"><div class="sq-tabs" role="tablist" aria-label="Thông tin địa danh">
        ${Object.entries(tabs).map(([id, label]) => `<button type="button" role="tab" id="sq-tab-${id}" aria-controls="sq-tab-panel" aria-selected="${id === initial}" tabindex="${id === initial ? 0 : -1}" data-tab="${id}">${label}</button>`).join('')}
      </div><div id="sq-tab-panel" role="tabpanel" aria-labelledby="sq-tab-${initial}" tabindex="0">${placeContent(place, initial)}</div></div>
      <footer class="sq-dialog-actions">
        <a class="sq-button" href="/ho-so/dia-danh/${escape(place.id)}">Đọc câu chuyện đầy đủ</a>
        ${isMap() ? '<button type="button" class="sq-button" data-dialog-action="map">Xem trên bản đồ</button>' : `<a class="sq-button" href="/quanh-ta/?vi-tri=${escape(place.id)}">Xem trên bản đồ</a>`}
        ${place.directionsVerified ? external(directions, 'Chỉ đường') : ''}
        <button type="button" class="sq-text" data-dialog-action="share">Chia sẻ</button>
        <span class="sq-copy-status" role="status" tabindex="-1"></span>
      </footer>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    onChange?.(place);
  }

  function hide() {
    if (!active) return;
    if (dialog.open) dialog.close();
    active = undefined;
    onChange?.(null);
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    trigger = undefined;
  }

  function sync() {
    goingBack = false;
    const id = locationId();
    if (id && byPlace[id]) {
      if (active?.id !== id) show(byPlace[id], history.state?.placeContext ?? 'general');
    } else {
      hide();
      if (id) onUnknown?.();
    }
  }

  function open(id, context = 'general', source = document.activeElement) {
    if (!byPlace[id]) return;
    if (!active) trigger = source;
    const method = active ? 'replaceState' : 'pushState';
    history[method]({ ...history.state, openedPlace: true, placeContext: context }, '', urlFor(id));
    show(byPlace[id], context);
  }

  function close() {
    if (goingBack) return;
    if (history.state?.openedPlace) {
      goingBack = true;
      history.back();
    } else {
      history.replaceState(history.state, '', urlFor(null));
      hide();
    }
  }

  function selectTab(tab) {
    for (const button of dialog.querySelectorAll('[role="tab"]')) {
      const selected = button === tab;
      button.tabIndex = selected ? 0 : -1;
      button.setAttribute('aria-selected', selected);
    }
    tabPanel().setAttribute('aria-labelledby', tab.id);
    tabPanel().innerHTML = placeContent(active, tab.dataset.tab);
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-open-place]');
    if (button) open(button.dataset.openPlace, button.dataset.context, button);
  });
  dialog.addEventListener('click', event => {
    const tab = event.target.closest('[data-tab]');
    if (tab) selectTab(tab);
    const action = event.target.closest('[data-dialog-action]')?.dataset.dialogAction;
    const status = dialog.querySelector('.sq-copy-status');
    if (action === 'close') close();
    if (action === 'address') copy(active.address, status, 'Đã sao chép địa chỉ.');
    if (action === 'share') {
      const share = new URL(location.origin + '/quanh-ta/');
      share.searchParams.set('dia-danh', active.id);
      copy(share.href, status, 'Đã sao chép liên kết.');
    }
    if (action === 'map') {
      const place = active;
      close();
      onMapFocus(place);
    }
  });
  dialog.addEventListener('keydown', event => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    const buttons = [...dialog.querySelectorAll('[role="tab"]')];
    const index = buttons.indexOf(tab);
    const nextIndex = { ArrowLeft: (index + buttons.length - 1) % buttons.length, ArrowRight: (index + 1) % buttons.length,
      Home: 0, End: buttons.length - 1 }[event.key];
    event.preventDefault();
    selectTab(buttons[nextIndex]);
    buttons[nextIndex].focus();
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  return { open, close, sync, hide };
}
