// Yolları tek yüzeye birleştirir. Kurulum: npm i clipper-lib earcut   Kullanım: node yol.mjs kilis
import fs from 'node:fs';
import C from 'clipper-lib';
import earcut from 'earcut';
import { birlestir, yumusat } from './src/world/roadSpline.js';
const D = `data/${process.argv[2] === 'kozan' ? 'kozan' : 'kilis'}/full/`, T = 2048, S = 100;
const SEHIR = { motorway:14, trunk:14, primary:14, secondary:12, tertiary:11, unclassified:8.5, residential:8.5, service:5 };
const karolar = fs.readdirSync(D).map(f => f.match(/^t_(-?\d+_-?\d+)\.json$/)?.[1]).filter(Boolean);
const var_ = new Set(karolar), bellek = new Map();
function oku(k) {                              // oyunla aynı yumuşatma
  if (!bellek.has(k)) {
    const j = JSON.parse(fs.readFileSync(D + `t_${k}.json`)), l = birlestir(j.roads), y = yumusat(l);
    const ev = new Map(); for (const b of j.buildings) { const h = (b.x >> 6) + '_' + (b.z >> 6); ev.set(h, (ev.get(h) || 0) + 1); }
    const sehir = p => { const u = Math.hypot(p[0], p[2]); if (u < 2500) return true; if (u > 4000) return false;
      let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) n += ev.get(((p[0] >> 6) + a) + '_' + ((p[2] >> 6) + b)) || 0; return n >= 10; };
    bellek.set(k, l.map((r, i) => { const tip = r.type.replace('_link', ''), s = tip !== 'track' && sehir(y[i][y[i].length >> 1]);
      return { p: y[i], tip, s, w: s ? Math.max(r.width, SEHIR[tip] || 8.5) : r.width }; }));
    if (bellek.size > 60) bellek.delete(bellek.keys().next().value);
  }
  return bellek.get(k);
}
const P = p => ({ X: Math.round(p[0] * S), Y: Math.round(p[2] * S) });
function sade(p, e = .25) {                   // gereksiz noktaları at (25 cm)
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz);
  let en = 0, n = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l < 1 ? Math.hypot(p[i][0] - a[0], p[i][2] - a[2]) : Math.abs((p[i][0] - a[0]) * dz - (p[i][2] - a[2]) * dx) / l; if (d > en) { en = d; n = i; } }
  return en > e ? [...sade(p.slice(0, n + 1), e).slice(0, -1), ...sade(p.slice(n), e)] : [a, b];
}
function sis(yollar, d, kapali) {              // çizgileri / alanları şişir ve birleştir
  const o = new C.ClipperOffset(2, 50), out = [];
  if (kapali) o.AddPaths(yollar, C.JoinType.jtRound, C.EndType.etClosedPolygon);
  else for (const r of yollar) o.AddPath(sade(r.p).map(P), C.JoinType.jtRound, C.EndType.etOpenRound);
  o.Execute(out, d * S); return C.Clipper.CleanPolygons(out, .25 * S);
}
function islem(a, b, tur) {
  const c = new C.Clipper(), t = new C.PolyTree();
  c.AddPaths(a, C.PolyType.ptSubject, true); c.AddPaths(b, C.PolyType.ptClip, true);
  c.Execute(tur, t, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero); return t;
}
const duz = t => C.Clipper.PolyTreeToPaths(t);
for (const [sira, k] of karolar.entries()) {
  const [i, j] = k.split('_').map(Number), yollar = [];
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const n = (i + a) + '_' + (j + b); if (var_.has(n)) yollar.push(...oku(n).filter(r => { const x = r.p.map(q => q[0]), z = r.p.map(q => q[2]);   // yalnız karoya değenler
    return Math.max(...x) > i * T - 60 && Math.min(...x) < (i + 1) * T + 60 && Math.max(...z) > j * T - 60 && Math.min(...z) < (j + 1) * T + 60; })); }
  const izgara = new Map(), kol = new Map();
  for (const r of yollar) r.p.forEach((p, n) => { const h = (p[0] >> 4) + '_' + (p[2] >> 4); (izgara.get(h) || izgara.set(h, []).get(h)).push(p);
    const u = Math.round(p[0] / 2) + ',' + Math.round(p[2] / 2); kol.set(u, (kol.get(u) || 0) + (n === 0 || n === r.p.length - 1 ? 1 : 2)); });
  const yuk = (x, z) => { let en = 1e18, y = 0;
    for (let r = 1; r < 5 && en === 1e18; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++)
      for (const p of izgara.get(((x >> 4) + a) + '_' + ((z >> 4) + b)) || []) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < en) { en = d; y = p[1]; } }
    return y; };
  const ham = []; for (const w of new Set(yollar.map(r => r.w))) ham.push(...sis(yollar.filter(r => r.w === w), w / 2));
  const asf = sis(duz(islem(sis(duz(islem(ham, [], C.ClipType.ctUnion)), 3, true), [], C.ClipType.ctUnion)), -3, true); // köşeleri yuvarla
  const kenar = duz(islem(sis(asf, 2.2, true), asf, C.ClipType.ctDifference));
  const sehirAlan = sis(yollar.filter(r => r.s), 10);
  const kare = [[[i * T, 0, j * T], [(i + 1) * T, 0, j * T], [(i + 1) * T, 0, (j + 1) * T], [i * T, 0, (j + 1) * T]].map(P)];
  const cikti = Object.fromEntries(['asfalt', 'kaldirim', 'banket', 'cizgi'].map(a => [a, { v: [], i: [] }]));
  const noktalar = {};                         // aynı köşe bir kez yazılır
  const kose = (ad, x, z, ek) => {
    const m = noktalar[ad] || (noktalar[ad] = new Map()), h = Math.round(x * 10) + ',' + Math.round(z * 10);
    if (!m.has(h)) { m.set(h, cikti[ad].v.length / 3); cikti[ad].v.push(Math.round(x * 10), Math.round((yuk(x, z) + ek) * 100), Math.round(z * 10)); }
    return m.get(h);
  };
  const kes = (p, e, v, yon) => {              // çokgeni bir doğruyla kırp
    const o = [];
    p.forEach((a, n) => { const b = p[(n + 1) % p.length], ia = (a[e] - v) * yon >= 0, ib = (b[e] - v) * yon >= 0;
      if (ia) o.push(a);
      if (ia !== ib) { const t = (v - a[e]) / (b[e] - a[e]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
    return o;
  };
  const G = 24;                                // 12 m'lik ızgaraya böl: yokuşta yüzey araziye otursun
  const ucgen = (ad, A, B, C_, ek) => {
    const xs = [A[0], B[0], C_[0]], zs = [A[1], B[1], C_[1]];
    for (let a = Math.floor(Math.min(...xs) / G); a * G < Math.max(...xs); a++) for (let b = Math.floor(Math.min(...zs) / G); b * G < Math.max(...zs); b++) {
      const p = kes(kes(kes(kes([A, B, C_], 0, a * G, 1), 0, (a + 1) * G, -1), 1, b * G, 1), 1, (b + 1) * G, -1);
      for (let n = 1; n + 1 < p.length; n++) {
        let u = p[0], v = p[n], w = p[n + 1];
        const yon = (v[1] - u[1]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[1] - u[1]);
        if (Math.abs(yon) < .02) continue;
        if (yon < 0) [v, w] = [w, v];            // yüz yukarı
        cikti[ad].i.push(kose(ad, ...u, ek), kose(ad, ...v, ek), kose(ad, ...w, ek));
      }
    }
  };
  const doldur = (ad, yol, ek) => {
    const t = islem(yol, kare, C.ClipType.ctIntersection);
    for (const e of C.JS.PolyTreeToExPolygons(t)) {
      const v = [], delik = [];
      for (const [n, h] of [e.outer, ...e.holes].entries()) { if (n) delik.push(v.length / 2); for (const q of h) v.push(q.X / S, q.Y / S); }
      const idx = earcut(v, delik), q = n => [v[2 * n], v[2 * n + 1]];
      for (let n = 0; n < idx.length; n += 3) ucgen(ad, q(idx[n]), q(idx[n + 1]), q(idx[n + 2]), ek);
    }
  };
  doldur('asfalt', asf, .08);
  doldur('kaldirim', duz(islem(kenar, sehirAlan, C.ClipType.ctIntersection)), .16);
  doldur('banket', duz(islem(kenar, sehirAlan, C.ClipType.ctDifference)), .03);
  for (const r of oku(k)) {                      // kesik orta çizgi, kavşağa 12 m kala biter
    if (r.w < 7 || r.tip === 'track') continue;
    const kav = r.p.filter(p => kol.get(Math.round(p[0] / 2) + ',' + Math.round(p[2] / 2)) >= 3);
    let yol = 0;
    for (let n = 1; n < r.p.length; n++) {
      const a = r.p[n - 1], b = r.p[n], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l;
      for (let s = 0; s < l; s += 3, yol += 3) {
        const x = a[0] + dx * s, z = a[2] + dz * s, e = Math.min(3, l - s), nx = -dz * .08, nz = dx * .08;
        if (yol % 9 >= 3 || kav.some(p => Math.hypot(p[0] - x, p[2] - z) < 12)) continue;
        const q = [[x + nx, z + nz], [x - nx, z - nz], [x + dx * e - nx, z + dz * e - nz], [x + dx * e + nx, z + dz * e + nz]];
        ucgen('cizgi', q[0], q[1], q[2], .11); ucgen('cizgi', q[0], q[2], q[3], .11);
      }
    }
  }
  fs.writeFileSync(D + `y_${k}.json`, JSON.stringify(cikti));
  console.log(k, Date.now());
}
fs.writeFileSync(D + 'yol.json', JSON.stringify(karolar));
console.log('Bitti:', karolar.length, 'karo');