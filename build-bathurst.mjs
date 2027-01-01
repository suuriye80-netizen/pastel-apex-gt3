// Kullanım:  node build-bathurst.mjs   (Node 18+, internet gerekir)
// Çıktı:     bathurst-track.js
// Veri:      © OpenStreetMap contributors (ODbL), yükseklik: SRTM / opentopodata.org
import { writeFileSync } from 'node:fs';

const LENGTH = 6213;          // resmi pist uzunluğu (m)
const STEP = 5;               // nokta aralığı (m)
const NAMES = 'Pit Straight|Hell Corner|Mountain Straight|Griffin|Cutting|Quarry|Reid|Frog Hollow|Sulman|McPhillamy|Skyline|Esses|Dipper|Forrest|Conrod|Chase|Murray';
const query = `[out:json][timeout:60];
way(-33.475,149.530,-33.425,149.580)["highway"]["name"~"${NAMES}",i];
out body geom;`;

const json = async (url, opt) => {
  const r = await fetch(url, opt);
  if (!r.ok) throw new Error(`${url} -> HTTP ${r.status}`);
  return r.json();
};

const osm = await json('https://overpass-api.de/api/interpreter', {
  method: 'POST',
  headers: { 'User-Agent': 'pastel-apex-track-builder' },
  body: new URLSearchParams({ data: query }),
});
console.log('Bulunan yollar:', [...new Set(osm.elements.map(w => w.tags.name))].join(', '));

// düz metre koordinatı: x = doğu, n = kuzey
const LAT0 = -33.448, LON0 = 149.555, M = 111320;
const nodes = new Map(), adj = new Map();
for (const w of osm.elements) {
  w.nodes.forEach((id, i) => {
    const g = w.geometry[i];
    nodes.set(id, {
      lat: g.lat, lon: g.lon, name: w.tags.name,
      x: (g.lon - LON0) * M * Math.cos(LAT0 * Math.PI / 180),
      n: (g.lat - LAT0) * M,
    });
    if (!adj.has(id)) adj.set(id, new Set());
    if (i) { adj.get(id).add(w.nodes[i - 1]); adj.get(w.nodes[i - 1]).add(id); }
  });
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.n - b.n);

// çıkmaz yolları buda
for (let changed = true; changed;) {
  changed = false;
  for (const [id, s] of adj) if (s.size < 2) {
    s.forEach(o => adj.get(o).delete(id));
    adj.delete(id); changed = true;
  }
}

// uzunluğu 6213 m'ye en yakın kapalı turu bul
let best = null, bestErr = Infinity, tries = 0;
const path = [], seen = new Set();
function walk(start, id, len) {
  if (++tries > 3e6) return;
  path.push(id); seen.add(id);
  for (const next of adj.get(id)) {
    const l = len + dist(nodes.get(id), nodes.get(next));
    if (next === start && path.length > 2) {
      if (Math.abs(l - LENGTH) < bestErr) { bestErr = Math.abs(l - LENGTH); best = [...path]; }
    } else if (!seen.has(next) && l < LENGTH * 1.1) walk(start, next, l);
  }
  path.pop(); seen.delete(id);
}
const junctions = [...adj.keys()].filter(k => adj.get(k).size > 2);
for (const s of junctions.length ? junctions : [adj.keys().next().value]) walk(s, s, 0);
if (!best || bestErr > 300) throw new Error('Kapalı tur kurulamadı. "Bulunan yollar" satırını bana gönder.');

let loop = best.map(id => nodes.get(id));
// yarış yönü saat yönünün tersi
const area = loop.reduce((s, p, i) => {
  const q = loop[(i + 1) % loop.length];
  return s + p.x * q.n - q.x * p.n;
}, 0);
if (area < 0) loop.reverse();
// başlangıç: Pit Straight'in ortası
const pit = loop.map((p, i) => [p, i]).filter(([p]) => /pit straight/i.test(p.name));
if (pit.length) {
  const i = pit[pit.length >> 1][1];
  loop = [...loop.slice(i), ...loop.slice(0, i)];
}

// eşit aralıklarla yeniden örnekle
const cum = [0];
loop.forEach((p, i) => cum.push(cum[i] + dist(p, loop[(i + 1) % loop.length])));
const total = cum.at(-1), count = Math.round(LENGTH / STEP), pts = [];
for (let i = 0, k = 0; i < count; i++) {
  const d = i * total / count;
  while (cum[k + 1] < d) k++;
  const a = loop[k], b = loop[(k + 1) % loop.length];
  const t = (d - cum[k]) / (cum[k + 1] - cum[k] || 1);
  const mix = key => a[key] + (b[key] - a[key]) * t;
  pts.push({ x: mix('x'), n: mix('n'), lat: mix('lat'), lon: mix('lon') });
}

// yükseklik (istek başına en fazla 100 nokta, saniyede 1 istek)
for (let i = 0; i < pts.length; i += 100) {
  const part = pts.slice(i, i + 100);
  const locations = part.map(p => `${p.lat.toFixed(6)},${p.lon.toFixed(6)}`).join('|');
  const r = await json(`https://api.opentopodata.org/v1/srtm30m?locations=${locations}`);
  r.results.forEach((e, j) => part[j].h = e.elevation);
  console.log(`Yükseklik: ${Math.min(i + 100, pts.length)}/${pts.length}`);
  await new Promise(res => setTimeout(res, 1100));
}

// SRTM gürültüsünü yumuşat (±30 m pencere)
const W = 6;
const smooth = pts.map((_, i) => {
  let s = 0;
  for (let j = -W; j <= W; j++) s += pts[(i + j + pts.length) % pts.length].h;
  return s / (2 * W + 1);
});
const low = Math.min(...smooth), scale = LENGTH / total;
const r2 = v => Math.round(v * 100) / 100;
// three.js düzeni: [x, yükseklik, z]  (z = -kuzey)
const points = pts.map((p, i) => [r2(p.x * scale), r2(smooth[i] - low), r2(-p.n * scale)]);

writeFileSync('bathurst-track.js',
  `// © OpenStreetMap contributors (ODbL); SRTM\nwindow.BATHURST_TRACK = ${JSON.stringify({ length: LENGTH, width: 12, points })};\n`);
console.log(`Tamam: ${points.length} nokta, yükseklik farkı ${(Math.max(...smooth) - low).toFixed(0)} m, ham uzunluk ${total.toFixed(0)} m`);