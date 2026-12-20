import originalPlaces from '../../quanh-ta/places.json' with { type: 'json' };
import portraits from './data/portraits.json' with { type: 'json' };
import placeAreas from './data/place-areas.json' with { type: 'json' };
import streets from './data/streets.json' with { type: 'json' };
import { additionalPlaces, events as authoredEvents, everyday, pairs, people as authoredPeople, periods, positionRoles, regions, sources, stories } from './data/editorial.js';
import { coreEvents, coreEventIds } from './data/core-events.js';
import { haversine, linesOf, normalize } from '../../quanh-ta/geography.js';

const index = rows => Object.assign(Object.create(null), Object.fromEntries(rows.map(row => [row.id, row])));
const unique = rows => [...new Map(rows.map(row => [row.url, row])).values()];
const sourcesFor = ids => ids.map(id => {
  const [label, url] = sources[id];
  return { label, url };
});

export { everyday, linesOf, pairs, periods, positionRoles, regions, stories, streets };
export const byRegion = index(regions);
export const byPeriod = index(periods);
export const byStory = index(stories);
export const byStreet = index(streets);
export const byPair = index(pairs.map(pair => ({ ...pair, id: pair.place })));
export const comparisonPhoto = place => portraits[byPair[place.id]?.currentMedia] ?? place.photo;
export const people = authoredPeople.map(person => ({
  ...person,
  photo: portraits[person.id],
  sources: sourcesFor(person.refs),
}));
export const byPerson = index(people);

const mappedLegacy = {
  'ngoc-son': 'nguyen', 'hoa-lo': 'doc-lap', 'nha-hat': 'doc-lap', 'bao-tang': 'can-dai',
  'o-quan': 'le-trung-hung', 'cot-co': 'nguyen', 'mot-cot': 'ly-tran', 'quan-thanh': 'le-trung-hung',
  'tran-quoc': 'le-trung-hung', 'co-loa': 'co-dai', hue: 'nguyen', 'hoi-an': 'le-trung-hung', 'my-son': 'ly-tran',
};
const legacyRoles = { 'Nơi diễn ra': 'exact', 'Di tích tại chỗ': 'extant', 'Điểm đại diện': 'representative',
  'Điểm tưởng niệm': 'memorial', 'Công trình dựng lại': 'changed' };
const addresses = {
  'ngoc-son': 'Đảo Ngọc, hồ Hoàn Kiếm, Hà Nội', 'hoa-lo': '1 phố Hỏa Lò, Hà Nội',
  'hang-ngang': '48 phố Hàng Ngang, Hà Nội', 'bac-bo-phu': '12 phố Ngô Quyền, Hà Nội',
  'nha-hat': '1 phố Tràng Tiền, Hà Nội', 'van-mieu': '58 phố Quốc Tử Giám, Hà Nội',
  'hoang-thanh': '19C phố Hoàng Diệu, Hà Nội', 'ba-dinh': 'Đường Hùng Vương, Hà Nội',
};
const original = originalPlaces.map(place => ({
  ...place,
  region: regions.find(region => region.name === place.city)?.id,
  address: addresses[place.id],
  directionsVerified: !['co-loa','my-son','hue','hoi-an','long-bien'].includes(place.id),
}));
export const places = [...original, ...additionalPlaces.map(place => ({
  ...place,
  city: byRegion[place.region].name,
  photo: portraits[place.id],
  geometry: placeAreas[place.id],
  people: [], aliases: [],
  sources: sourcesFor(place.refs),
  location: { source: place.coordinateSource, label: 'Nguồn vị trí hiện đại', note: place.today },
  directionsVerified: place.directionsVerified ?? true,
}))];
export const byPlace = index(places);

const legacyEvents = [...authoredEvents, ...original.filter(place => mappedLegacy[place.id]).map(place => ({
  id: place.id,
  name: place.event,
  date: place.date,
  period: mappedLegacy[place.id],
  context: place.context,
  significance: place.today,
  people: people.filter(person => place.people.some(name => [person.name, ...person.aliases].includes(name))).map(person => person.id),
  locations: [[place.id, legacyRoles[place.location.kind] || 'representative']],
  refs: [],
}))].map(event => ({
  ...event,
  sources: unique([...sourcesFor(event.refs), ...event.locations.flatMap(([id]) => byPlace[id].sources)]),
}));
const coreCatalog = coreEvents.map(event => ({
  id: event.id, name: event.title, date: event.date, period: event.period,
  context: event.summary, significance: event.conclusion.replace(/\[\[[^|]+\|([^\]]+)\]\]/g, '$1'),
  people: event.people, locations: event.locations, sources: event.sources, aliases: event.aliases, core: true,
}));
const coreById = index(coreCatalog);
export const events = [...legacyEvents.map(event => coreById[event.id] ?? event),
  ...coreCatalog.filter(event => !legacyEvents.some(previous => previous.id === event.id))];
