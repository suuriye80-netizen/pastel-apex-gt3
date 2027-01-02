// Göbekleri OSM'den indirir. Kullanım: node gobek.mjs kilis   (ya da kozan)
import fs from 'node:fs';
const ad = process.argv[2] === 'kozan' ? 'kozan' : 'kilis';
const [isim, seviye, LAT0, LON0] = ad === 'kozan' ? ['Kozan', 6, 37.455, 35.815] : ['Kilis', 4, 36.7165, 37.1147];
const MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MZ = 110950;
const toXZ = p => [(p.lon - LON0) * MX, -(p.lat - LAT0) * MZ];
const q = `[out:json][timeout:300];area["name"="${isim}"]["boundary"="administrative"]["admin_level"="${seviye}"]->.k;
(way["junction"="roundabout"](area.k);node["highway"="mini_roundabout"](area.k););out tags geom;`;
const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST',
  headers: { 'User-Agent': 'PastelApex/1.0' }, body: new URLSearchParams({ data: q }) });
if (!r.ok) throw new Error('Overpass ' + r.status + ' (birkaç dakika sonra tekrar dene)');
const el = (await r.json()).elements, sonuc = [];
let gruplar = [];                              // parça parça çizilmiş göbekleri birleştir
for (const e of el.filter(e => e.type === 'way')) {
  let g = e.geometry.map(toXZ);
  const deger = h => h.some(a => g.some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1));
  for (const h of gruplar.filter(deger)) { g = g.concat(h); gruplar = gruplar.filter(x => x !== h); }
  gruplar.push(g);
}
for (const g of gruplar) {
  const xs = g.map(p => p[0]), zs = g.map(p => p[1]);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2;
  const yr = g.reduce((t, p) => t + Math.hypot(p[0] - x, p[1] - z), 0) / g.length;
  if (yr > 4 && yr < 80) sonuc.push([+x.toFixed(1), +z.toFixed(1), +yr.toFixed(1)]);
}
for (const e of el.filter(e => e.type === 'node')) sonuc.push([...toXZ(e).map(v => +v.toFixed(1)), 7]);
fs.writeFileSync(`data/${ad}/full/gobek.json`, JSON.stringify(sonuc));
console.log('Bitti:', sonuc.length, 'göbek');