import { CONFIG } from './config.js';
import { VENUES, brandOf, prettyName } from './data.js';
import { initMap, el } from './map.js';

const $ = (id) => document.getElementById(id);
const FOODS = ['Lẩu', 'Nướng'];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Storage (every access guarded; falls back to memory) ----------
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } }
};
const deviceId = (() => {
  let id = store.get('dv_deviceId');
  if (!/^usr_[0-9a-f]{8}$/.test(id || '')) {
    id = 'usr_' + [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join('');
    store.set('dv_deviceId', id);
  }
  return id;
})();

// ---------- State ----------
const state = { name: '', foods: [], primary: null, backups: [], note: '' };
const saveDraft = () => store.set('dv_draft', JSON.stringify(state));

(function loadDraft() {
  try {
    const d = JSON.parse(store.get('dv_draft') || 'null');
    if (!d || typeof d !== 'object') return;
    const names = new Set(VENUES.map((v) => v.name));
    state.name = typeof d.name === 'string' ? d.name.slice(0, 40) : '';
    state.foods = FOODS.filter((f) => Array.isArray(d.foods) && d.foods.includes(f));
    state.primary = names.has(d.primary) ? d.primary : null;
    state.backups = [...new Set(Array.isArray(d.backups) ? d.backups : [])].filter((n) => names.has(n) && n !== state.primary);
    state.note = typeof d.note === 'string' ? d.note.slice(0, 300) : '';
  } catch { /* corrupt draft: start clean */ }
})();

// ---------- API ----------
const API_URL = CONFIG.USE_LOCAL_MOCK
  ? (location.port === '3000' ? new URL('api/votes', location.href).href : CONFIG.LOCAL_API_URL)
  : CONFIG.APPS_SCRIPT_URL;

async function parse(res) {
  const data = await res.json();
  if (!res.ok || data.status !== 'success') throw new Error(data.message || 'Request failed');
  return data;
}
// No Content-Type header on purpose: keeps the POST a "simple" request (no CORS preflight, Apps Script rejects OPTIONS).
const postVote = (payload) => fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) }).then(parse);
const getResults = () => fetch(API_URL).then(parse);

// ---------- Steps ----------
const app = $('app');
let current = 0;
let mapApi = null;

function showStep(n, back = false) {
  const first = current === 0;
  document.querySelectorAll('.step').forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
  app.dataset.step = String(n);
  current = n;
  const sec = document.querySelector(`.step[data-step="${n}"]`);
  if (!reduceMotion && !first) {
    sec.style.setProperty('--dx', back ? '-16px' : '16px');
    sec.classList.remove('step-enter');
    void sec.offsetWidth; // restart the animation
    sec.classList.add('step-enter');
  }
  window.scrollTo(0, 0);
  if (n === 2) enterStep2();
  if (n === 3) enterStep3();
  if (n === 4) enterStep4();
  if (!first) {
    const h = sec.querySelector('h1, h2');
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
}

document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => showStep(current - 1, true)));

// Step 1
const nameInput = $('name-input');
const btnStart = $('btn-start');
function syncName() {
  const ok = nameInput.value.trim().length > 0;
  btnStart.disabled = !ok;
  if (ok) $('name-error').hidden = true;
}
function tryStart() {
  const name = nameInput.value.trim();
  if (!name) { $('name-error').hidden = false; nameInput.focus(); return; }
  state.name = name;
  saveDraft();
  showStep(2);
}
nameInput.addEventListener('input', syncName);
nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); tryStart(); } });
btnStart.addEventListener('click', tryStart);

// Step 2
const foodCards = [...document.querySelectorAll('.food-card')];
const btnFoodNext = $('btn-food-next');
function enterStep2() {
  $('greet').textContent = `🎅 Chào ${state.name}! Chọn món yêu thích nào`;
  foodCards.forEach((c) => c.setAttribute('aria-pressed', String(state.foods.includes(c.dataset.food))));
  btnFoodNext.disabled = state.foods.length === 0;
}
foodCards.forEach((c) => c.addEventListener('click', () => {
  c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
  state.foods = foodCards.filter((x) => x.getAttribute('aria-pressed') === 'true').map((x) => x.dataset.food);
  btnFoodNext.disabled = state.foods.length === 0;
  saveDraft();
}));
btnFoodNext.addEventListener('click', () => showStep(3));

// Step 3
const isValid = () => !!state.primary && state.backups.length >= 2;
function updateStatus() {
  const n = state.backups.length;
  $('sel-status').replaceChildren(
    el('span', { class: 'font-bold text-red-900', text: `⭐ Chính: ${state.primary ? brandOf(state.primary) : 'chưa chọn'}` }),
    el('span', { class: 'font-bold text-emerald-800 shrink-0', text: n >= 2 ? `📌 Phụ: ${n} quán ✓` : `📌 Phụ: ${n}/2 quán` }));
  $('btn-lock').disabled = !isValid();
}
const selection = {
  getSelection: () => ({ primary: state.primary, backups: state.backups }),
  setPrimary(name) {
    state.primary = name;
    state.backups = state.backups.filter((b) => b !== name); // old primary is simply unset, not demoted
    saveDraft(); updateStatus();
  },
  toggleBackup(name) {
    if (name === state.primary) return;
    state.backups = state.backups.includes(name) ? state.backups.filter((b) => b !== name) : [...state.backups, name];
    saveDraft(); updateStatus();
  }
};
function enterStep3() {
  if (!mapApi) mapApi = initMap($('map-area'), selection); // lazy: container is visible now
  mapApi.resize();
  mapApi.setFoodFilter(state.foods);
  mapApi.refresh();
  updateStatus();
}
$('btn-lock').addEventListener('click', () => { if (isValid()) showStep(4); });

