import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { haversine, HANOI, normalize, circle } from '../quanh-ta/geography.js';
import { byEvent, byPeriod, byPerson, byPlace, byRegion, comparisonPhoto, distanceToStreet, events, explore, linesOf,
  occurrences, pairs, people, periods, places, positionRoles, regions, searchHistory, stories, storySources, streets } from '../src/history/catalog.js';

assert.equal(normalize('  ĐỀN Ngọc-Sơn '), 'den ngoc son');
assert.equal(haversine(HANOI, HANOI), 0);
assert(Math.abs(haversine([0, 0], [1, 0]) - 111.195) < 0.001);
assert(Math.abs(haversine([179.5, 0], [-179.5, 0]) - 111.195) < 0.001);
assert(circle(HANOI, 5).every(coord => Math.abs(haversine(HANOI, coord) - 5) < 0.001));
assert.equal(distanceToStreet([105, 21], null), Infinity);
assert.equal(distanceToStreet([105, 21], { type: 'MultiLineString', coordinates: [[[104.9, 21], [105.1, 21]]] }), 0);
assert.equal(linesOf({ type: 'Point', coordinates: [105, 21] }).length, 0);

const layers = { places: true, events: true, streets: true };
const scopes = regions.map(region => explore({ origin: region.center, region: region.id, radius: null, query: '', layers }));
scopes.forEach((result, i) => Object.values(result).flat().forEach(row => assert.equal(row.region, regions[i].id)));
assert(scopes[1].places.some(place => place.id === 'hoa-lu'));
const search = radius => explore({ origin: HANOI, region: 'ha-noi', radius, query: '', layers });
assert(search(1).places.length < search(5).places.length);
assert(search(1).streets.length < search(10).streets.length);
assert(search(5).streets.every(street => street.distance <= 5));
assert.deepEqual(explore({ origin: HANOI, region: 'ha-noi', radius: 5, query: 'khong-co-o-day', layers }), { places: [], streets: [], events: [] });
assert(Object.values(explore({ origin: HANOI, region: 'ha-noi', radius: 5, query: '', layers: {} })).every(rows => rows.length === 0));

for (const rows of [people, events, places, stories, streets, periods, regions]) {
  assert.equal(rows.length, new Set(rows.map(row => row.id)).size);
  assert(rows.every(row => /^[a-z\d]+(?:-[a-z\d]+)*$/.test(row.id)));
}
assert.equal(byPerson.constructor, undefined);
assert.equal(people.length, 12);
assert(events.length >= 16);
assert(places.length >= 20);
assert(streets.filter(street => street.region === 'ha-noi').length >= 11);

function checkCoordinates(coordinates) {
  const [lng, lat] = coordinates;
  assert(Number.isFinite(lng) && Number.isFinite(lat) && lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90);
}
function checkSources(rows) {
  assert(rows.length);
  for (const source of rows) assert(source.label && new URL(source.url).protocol === 'https:');
}
async function checkMedia(photo) {
  if (!photo?.file) return;
  assert(photo.source && photo.author && photo.license);
  const relative = photo.file.startsWith('media/') ? photo.file : 'quanh-ta-media/' + photo.file;
  await access(new URL('../public/' + relative, import.meta.url));
}

for (const place of places) {
  assert(byRegion[place.region] && place.place && place.historicPlace && place.location.source);
  checkCoordinates(place.coordinates);
  checkSources(place.sources);
  for (const polygon of place.geometry ? [place.geometry] : []) {
    assert.equal(polygon.type, 'Polygon');
    polygon.coordinates.forEach(ring => {
      assert(ring.length >= 4);
      assert.deepEqual(ring[0], ring.at(-1));
      ring.forEach(checkCoordinates);
    });
  }
  await checkMedia(place.photo);
  await checkMedia(place.archive);
}
for (const person of people) {
  assert(byPeriod[person.period] && person.related.every(id => byPerson[id]));
  checkSources(person.sources);
  await checkMedia(person.photo);
}
for (const event of events) {
  assert(byPeriod[event.period] && event.people.every(id => byPerson[id]));
  assert(event.locations.length && event.locations.every(([id, role]) => byPlace[id] && positionRoles[role]));
  checkSources(event.sources);
}
assert.equal(new Set(occurrences.map(row => row.id)).size, occurrences.length);
assert(byEvent['doi-do'].locations.length > 1);
assert(occurrences.some(row => row.role === 'exact') && occurrences.some(row => row.role === 'memorial') && occurrences.some(row => row.role === 'approximate'));

const osmWayIds = new Set();
for (const street of streets) {
  assert(byPerson[street.person] && byRegion[street.region] && street.source);
  assert(street.osmWays.length || street.tiles.length);
  for (const way of street.osmWays) {
    assert.match(way, /^\d+$/);
    assert(!osmWayIds.has(way));
    osmWayIds.add(way);
  }
  for (const tile of street.tiles) assert(tile.startsWith('https://tiles.openfreemap.org/') && tile.endsWith('.pbf'));
  const lines = linesOf(street.geometry);
  assert(lines.length && lines.every(line => line.length >= 2));
  lines.flat().forEach(checkCoordinates);
}
const twins = streets.filter(street => street.name.endsWith('Đinh Tiên Hoàng'));
assert.equal(twins.length, 2);
assert.notEqual(twins[0].id, twins[1].id);
assert.notEqual(twins[0].region, twins[1].region);
for (const pair of pairs) {
  assert(byPlace[pair.place]?.archive?.file);
  assert(comparisonPhoto(byPlace[pair.place])?.file);
  await checkMedia(comparisonPhoto(byPlace[pair.place]));
}
assert(pairs.every(pair => pair.mode === 'composite'));
for (const story of stories) {
  assert(byPlace[story.cover] && story.places.every(id => byPlace[id]));
  assert(story.people.every(id => byPerson[id]) && story.events.every(id => byEvent[id]));
  assert(story.sections.length && story.today);
  checkSources(storySources(story));
}

for (const query of ['Phan Bội Châu', 'phan boi chau', 'PHAN BOI CHAU']) {
  assert(searchHistory(query).some(result => result.id === 'phan-boi-chau' && result.kind === 'people'));
}
assert(searchHistory('phan chu trinh').some(result => result.kind === 'people' && result.id === 'phan-chau-trinh'));
assert(searchHistory('Phố Đinh Tiên Hoàng').some(result => result.kind === 'streets' && result.id === 'ha-noi-dinh-tien-hoang'));
assert.equal(searchHistory('zzzzzzz').length, 0);
const started = performance.now();
for (let i = 0; i < 500; i++) searchHistory(['dinh','nguyen trai','ly tran','long bien'][i % 4]);
const elapsed = performance.now() - started;
assert(elapsed / 500 < 500);
console.log(`UNIT PASS · ${people.length} nhân vật, ${places.length} địa danh, ${events.length} sự kiện, ${streets.length} tuyến, ${pairs.length} cặp ảnh, ${stories.length} câu chuyện`);
console.log(`SEARCH PASS · 500 truy vấn trong Node ${process.version}, dữ liệu sẵn trong RAM, không dùng mạng · ${elapsed.toFixed(1)} ms tổng, ${(elapsed / 500).toFixed(3)} ms/truy vấn`);
