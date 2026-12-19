import { escape as e } from '../history/components.js';
import { positionRoles } from '../history/catalog.js';

const commands = [
  { type: 'paragraph', name: 'Text', label: 'Văn bản', help: 'Viết đoạn văn bình thường.', icon: 'T' },
  { type: 'heading', name: 'Heading', label: 'Tiêu đề mục', help: 'Chia thân bài thành các phần dễ đọc.', icon: 'H' },
  { type: 'quote', name: 'Quote', label: 'Trích dẫn', help: 'Làm nổi bật lời trích hoặc câu hỏi.', icon: '❝' },
  { type: 'timeline', name: 'Timeline', label: 'Dòng thời gian', help: 'Mỗi dòng nhập năm | sự kiện.', icon: '≡' },
  { type: 'related', name: 'Related', label: 'Nội dung liên quan', help: 'Chọn hồ sơ cho phần Tìm hiểu thêm ở cuối bài.', icon: '↗' },
  { type: 'image', name: 'Image', label: 'Ảnh tư liệu', help: 'Chọn ảnh có nguồn từ thư viện.', icon: '▧' },
  { type: 'comparison', name: 'Compare', label: 'Ảnh xưa và nay', help: 'Chọn ảnh so sánh 16:9 đã ghép trong thư viện.', icon: '◫' },
  { type: 'map', name: 'Map', label: 'Bản đồ', help: 'Gắn vị trí địa danh vào nội dung.', icon: '⌖' }
];
const embedTypes = new Set(['image', 'comparison', 'map']);
const matchText = value => value.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
const makeBlock = (type = 'paragraph', text = '', citations = []) => ({ type, text, citations });
const placeholder = type => ({ heading: 'Tiêu đề chương', quote: 'Nhập trích dẫn…', timeline: '1070 | Một sự kiện lịch sử', related: 'Gõ @ để liên kết hồ sơ', paragraph: 'Viết tiếp hoặc gõ / để chèn nội dung…' })[type] || 'Viết nội dung…';

// Measure the actual wrapped line under the caret so commands also work inside long paragraphs.
function caretBounds(area, position) {
  const bounds = area.getBoundingClientRect(), style = getComputedStyle(area);
  const mirror = document.createElement('div');
  Object.assign(mirror.style, { position: 'fixed', left: '-10000px', top: '0', visibility: 'hidden', width: `${bounds.width}px`, boxSizing: style.boxSizing, padding: style.padding, border: style.border, font: style.font, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordBreak: style.wordBreak, tabSize: style.tabSize });
  mirror.append(document.createTextNode(area.value.slice(0, position)));
  const marker = document.createElement('span'); marker.textContent = '\u200b'; mirror.append(marker, document.createTextNode(area.value.slice(position)));
  document.body.append(mirror);
  const measured = marker.getBoundingClientRect(), origin = mirror.getBoundingClientRect();
  const caret = { x: bounds.left + measured.left - origin.left - area.scrollLeft, y: bounds.top + measured.top - origin.top - area.scrollTop, height: parseFloat(style.lineHeight) || measured.height || 24 };
  mirror.remove(); return caret;
}

