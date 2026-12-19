export const RADII = [1, 5, 10, 20, 50];
export const HANOI = [105.8523, 21.0288];
const EARTH_KM = 6371.0088;
const radians = degrees => degrees * Math.PI / 180;
const degrees = value => value * 180 / Math.PI;

export function haversine([lngA, latA], [lngB, latB]) {
  const arc = Math.sin(radians(latB - latA) / 2) ** 2 +
    Math.cos(radians(latA)) * Math.cos(radians(latB)) * Math.sin(radians(lngB - lngA) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(Math.min(1, arc)));
}

export function circle([lng, lat], km) {
  const latitude = radians(lat);
  const distance = km / EARTH_KM;
  const ring = Array.from({ length: 72 }, (_, index) => {
    const angle = -index * Math.PI / 36;
    const nextLat = Math.asin(Math.sin(latitude) * Math.cos(distance) + Math.cos(latitude) * Math.sin(distance) * Math.cos(angle));
    const deltaLng = Math.atan2(Math.sin(angle) * Math.sin(distance) * Math.cos(latitude), Math.cos(distance) - Math.sin(latitude) * Math.sin(nextLat));
    return [lng + degrees(deltaLng), degrees(nextLat)];
  });
  return [...ring, ring[0]];
}

export function normalize(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd').replace(/[^a-z\d]+/g, ' ').trim();
}

export function linesOf(geometry) {
  if (geometry?.type === 'LineString') return [geometry.coordinates];
  if (geometry?.type === 'MultiLineString') return geometry.coordinates;
  return [];
}

export function nearby(records, origin, radius, query) {
  const words = normalize(query).split(' ').filter(Boolean);
  return records.map(place => ({ ...place, distance: haversine(origin, place.coordinates) }))
    .filter(place => words.length ? words.every(word => place.searchText.includes(word)) : place.distance <= radius)
    .sort((first, second) => first.distance - second.distance);
}
