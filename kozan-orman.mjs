// ESA WorldCover (10 m, uydu) arazi örtüsünü karolara ekler: nerede orman, çalı, tarla var.
// Kurulum: npm i geotiff    Çalıştırma (proje kökünde): node kozan-orman.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { fromUrl } from 'geotiff';
const D = 'data/kozan/full/', M = 128;           // karo başına 128x128 (16 m)
const ix = JSON.parse(await readFile(D + 'index.json', 'utf8')), T = ix.tile;
const MX = 111320 * Math.cos(ix.lat0 * Math.PI / 180), MZ = 110950;
const lon = x => ix.lon0 + x / MX, lat = z => ix.lat0 - z / MZ;
const bati = lon(ix.i0 * T), dogu = lon((ix.i1 + 1) * T), kuzey = lat(ix.j0 * T), guney = lat((ix.j1 + 1) * T);

const parcalar = [];
for (let b = Math.floor(guney / 3) * 3; b < kuzey; b += 3) for (let a = Math.floor(bati / 3) * 3; a < dogu; a += 3) {
  const ad = `N${String(b).padStart(2, '0')}E${String(a).padStart(3, '0')}`;
  console.log(ad + ' okunuyor (birkaç dakika sürebilir)...');
  const tif = await fromUrl(`https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${ad}_Map.tif`);
  const img = await tif.getImage(), [ox, oy] = img.getOrigin(), [rx, ry] = img.getResolution();
  const W = img.getWidth(), H = img.getHeight(), sik = (v, m) => Math.max(0, Math.min(m, Math.round(v)));
  const x0 = sik((bati - ox) / rx, W), x1 = sik((dogu - ox) / rx, W), y0 = sik((kuzey - oy) / ry, H), y1 = sik((guney - oy) / ry, H);
  if (x1 <= x0 || y1 <= y0) continue;
  const [veri] = await img.readRasters({ window: [x0, y0, x1, y1] });
  parcalar.push({ veri, ox, oy, rx, ry, x0, y0, w: x1 - x0, h: y1 - y0 });
}
function sinif(lo, la) {
  for (const p of parcalar) {
    const x = Math.floor((lo - p.ox) / p.rx) - p.x0, y = Math.floor((la - p.oy) / p.ry) - p.y0;
    if (x >= 0 && y >= 0 && x < p.w && y < p.h) return p.veri[y * p.w + x];
  }
  return 0;
}
let orman = 0, toplam = 0;
for (let i = ix.i0; i <= ix.i1; i++) for (let j = ix.j0; j <= ix.j1; j++) {
  const g = new Uint8Array(M * M);
  for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) {
    const s = sinif(lon((i + (a + .5) / M) * T), lat((j + (b + .5) / M) * T));
    g[b * M + a] = s; toplam++; if (s === 10) orman++;
  }
  await writeFile(`${D}o_${i}_${j}.bin`, g);
}
console.log(`Bitti: alanın %${Math.round(100 * orman / toplam)} kadarı orman`);