export function mountComposer(container, doc, options) {
  let slash = null;
  let suppressedSlash = null;
  if (!doc.blocks.length) doc.blocks.push(makeBlock());
  if (embedTypes.has(doc.blocks.at(-1)?.type)) doc.blocks.push(makeBlock());
  const body = () => container.querySelector('.composer-body');
  const menu = () => container.querySelector('.composer-menu');
  const areaAt = index => body().querySelector(`textarea[data-block="${index}"]`);
  const rowAt = index => body().querySelector(`[data-composer-row="${index}"]`);
  const resize = area => { area.style.height = 'auto'; area.style.height = `${Math.max(area.scrollHeight, 35)}px`; };
  const focus = (index, position) => {
    const row = rowAt(index), area = areaAt(index);
    if (!row) return;
    if (area) { area.focus({ preventScroll: true }); const caret = position ?? area.value.length; area.setSelectionRange(caret, caret); }
    else row.querySelector('select,button,input')?.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'nearest' });
  };
  function renderRows() {
    closeMenu();
    if (!doc.blocks.length || embedTypes.has(doc.blocks.at(-1)?.type)) doc.blocks.push(makeBlock());
    body().innerHTML = doc.blocks.map((block, index) => {
      const type = commands.find(item => item.type === block.type) ?? commands[0];
      const embed = embedTypes.has(block.type);
      const mapControls = `<label>Địa danh<select aria-label="Chọn địa danh" data-block="${index}" data-prop="text">${options.placeOptions(block.text, block.type)}</select></label><label>Vai trò lịch sử<select data-block="${index}" data-prop="mapRole"><option value="">Không chỉ định</option>${Object.entries(positionRoles).map(([key, label]) => `<option value="${key}"${block.mapRole === key ? ' selected' : ''}>${e(label)}</option>`).join('')}</select></label>`;
      const content = embed ? `<div class="composer-embed"><p class="composer-embed-label">${type.icon} ${type.label}</p>${['image','comparison'].includes(block.type) ? options.imageMarkup(block.text, index, false, block.type) : mapControls}</div>` : `<textarea class="composer-text composer-${block.type}" data-block="${index}" data-prop="text" aria-label="${e(type.label)} ${index + 1}" rows="1" placeholder="${e(placeholder(block.type))}">${e(block.text)}</textarea><button class="composer-link-selection" type="button" data-compose="link" data-index="${index}" hidden>Gắn liên kết ↗</button>`;
      return `<div class="composer-row" data-composer-row="${index}" data-type="${block.type}"><div class="composer-gutter"><button type="button" class="composer-handle" title="Tùy chọn nội dung" aria-label="Tùy chọn ${e(type.label)} ${index + 1}" data-compose="tools" data-index="${index}">⋮⋮</button></div><div class="composer-content">${content}<div class="composer-tools" hidden><span class="composer-type">${type.label}</span>${embed ? '' : `<button type="button" data-compose="link" data-index="${index}">Chèn liên kết @</button><label>Nguồn <input aria-label="Số thứ tự nguồn" data-block="${index}" data-prop="citations" placeholder="1, 2" value="${e((block.citations ?? []).join(', '))}"></label>`}<button type="button" data-compose="up" data-index="${index}" aria-label="Di chuyển lên">↑</button><button type="button" data-compose="down" data-index="${index}" aria-label="Di chuyển xuống">↓</button><button type="button" data-compose="remove" data-index="${index}">Xóa</button></div></div></div>`;
    }).join('');
    body().querySelectorAll('textarea.composer-text').forEach(resize);
  }
  function closeMenu() { if (!menu()) return; menu().hidden = true; slash = null; }
  function refreshMenu(area, explicitStart) {
    const caret = area.selectionStart;
    const prefix = area.value.slice(0, caret);
    const activeStart = explicitStart ?? (slash?.area === area ? slash.start : null);
    const activeQuery = activeStart !== null && activeStart !== undefined && prefix[activeStart] === '/' ? prefix.slice(activeStart + 1) : null;
    const match = activeQuery !== null && /^[^\s\/]{0,30}$/u.test(activeQuery) ? [null, activeQuery] : prefix.match(/(?:^|\s)\/([^\s\/]{0,30})$/u);
    if (!match || area.selectionStart !== area.selectionEnd) { closeMenu(); return; }
    const start = caret - match[1].length - 1;
    if (suppressedSlash?.area === area && suppressedSlash.start === start) { closeMenu(); return; }
    const query = matchText(match[1]);
    const filtered = commands.filter(item => matchText(`${item.name} ${item.label} ${item.help}`).includes(query));
    const index = Number(area.dataset.block);
    const highlight = slash?.index === index && slash?.start === start && slash?.query === query ? Math.min(slash.highlight, filtered.length - 1) : 0;
    slash = { area, index, start, end: caret, query, filtered, highlight };
    menu().innerHTML = `<p class="composer-menu-title">Chèn nội dung <span>↑ ↓ · Enter · Esc</span></p>${filtered.map((item, i) => `<button type="button" data-command="${item.type}" class="${i === highlight ? 'is-highlighted' : ''}"><span class="composer-command-icon">${item.icon}</span><span><strong>${item.label} <small>/${item.name}</small></strong><small>${item.help}</small></span></button>`).join('') || '<p class="composer-menu-empty">Không tìm thấy lệnh.</p>'}`;
    menu().hidden = false;
    const host = container.getBoundingClientRect(), anchor = caretBounds(area, start);
    const width = menu().offsetWidth, height = menu().offsetHeight, below = window.innerHeight - anchor.y - anchor.height;
    menu().style.left = `${Math.max(0, Math.min(anchor.x - host.left, host.width - width))}px`;
    menu().style.top = `${below < Math.min(height, 260) && anchor.y > height + 80 ? anchor.y - host.top - height - 4 : anchor.y + anchor.height - host.top + 5}px`;
  }
  function applyCommand(type) {
    if (!slash) return;
    const { area, index, start, end } = slash, original = doc.blocks[index];
    const before = area.value.slice(0, start), after = area.value.slice(end);
    if (type === 'related') {
      original.text = before + after;
      area.value = original.text; resize(area); closeMenu(); options.changed(); options.related(); return;
    }
    const blocks = [];
    if (before.trim()) blocks.push(makeBlock(original.type, before.trimEnd(), original.citations ?? []));
    const commandIndex = index + blocks.length;
    blocks.push(makeBlock(type, embedTypes.has(type) ? '' : after, before.trim() ? [] : original.citations ?? []));
    if (embedTypes.has(type)) blocks.push(makeBlock('paragraph', after));
    doc.blocks.splice(index, 1, ...blocks);
    suppressedSlash = null; renderRows(); options.changed(); focus(commandIndex, 0);
  }
  function putAfter(index, block = makeBlock()) { doc.blocks.splice(index + 1, 0, block); renderRows(); options.changed(); focus(index + 1, 0); }
  container.innerHTML = '<div class="composer-body" role="group" aria-label="Nội dung bài viết"></div><div class="composer-menu" hidden></div>';
  renderRows();
  container.addEventListener('input', event => {
    const field = event.target;
    if (field.dataset.prop === 'mapRole') { doc.blocks[Number(field.dataset.block)].mapRole = field.value; options.changed(); return; }
    if (field.dataset.block === undefined || field.dataset.prop !== 'text') return;
    const block = doc.blocks[Number(field.dataset.block)];
    block.text = field.value;
    options.changed();
    if (field.matches('textarea.composer-text')) {
      resize(field);
      if (event.isComposing) return;
      suppressedSlash = null;
      if (event.data === '@') { closeMenu(); options.reference(Number(field.dataset.block), field.selectionStart - 1); }
      else refreshMenu(field, event.data === '/' ? field.selectionStart - 1 : undefined);
    } else if (block.type === 'image') renderRows();
  });
  container.addEventListener('compositionend', event => { if (event.target.matches('.composer-text')) refreshMenu(event.target); });
  container.addEventListener('keydown', event => {
    const area = event.target;
    if (!area.matches('textarea.composer-text') || event.isComposing) return;
    const index = Number(area.dataset.block), block = doc.blocks[index];
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); closeMenu(); options.reference(index); return; }
    if (slash && slash.area === area) {
      if (event.key === 'Escape') { event.preventDefault(); suppressedSlash = { area, start: slash.start }; closeMenu(); return; }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault(); if (!slash.filtered.length) return;
        slash.highlight = (slash.highlight + (event.key === 'ArrowDown' ? 1 : -1) + slash.filtered.length) % slash.filtered.length;
        const buttons = menu().querySelectorAll('[data-command]'); buttons.forEach((button, i) => button.classList.toggle('is-highlighted', i === slash.highlight)); buttons[slash.highlight]?.scrollIntoView({ block: 'nearest' }); return;
      }
      if ((event.key === 'Enter' || event.key === 'Tab') && slash.filtered.length) { event.preventDefault(); applyCommand(slash.filtered[slash.highlight].type); return; }
    }
    if (event.key === 'Enter' && !event.shiftKey && (!['timeline','related'].includes(block.type) || (area.selectionStart === area.value.length && area.value.endsWith('\n')))) {
      event.preventDefault(); const before = area.value.slice(0, area.selectionStart), after = area.value.slice(area.selectionEnd);
      block.text = before; putAfter(index, makeBlock('paragraph', after)); return;
    }
    if (event.key === 'Backspace' && area.selectionStart === 0 && area.selectionEnd === 0 && index > 0) {
      const previous = doc.blocks[index - 1];
      if (!embedTypes.has(previous.type) && !embedTypes.has(block.type)) {
        event.preventDefault(); const position = previous.text.length;
        previous.text += block.text; previous.citations = [...new Set([...(previous.citations ?? []), ...(block.citations ?? [])])]; doc.blocks.splice(index, 1); renderRows(); options.changed(); focus(index - 1, position);
      } else if (!area.value) { event.preventDefault(); doc.blocks.splice(index, 1); renderRows(); options.changed(); focus(index - 1); }
    }
    if (event.key === 'ArrowUp' && area.selectionStart === 0 && index > 0) { event.preventDefault(); focus(index - 1); }
    if (event.key === 'ArrowDown' && area.selectionStart === area.value.length && index < doc.blocks.length - 1) { event.preventDefault(); focus(index + 1, 0); }
  });
  container.addEventListener('mousedown', event => { if (event.target.closest('[data-command],.composer-link-selection')) event.preventDefault(); });
  const selectedLink = event => {
    const area = event.target;
    if (!area.matches('.composer-text')) return;
    const button = area.nextElementSibling;
    if (button?.matches('.composer-link-selection')) button.hidden = area.selectionStart === area.selectionEnd;
  };
  container.addEventListener('select', selectedLink);
  container.addEventListener('keyup', selectedLink);
  container.addEventListener('mouseup', selectedLink);
  container.addEventListener('click', event => {
    const command = event.target.closest('[data-command]'); if (command) { applyCommand(command.dataset.command); return; }
    const button = event.target.closest('[data-compose]');
    if (!button) { if (!event.target.closest('.composer-menu')) closeMenu(); return; }
    const index = Number(button.dataset.index), action = button.dataset.compose;
    if (action === 'tools') { const tools = rowAt(index).querySelector('.composer-tools'); tools.hidden = !tools.hidden; }
    if (action === 'link') options.reference(index);
    if (action === 'remove') { doc.blocks.splice(index, 1); if (!doc.blocks.length) doc.blocks.push(makeBlock()); renderRows(); options.changed(); focus(Math.min(index, doc.blocks.length - 1)); }
    if (action === 'up' || action === 'down') { const other = index + (action === 'up' ? -1 : 1); if (other >= 0 && other < doc.blocks.length) { [doc.blocks[index], doc.blocks[other]] = [doc.blocks[other], doc.blocks[index]]; renderRows(); options.changed(); focus(other); } }
  });
  container.addEventListener('paste', event => {
    const file = [...(event.clipboardData?.files ?? [])].find(item => item.type.startsWith('image/'));
    if (!file) return;
    event.preventDefault(); options.notice('Hãy tải ảnh kèm nguồn lên thư viện, rồi chọn ảnh bằng /Image.');
  });
  container.addEventListener('focusout', event => { if (event.relatedTarget && !container.contains(event.relatedTarget)) closeMenu(); });
  return { render: renderRows, focus, resize, closeMenu };
}
