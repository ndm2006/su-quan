export const labels = {
  event: 'Sự kiện', person: 'Nhân vật', period: 'Thời kỳ & triều đại',
  place: 'Địa danh', space: 'Không gian 3D', artifact: 'Hiện vật', lesson: 'Bài học',
};
export const normalize = (value = '') => value.toLocaleLowerCase('vi').normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
export function search(items, query, type = '') {
  const words = normalize(query).split(' ').filter(Boolean);
  return items.flatMap(item => {
    if (type && item.type !== type) return [];
    const title = normalize([item.title, item.aliases].filter(Boolean).join(' '));
    const details = normalize([item.summary, item.date, item.mapName, labels[item.type]].filter(Boolean).join(' '));
    const score = words.reduce((total, word) => total + (title.includes(word) ? 5 : details.includes(word) ? 1 : 0), 0);
    if (words.length && !words.every(word => title.includes(word) || details.includes(word))) return [];
    return [{ item, score }];
  }).sort((a, b) => b.score - a.score).map(result => result.item);
}
export const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
export const detailUrl = (id) => '/tu-lieu/' + encodeURIComponent(id);
export const withQuery = (path, key, value) => path + '?' + new URLSearchParams([[key, value]]);
export const icon = (name, size = 20) => {
  const paths = {
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
    corner:'<path d="M7 17 17 7M7 7h10v10"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    timeline:'<circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 12h4V6h4m-4 6v6h4"/>',
    map:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    box:'<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm-9 5 9 5 9-5m-9 5v10"/>',
    book:'<path d="M12 21V5c-3-2-6-2-10-1v16c5-1 7-1 10 1Zm0 0c3-2 5-2 10-1V4c-4-1-7-1-10 1"/>',
    columns:'<path d="M3 9h18L12 3 3 9Zm2 2v7m5-7v7m4-7v7m5-7v7M3 21h18"/>',
    chevron:'<path d="m9 6 6 6-6 6"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    minus:'<path d="M5 12h14"/>',
    undo:'<path d="M5 11a8 8 0 1 1 2 7M5 4v7h7"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  };
  return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || '') + '</svg>';
};
export const brand = `<svg aria-hidden="true" viewBox="0 0 40 40" width="39" height="39" fill="none" stroke="currentColor"><circle cx="20" cy="20" r="18"/><circle cx="20" cy="20" r="14"/><path d="m20 7 2.8 8.3 7.7-3.8-3.8 7.7L35 22l-9 .6 2 8.4-6-5.8-4 7.8-.7-8.6-8 3 4.8-6.8-7.5-4 8.4-.4L13 8l5.2 6.3Z" fill="currentColor" stroke="none"/><circle cx="20" cy="20" r="3" fill="#f7f4ed" stroke="none"/></svg>`;
