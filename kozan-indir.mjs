// Kozan ilçesinin tamamını indirir ve 2 km'lik karolara böler.
// Kurulum: npm i pngjs      Çalıştırma (proje kökünde): node kozan-indir.mjs
// Node 18+. Çıktı: data/kozan/full/ (mevcut data/kozan dosyalarına dokunmaz)
import { mkdir, writeFile } from 'node:fs/promises';
import { PNG } from 'pngjs';

const LAT0 = 37.455, LON0 = 35.815;          // (0,0) = Kozan merkez, -z = kuzey
const MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MZ = 110950;
const T = 2048, N = 65, STEP = T / (N - 1);  // karo boyu (m), yükseklik ızgarası
const Z = 12, OUT = 'data/kozan/full/';
const toXZ = (lat, lon) => [(lon - LON0) * MX, -(lat - LAT0) * MZ];
const toLL = (x, z) => [LAT0 - z / MZ, LON0 + x / MX];
const r1 = v => Math.round(v * 10) / 10;
const WIDTH = { motorway: 12, trunk: 11, primary: 9, secondary: 8, tertiary: 7,
  unclassified: 6, residential: 6, service: 4, track: 3.5 };

async function overpass() {
  const q = `[out:json][timeout:900][maxsize:536870912];
area["name"="Kozan"]["boundary"="administrative"]["admin_level"="6"]->.k;
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|track)(_link)?$"](area.k);
  way["building"](area.k);
  node["place"](area.k);
);
out tags geom;`;
  const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST',
    headers: { 'User-Agent': 'PastelApex/1.0' }, body: new URLSearchParams({ data: q }) });
  if (!r.ok) throw new Error('Overpass ' + r.status + ' (birkaç dakika sonra tekrar dene)');
  const j = await r.json();
  if (j.remark) throw new Error('Overpass: ' + j.remark);
  if (!j.elements.length) throw new Error('Overpass boş döndü');
  return j.elements;
}

