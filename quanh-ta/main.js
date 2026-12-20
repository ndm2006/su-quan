import chevron from 'lucide-static/icons/chevron-right.svg?raw';
import compass from 'lucide-static/icons/compass.svg?raw';
import info from 'lucide-static/icons/info.svg?raw';
import landmark from 'lucide-static/icons/landmark.svg?raw';
import list from 'lucide-static/icons/list.svg?raw';
import locate from 'lucide-static/icons/locate-fixed.svg?raw';
import pin from 'lucide-static/icons/map-pin.svg?raw';
import minus from 'lucide-static/icons/minus.svg?raw';
import pointer from 'lucide-static/icons/mouse-pointer-2.svg?raw';
import navigation from 'lucide-static/icons/navigation.svg?raw';
import panelClose from 'lucide-static/icons/panel-left-close.svg?raw';
import plus from 'lucide-static/icons/plus.svg?raw';
import search from 'lucide-static/icons/search.svg?raw';
import close from 'lucide-static/icons/x.svg?raw';
import { RADII, haversine, normalize } from './geography.js';
import { byEvent, byPeriod, byPerson, byPlace, byRegion, byStreet, eventsForPlace, explore, linesOf,
  occurrences, pathFor, positionRoles, regions } from '../src/history/catalog.js';
import { credit, escape, photoMarkup } from '../src/history/components.js';

const icons = { 'chevron-right': chevron, compass, info, landmark, list, 'locate-fixed': locate, 'map-pin': pin,
  minus, 'mouse-pointer-2': pointer, navigation, 'panel-left-close': panelClose, plus, search, x: close };
