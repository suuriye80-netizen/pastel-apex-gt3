// OpenStreetMap'te eksik olan Çatalgöl -> Hüzüngür yolunu karolara ekler.
// Noktalar Google Haritalar görüntüsünden okundu (yaklaşık). Çalıştırma: node yol-ekle.mjs
import { readFile, writeFile } from 'node:fs/promises';
const D = 'data/kozan/full/';
const oku = async f => JSON.parse(await readFile(D + f, 'utf8'));
const ix = await oku('index.json'), T = ix.tile, N = ix.n, S = T / (N - 1);
const of = v => Math.floor(v / T), r1 = v => Math.round(v * 10) / 10;

// ekran pikseli (Çatalgöl iğnesi = 1289,938) -> oyun metresi
const ham = [[1270,610],[1245,590],[1250,540],[1235,490],[1220,443],[1250,400],[1260,370],[1240,320],
  [1210,290],[1205,225],[1145,180],[1095,165],[1030,140],[1000,150],[960,180],[935,215],[915,255],
  [885,305],[840,310],[785,310],[750,325],[715,350],[701,321]]
  .map(([px, py]) => [26263 + (px - 1289) * 5.13, -30101 + (py - 938) * 5.2]);

// başlangıcı mevcut yolun en yakın noktasına bağla
let bag = null, en = 400;
const [bx, bz] = ham[0];
for (let i = of(bx) - 1; i <= of(bx) + 1; i++) for (let j = of(bz) - 1; j <= of(bz) + 1; j++) {
  const d = await oku(`t_${i}_${j}.json`).catch(() => null);
  for (const r of d?.roads || []) if (!r.elle) for (const [x, , z] of r.points) {
    const u = Math.hypot(x - bx, z - bz);
    if (u < en) { en = u; bag = [x, z]; }
  }
}
if (bag) ham.unshift(bag); else console.warn('Uyarı: 400 m içinde mevcut yol yok, yol bağlanmadan eklenecek');

const dem = new Map();
async function yukseklik(x, z) {
  const i = of(x), j = of(z), k = i + '_' + j;
  if (!dem.has(k)) { const b = await readFile(`${D}t_${k}.bin`); dem.set(k, new Float32Array(b.buffer, b.byteOffset, N * N)); }
  const d = dem.get(k), u = (x - i * T) / S, v = (z - j * T) / S;
  const a = Math.min(N - 2, u | 0), c = Math.min(N - 2, v | 0), fx = u - a, fz = v - c, q = c * N + a;
  return (d[q] * (1 - fx) + d[q + 1] * fx) * (1 - fz) + (d[q + N] * (1 - fx) + d[q + N + 1] * fx) * fz;
}

const s = [ham[0]];
for (let i = 1; i < ham.length; i++) {
  const [ax, az] = ham[i - 1], [cx, cz] = ham[i], n = Math.max(1, Math.ceil(Math.hypot(cx - ax, cz - az) / 10));
  for (let k = 1; k <= n; k++) s.push([ax + (cx - ax) * k / n, az + (cz - az) * k / n]);
}
const h = [];
for (const [x, z] of s) h.push(await yukseklik(x, z));
const pts = s.map(([x, z], i) => {
  const w = Math.min(6, i, s.length - 1 - i);
  let t = 0; for (let k = i - w; k <= i + w; k++) t += h[k];
  return [r1(x), r1(t / (2 * w + 1)), r1(z)];
});

const parca = new Map(); let cur = null, key = '';
for (let i = 1; i < pts.length; i++) {
  const k = of((pts[i - 1][0] + pts[i][0]) / 2) + '_' + of((pts[i - 1][2] + pts[i][2]) / 2);
  if (k !== key) {
    key = k; cur = { width: 5, type: 'track', elle: 1, points: [pts[i - 1]] };
    if (!parca.has(k)) parca.set(k, []);
    parca.get(k).push(cur);
  }
  cur.points.push(pts[i]);
}
for (const [k, yollar] of parca) {
  const d = await oku(`t_${k}.json`);
  d.roads = d.roads.filter(r => !r.elle).concat(yollar);
  d.buildings = d.buildings.filter(b => !pts.some(p => Math.hypot(p[0] - b.x, p[2] - b.z) < 7)); // yoldaki evler
  await writeFile(`${D}t_${k}.json`, JSON.stringify(d));
}

// büyük harita ve yer adları
const harita = await oku('harita.json').catch(() => ({ yollar: [] }));
const cizgi = pts.filter((_, i) => i % 4 === 0 || i === pts.length - 1).map(p => [Math.round(p[0]), Math.round(p[2])]);
if (!harita.yollar.some(y => JSON.stringify(y) === JSON.stringify(cizgi))) harita.yollar.push(cizgi);
await writeFile(D + 'harita.json', JSON.stringify(harita));
const yeni = [{ ad: 'Çatalgöl Yaylası', x: 26263, z: -30101 }, { ad: 'Hüzüngür Yaylası', x: 23247, z: -33309 }];
ix.yerler = yeni.concat(ix.yerler.filter(y => !yeni.some(n => n.ad === y.ad)));
await writeFile(D + 'index.json', JSON.stringify(ix));
console.log(`Bitti: yol eklendi (${(s.length / 100).toFixed(1)} km civarı), Hüzüngür haritada`);
