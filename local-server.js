// Zero-dependency static server + in-memory mock of the Apps Script vote API.
// Usage: node local-server.js  ->  http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const ROOT = __dirname;
const MAX_BODY = 10 * 1024;
const FOODS = ['Lẩu', 'Nướng'];
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// In-memory "sheet": one row per deviceId (upsert).
const votes = new Map();
const seed = (n, name, foodChoice, primaryPlace, backupPlaces) =>
  votes.set(`seed_${n}`, { deviceId: `seed_${n}`, name, foodChoice, primaryPlace, backupPlaces, note: '' });
seed(1, 'Nam', ['Lẩu'], 'Lẩu Thái MQ - Tạ Quang Bửu', ['Gogi House - Vincom Bà Triệu', 'Bò Nhúng Dấm 555 - Trần Đại Nghĩa']);
seed(2, 'Hương', ['Nướng'], 'Gogi House - Vincom Bà Triệu', ['Nướng Nhắng - Đại Cồ Việt', 'King BBQ - Vincom Bà Triệu']);
seed(3, 'Việt Anh', ['Lẩu', 'Nướng'], 'Lẩu Thái MQ - Tạ Quang Bửu', ['Bò Nướng Xuân Xuân - Lê Thanh Nghị', 'Kichi-Kichi - Vincom Bà Triệu']);
seed(4, 'Thư', ['Lẩu'], 'Manwah Taiwanese Hotpot - Vincom Bà Triệu', ['Lẩu Ếch Phong Ớ - Bạch Mai', 'Lẩu Thái MQ - Tạ Quang Bửu']);
seed(5, 'Minh', ['Nướng'], 'Nướng Nhắng - Đại Cồ Việt', ['Gogi House - Vincom Bà Triệu', 'Yakimono - Times City']);

function buildResults() {
  const all = [...votes.values()];
  const board = new Map();
  const row = (name) => {
    if (!board.has(name)) board.set(name, { name, score: 0, primaryCount: 0, backupCount: 0 });
    return board.get(name);
  };
  for (const v of all) {
    const p = row(v.primaryPlace); p.score += 3; p.primaryCount++;
    for (const b of v.backupPlaces) { const r = row(b); r.score += 1; r.backupCount++; }
  }
  const leaderboard = [...board.values()].sort((a, b) =>
    b.score - a.score || b.primaryCount - a.primaryCount || a.name.localeCompare(b.name, 'vi'));
  return {
    status: 'success',
    totalVotes: all.length,
    voters: all.map((v) => v.name),
    foodStats: {
      lau: all.filter((v) => v.foodChoice.includes('Lẩu')).length,
      nuong: all.filter((v) => v.foodChoice.includes('Nướng')).length
    },
    leaderboard
  };
}

const isStr = (s, max) => typeof s === 'string' && s.length > 0 && s.length <= max;

// Returns { vote } or { error }.
function validate(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { error: 'Payload phải là object' };
  if (!isStr(d.deviceId, 64)) return { error: 'deviceId không hợp lệ' };
  const name = typeof d.name === 'string' ? d.name.trim() : '';
  if (!isStr(name, 40)) return { error: 'name phải dài 1-40 ký tự' };
  if (!Array.isArray(d.foodChoice) || !d.foodChoice.length || !d.foodChoice.every((f) => FOODS.includes(f)))
    return { error: 'foodChoice không hợp lệ' };
  if (!isStr(d.primaryPlace, 120)) return { error: 'primaryPlace không hợp lệ' };
  const b = d.backupPlaces;
  if (!Array.isArray(b) || b.length < 2 || !b.every((x) => isStr(x, 120)) || new Set(b).size !== b.length
    || b.includes(d.primaryPlace)) return { error: 'backupPlaces cần >= 2 quán khác nhau và khác quán chính' };
  const note = d.note === undefined ? '' : d.note;
  if (typeof note !== 'string' || note.length > 300) return { error: 'note tối đa 300 ký tự' };
  return { vote: { deviceId: d.deviceId, name, foodChoice: [...new Set(d.foodChoice)], primaryPlace: d.primaryPlace, backupPlaces: b, note } };
}

function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(obj));
}

function handleApi(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }
  if (req.method === 'GET') return sendJson(res, 200, buildResults());
  if (req.method !== 'POST') return sendJson(res, 405, { status: 'error', message: 'Method not allowed' });

  let size = 0;
  const chunks = [];
  let aborted = false;
  req.on('data', (c) => {
    if (aborted) return;
    size += c.length;
    if (size > MAX_BODY) {
      aborted = true;
      sendJson(res, 413, { status: 'error', message: 'Payload quá lớn' });
      return;
    }
    chunks.push(c);
  });
  req.on('end', () => {
    if (aborted) return;
    let data;
    try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { return sendJson(res, 400, { status: 'error', message: 'JSON không hợp lệ' }); }
    const { vote, error } = validate(data);
    if (error) return sendJson(res, 400, { status: 'error', message: error });
    votes.set(vote.deviceId, vote);
    sendJson(res, 200, { status: 'success' });
  });
}

function serveStatic(req, res) {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); return res.end('Bad request'); }
  if (rel.includes('\0')) { res.writeHead(400); return res.end('Bad request'); }
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  const inRoot = file.startsWith(ROOT + path.sep);
  // Dotfiles (.git etc.) are never served.
  if (!inRoot || path.relative(ROOT, file).split(path.sep).some((s) => s.startsWith('.'))) {
    res.writeHead(404); return res.end('Not found');
  }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

http.createServer((req, res) => {
  const pathname = (req.url || '').split('?')[0];
  if (pathname === '/api/votes') return handleApi(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Method not allowed'); }
  serveStatic(req, res);
}).listen(PORT, () => console.log(`Dining-Vote chạy tại http://localhost:${PORT}`));
