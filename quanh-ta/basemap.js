export const mapFont = ['Arial', 'sans-serif'];

const source = 'openmaptiles';
const name = ['coalesce', ['get', 'name:vi'], ['get', 'name'], ['get', 'name_en'], ''];
const classIs = (...classes) => ['in', ['get', 'class'], ['literal', classes]];
const mainRoads = classIs('motorway', 'trunk', 'primary', 'secondary', 'tertiary');
const smallerRoads = classIs('minor', 'service', 'track', 'path', 'living_street');
const lineLayout = { 'line-cap': 'round', 'line-join': 'round' };

const fill = (id, sourceLayer, minzoom, color, filter) => ({
  id, type: 'fill', source, 'source-layer': sourceLayer, minzoom,
  ...(filter ? { filter } : {}), paint: { 'fill-color': color },
});

const line = (id, sourceLayer, minzoom, paint, filter) => ({
  id, type: 'line', source, 'source-layer': sourceLayer, minzoom,
  ...(filter ? { filter } : {}), layout: lineLayout, paint,
});

const label = (id, sourceLayer, minzoom, size, filter, layout = {}, color = '#454a3e') => ({
  id, type: 'symbol', source, 'source-layer': sourceLayer, minzoom,
  ...(filter ? { filter } : {}),
  layout: { 'text-field': name, 'text-font': mapFont, 'text-size': size, ...layout },
  paint: { 'text-color': color, 'text-halo-color': '#faf7ee', 'text-halo-width': 1.2 },
});

const adminLevel = ['get', 'admin_level'];
const landBoundary = ['!=', ['get', 'maritime'], 1];
const ordinaryBoundary = ['all', landBoundary, ['!=', ['get', 'disputed'], 1], ['!', ['has', 'claimed_by']]];
const roadGeometry = ['==', ['geometry-type'], 'LineString'];
const streetLabel = { 'symbol-placement': 'line', 'symbol-spacing': 300 };

export const basemapStyle = {
  version: 8,
  sources: { [source]: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': '#f0ede3' } },
    fill('vegetation', 'landcover', 6, '#dce6cb', classIs('wood', 'grass', 'wetland')),
    fill('parks', 'park', 10, '#d8e6c5'),
    fill('water', 'water', 0, '#afcce6'),
    line('rivers', 'waterway', 8, {
      'line-color': '#a6c7e4', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.6, 16, 2.6],
    }),
    fill('building', 'building', 14, '#ddd7ca'),
    line('boundary_3', 'boundary', 6, { 'line-color': '#aba59c', 'line-width': 1, 'line-dasharray': [2, 2] },
      ['all', ordinaryBoundary, ['==', ['typeof', adminLevel], 'number'], ['>=', adminLevel, 3], ['<=', adminLevel, 6]]),
    line('boundary_2', 'boundary', 0, { 'line-color': '#837d78', 'line-width': 1.3 },
      ['all', ordinaryBoundary, ['==', adminLevel, 2]]),
    line('boundary_disputed', 'boundary', 0, { 'line-color': '#837d78', 'line-width': 1.3, 'line-dasharray': [2, 2] },
      ['all', landBoundary, ['==', ['get', 'disputed'], 1]]),
    line('roads-local', 'transportation', 11, {
      'line-color': '#fffdf8', 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 11, 0.4, 15, 2.4, 19, 9],
    }, ['all', roadGeometry, smallerRoads]),
    line('roads-main', 'transportation', 5, {
      'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], '#dfa76b', '#e9c78c'],
      'line-width': ['interpolate', ['exponential', 1.4], ['zoom'], 5, 0.5, 12, 1.6, 16, 4.5, 19, 13],
    }, ['all', roadGeometry, mainRoads]),
    label('highway-name-minor', 'transportation_name', 15, 11, smallerRoads, streetLabel),
    label('highway-name-major', 'transportation_name', 12, 12, mainRoads, streetLabel),
    label('waterway-name', 'waterway', 12, 11, classIs('river', 'canal'), streetLabel, '#416985'),
    label('water-name', 'water_name', 9, 11, ['==', ['geometry-type'], 'Point'], {}, '#416985'),
    label('settlements', 'place', 10, 11, classIs('town', 'village', 'suburb', 'quarter', 'neighbourhood')),
    label('city-name', 'place', 4, ['interpolate', ['linear'], ['zoom'], 4, 11, 13, 17], classIs('city')),
    label('region-name', 'place', 5, 11, classIs('state', 'province')),
    label('label_country_1', 'place', 1, ['interpolate', ['linear'], ['zoom'], 1, 10, 7, 15], classIs('country')),
  ],
};
