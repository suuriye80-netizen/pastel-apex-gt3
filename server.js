// Pastel Apex GT3 - oda numaralı çok oyunculu sunucu (oyunu da kendisi sunar)
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000, MAX = 8;

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/healthz') { res.end('ok'); return; }
  if (url === '/' || url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(path.join(__dirname, 'index.html')));
    return;
  }

  // Model / statik JS dosyaları (dizin geçişine kapalı)
  const fileName = path.basename(url);
  if (/^[a-z0-9_-]+\.js$/i.test(fileName) && url === '/' + fileName) {
    const filePath = path.join(__dirname, fileName);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(fs.readFileSync(filePath));
      return;
    }
  }

  // Kozan / Kilis modülleri ve verisi
  if (/^\/(src\/world|data\/(kozan|kilis)(\/full)?)\/[a-z0-9_-]+\.(js|json|bin)$/i.test(url)) {
    const file = path.join(__dirname, url);
    if (fs.existsSync(file)) {
      const type = { '.js': 'application/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };
      const bas = { 'Content-Type': type[path.extname(file).toLowerCase()] };
      const sikistir = /\.json$/i.test(file) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');   // veri 4-5 kat küçük gider
      if (sikistir) bas['Content-Encoding'] = 'gzip';
      res.writeHead(200, bas);
      const akis = fs.createReadStream(file);
      (sikistir ? akis.pipe(require('zlib').createGzip()) : akis).pipe(res);
      return;
    }
  }

  res.writeHead(404); res.end('Not found');
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });
const rooms = new Map(); // oda kodu -> Map(id -> ws)
let nextId = 1;

wss.on('connection', (ws, req) => {
  const code = (new URL(req.url, 'http://x').searchParams.get('room') || '').replace(/[^0-9a-z]/gi, '').slice(0, 8);
  if (!code) { ws.close(); return; }
  let room = rooms.get(code);
  if (!room) { room = new Map(); rooms.set(code, room); }
  if (room.size >= MAX) { ws.send(JSON.stringify({ k: 'full' })); ws.close(); return; }

  const used = new Set([...room.values()].map(c => c.n));
  let n = 1; while (used.has(n)) n++;       // boş olan en küçük oyuncu numarası
  ws.id = nextId++; ws.n = n; ws.alive = true; ws.cnt = 0;
  ws.send(JSON.stringify({ k: 'hi', id: ws.id, n, players: [...room.values()].map(c => ({ id: c.id, n: c.n })) }));
  room.set(ws.id, ws);

  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', data => {
    if (++ws.cnt > 60) return;               // saniyede en fazla 60 mesaj
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (typeof m.x !== 'number' || typeof m.z !== 'number') return;
    const out = JSON.stringify({ k: 's', id: ws.id, n: ws.n, x: m.x, y: +m.y || 0, z: m.z, yw: +m.yw || 0, pr: +m.pr || 0, c: m.c | 0, cl: Number.isInteger(m.cl) ? m.cl : -1 });
    for (const c of room.values()) if (c !== ws && c.readyState === 1) c.send(out);
  });
  ws.on('close', () => {
    room.delete(ws.id);
    if (!room.size) rooms.delete(code);
    const bye = JSON.stringify({ k: 'bye', id: ws.id });
    for (const c of room.values()) if (c.readyState === 1) c.send(bye);
  });
});

setInterval(() => wss.clients.forEach(ws => { ws.cnt = 0; }), 1000);
setInterval(() => wss.clients.forEach(ws => {   // bağlantıyı canlı tut, ölüleri temizle
  if (!ws.alive) return ws.terminate();
  ws.alive = false; ws.ping();
}), 20000);

server.listen(PORT, () => console.log('Sunucu hazır: port ' + PORT));