const $ = id => document.getElementById(id);
const mobile = matchMedia('(max-width: 760px)');
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const icon = name => `<span class="icon" aria-hidden="true">${icons[name]}</span>`;
const distanceLabel = distance => distance < 1 ? `${number.format(Math.round(distance * 1000))} m` : `${number.format(distance)} km`;
export function mountMapView(placeDialog, navigate) {
  let params = new URLSearchParams();
  let routeKey;
  let compareMode = false;
  let requestedEvent;
  let active = false;

  const firstRegion = byRegion['ha-noi'];
  const state = {
    origin: firstRegion.center, originName: firstRegion.centerName, region: firstRegion.id, mode: 'region',
    radius: 5, query: '', selected: null, street: null, picking: false, locating: false, request: 0, user: null, sheet: 'middle',
    layers: { places: true, events: true, streets: false },
  };

  for (const element of document.querySelectorAll('[data-icon]')) element.innerHTML = icon(element.dataset.icon);
  $('region-options').innerHTML = regions.map(region => `<button type="button" class="quiet" data-region="${region.id}">${icon('map-pin')} ${escape(region.name)}</button>`).join('');
  let map;
  let openingMap;
  let results;
  let focusOnLoad;
  let fitOnLoad = false;
  let initialStreet;
  const mapHandlers = {
    onPlace: id => openDetail(id, compareMode ? 'compare' : 'map', $('map').querySelector('canvas')),
    onEvent: id => openOccurrence(id, $('map').querySelector('canvas')),
    onStreet: (id, anchor) => openStreet(id, anchor, $('map').querySelector('canvas')),
    onStreetClose: () => { state.street = null; changeStreetRows(); },
    onPick: chooseOnMap,
    onStatus: mapStatus,
  };

  function mapStatus(message, loading = false, loadedSteps = 0) {
    if (loading) {
      $('map-progress').value = loadedSteps;
      $('map-loading-label').textContent = loadedSteps ? 'Đang tải ô bản đồ…' : 'Đang mở bản đồ…';
    }
    $('map-message').textContent = message;
    $('map-alert').hidden = !message;
    $('map-loading').hidden = !loading;
    $('map').setAttribute('aria-busy', String(loading));
    $('reload-map').disabled = loading;
  }

  function startMap() {
    if (openingMap) return openingMap;
    mapStatus('', true);
    openingMap = import('./map.js').then(({ createMap }) => {
      if (!active) return;
      $('map').replaceChildren();
      map = createMap({ ...mapHandlers, center: focusOnLoad ?? state.origin, zoom: focusOnLoad ? 15.2 : undefined });
      mapStatus('', true, 1);
      syncMap();
      if (focusOnLoad) map.focus(focusOnLoad, false);
      else if (fitOnLoad) fitResults();
      focusOnLoad = undefined;
      fitOnLoad = false;
    }).catch(() => {
      mapStatus('Trình duyệt chưa mở được bản đồ. Bạn vẫn có thể xem các địa điểm trong danh sách.');
    }).then(() => {
      if (!active) return;
      const street = state.street ?? initialStreet;
      initialStreet = undefined;
      if (street && results.streets.some(entry => entry.id === street)) openStreet(street);
    }).finally(() => { openingMap = undefined; });
    return openingMap;
  }

  function setStatus(message = '', warning = false) {
    $('location-status').textContent = message;
    $('location-status').hidden = !message;
    $('location-status').classList.toggle('warning', warning);
  }

  function setSheet(level) {
    state.sheet = level;
    $('workspace').dataset.sheet = level;
    $('sheet-grip').setAttribute('aria-label', level === 'expanded' ? 'Thu gọn bảng thông tin' : 'Mở rộng bảng thông tin');
    $('sheet-grip').setAttribute('aria-expanded', String(level === 'expanded'));
    $('browse').inert = mobile.matches && level === 'peek';
  }

  function distanceText(distance, street = false) {
    const origin = state.mode === 'user' ? 'Cách bạn' : 'Cách tâm khám phá';
    return `${origin} ${distanceLabel(distance)}${street ? ' đến đoạn tuyến gần nhất' : ''}`;
  }

  function changeStreetRows() {
    for (const row of $('results').querySelectorAll('[data-street]')) {
      if (state.street === row.dataset.street) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    }
  }

  function resultRow(kind, row) {
    const isPlace = kind === 'place';
    const isStreet = kind === 'street';
    const item = isPlace ? row : isStreet ? byPerson[row.person] ?? {} : byPlace[row.place];
    const name = isPlace ? row.place : row.name;
    const summary = isPlace ? eventsForPlace(row.id).slice(0, 1).map(location => byEvent[location.event].name).join('') : isStreet ?
      (byPerson[row.person]?.name ?? 'Tên đường') + ' · ' + (row.area ?? byRegion[row.region].name) : item.place + ' · ' + positionRoles[row.role];
    const label = isPlace ? row.category : isStreet ? 'Tên đường' : 'Sự kiện';
    return `<button type="button" class="place-row" data-${kind}="${escape(row.id)}">
      ${item.photo ? photoMarkup(item.photo,'','thumb') : `<span class="thumb photo-placeholder">${icon(isStreet ? 'navigation' : 'landmark')}</span>`}
      <span class="place-copy"><span class="kind map-kind-${kind}">${escape(label)}</span><strong>${escape(name)}</strong><span class="place-event">${escape(summary)}</span></span>
      <span class="place-meta" title="${escape(distanceText(row.distance, isStreet))}">${distanceLabel(row.distance)}<span class="sr-only">${escape(distanceText(row.distance, isStreet))}</span>${icon('chevron-right')}</span>
    </button>`;
  }

  function syncMap() {
    if (!results) return;
    map?.update({ results, origin: state.origin, radius: state.radius, selected: state.selected,
      user: state.user, showOrigin: state.mode !== 'user' });
  }

  function render() {
    results = explore({ ...state, compare: compareMode, theme: params.get('chu-de') ?? '' });
    if (requestedEvent) results.events = results.events.filter(event => event.event === requestedEvent.id);
    const total = results.places.length + results.events.length + results.streets.length;
    $('area-label').textContent = state.mode === 'region' ? byRegion[state.region].name : state.mode === 'user' ? 'Vị trí của bạn' : 'Điểm bạn chọn';
    $('origin-label').textContent = `Từ ${state.originName}`;
    $('locate-label').textContent = state.locating ? 'Đang xác định vị trí…' : state.mode === 'user' ? 'Cập nhật vị trí của tôi' : 'Khám phá lịch sử quanh tôi';
    $('locate').disabled = $('map-locate').disabled = state.locating;
    $('legend-location').hidden = !state.user;
    $('legend-center').hidden = Boolean(state.user);
    $('result-title').textContent = `${total} kết quả`;
    $('result-caption').textContent = state.mode === 'user' ? 'Cách bạn' : 'Cách tâm khám phá';
    for (const node of $('layers').querySelectorAll('[data-layer]')) {
      node.checked = state.layers[node.dataset.layer];
      node.disabled = compareMode && node.dataset.layer !== 'places';
      $(`legend-${node.dataset.layer}`).hidden = !node.checked;
    }
    for (const node of $('radius').querySelectorAll('[data-radius]')) {
      const isRegion = node.dataset.radius === 'all';
      node.disabled = isRegion && state.mode !== 'region';
      node.setAttribute('aria-pressed', String(state.radius === (isRegion ? null : Number(node.dataset.radius))));
    }
    const groups = [['place', 'Địa danh', results.places], ['event', 'Sự kiện tại địa danh', results.events], ['street', 'Tên đường', results.streets]];
    if (total) {
      $('results').innerHTML = groups.filter(([, , rows]) => rows.length).map(([kind, title, rows]) =>
        `<section class="map-result-group"><h2>${title} <span>${rows.length}</span></h2>${rows.map(row => resultRow(kind, row)).join('')}</section>`).join('');
    } else {
      const query = Boolean(normalize(state.query));
      const anyLayer = Object.values(state.layers).some(Boolean);
      $('results').innerHTML = `<div class="empty">${icon(query ? 'search' : 'map-pin')}
        <strong>${!anyLayer ? 'Chưa bật lớp dữ liệu' : query ? 'Không tìm thấy kết quả' : 'Chưa có dữ liệu trong phạm vi này'}</strong>
        <p>${query ? 'Thử từ khóa khác hoặc mở rộng phạm vi.' : anyLayer ? 'Bạn có thể đổi địa phương hoặc mở rộng phạm vi.' : 'Chọn một lớp dữ liệu để xem trên bản đồ.'}</p>
        ${query ? '<button type="button" class="text-button" data-empty="clear">Xóa tìm kiếm</button>' : '<button type="button" class="text-button" data-empty="region">Chọn địa phương</button>'}
      </div>`;
    }
    if (state.street && !results.streets.some(street => street.id === state.street)) closeStreet();
    changeStreetRows();
    syncMap();
  }

  function fitResults() {
    focusOnLoad = undefined;
    state.selected = null;
    syncMap();
    if (!map) { fitOnLoad = true; return; }
    if (state.radius !== null) map?.fit(state.origin, state.radius);
    else {
      const coordinates = [...results.places, ...results.events].map(row => row.coordinates);
      coordinates.push(...results.streets.flatMap(street => linesOf(street.geometry).flat()));
      map?.fitRegion(state.origin, coordinates);
    }
  }

  function setChoices(open) {
    $('choices').hidden = !open;
    $('change-origin').setAttribute('aria-expanded', String(open));
  }

  function setOrigin(coordinates, mode, region, message = '', warning = false) {
    state.request++;
    state.locating = false;
    state.origin = coordinates;
    state.mode = mode;
    state.region = region ?? state.region;
    state.originName = mode === 'region' ? byRegion[state.region].centerName : mode === 'user' ? 'vị trí của bạn' : 'điểm bạn chọn';
    state.user = mode === 'user' ? coordinates : null;
    if (mode !== 'region' && state.radius === null) state.radius = 5;
    state.query = $('query').value = '';
    cancelPick();
    closeStreet();
    setChoices(false);
    setStatus(message, warning);
    render();
    fitResults();
    if (mobile.matches) setSheet('middle');
    if (mode === 'region') $('change-origin').focus({ preventScroll: true });
  }

  function locateUser() {
    if (state.locating) return;
    cancelPick();
    if (!navigator.geolocation || !window.isSecureContext) {
      showLocationOptions('Trình duyệt hiện không dùng được định vị. Bạn có thể chọn tỉnh hoặc thành phố.');
      return;
    }
    const request = ++state.request;
    state.locating = true;
    setStatus('Đang chờ trình duyệt trả về vị trí…');
    render();
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (request !== state.request) return;
      const largeError = coords.accuracy > 500;
      const message = largeError ? `Vị trí ước tính có sai số khoảng ${distanceLabel(coords.accuracy / 1000)}. Bạn cũng có thể đổi điểm khám phá.` : '';
      setOrigin([coords.longitude, coords.latitude], 'user', null, message, largeError);
    }, error => {
      if (request !== state.request) return;
      state.locating = false;
      const messages = { 1: 'Quyền định vị đã bị từ chối.', 2: 'Trình duyệt chưa xác định được vị trí.', 3: 'Định vị mất quá nhiều thời gian.' };
      showLocationOptions(`${messages[error.code] ?? messages[2]} Bạn có thể thử lại hoặc chọn tỉnh, thành phố.`);
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 });
  }

  function showLocationOptions(message = '') {
    showSidebar();
    setChoices(true);
    setStatus(message, Boolean(message));
    if (mobile.matches) setSheet('expanded');
    render();
    $('choices').querySelector('button').focus({ preventScroll: true });
  }

  function chooseOnMap(coordinates) { setOrigin(coordinates, 'manual', null); }
  function cancelPick() {
    state.picking = false;
    $('pick-hint').hidden = true;
    map?.pick(false);
  }

  function openDetail(id, context, trigger) {
    closeStreet();
    placeDialog.open(id, context, trigger);
  }

  function focusPlace(place) {
    state.selected = place;
    syncMap();
    if (map && active) map.focus(place.coordinates);
    else focusOnLoad = place.coordinates;
  }
  function openOccurrence(id, trigger) {
    const occurrence = occurrences.find(row => row.id === id);
    if (occurrence) openDetail(occurrence.place, 'event', trigger);
  }

  function closeStreet() {
    map?.clearStreet();
    $('street-fallback').hidden = true;
    state.street = null;
    changeStreetRows();
  }
  function openStreet(id, anchor, trigger) {
    const street = byStreet[id];
    if (!street) return;
    closeStreet();
    const person = byPerson[street.person];
    const content = document.createElement('div');
    content.className = 'map-person-popup';
    content.dataset.streetId = id;
    content.innerHTML = `<button class="map-popup-close" type="button" aria-label="Đóng tuyến đường">${icon('x')}</button>
      <p class="kind">${escape(street.name)} · ${escape(street.area ?? byRegion[street.region].name)}</p>
      ${person ? `<div class="map-person-intro">${photoMarkup(person.photo, 'Hình ảnh tư liệu về ' + person.name)}
        <div><h2>${escape(person.name)}</h2><p>${escape(person.years)} · ${escape(byPeriod[person.period]?.name)}</p></div></div>
      <p>${escape(person.intro)}</p><p><strong>${escape(person.question)}</strong></p>
      ${person.photo ? `<small>${credit(person.photo)}</small>` : ''}
      <a class="sq-button" href="${pathFor.people(person.id)}">Khám phá cuộc đời ${icon('chevron-right')}</a>` : `<h2>${escape(street.name)}</h2><p>${escape(street.summary)}</p>`}
      <a class="sq-row-link" href="/ho-so/ten-duong/${escape(street.id)}">Đọc câu chuyện tên đường ↗</a>`;
    content.querySelector('button').addEventListener('click', () => {
      closeStreet();
      if (mobile.matches && state.sheet === 'peek' && trigger?.closest('#results')) setSheet('middle');
      trigger?.focus({ preventScroll: true });
    });
    if (!map || !$('map-alert').hidden) {
      $('street-fallback').replaceChildren(content);
      $('street-fallback').hidden = false;
      content.querySelector('button').focus();
    } else {
      if (mobile.matches) setSheet('peek');
      map.street(street, anchor, content, trigger);
    }
    state.street = street.id;
    changeStreetRows();
  }

  function hideSidebar() {
    $('workspace').classList.add('collapsed');
    $('reopen').hidden = false;
    map?.resize();
    $('reopen').focus();
  }
  function showSidebar() {
    $('workspace').classList.remove('collapsed');
    $('reopen').hidden = true;
    map?.resize();
  }

  $('radius').innerHTML = [...RADII.map(radius => `<button type="button" data-radius="${radius}">${radius} km</button>`),
    '<button type="button" data-radius="all">Toàn tỉnh/thành phố</button>'].join('');
  $('query').addEventListener('input', () => {
    state.query = $('query').value;
    cancelPick();
    showSidebar();
    if (mobile.matches && state.sheet === 'peek') setSheet('middle');
    render();
  });
  $('search-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!normalize(state.query)) return;
    const first = $('results').querySelector('.place-row');
    if (first) first.click();
    else navigate('/tim-kiem?q=' + encodeURIComponent(state.query));
  });
  $('radius').addEventListener('click', event => {
    const button = event.target.closest('[data-radius]');
    if (!button) return;
    state.radius = button.dataset.radius === 'all' ? null : Number(button.dataset.radius);
    render();
    fitResults();
  });
  $('layers').addEventListener('change', event => {
    const { layer } = event.target.dataset;
    if (!layer) return;
    state.layers[layer] = event.target.checked;
    render();
  });
  $('results').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { place, event: id, street, empty } = button.dataset;
    if (place) openDetail(place, compareMode ? 'compare' : 'map', button);
    if (id) openOccurrence(id, button);
    if (street) openStreet(street, null, button);
    if (empty === 'clear') { $('query').value = ''; $('query').dispatchEvent(new Event('input')); $('query').focus(); }
    if (empty === 'region') showLocationOptions();
  });
  $('locate').addEventListener('click', locateUser);
  $('map-locate').addEventListener('click', locateUser);
  $('zoom-in').addEventListener('click', () => map?.zoom(1));
  $('zoom-out').addEventListener('click', () => map?.zoom(-1));
  $('change-origin').addEventListener('click', () => {
    if ($('choices').hidden) showLocationOptions();
    else setChoices(false);
  });
  $('region-options').addEventListener('click', event => {
    const region = byRegion[event.target.closest('[data-region]')?.dataset.region];
    if (region) setOrigin(region.center, 'region', region.id);
  });
  $('pick').addEventListener('click', () => {
    if (!map || !$('map-loading').hidden || !$('map-alert').hidden) { setStatus('Bản đồ cần tải thành công để chọn điểm trực tiếp.', true); return; }
    state.request++;
    state.locating = false;
    state.picking = true;
    $('pick-hint').hidden = false;
    setStatus('');
    closeStreet();
    map.pick(true);
    if (mobile.matches) setSheet('peek');
    render();
  });
  $('cancel-pick').addEventListener('click', () => { cancelPick(); if (mobile.matches) setSheet('middle'); $('pick').focus(); });
  $('collapse').addEventListener('click', hideSidebar);
  $('reopen').addEventListener('click', () => { showSidebar(); $('locate').focus(); });
  $('about').addEventListener('click', () => { closeStreet(); $('info-dialog').showModal(); });
  $('reload-map').addEventListener('click', () => {
    delete $('map-alert').dataset.offline;
    if (!map) { startMap(); return; }
    if (map.contextLost()) {
      map.remove();
      map = undefined;
      focusOnLoad = state.selected?.coordinates;
      startMap();
      return;
    }
    mapStatus('', true, 1);
    map.retry();
  });
  window.addEventListener('offline', () => {
    $('map-alert').dataset.offline = 'true';
    mapStatus('Đã mất mạng. Bạn vẫn có thể đọc các câu chuyện đã tải.');
  });
  window.addEventListener('online', () => { if (active && !$('map-alert').hidden) $('reload-map').click(); });
  window.addEventListener('keydown', event => {
    if (!active || document.querySelector('dialog[open]')) return;
    if (event.key === '/' && !event.target.closest('input, textarea, [contenteditable]')) { event.preventDefault(); $('query').focus(); }
    if (event.key === 'Escape' && state.picking) $('cancel-pick').click();
    if (event.key === 'Escape' && state.street) {
      closeStreet();
      if (mobile.matches && state.sheet === 'peek') setSheet('middle');
    }
  });

  let gesture;
  const grip = $('sheet-grip');
  grip.addEventListener('pointerdown', event => {
    gesture = { start: event.clientY, delta: 0 };
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove', event => {
    if (!gesture) return;
    gesture.delta = event.clientY - gesture.start;
    document.querySelector('.sheet').style.setProperty('--drag', `${gesture.delta * 0.55}px`);
  });
  grip.addEventListener('pointerup', () => {
    if (!gesture) return;
    if (Math.abs(gesture.delta) > 22) {
      const levels = ['peek', 'middle', 'expanded'];
      const index = levels.indexOf(state.sheet) + (gesture.delta < 0 ? 1 : -1);
      setSheet(levels[Math.max(0, Math.min(2, index))]);
    }
    document.querySelector('.sheet').style.removeProperty('--drag');
    setTimeout(() => { gesture = null; }, 0);
  });
  grip.addEventListener('pointercancel', () => { gesture = null; document.querySelector('.sheet').style.removeProperty('--drag'); });
  grip.addEventListener('click', event => {
    if (event.detail && Math.abs(gesture?.delta ?? 0) > 22) return;
    setSheet(state.sheet === 'expanded' ? 'middle' : 'expanded');
  });
  mobile.addEventListener('change', () => { setSheet('middle'); showSidebar(); });
  new ResizeObserver(() => { if (active) map?.resize(); }).observe(document.querySelector('.map-area'));
  setSheet('middle');
  render();

  function activate(search) {
    active = true;
    map?.resize();
    if (navigator.onLine && !$('map-alert').hidden && $('map-alert').dataset.offline === 'true') $('reload-map').click();
    const incoming = new URLSearchParams(search);
    const place = byPlace[incoming.get('vi-tri') ?? incoming.get('dia-danh')];
    const street = byStreet[incoming.get('duong')];
    const event = byEvent[incoming.get('su-kien')];
    const eventRegion = event && (place?.region ?? byPlace[event.locations[0]?.[0]]?.region);
    const region = byRegion[incoming.get('khu-vuc') ?? street?.region ?? eventRegion];
    const comparing = incoming.get('xua-nay') === '1';
    const streetMode = Boolean(street || incoming.get('lop') === 'duong');
    const key = JSON.stringify([region?.id, comparing, streetMode, event?.id, incoming.get('chu-de')]);
    const hasMode = region || comparing || streetMode || event;
    if (!map && !openingMap && place && !hasMode) {
      const target = byRegion[place.region] ?? firstRegion;
      Object.assign(state, { origin: target.center, originName: target.centerName, region: target.id, radius: null });
      render();
    }
    if (hasMode && key !== routeKey) {
      params = incoming;
      compareMode = comparing;
      requestedEvent = event;
      state.layers = { places: !streetMode, events: !streetMode && !comparing, streets: streetMode };
      state.radius = null;
      $('map-heading').innerHTML = streetMode ? 'Chuyện kể từ<br> tên đường<span>.</span>' :
        comparing ? 'Một địa danh,<br> hai thời đại<span>.</span>' : 'Lịch sử ngay<br> quanh bạn<span>.</span>';
      $('map-intro').textContent = streetMode ? 'Chọn một tuyến đường để tìm hiểu nhân vật.' :
        comparing ? 'Xem địa danh có ảnh đối chiếu trên bản đồ.' : 'Khám phá câu chuyện ở những nơi bạn đi qua mỗi ngày.';
      const target = region ?? byRegion[place?.region] ?? byRegion[state.region];
      Object.assign(state, { origin: target.center, originName: target.centerName, region: target.id,
        mode: 'region', user: null, query: '' });
      $('query').value = '';
      render();
      if (!place && !street) fitResults();
      routeKey = key;
    }
    if (incoming.has('duong') && !street) setStatus('Không tìm thấy tuyến đường từ liên kết này.', true);
    if (place && !incoming.has('dia-danh')) focusPlace(place);
    if (street) {
      if (map) openStreet(street.id);
      else initialStreet = street.id;
    }
    if (incoming.get('kham-pha') === '1') $('locate').focus({ preventScroll: true });
    if (!map && $('map-alert').hidden) startMap();
  }

  return {
    activate,
    deactivate() {
      active = false;
      $('info-dialog').close();
      document.querySelector('.map-nav').open = false;
      cancelPick();
      if (state.locating) {
        state.request++;
        state.locating = false;
        render();
      }
      map?.suspend();
    },
    focusPlace,
    getDistance: place => distanceText(haversine(state.origin, place.coordinates)) + ' · Đường chim bay',
    locatePlace(place) {
      if (mobile.matches) setSheet('peek');
      focusPlace(place);
    },
    unknownPlace() { setStatus('Không tìm thấy địa danh từ liên kết này.', true); },
  };
}