export { coreEventIds };
export const byEvent = index(events);
export const occurrences = events.flatMap(event => event.locations.map(([id, role, geometry]) => ({
  id: `${event.id}:${id}`, event: event.id, place: id, role, name: event.name,
  region: byPlace[id].region, coordinates: byPlace[id].coordinates, geometry,
})));
export const eventsForPlace = id => occurrences.filter(location => location.place === id);
export const eventsForPerson = id => events.filter(event => event.people.includes(id));
export const placesForPerson = id => [...new Set(eventsForPerson(id).flatMap(event => event.locations
  .filter(([, role]) => role !== 'memorial' && role !== 'approximate').map(([place]) => place)))];
export const storySources = story => unique([...sourcesFor(story.refs), ...story.events.flatMap(id => byEvent[id].sources)]);

export const pathFor = {
  people: id => `/nhan-vat/${id}`,
  events: id => `/su-kien/${id}`,
  stories: id => `/chuyen-lich-su/${id}`,
  periods: id => `/thoi-ky/${id}`,
  streets: id => `/quanh-ta/?duong=${encodeURIComponent(id)}`,
  places: id => `/quanh-ta/?dia-danh=${encodeURIComponent(id)}`,
};
export const kinds = { people: 'Nhân vật', places: 'Địa danh', events: 'Sự kiện', streets: 'Tên đường', stories: 'Câu chuyện', periods: 'Thời kỳ' };

function searchable(kind, row, name, fields = []) {
  return { id: row.id, kind, name, href: pathFor[kind](row.id), normalizedName: normalize(name),
    keywords: normalize([name, ...fields].join(' ')), description: fields.find(Boolean) ?? '' };
}
const searchIndex = [
  ...people.map(row => searchable('people', row, row.name, [row.intro, ...row.aliases])),
  ...places.map(row => searchable('places', row, row.place, [row.city, row.historicPlace, ...row.aliases])),
  ...events.map(row => searchable('events', row, row.name, [row.date, ...(row.aliases ?? []), ...row.people.map(id => byPerson[id].name)])),
  ...streets.map(row => searchable('streets', row, row.name, [byRegion[row.region].name, byPerson[row.person].name, row.area])),
  ...stories.map(row => searchable('stories', row, row.title, [row.topic])),
  ...periods.map(row => searchable('periods', row, row.name, [row.years])),
];
export function searchHistory(query) {
  const value = normalize(query).slice(0, 160);
  if (!value) return [];
  const words = value.split(' ');
  const rank = row => row.normalizedName === value ? 0 : row.normalizedName.includes(value) ? 1 : 2;
  return searchIndex.filter(row => words.every(word => row.keywords.includes(word))).sort((a, b) => rank(a) - rank(b));
}

export function distanceToStreet(origin, geometry) {
  const scale = Math.cos(origin[1] * Math.PI / 180);
  let best = Infinity;
  for (const line of linesOf(geometry)) {
    for (let index = 1; index < line.length; index++) {
      const a = line[index - 1], b = line[index];
      const x = (b[0] - a[0]) * scale, y = b[1] - a[1];
      const lengthSquared = x * x + y * y;
      const fraction = lengthSquared ? Math.max(0, Math.min(1, ((origin[0] - a[0]) * scale * x + (origin[1] - a[1]) * y) / lengthSquared)) : 0;
      best = Math.min(best, haversine(origin, [a[0] + fraction * (b[0] - a[0]), a[1] + fraction * y]));
    }
  }
  return best;
}

export function explore({ origin, region, radius, query, layers, compare = false, theme = '' }) {
  const words = normalize(query).split(' ').filter(Boolean);
  const match = fields => {
    const value = normalize(fields.join(' '));
    return words.every(word => value.includes(word));
  };
  const filter = (rows, text, distanceTo) => rows.filter(row => {
    if (radius === null && row.region !== region) return false;
    return match(text(row));
  }).map(row => ({ ...row, distance: distanceTo(row) })).filter(row => radius === null || row.distance <= radius)
    .sort((a, b) => a.distance - b.distance);
  const pointDistance = row => haversine(origin, row.coordinates);
  const nearbyPlaces = layers.places ? filter(compare ? places.filter(place => byPair[place.id] && (!theme || byPair[place.id].theme === theme)) : places,
    row => [row.place, row.historicPlace, row.city, ...row.aliases, ...row.people, ...eventsForPlace(row.id).map(location => byEvent[location.event].name)], pointDistance) : [];
  const nearbyEvents = layers.events && !compare ? filter(occurrences,
    row => [row.name, byPlace[row.place].place, ...byEvent[row.event].people.map(id => byPerson[id].name)], pointDistance) : [];
  const nearbyStreets = layers.streets && !compare ? filter(streets, row => [row.name, byRegion[row.region].name, byPerson[row.person].name, ...byPerson[row.person].aliases],
    row => distanceToStreet(origin, row.geometry)) : [];
  return { places: nearbyPlaces, events: nearbyEvents, streets: nearbyStreets };
}
