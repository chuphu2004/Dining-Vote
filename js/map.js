import { CONFIG } from './config.js';
import { VENUES, CLUSTERS, brandOf, prettyName } from './data.js';

// Tiny DOM builder. Text always goes through textContent/text nodes (never innerHTML).
export function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...children.flat().filter((c) => c != null && c !== false));
  return n;
}

const emojiOf = (v) => (v.category === 'Lẩu' ? '🍲' : '🥩');
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOCUSABLE = 'button:not([disabled]), [href], input, textarea, select, [tabindex]:not([tabindex="-1"])';

/**
 * Builds the Step 3 map (or the list-view fallback) inside `container`.
 * cb = { getSelection() -> {primary, backups}, setPrimary(name), toggleBackup(name) }
 */
export function initMap(container, cb) {
  let map = null;
  let foodFilter = [];
  let cardVenue = null;
  let sheetEl = null;
  let sheetCluster = null;
  let sheetTrigger = null;
  const pins = []; // { root, btn, badge, venue?, clusterId? }

  const canvas = el('div', { class: 'map-canvas' });
  const listRoot = el('div', { class: 'venue-list' });
  const noticeEl = el('div', { class: 'notice', hidden: true });
  const listPanel = el('div', { class: 'list-panel', hidden: true }, noticeEl, listRoot);
  const card = el('div', { class: 'detail-card', role: 'region', 'aria-label': 'Chi tiết quán', hidden: true });
  const fitBtn = el('button', { type: 'button', class: 'map-btn callout-pill', text: 'Xem toàn bộ', onclick: fitAll });
  const listBtn = el('button', { type: 'button', class: 'map-btn callout-pill', 'aria-expanded': 'false', text: '☰ Danh sách', onclick: () => toggleList() });
  const tools = el('div', { class: 'map-tools' }, fitBtn, listBtn);
  container.replaceChildren(canvas, tools, listPanel, card);

  const roleOf = (name) => {
    const s = cb.getSelection();
    return s.primary === name ? 'primary' : s.backups.includes(name) ? 'backup' : null;
  };
  const matchOf = (cat) => (foodFilter.length === 1 ? cat === foodFilter[0] : null);

  // Re-render a region but keep keyboard focus on the same logical control.
  function rerender(root, fn) {
    const key = root.contains(document.activeElement) ? document.activeElement.dataset.act : null;
    fn();
    if (!key) return;
    const buttons = [...root.querySelectorAll('button[data-act]')];
    const t = buttons.find((b) => b.dataset.act === key && !b.disabled)
      || buttons.find((b) => b.dataset.act.split('|')[0] === key.split('|')[0] && !b.disabled);
    if (t) t.focus();
  }

  function actions(v) {
    const role = roleOf(v.name);
    const prim = el('button', {
      type: 'button', class: 'act act-primary' + (role === 'primary' ? ' act-wide' : ''), 'data-act': `${v.id}|primary`,
      disabled: role === 'primary',
      text: role === 'primary' ? '⭐ Đang là Quán Chính' : '⭐ Chọn làm Quán Chính',
      onclick: () => { cb.setPrimary(v.name); refresh(); }
    });
    if (role === 'primary') return [prim]; // backup toggle is not offered on the primary venue
    const back = el('button', {
      type: 'button', class: 'act act-backup', 'data-act': `${v.id}|backup`,
      text: role === 'backup' ? '➖ Bỏ khỏi Option Phụ' : '➕ Thêm vào Option Phụ',
      onclick: () => { cb.toggleBackup(v.name); refresh(); }
    });
    return [prim, back];
  }

  const fmtReviews = (n) => n.toLocaleString('vi-VN');

  // ---------- List view (cluster sheet, fallback, toggle) ----------
  function renderVenueList(venues, root) {
    rerender(root, () => root.replaceChildren(...venues.map((v) => {
      const role = roleOf(v.name);
      return el('article', { class: 'venue-row' + (role ? ' is-chosen' : '') },
        el('div', { class: 'flex gap-2.5 items-start' },
          el('div', { class: 'thumb thumb-sm', 'aria-hidden': 'true', text: emojiOf(v) }),
          el('div', { class: 'flex-1 min-w-0' },
            el('div', { class: 'flex items-start justify-between gap-2' },
              el('h4', { class: 'font-black text-sm text-red-900', text: prettyName(v.name) }),
              role && el('span', { class: 'state-chip' + (role === 'backup' ? ' is-backup' : ''), text: role === 'primary' ? '⭐ Chính' : '➕ Phụ' })),
            el('p', { class: 'text-[11px] text-stone-700 mt-0.5', text: `${v.category} · ${v.rating.toFixed(1)} ★ (${fmtReviews(v.reviews)}) · ${v.price}` }),
            el('p', { class: 'text-[11px] text-stone-600', text: `📍 ${v.address}` }),
            el('p', { class: 'text-[11px] italic text-stone-600 mt-0.5', text: `“${v.review}”` }))),
        el('div', { class: 'act-grid' }, ...actions(v)));
    })));
  }

  function renderList() {
    const m = (v) => matchOf(v.category);
    const sorted = [...VENUES].sort((a, b) => (m(b) === true) - (m(a) === true));
    renderVenueList(sorted, listRoot);
  }

  function toggleList(force) {
    const open = force ?? listPanel.hidden;
    listPanel.hidden = !open;
    listBtn.setAttribute('aria-expanded', String(open));
    listBtn.textContent = open ? '✕ Đóng danh sách' : '☰ Danh sách';
    if (open) { closeCard(); renderList(); }
  }

  // ---------- Detail card ----------
  function renderCard() {
    if (!cardVenue) { card.hidden = true; return; }
    const v = cardVenue;
    rerender(card, () => {
      card.replaceChildren(
        el('button', { type: 'button', class: 'detail-close', 'aria-label': 'Đóng', 'data-act': 'x|close', text: '✕', onclick: closeCard }),
        el('div', { class: 'flex gap-3 pr-8' },
          el('div', { class: 'thumb', 'aria-hidden': 'true', text: emojiOf(v) }),
          el('div', { class: 'flex-1 min-w-0' },
            el('div', { class: 'flex items-center gap-1.5 flex-wrap' },
              el('h3', { class: 'font-black text-sm text-red-900', text: brandOf(v.name) }),
              el('span', { class: 'tag', text: v.category })),
            el('div', { class: 'flex items-center gap-1.5 text-xs mt-0.5' },
              el('span', { class: 'rate', text: `${v.rating.toFixed(1)} ★` }),
              el('span', { class: 'text-stone-600', text: `(${fmtReviews(v.reviews)} đánh giá)` })),
            el('p', { class: 'text-[11px] font-bold text-emerald-800 mt-0.5', text: `~${v.price}` }),
            el('p', { class: 'text-[11px] text-stone-600', text: `📍 ${v.address}` }))),
        el('p', { class: 'quote', text: `“${v.review}”` }),
        el('div', { class: 'act-grid' }, ...actions(v)));
    });
    card.hidden = false;
  }
  function openCard(v) {
    cardVenue = v;
    // Dock the card on the half of the map away from the pin so it never covers it.
    if (map) card.classList.toggle('at-top', map.project(v.coords).y > canvas.clientHeight / 2);
    renderCard(); applyPinState();
  }
  function closeCard() { if (!cardVenue) return; cardVenue = null; renderCard(); applyPinState(); }

  // ---------- Cluster bottom sheet ----------
  function renderSheetList() {
    if (!sheetEl) return;
    renderVenueList(VENUES.filter((v) => v.cluster === sheetCluster), sheetEl.querySelector('.venue-list'));
  }
  function openSheet(cid, trigger) {
    closeCard();
    sheetCluster = cid;
    sheetTrigger = trigger;
    const c = CLUSTERS[cid];
    const n = VENUES.filter((v) => v.cluster === cid).length;
    const closeBtn = el('button', { type: 'button', class: 'detail-close', 'aria-label': 'Đóng', text: '✕', onclick: closeSheet });
    sheetEl = el('div', { class: 'sheet' },
      el('div', { class: 'sheet-backdrop', onclick: closeSheet }),
      el('div', { class: 'sheet-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sheet-title' },
        closeBtn,
        el('h3', { id: 'sheet-title', class: 'sheet-title', text: `🎁 ${c.label} — ${n} quán` }),
        el('p', { class: 'text-xs text-stone-600 mb-2', text: `📍 ${c.address}` }),
        el('div', { class: 'venue-list' })));
    container.append(sheetEl);
    renderSheetList();
    closeBtn.focus();
  }
  function closeSheet() {
    if (!sheetEl) return;
    sheetEl.remove();
    sheetEl = null;
    applyPinState();
    const t = sheetTrigger;
    sheetTrigger = null;
    if (t && t.isConnected) t.focus();
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (sheetEl) closeSheet();
      else if (cardVenue) closeCard();
    } else if (e.key === 'Tab' && sheetEl) {
      const f = [...sheetEl.querySelectorAll(FOCUSABLE)];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (!sheetEl.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // ---------- Pins ----------
  function applyPinState() {
    for (const p of pins) {
      let match, role, active, label;
      if (p.venue) {
        match = matchOf(p.venue.category);
        role = roleOf(p.venue.name);
        active = cardVenue === p.venue;
        label = `${prettyName(p.venue.name)}, ${p.venue.category}`;
      } else {
        const vs = VENUES.filter((v) => v.cluster === p.clusterId);
        match = foodFilter.length === 1 ? vs.some((v) => matchOf(v.category)) : null;
        const roles = vs.map((v) => roleOf(v.name));
        role = roles.includes('primary') ? 'primary' : roles.includes('backup') ? 'backup' : null;
        active = sheetCluster === p.clusterId && !!sheetEl;
        label = `${CLUSTERS[p.clusterId].label}, ${vs.length} quán`;
      }
      p.btn.classList.toggle('is-match', match === true);
      p.btn.classList.toggle('is-dim', match === false);
      p.btn.classList.toggle('is-active', active);
      p.btn.classList.toggle('is-primary', role === 'primary');
      p.root.classList.toggle('is-top', active);
      p.badge.textContent = role === 'primary' ? '⭐' : role === 'backup' ? '➕' : '';
      p.btn.setAttribute('aria-label', label + (role === 'primary' ? ' (Quán Chính)' : role === 'backup' ? ' (Option Phụ)' : ''));
    }
    layoutLabels();
  }

  // Greedy label placement: right of the dot, else left, above, below (clamped inside the map),
  // else hide the label (the dot stays clickable). Priority: active > chosen > cluster > matching,
  // then pins nearer the viewer (lower on screen in the tilted view).
  function layoutLabels() {
    if (!map || !pins.length) return;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const has = (p, c) => p.btn.classList.contains(c);
    const items = pins.map((p) => {
      const half = p.btn.offsetWidth / 2, ds = has(p, 'is-active') ? 1.35 : has(p, 'is-match') ? 1.25 : 1;
      return {
        p, half, pt: map.project(p.coords), r: half * ds, w: p.label.offsetWidth, h: p.label.offsetHeight,
        rank: (has(p, 'is-active') ? 8 : 0) + (p.badge.textContent ? 4 : 0) + (p.clusterId ? 2 : 0) + (has(p, 'is-match') ? 1 : 0)
      };
    });
    const base = canvas.getBoundingClientRect();
    const ui = [tools, canvas.querySelector('.mapboxgl-ctrl-bottom-right')].filter(Boolean).map((e) => {
      const b = e.getBoundingClientRect();
      return { x: b.left - base.left, y: b.top - base.top, w: b.width, h: b.height };
    });
    // Dots and the map buttons are obstacles too.
    const taken = [...ui, ...items.map(({ pt, r }) => ({ x: pt.x - r, y: pt.y - r, w: 2 * r, h: 2 * r }))];
    const free = (b) => b.x >= 4 && b.x + b.w <= W - 4 && b.y >= 4 && b.y + b.h <= H - 4 &&
      !taken.some((t) => b.x < t.x + t.w && t.x < b.x + b.w && b.y < t.y + t.h && t.y < b.y + b.h);
    items.sort((a, b) => b.rank - a.rank || b.pt.y - a.pt.y);
    for (const { p, half, pt, r, w, h } of items) {
      const gap = r + 6, cx = Math.min(Math.max(pt.x - w / 2, 4), W - 4 - w);
      const box = [
        { x: pt.x + gap, y: pt.y - h / 2 }, { x: pt.x - gap - w, y: pt.y - h / 2 },
        { x: cx, y: pt.y - gap - h }, { x: cx, y: pt.y + gap }
      ].map((b) => ({ ...b, w, h })).find(free);
      // Map pixels -> position relative to the dot box (the label is a child of .pin).
      Object.assign(p.label.style, box
        ? { visibility: '', transform: 'none', left: `${half + box.x - pt.x}px`, top: `${half + box.y - pt.y}px` }
        : { visibility: 'hidden' });
      if (box) taken.push(box);
    }
  }

  function addPin(coords, pin, extra) {
    const root = el('div', { class: 'pin-root' }, pin.btn);
    new mapboxgl.Marker({ element: root }).setLngLat(coords).addTo(map); // centered on the dot
    pins.push({ root, coords, btn: pin.btn, badge: pin.badge, label: pin.btn.querySelector('.pin-label'), ...extra });
  }

  function buildPins() {
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    for (const v of VENUES.filter((x) => !x.cluster)) {
      const badge = el('span', { class: 'pin-badge', 'aria-hidden': 'true' });
      const btn = el('button', { type: 'button', class: 'pin' },
        el('span', { class: 'pin-dot', 'aria-hidden': 'true' }),
        el('span', { class: 'pin-label callout-pill', text: `${brandOf(v.name)} ${emojiOf(v)}` }), badge);
      btn.addEventListener('mouseenter', () => { if (fine.matches) openCard(v); });
      btn.addEventListener('click', (e) => { e.stopPropagation(); openCard(v); });
      addPin(v.coords, { btn, badge }, { venue: v });
    }
    for (const [cid, c] of Object.entries(CLUSTERS)) {
      const n = VENUES.filter((v) => v.cluster === cid).length;
      const badge = el('span', { class: 'pin-badge', 'aria-hidden': 'true' });
      const btn = el('button', { type: 'button', class: 'pin pin-cluster', 'aria-haspopup': 'dialog' },
        el('span', { class: 'pin-dot', 'aria-hidden': 'true', text: '🎁' }),
        el('span', { class: 'pin-label', text: `Cụm ${c.label} (${n} quán) ▾` }), badge);
      btn.addEventListener('click', (e) => { e.stopPropagation(); openSheet(cid, btn); applyPinState(); });
      addPin(c.coords, { btn, badge }, { clusterId: cid });
    }
    applyPinState();
  }

  // ---------- Map ----------
  function fitAll() {
    if (!map) return;
    const b = new mapboxgl.LngLatBounds();
    VENUES.filter((v) => !v.cluster).forEach((v) => b.extend(v.coords));
    Object.values(CLUSTERS).forEach((c) => b.extend(c.coords));
    map.fitBounds(b, { padding: 70, pitch: 55, bearing: map.getBearing(), duration: reduceMotion() ? 0 : 1200 });
  }

  function styleMap() {
    const attempt = (fn) => { try { fn(); } catch { /* layer missing in this style version */ } };
    const paint = (id, color) => attempt(() => {
      const l = map.getLayer(id);
      if (!l) return;
      map.setPaintProperty(id, { background: 'background-color', fill: 'fill-color', line: 'line-color' }[l.type], color);
    });
    const layers = map.getStyle().layers;
    for (const l of layers) {
      const id = l.id;
      if (/poi|transit|airport|natural-point|natural-line|building-number|housenum|ferry/.test(id)) {
        attempt(() => map.setLayoutProperty(id, 'visibility', 'none'));
      }
      if (id.startsWith('road-label')) {
        attempt(() => map.setLayoutProperty(id, 'text-field', ['coalesce', ['get', 'name_vi'], ['get', 'name']]));
        attempt(() => {
          map.setPaintProperty(id, 'text-color', '#64748B');
          map.setPaintProperty(id, 'text-halo-color', '#FFFFFF');
          map.setPaintProperty(id, 'text-halo-width', 1.5);
        });
      } else if (l.type === 'line' && /^(road|bridge|tunnel)-/.test(id)) {
        paint(id, id.endsWith('-case') ? '#CBD5E1' : /street|minor|path|pedestrian|service/.test(id) ? '#F8FAFC' : '#FFFFFF');
      }
    }
    paint('land', '#E6EEF4');
    paint('background', '#E6EEF4');
    paint('water', '#BAE6FD');
    paint('national-park', '#D3E5DA');
    // Only green areas turn pine-tinted; campuses/hospitals keep the snowy land color.
    ['landuse', 'landuse-overlay'].forEach((id) => paint(id,
      ['match', ['get', 'class'], ['park', 'pitch', 'grass', 'wood', 'scrub', 'cemetery'], '#D3E5DA', '#E6EEF4']));
    attempt(() => {
      const firstSymbol = layers.find((l) => l.type === 'symbol')?.id;
      if (!map.getSource('composite') || map.getLayer('snow-buildings')) return;
      map.addLayer({
        id: 'snow-buildings', type: 'fill-extrusion', source: 'composite', 'source-layer': 'building',
        filter: ['==', ['get', 'extrude'], 'true'], minzoom: 13,
        paint: {
          'fill-extrusion-color': '#FBF8F2', 'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'min_height'], 'fill-extrusion-opacity': 0.92
        }
      }, firstSymbol);
    });
    attempt(() => map.setFog({ color: '#F2F5F8', 'high-color': '#DCE6EE', 'horizon-blend': 0.08 }));
  }

  function showFallback(msg) {
    if (map) { map.remove(); map = null; }
    pins.length = 0;
    canvas.hidden = true;
    tools.hidden = true;
    noticeEl.textContent = msg;
    noticeEl.hidden = false;
    listPanel.classList.add('is-static');
    listPanel.hidden = false;
    renderList();
  }

  function refresh() {
    applyPinState();
    renderCard();
    renderSheetList();
    if (!listPanel.hidden) renderList();
  }

  const api = {
    setFoodFilter(fc) { foodFilter = [...fc]; applyPinState(); if (!listPanel.hidden) renderList(); },
    refresh,
    resize() { if (map) map.resize(); }
  };

  const token = CONFIG.MAPBOX_TOKEN;
  if (!token || token.startsWith('PASTE')) {
    showFallback('Chưa có Mapbox token — đang hiển thị dạng danh sách.');
    return api;
  }
  if (!window.mapboxgl) {
    showFallback('Không tải được thư viện bản đồ — đang hiển thị dạng danh sách.');
    return api;
  }

  let styleReady = false;
  try {
    mapboxgl.accessToken = token;
    map = new mapboxgl.Map({
      container: canvas, style: 'mapbox://styles/mapbox/light-v11',
      center: [105.8475, 21.0035], zoom: 14.2, pitch: 55, bearing: -15, antialias: true
    });
  } catch {
    showFallback('Không tải được bản đồ — đang hiển thị dạng danh sách.');
    return api;
  }
  // Bottom-right keeps the top edge free for the Vincom Bà Triệu label (north of the camera center).
  map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'bottom-right');
  map.on('error', () => { if (!styleReady && map) showFallback('Không tải được bản đồ — đang hiển thị dạng danh sách.'); });
  map.on('style.load', () => { styleReady = true; styleMap(); });
  ['load', 'moveend', 'resize'].forEach((ev) => map.on(ev, layoutLabels));
  map.on('click', (e) => {
    if (e.originalEvent.target.closest && e.originalEvent.target.closest('.pin-root')) return;
    closeCard();
  });
  buildPins();
  return api;
}
