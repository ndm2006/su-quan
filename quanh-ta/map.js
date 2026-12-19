import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { circle, HANOI, linesOf } from './geography.js';
import { basemapStyle, mapFont } from './basemap.js';
import 'maplibre-gl/dist/maplibre-gl.css';

maplibregl.setWorkerUrl(workerUrl);
const burgundy = '#923d32';
const white = '#fffaf0';
const streetColor = '#246364';
const eventColor = '#a36619';
const empty = { type: 'FeatureCollection', features: [] };
const point = (coordinates, properties = {}) => ({ type: 'Feature', geometry: { type: 'Point', coordinates }, properties });
const collection = features => ({ type: 'FeatureCollection', features });

export function createMap({ center = HANOI, zoom = 12.9, onPlace, onEvent, onStreet, onStreetClose, onPick, onStatus }) {
  const map = new maplibregl.Map({
    container: 'map', style: basemapStyle, center, zoom, minZoom: 1, maxZoom: 19,
    dragRotate: false, pitchWithRotate: false, maxPitch: 0, attributionControl: false, trackResize: false,
  });
  map.getCanvas().setAttribute('aria-label', 'Bản đồ tương tác. Dùng phím mũi tên để di chuyển và phím cộng hoặc trừ để thu phóng.');
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 100 }), 'bottom-left');
  let ready = false;
  let hasRendered = false;
  let hasBasemapTile = false;
  let contextLost = false;
  let pickMode = false;
  let model;
  let timer;
  let hovered = '';
  let selectedStreet = '';
  let streetPopup;
  const focusMarkers = new Map();

  function showMarker(kind, coordinates, label) {
    let marker = focusMarkers.get(kind);
    if (!coordinates) {
      marker?.remove();
      focusMarkers.delete(kind);
      return;
    }
    if (!marker) {
      const element = document.createElement('div');
      element.className = `focus-marker focus-marker-${kind}`;
      element.setAttribute('role', 'img');
      marker = new maplibregl.Marker({ element }).setLngLat(coordinates).addTo(map);
      focusMarkers.set(kind, marker);
    }
    marker.setLngLat(coordinates);
    marker.getElement().setAttribute('aria-label', label);
  }

  function watchLoad() {
    clearTimeout(timer);
    if (hasRendered) return;
    timer = setTimeout(() => {
      if (!hasRendered) onStatus('Bản đồ tải chậm hoặc không kết nối được.');
    }, 10000);
  }

  function layers() {
    map.addSource('explore-area', { type: 'geojson', data: empty });
    map.addSource('places', { type: 'geojson', data: empty, cluster: true, clusterRadius: 26, clusterMaxZoom: 14 });
    for (const source of ['place-areas', 'events', 'streets']) map.addSource(source, { type: 'geojson', data: empty });
    const labels = map.getStyle().layers.find(layer => layer.type === 'symbol')?.id;
    map.addLayer({ id: 'area-fill', type: 'fill', source: 'explore-area', paint: { 'fill-color': '#ad6f53', 'fill-opacity': 0.065 } }, labels);
    map.addLayer({ id: 'area-ring', type: 'line', source: 'explore-area', paint: { 'line-color': '#a65e47', 'line-opacity': 0.55, 'line-width': 1.5, 'line-dasharray': [3, 3] } }, labels);
    map.addLayer({ id: 'place-area', type: 'fill', source: 'place-areas', paint: { 'fill-color': burgundy, 'fill-opacity': 0.16 } }, labels);
    map.addLayer({ id: 'place-outline', type: 'line', source: 'place-areas', paint: { 'line-color': burgundy, 'line-width': 2, 'line-opacity': 0.65 } }, labels);
    map.addLayer({ id: 'event-area', type: 'fill', source: 'events', filter: ['!=', ['geometry-type'], 'Point'], paint: { 'fill-color': eventColor, 'fill-opacity': 0.28 } }, labels);
    const streetLayout = { 'line-cap': 'round', 'line-join': 'round' };
    map.addLayer({ id: 'street-halo', type: 'line', source: 'streets', layout: streetLayout, paint: { 'line-color': white, 'line-width': 7 } });
    map.addLayer({ id: 'street-line', type: 'line', source: 'streets', layout: streetLayout, paint: { 'line-color': streetColor, 'line-width': 4 } });
    map.addLayer({ id: 'street-hit', type: 'line', source: 'streets', layout: streetLayout, paint: { 'line-color': streetColor, 'line-opacity': 0.01, 'line-width': 15 } });
    map.addLayer({ id: 'street-hover', type: 'line', source: 'streets', layout: streetLayout, filter: streetFilter(hovered), paint: { 'line-color': '#204545', 'line-width': 7 } });
    map.addLayer({ id: 'street-selected', type: 'line', source: 'streets', layout: streetLayout, filter: streetFilter(selectedStreet), paint: { 'line-color': '#122e35', 'line-width': 9 } });
    map.addLayer({ id: 'street-name', type: 'symbol', source: 'streets', filter: streetFilter(hovered), layout: {
      'symbol-placement': 'line-center', 'text-field': ['get', 'name'], 'text-font': mapFont, 'text-size': 13, 'text-allow-overlap': true },
    paint: { 'text-color': '#163c3c', 'text-halo-color': white, 'text-halo-width': 2 } });
    map.addLayer({ id: 'event-dot', type: 'circle', source: 'events', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-color': eventColor, 'circle-radius': 6, 'circle-stroke-color': white, 'circle-stroke-width': 2, 'circle-translate': [10, -9] } });
    map.addLayer({ id: 'clusters', type: 'circle', source: 'places', filter: ['has', 'point_count'], paint: { 'circle-color': burgundy, 'circle-radius': ['step', ['get', 'point_count'], 14, 7, 17, 12, 20], 'circle-stroke-color': white, 'circle-stroke-width': 2.5 } });
    map.addLayer({ id: 'cluster-count', type: 'symbol', source: 'places', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': mapFont, 'text-size': 12, 'text-allow-overlap': true }, paint: { 'text-color': white } });
    map.addLayer({ id: 'place-dot', type: 'circle', source: 'places', filter: ['!', ['has', 'point_count']], paint: { 'circle-color': burgundy, 'circle-radius': 8, 'circle-stroke-color': white, 'circle-stroke-width': 2.5 } });
    map.addLayer({ id: 'place-center', type: 'circle', source: 'places', filter: ['!', ['has', 'point_count']], paint: { 'circle-color': white, 'circle-radius': 2.1 } });
    ready = true;
    sync();
  }

  function sync(updateLayers = true) {
    if (!model) return;
    const { results: { places, events, streets }, origin, radius, selected, showOrigin, user } = model;
    showMarker('origin', showOrigin && !user ? origin : null, 'Điểm khám phá đã chọn');
    showMarker('selected', selected?.coordinates, selected?.place);
    showMarker('user', user, 'Vị trí của bạn');
    if (!ready || !updateLayers) return;
    map.getSource('explore-area').setData(collection(radius === null ? [] : [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [circle(origin, radius)] } }]));
    map.getSource('places').setData(collection(places.map(place => point(place.coordinates, { id: place.id }))));
    map.getSource('place-areas').setData(collection(places.filter(place => place.geometry).map(place =>
      ({ type: 'Feature', geometry: place.geometry, properties: { id: place.id } }))));
    map.getSource('events').setData(collection(events.map(event => event.geometry ?
      { type: 'Feature', geometry: event.geometry, properties: { id: event.id } } : point(event.coordinates, { id: event.id }))));
    map.getSource('streets').setData(collection(streets.map(street => ({
      type: 'Feature', id: street.id, geometry: street.geometry, properties: { id: street.id, name: street.name },
    }))));
  }

  const streetFilter = id => ['==', ['get', 'id'], id];
  function hoverStreet(id) {
    if (hovered === id) return;
    hovered = id;
    if (ready) for (const layer of ['street-hover', 'street-name']) map.setFilter(layer, streetFilter(id));
  }
  function clearStreet() { streetPopup?.remove(); }

  function handleMapClick(event) {
    if (pickMode) {
      const { lng, lat } = event.lngLat.wrap();
      onPick([lng, lat]);
      return;
    }
    if (!ready) return;
    const features = map.queryRenderedFeatures(event.point, { layers: ['place-dot', 'clusters', 'event-dot', 'event-area', 'street-hit', 'place-area'] });
    const place = features.find(feature => feature.layer.id === 'place-dot');
    const occurrence = features.find(feature => ['event-dot', 'event-area'].includes(feature.layer.id));
    const street = features.find(feature => feature.layer.id === 'street-hit');
    const area = features.find(feature => feature.layer.id === 'place-area');
    const cluster = features.find(feature => feature.layer.id === 'clusters');
    if (place) onPlace(place.properties.id);
    else if (occurrence) onEvent(occurrence.properties.id);
    else if (street) onStreet(street.properties.id, [event.lngLat.lng, event.lngLat.lat]);
    else if (cluster) {
      map.getSource('places').getClusterExpansionZoom(cluster.properties.cluster_id).then(zoom => {
        map.easeTo({ center: cluster.geometry.coordinates, zoom, duration: 350 });
      }).catch(() => {});
    } else if (area) onPlace(area.properties.id);
    else clearStreet();
  }

  map.on('style.load', () => {
    ready = false;
    layers();
  });
  map.on('sourcedata', event => {
    if (event.sourceId === 'openmaptiles' && event.tile?.hasData()) {
      hasBasemapTile = true;
    }
  });
  map.on('render', () => {
    if (!ready || !hasBasemapTile || hasRendered) return;
    hasRendered = true;
    clearTimeout(timer);
    onStatus('');
  });
  map.on('error', event => {
    if (['places', 'explore-area', 'events', 'place-areas', 'streets'].includes(event.sourceId)) return;
    const basemapUnavailable = event.sourceId === 'openmaptiles' && (!event.tile || hasRendered);
    if (!navigator.onLine || basemapUnavailable) {
      onStatus('Một phần bản đồ chưa tải được. Bạn vẫn có thể mở danh sách.');
    }
  });
  map.on('click', handleMapClick);
  map.on('mousemove', event => {
    const features = ready && !pickMode ? map.queryRenderedFeatures(event.point, { layers: ['place-dot', 'clusters', 'event-dot', 'event-area', 'street-hit', 'place-area'] }) : [];
    hoverStreet(features.find(feature => feature.layer.id === 'street-hit')?.properties.id ?? '');
    map.getCanvas().style.cursor = pickMode ? 'crosshair' : features.length ? 'pointer' : '';
  });
  map.getCanvas().addEventListener('mouseleave', () => hoverStreet(''));
  map.getCanvas().addEventListener('webglcontextlost', () => {
    contextLost = true;
    hasRendered = false;
    hasBasemapTile = false;
    clearTimeout(timer);
    onStatus('Bản đồ mất kết nối đồ họa. Bạn vẫn có thể đọc danh sách địa danh.');
  });
  map.getCanvas().addEventListener('webglcontextrestored', () => {
    contextLost = false;
    watchLoad();
  });
  watchLoad();

  return {
    update(next) {
      const updateLayers = next.results !== model?.results;
      model = next;
      sync(updateLayers);
    },
    zoom(delta) { map.easeTo({ zoom: map.getZoom() + delta, duration: 220 }); },
    resize() { map.resize(); },
    suspend() { map.stop(); },
    contextLost() { return contextLost; },
    remove() { clearTimeout(timer); map.remove(); },
    pick(active) { pickMode = active; if (active) hoverStreet(''); map.getCanvas().style.cursor = active ? 'crosshair' : ''; },
    clearStreet,
    street(street, anchor, node, trigger) {
      clearStreet();
      selectedStreet = street.id;
      if (ready) map.setFilter('street-selected', streetFilter(street.id));
      const lines = linesOf(street.geometry);
      const coordinates = lines.flat();
      const longest = lines.reduce((a, b) => a.length > b.length ? a : b);
      const target = anchor ?? longest[Math.floor(longest.length / 2)];
      const narrow = window.matchMedia('(max-width: 760px)').matches;
      const size = map.getContainer();
      const fits = coordinates.every(coord => {
        const p = map.project(coord);
        return p.x > 26 && p.x < size.clientWidth - 26 && p.y > 38 && p.y < size.clientHeight - (narrow ? 170 : 30);
      });
      if (!fits || map.getZoom() < 13) {
        const bounds = coordinates.reduce((acc, coord) => acc.extend(coord), new maplibregl.LngLatBounds());
        map.fitBounds(bounds, { padding: { top: 65, left: 38, right: 42, bottom: narrow ? 105 : 45 }, maxZoom: 16, duration: 480 });
      }
      const popup = new maplibregl.Popup({ closeOnClick: false, closeOnMove: false, maxWidth: '310px', focusAfterOpen: Boolean(trigger), closeButton: false })
        .setLngLat(target).setDOMContent(node).addTo(map);
      streetPopup = popup;
      popup.on('close', () => {
        if (streetPopup !== popup) return;
        streetPopup = undefined;
        selectedStreet = '';
        if (ready) map.setFilter('street-selected', streetFilter(''));
        if (trigger?.isConnected) trigger.focus({ preventScroll: true });
        onStreetClose?.();
      });
    },
    focus(coordinates, animate = true) {
      const sheet = document.querySelector('.sheet');
      const narrow = window.matchMedia('(max-width: 760px)').matches;
      const offset = [0, narrow ? -sheet.offsetHeight / 2 : 0];
      map.easeTo({ center: coordinates, zoom: Math.max(map.getZoom(), 15.2), duration: animate ? 420 : 0, offset });
    },
    fit(origin, radius) {
      const bounds = circle(origin, radius).reduce((acc, coord) => acc.extend(coord), new maplibregl.LngLatBounds());
      const bottom = window.matchMedia('(max-width: 760px)').matches ? 135 : 48;
      map.fitBounds(bounds, { padding: { top: 45, right: 45, bottom, left: 45 }, maxZoom: 15, duration: 550 });
    },
    fitRegion(origin, coords) {
      const bottom = window.matchMedia('(max-width: 760px)').matches ? 135 : 48;
      const bounds = [origin, ...coords].reduce((acc, coord) => acc.extend(coord), new maplibregl.LngLatBounds());
      map.fitBounds(bounds, { padding: { top: 55, right: 45, bottom, left: 45 }, maxZoom: 13.6, duration: 500 });
    },
    retry() {
      hasRendered = false;
      hasBasemapTile = false;
      ready = false;
      map.setStyle(basemapStyle, { diff: false });
      watchLoad();
    },
  };
}