// Step 4
const btnSubmit = $('btn-submit');
const SUBMIT_LABEL = 'GỬI VOTE NOEL NGAY! 🎁';
function setSending(on) {
  btnSubmit.disabled = on;
  btnSubmit.classList.remove('is-sent');
  $('submit-spinner').hidden = !on;
  $('submit-label').textContent = on ? 'Đang gửi…' : SUBMIT_LABEL;
}
function enterStep4() {
  $('sum-name').textContent = state.name;
  $('sum-food').textContent = state.foods.join(', ');
  $('sum-primary').textContent = prettyName(state.primary);
  $('sum-backups').replaceChildren(...state.backups.map((b) => el('li', { text: `• ${prettyName(b)}` })));
  $('note-input').value = state.note;
  $('submit-error').hidden = true;
  $('results').hidden = true;
  setSending(false);
}
btnSubmit.addEventListener('click', async () => {
  state.note = $('note-input').value.trim();
  saveDraft();
  $('submit-error').hidden = true;
  setSending(true);
  try {
    await postVote({
      deviceId, name: state.name, foodChoice: FOODS.filter((f) => state.foods.includes(f)),
      primaryPlace: state.primary, backupPlaces: [...state.backups], note: state.note
    });
  } catch {
    setSending(false);
    $('submit-error').textContent = 'Không gửi được vote. Kiểm tra mạng rồi bấm gửi lại.';
    $('submit-error').hidden = false;
    return;
  }
  $('submit-label').textContent = '✓ Đã gửi vote';
  btnSubmit.classList.add('is-sent');
  $('submit-spinner').hidden = true; // button stays disabled
  $('results').hidden = false;
  $('results').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  loadResults();
});

// Live results
let rendered = false;
async function loadResults() {
  const btn = $('btn-refresh');
  btn.disabled = true;
  btn.textContent = 'Đang tải…';
  try {
    renderResults(await getResults());
    $('r-error').hidden = true;
    $('r-body').hidden = false;
    rendered = true;
  } catch {
    $('r-error').hidden = false;
    $('r-body').hidden = !rendered;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Làm mới';
  }
}

function renderResults(d) {
  const num = (x) => Number(x) || 0;
  const total = num(d.totalVotes);
  $('r-total').textContent = `${total} người đã vote`;
  $('r-chips').replaceChildren(...(d.voters || []).map((n) =>
    el('li', { class: 'text-xs bg-white/15 border border-white/20 rounded-full px-2.5 py-1 text-amber-50', text: String(n) })));

  const lau = num(d.foodStats && d.foodStats.lau);
  const nuong = num(d.foodStats && d.foodStats.nuong);
  const pct = (x) => (total ? Math.round((x / total) * 100) : 0);
  $('r-lau').textContent = `🍲 Lẩu (${pct(lau)}%)`;
  $('r-nuong').textContent = `🥩 Nướng (${pct(nuong)}%)`;
  const sum = lau + nuong;
  const lw = sum ? (lau / sum) * 100 : 50;
  const [barLau, barNuong] = $('r-bar').children;
  barLau.style.width = `${lw}%`;
  barNuong.style.width = `${100 - lw}%`;
  $('r-bar').setAttribute('aria-label', `Lẩu ${lau} phiếu, Nướng ${nuong} phiếu`);
  $('r-empty').hidden = sum > 0;

  const rows = (d.leaderboard || []).map((r, i) => {
    const top = i === 0;
    return el('li', { class: 'bg-white/10 rounded-xl p-2.5 flex justify-between items-center gap-2 border ' + (top ? 'border-amber-400/30' : 'border-transparent') },
      el('div', { class: 'min-w-0' },
        el('span', { class: (top ? 'font-extrabold text-amber-200' : 'font-bold text-white') + ' break-words', text: `${['🥇', '🥈', '🥉'][i] || `#${i + 1}`} ${prettyName(String(r.name))}` }),
        el('p', { class: 'text-[11px] text-stone-300', text: `${num(r.primaryCount)} Chính • ${num(r.backupCount)} Phụ` })),
      el('span', { class: 'px-2.5 py-1 rounded-lg shrink-0 ' + (top ? 'bg-amber-400 text-stone-950 font-black' : 'bg-white/20 text-white font-bold'), text: `${num(r.score)} đ` }));
  });
  $('r-board').replaceChildren(...(rows.length ? rows : [el('li', { class: 'text-stone-300', text: 'Chưa có quán nào được chọn.' })]));
}
$('btn-refresh').addEventListener('click', loadResults);
$('btn-edit').addEventListener('click', () => showStep(1, true));

// ---------- Snow ----------
function startSnow() {
  if (reduceMotion) return;
  const c = el('canvas', { id: 'snow', 'aria-hidden': 'true' });
  document.body.append(c);
  const ctx = c.getContext('2d');
  let w = 0, h = 0, raf = 0;
  const flakes = [];
  const make = () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.5, v: 0.4 + Math.random(), p: Math.random() * 6.28 });
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = w < 640 ? 70 : 120;
    while (flakes.length < n) flakes.push(make());
    flakes.length = n;
  }
  function frame() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.strokeStyle = 'rgba(100,130,160,.4)';
    ctx.lineWidth = 0.6;
    for (const f of flakes) {
      f.p += 0.01;
      f.y += f.v;
      f.x += Math.sin(f.p) * 0.4;
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.283);
      ctx.fill();
      ctx.stroke();
    }
    raf = requestAnimationFrame(frame);
  }
  resize();
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);
}

// ---------- Boot ----------
nameInput.value = state.name;
syncName();
showStep(1);
startSnow();
