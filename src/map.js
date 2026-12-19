import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { escape as e, icon, labels, search, detailUrl, withQuery } from './catalog.js';

const overview = [[21.101,105.859],[21.123,105.89]];
const area = L.latLngBounds(overview).pad(.38);
const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const basemap = () => fetch('/media/coloa.geojson').then(response => {
  if (!response.ok) throw new Error('Missing basemap');
  return response.json();
});
const styles = {
  field: { stroke:false, fillColor:'#bdca9f', fillOpacity:.54 },
  water: { color:'#759a9b', weight:1, fillColor:'#83b0b1', fillOpacity:.74 },
  stream: { color:'#77a5a7', weight:2 },
  road: { color:'#fffdf3', weight:2.2, opacity:.96 },
  main: { color:'#c0986d', weight:3 },
};
function setup(element, status) {
  const map = L.map(element,{scrollWheelZoom:false, minZoom:12,maxZoom:18,maxBounds:area,maxBoundsViscosity:.85});
  map.setView([21.111,105.874],14);
  map.attributionControl.setPrefix(false);
  map.attributionControl.addAttribution(attribution);
  L.control.scale({imperial:false}).addTo(map);
  let active = true;
  basemap().then(collection => {
    if(active) L.geoJSON(collection,{interactive:false,style:feature => styles[feature.properties.kind]}).addTo(map);
  }).catch(() => {
    if(active) status.textContent = 'Không tải được bản đồ nền. Tọa độ và ghim vẫn khả dụng.';
  });
  const observer = new ResizeObserver(() => map.invalidateSize({pan:false}));
  observer.observe(element);
  return { map, close:() => { active = false; observer.disconnect(); map.remove(); } };
}
function pin(place, title, selected = false) {
  return L.marker(place.coords,{
    alt:title, title, keyboard:true, riseOnHover:true,
    icon:L.divIcon({
      html:icon('map',15), className:`map-pin ${place.precision}${selected?' selected':''}`,
      iconSize:[28,28], iconAnchor:[14,14],
    }),
  });
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const certainty = place => place.precision === 'verified' ? 'Vị trí đã xác minh' : 'Vị trí đại diện';

export function mountMini(element,place) {
  const status = document.createElement('p');
  status.setAttribute('role','status');
  element.after(status);
  const { map, close } = setup(element,status);
  map.setView(place.coords,15);
  pin(place,place.title,true).addTo(map).bindTooltip(e(place.title));
  return () => { close(); status.remove(); };
}

export function mountAtlas(root,data,id) {
  const byId = new Map(data.entities.map(item => [item.id,item]));
  const rows = data.entities.filter(item => item.coords || item.place);
  const locationOf = item => item.coords ? item : byId.get(item.place);
  root.removeAttribute('aria-live');
  root.innerHTML = `<div class="atlas"><aside class="map-sidebar">
    <label>Tìm sự kiện hoặc địa danh <input type="search" id="map-query" placeholder="Ví dụ · Ma Tre"></label>
    <div class="map-filters"><label>Loại <select id="map-type" aria-label="Loại"><option value="">Tất cả</option><option value="event">Sự kiện</option><option value="place">Địa danh</option></select></label>
    <label>Thời kỳ sự kiện <select id="map-era" aria-label="Thời kỳ sự kiện"><option value="">Tất cả</option>${data.eras.map(era=>`<option value="${era.id}">${e(era.title)}</option>`).join('')}</select></label></div>
    <div id="map-results" class="map-results"></div><div id="map-info" class="map-info" aria-live="polite"></div></aside>
    <div id="atlas-map" class="map-display" aria-label="Bản đồ tương tác khu vực Cổ Loa"></div></div>
    <div class="map-key"><span><i></i>Địa điểm xác minh</span><span><i class="approx"></i>Điểm đại diện</span><span>Dữ liệu nền tập trung quanh Cổ Loa</span></div><p id="map-status" role="status"></p>`;
  const query = root.querySelector('#map-query'), type = root.querySelector('#map-type'), era = root.querySelector('#map-era');
  const results = root.querySelector('#map-results'), info = root.querySelector('#map-info');
  const { map, close } = setup(root.querySelector('#atlas-map'),root.querySelector('#map-status'));
  const layer = L.layerGroup().addTo(map);
  let chosen = rows.find(item => item.id === id) || rows[0];
  let visible = rows;
  let markers = new Map();

  function show(item, fly = true) {
    chosen = item;
    for(const button of results.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.value === item?.id));
    for(const [placeId, marker] of markers) marker.getElement()?.classList.toggle('selected',Boolean(item && locationOf(item).id === placeId));
    if(!item) { info.innerHTML = '<p>Chọn một kết quả để xem thông tin.</p>'; return; }
    const place = locationOf(item);
    info.innerHTML = `<span class="eyebrow">${certainty(place)}</span><h2>${e(item.title)}</h2><p>${e(item.summary)}</p>
      <p><strong>Ngày nay</strong> · ${e(place.mapName)}</p>
      <div class="aside-links"><a class="text-link" href="${detailUrl(item.id)}">Đọc tư liệu ${icon('arrow',16)}</a>
      ${item.year ? `<a class="text-link" href="${withQuery('/dong-thoi-gian','moc',item.id)}">Dòng thời gian ${icon('arrow',16)}</a>` : ''}</div>`;
    if(fly) map.flyTo(place.coords,16,{animate:!reduced(), duration:.55});
  }
  function filter() {
    const places = new Map();
    const matched = search(rows.map(item => ({...item, mapName:locationOf(item).mapName + ' ' + locationOf(item).title})),query.value,type.value);
    visible = matched.filter(item => !era.value || item.era === era.value);
    results.innerHTML = visible.length ? visible.map(item => `<button type="button" value="${item.id}">${e(item.title)}<small>${labels[item.type]} · ${e(item.date)}</small></button>`).join('') : '<p role="status">Không có điểm phù hợp với bộ lọc.</p>';
    layer.clearLayers();
    markers = new Map();
    for(const item of visible) {
      const place = locationOf(item);
      if(!places.has(place.id)) places.set(place.id,{place,items:[]});
      places.get(place.id).items.push(item);
    }
    for(const {place, items} of places.values()) {
      const marker = pin(place,place.title).addTo(layer).bindTooltip(e(place.title),{
        permanent:true,direction:place.precision === 'verified' ? 'top' : 'bottom',
        offset:[0,place.precision === 'verified' ? -15 : 15],
      });
      markers.set(place.id,marker);
      marker.on('click',() => {
        const previous = items.findIndex(item => item.id === chosen?.id);
        show(items[(previous+1)%items.length]);
      });
    }
    show(visible.find(item=>item.id === chosen?.id)||visible[0],false);
    if(visible.length === 1) map.setView(locationOf(visible[0]).coords,16,{animate:false});
    else if(visible.length > 1) map.fitBounds([...places.values()].map(({place})=>place.coords),{maxZoom:15,padding:[40,40],animate:false});
  }
  results.addEventListener('click',event => {
    const button = event.target.closest('button[value]');
    if(button) show(visible.find(item=>item.id === button.value));
  });
  query.addEventListener('input',filter);
  type.addEventListener('change',filter);
  era.addEventListener('change',filter);
  filter();
  if(id && chosen) map.setView(locationOf(chosen).coords,16,{animate:false});
  return close;
}
