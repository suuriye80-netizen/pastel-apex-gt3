// Microsoft'un uydu görüntüsünden çıkardığı bina izlerini karolara ekler ve
// büyük harita için harita.json üretir. Önce kozan-indir.mjs çalışmış olmalı.
// Çalıştırma (proje kökünde): node kozan-bina.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { Readable } from 'node:stream';

const INDEX = 'https://bfppub.blob.core.windows.net/%24web/2026-11-12/dataset-links.csv';
const OUT = 'data/kozan/full/';
const oku = async f => JSON.parse(await readFile(OUT + f, 'utf8'));
const ix = await oku('index.json'), T = ix.tile;
const MX = 111320 * Math.cos(ix.lat0 * Math.PI / 180), MZ = 110950;
const toXZ = (lon, lat) => [(lon - ix.lon0) * MX, -(lat - ix.lat0) * MZ];
const r1 = v => Math.round(v * 10) / 10;

const karolar = new Map();
for (let i = ix.i0; i <= ix.i1; i++) for (let j = ix.j0; j <= ix.j1; j++) {
  const d = await oku(`t_${i}_${j}.json`);
  d.buildings = d.buildings.filter(b => !b.ms);       // tekrar çalıştırılırsa çift eklenmesin
  d.osm = d.buildings.slice();
  karolar.set(i + '_' + j, d);
}

// ilçeyi kaplayan zoom-9 quadkey'ler
function quadkey(x, y) { let q = ''; for (let b = 8; b >= 0; b--) q += ((x >> b) & 1) + 2 * ((y >> b) & 1); return q; }
const tx = lon => Math.floor((lon + 180) / 360 * 512);
const ty = lat => { const s = Math.sin(lat * Math.PI / 180); return Math.floor((.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 512); };
const lon = x => ix.lon0 + x / MX, lat = z => ix.lat0 - z / MZ;
const istenen = new Set();
for (let x = tx(lon(ix.i0 * T)); x <= tx(lon((ix.i1 + 1) * T)); x++)
  for (let y = ty(lat(ix.j0 * T)); y <= ty(lat((ix.j1 + 1) * T)); y++) istenen.add(quadkey(x, y));

const al = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return r; };
const satirlar = (await (await al(INDEX)).text()).trim().split(/\r?\n/);
const bas = satirlar[0].split(','), qi = bas.indexOf('QuadKey'), ui = bas.indexOf('Url');
const urls = satirlar.slice(1).map(s => s.split(',')).filter(s => istenen.has(s[qi].padStart(9, '0'))).map(s => s[ui]);
if (!urls.length) throw new Error('Bu bölge için bina dosyası bulunamadı');

let eklenen = 0;
for (const [n, url] of urls.entries()) {
  console.log(`bina dosyası ${n + 1}/${urls.length} indiriliyor...`);
  const akis = Readable.fromWeb((await al(url)).body).pipe(createGunzip());
  for await (const satir of createInterface({ input: akis, crlfDelay: Infinity })) {
    if (!satir) continue;
    const f = JSON.parse(satir), p = f.geometry.coordinates[0].map(c => toXZ(c[0], c[1]));
    const d = karolar.get(Math.floor(p[0][0] / T) + '_' + Math.floor(p[0][1] / T));
    if (!d) continue;
    let best = 0, ux = 1, uz = 0;
    for (let i = 1; i < p.length; i++) {
      const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dz);
      if (l > best) { best = l; ux = dx / l; uz = dz / l; }
    }
    if (!best) continue;
    const a = p.map(([x, z]) => x * ux + z * uz), b = p.map(([x, z]) => -x * uz + z * ux);
    const a0 = Math.min(...a), a1 = Math.max(...a), b0 = Math.min(...b), b1 = Math.max(...b);
    const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, x = ca * ux - cb * uz, z = ca * uz + cb * ux;
    const w = a1 - a0, de = b1 - b0;
    if (w * de < 20 || d.osm.some(o => Math.hypot(o.x - x, o.z - z) < 8)) continue;
    // yolun üstüne taşan binayı atla
    const pay = Math.min(w, de) / 2;
    const yolda = d.roads.some(r => r.points.some((q, i) => {
      if (!i) return false;
      const s = r.points[i - 1], dx = q[0] - s[0], dz = q[2] - s[2];
      const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[2]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(s[0] + dx * t - x, s[2] + dz * t - z) < r.width / 2 + pay;
    }));
    if (yolda) continue;
    const h = f.properties?.height;
    d.buildings.push({ x: r1(x), z: r1(z), yaw: +Math.atan2(-uz, ux).toFixed(3), width: r1(w), depth: r1(de),
      levels: h > 0 ? Math.max(1, Math.round(h / 3)) : (w * de < 80 ? 1 : 0), archetypeId: eklenen % 3, ms: 1 });
    eklenen++;
  }
}

const yollar = [];
for (const [k, d] of karolar) {
  delete d.osm;
  await writeFile(`${OUT}t_${k}.json`, JSON.stringify(d));
  for (const r of d.roads) if (/^(motorway|trunk|primary|secondary|tertiary|unclassified)/.test(r.type))
    yollar.push(r.points.filter((_, i) => i % 4 === 0 || i === r.points.length - 1).map(p => [Math.round(p[0]), Math.round(p[2])]));
}
await writeFile(OUT + 'harita.json', JSON.stringify({ yollar }));
console.log(`Bitti: ${eklenen} bina eklendi, harita.json yazıldı`);