const cache = new Map();
function tile(x, y) {
  const k = x + '/' + y;
  if (!cache.has(k)) cache.set(k, (async () => {
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${k}.png`);
    if (!r.ok) throw new Error('Yükseklik karosu ' + k + ': ' + r.status);
    return PNG.sync.read(Buffer.from(await r.arrayBuffer()));
  })());
  return cache.get(k);
}
async function altitude(x, z) {               // bilinear, metre
  const [lat, lon] = toLL(x, z), n = 256 * 2 ** Z, s = Math.sin(lat * Math.PI / 180);
  const px = (lon + 180) / 360 * n - .5;
  const py = (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n - .5;
  const i = Math.floor(px), j = Math.floor(py), fx = px - i, fy = py - j;
  const at = async (a, b) => {
    const p = await tile(Math.floor(a / 256), Math.floor(b / 256)), o = ((b % 256) * 256 + a % 256) * 4;
    return p.data[o] * 256 + p.data[o + 1] + p.data[o + 2] / 256 - 32768;
  };
  return (await at(i, j) * (1 - fx) + await at(i + 1, j) * fx) * (1 - fy)
       + (await at(i, j + 1) * (1 - fx) + await at(i + 1, j + 1) * fx) * fy;
}

const els = await overpass();
const y0 = await altitude(0, 0);
const karolar = new Map();
const karo = (i, j) => {
  const k = i + '_' + j;
  if (!karolar.has(k)) karolar.set(k, { roads: [], buildings: [] });
  return karolar.get(k);
};
const of = v => Math.floor(v / T);
const yerler = [];

for (const e of els) {
  if (e.type === 'node') {
    const [x, z] = toXZ(e.lat, e.lon);
    if (e.tags?.name) yerler.push({ ad: e.tags.name, x: r1(x), z: r1(z) });
    continue;
  }
  if (!e.geometry || e.geometry.length < 2) continue;
  const p = e.geometry.map(g => toXZ(g.lat, g.lon));
  if (e.tags.building) {                      // en uzun kenara göre dönük kutu
    let best = 0, ux = 1, uz = 0;
    for (let i = 1; i < p.length; i++) {
      const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dz);
      if (l > best) { best = l; ux = dx / l; uz = dz / l; }
    }
    if (!best) continue;
    const a = p.map(([x, z]) => x * ux + z * uz), b = p.map(([x, z]) => -x * uz + z * ux);
    const a0 = Math.min(...a), a1 = Math.max(...a), b0 = Math.min(...b), b1 = Math.max(...b);
    const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, x = ca * ux - cb * uz, z = ca * uz + cb * ux;
    karo(of(x), of(z)).buildings.push({ x: r1(x), z: r1(z), yaw: +Math.atan2(-uz, ux).toFixed(3),
      width: r1(a1 - a0), depth: r1(b1 - b0), levels: parseInt(e.tags['building:levels']) || 0,
      archetypeId: e.id % 3 });
    continue;
  }
  // yol: 10 m'de bir örnekle, yüksekliği yumuşat (uçlar sabit kalır)
  const s = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 10));
    for (let k = 1; k <= n; k++) s.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  const h = [];
  for (const [x, z] of s) h.push(await altitude(x, z) - y0);
  const pts = s.map(([x, z], i) => {
    const w = Math.min(4, i, s.length - 1 - i);
    let t = 0; for (let k = i - w; k <= i + w; k++) t += h[k];
    return [r1(x), r1(t / (2 * w + 1)), r1(z)];
  });
  const width = WIDTH[e.tags.highway.replace('_link', '')];
  let cur = null, key = '';
  for (let i = 1; i < pts.length; i++) {      // karo sınırında ortak noktayla böl
    const ti = of((pts[i - 1][0] + pts[i][0]) / 2), tj = of((pts[i - 1][2] + pts[i][2]) / 2);
    if (ti + '_' + tj !== key) {
      key = ti + '_' + tj; cur = { width, type: e.tags.highway, points: [pts[i - 1]] };
      karo(ti, tj).roads.push(cur);
    }
    cur.points.push(pts[i]);
  }
}

if (!karolar.size) throw new Error('Hiç yol veya bina bulunamadı');
const ids = [...karolar.keys()].map(k => k.split('_').map(Number));
const lo = a => ids.reduce((m, v) => Math.min(m, v[a]), Infinity) - 1;
const hi = a => ids.reduce((m, v) => Math.max(m, v[a]), -Infinity) + 1;
const [i0, i1, j0, j1] = [lo(0), hi(0), lo(1), hi(1)];
await mkdir(OUT, { recursive: true });
for (let i = i0; i <= i1; i++) {
  for (let j = j0; j <= j1; j++) {
    const g = new Float32Array(N * N);
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++)
      g[b * N + a] = await altitude(i * T + a * STEP, j * T + b * STEP) - y0;
    await writeFile(`${OUT}t_${i}_${j}.bin`, Buffer.from(g.buffer));
    await writeFile(`${OUT}t_${i}_${j}.json`, JSON.stringify(karolar.get(i + '_' + j) || { roads: [], buildings: [] }));
  }
  console.log(`karo sütunu ${i - i0 + 1}/${i1 - i0 + 1}`);
}
await writeFile(OUT + 'index.json', JSON.stringify({ lat0: LAT0, lon0: LON0, y0, tile: T, n: N, i0, i1, j0, j1, yerler }));
const say = k => [...karolar.values()].reduce((n, t) => n + t[k].length, 0);
console.log(`Bitti: ${(i1 - i0 + 1) * (j1 - j0 + 1)} karo, ${say('roads')} yol parçası, ${say('buildings')} bina`);
for (const y of yerler.filter(y => /Göller|Akçalı/i.test(y.ad))) console.log('Bulundu:', y.ad, y.x, y.z);
