const MERKEZ = 2500, CEVRE = 4000;   // merkez: her yol şehir yolu; çevre halkası: yalnız evlerin olduğu yerde
const CELL = 64, key = (i,j) => (i+32768)*65536 + (j+32768);
// şehir içi / şehir dışı genişlikler ve üstte kalma sırası (büyük yol kavşakta üstte)
const SEHIR = { motorway:14, trunk:14, primary:14, secondary:12, tertiary:11, unclassified:8.5, residential:8.5, service:5 };
const SIRA = { motorway:6, trunk:6, primary:5, secondary:4, tertiary:3, unclassified:2, residential:2, service:1, track:0 };
const ANA = /^(motorway|trunk|primary|secondary|tertiary)/;

// Virajları yumuşat: uçlar ve kavşak noktaları sabit kalır, bağlantılar kopmaz.
// Aynı tipte iki yol uç uca geliyorsa (kavşak değilse) tek yol yapılır, ek yeri de yuvarlanabilsin.
const nokta=p=>Math.round(p[0]/2)+','+Math.round(p[2]/2);
export function birlestir(list) {
  const say=new Map();                          // her noktaya kaç yol kolu değiyor
  for (const r of list) r.points.forEach((p,i)=>{ const k=nokta(p); say.set(k,(say.get(k)||0)+(i===0||i===r.points.length-1?1:2)); });
  const yollar=list.map(r=>({ ...r, points:r.points.slice() }));
  const uclar=new Map();
  for (const r of yollar) for (const p of [r.points[0], r.points[r.points.length-1]]) { const k=nokta(p); if (!uclar.has(k)) uclar.set(k,[]); uclar.get(k).push(r); }
  for (const [k,l] of uclar) {
    const [a,b]=l;
    if (say.get(k)!==2 || l.length!==2 || a===b || a.type!==b.type || a.width!==b.width) continue;
    if (nokta(a.points[a.points.length-1])!==k) a.points.reverse();
    if (nokta(b.points[0])!==k) b.points.reverse();
    const son=b.points[b.points.length-1], diger=uclar.get(nokta(son));
    a.points.push(...b.points.slice(1)); b.points=null;
    const i=diger.indexOf(b); if (i>=0) diger[i]=a;
  }
  return yollar.filter(r=>r.points);
}
// 5 m'den uzun aralıkları böl
function sikla(p) {
  const s=[p[0]];
  for (let i=1;i<p.length;i++) { const a=p[i-1], b=p[i], n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/5));
    for (let k=1;k<=n;k++) s.push([0,1,2].map(j=>a[j]+(b[j]-a[j])*k/n)); }
  return s;
}
const SAPMA=5;                                  // yumuşatılan yol gerçek yerinden en çok bu kadar (m) kayar
export function yumusat(list) {
  const uc=new Map(), h=(x,z)=>Math.round(x/2)+','+Math.round(z/2);
  list.forEach((r,n)=>{ for (const p of [r.points[0], r.points[r.points.length-1]]) uc.set(h(p[0],p[2]), n); });
  return list.map((r,n)=>{
    const asil=sikla(r.points); let a=asil;
    const sabit=a.map((p,i)=>i===0 || i===a.length-1 || (uc.has(h(p[0],p[2])) && uc.get(h(p[0],p[2]))!==n));
    for (let t=0;t<30;t++) a=a.map((p,i)=>{
      if (sabit[i]) return p;
      const q=[0,1,2].map(k=>.25*a[i-1][k]+.5*p[k]+.25*a[i+1][k]);
      let en=1e18, yx=0, yz=0;                  // gerçek yol çizgisine en yakın nokta
      for (let j=Math.max(0,i-8); j<Math.min(asil.length-1,i+8); j++) {
        const u=asil[j], v=asil[j+1], sx=v[0]-u[0], sz=v[2]-u[2];
        const h=Math.max(0,Math.min(1,((q[0]-u[0])*sx+(q[2]-u[2])*sz)/(sx*sx+sz*sz||1))), x=u[0]+sx*h, z=u[2]+sz*h, m=Math.hypot(q[0]-x,q[2]-z);
        if (m<en) { en=m; yx=x; yz=z; } }
      if (en>SAPMA) { q[0]=yx+(q[0]-yx)*SAPMA/en; q[2]=yz+(q[2]-yz)*SAPMA/en; }
      return q; });
    return a;
  });
}

export function createRoads(THREE, gobekler = []) {
  const kapali = new Map();                  // karo -> kavşak daireleri (kaldırım çizilmez)
  const dairede=(x,z)=>{ const l=kapali.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));   // yalnız o hücredeki daireler
    return !!l && l.some(c=>(x-c.x)**2+(z-c.z)**2<c.r*c.r); };
  const daireEkle=(id,x,z,r)=>{ for (let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++) for (let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++) {
    const k=key(i,j); if (!kapali.has(k)) kapali.set(k,[]); kapali.get(k).push({id,x,z,r}); } };
  for (const [x,z,r] of gobekler) daireEkle(null,x,z,r+4.2);
  const hashMap = new Map(), paths = [], tiles = new Map(), near = { d:0, y:0, w:0, urban:false };
  const group = new THREE.Group(); let surum = 0, sayac = 0;
  function nearest(x, z, R = 64) {              // dönen nesne paylaşımlı; uzak hücreler atlanır
    const ci=Math.floor(x/CELL), cj=Math.floor(z/CELL), reach=Math.ceil(R/CELL); let best=R*R;
    near.urban=false;
    for (let i=ci-reach; i<=ci+reach; i++) for (let j=cj-reach; j<=cj+reach; j++) {
      const ox=Math.max(i*CELL-x-2, 0, x-(i+1)*CELL-2), oz=Math.max(j*CELL-z-2, 0, z-(j+1)*CELL-2);
      if (ox*ox+oz*oz>=best) continue;
      const a=hashMap.get(key(i,j)); if (!a) continue;
      for (let n=0; n<a.length; n++) { const p=a[n], t=Math.max(0,Math.min(1,((x-p.x)*p.dx+(z-p.z)*p.dz)/(p.dx*p.dx+p.dz*p.dz||1))), d=(p.x+p.dx*t-x)**2+(p.z+p.dz*t-z)**2;
        if (d<best) { best=d; near.y=p.y+p.dy*t; near.w=p.w; near.urban=p.urban; } }
    }
    near.d=Math.sqrt(best); return near;
  }
  function ustunde(x,z,no) {                    // nokta başka bir yolun asfaltında mı
    const ci=Math.floor(x/CELL), cj=Math.floor(z/CELL);
    for (let i=ci-1;i<=ci+1;i++) for (let j=cj-1;j<=cj+1;j++) { const a=hashMap.get(key(i,j)); if (!a) continue;
      for (const p of a) { if (p.no===no) continue;
        const t=Math.max(0,Math.min(1,((x-p.x)*p.dx+(z-p.z)*p.dz)/(p.dx*p.dx+p.dz*p.dz||1)));
        if ((p.x+p.dx*t-x)**2+(p.z+p.dz*t-z)**2 < (p.w/2-.15)**2) return true; } }
    return false;
  }
  function doku(taban, ciz) {
    const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d');
    x.fillStyle=taban; x.fillRect(0,0,256,256);
    for (let i=0;i<2600;i++) { x.fillStyle=i%2?'rgba(255,255,255,.06)':'rgba(0,0,0,.08)'; x.fillRect((i*97.3)%256,(i*57.7+i*i*.013)%256,2,2); }
    if (ciz) ciz(x);
    const t=new THREE.CanvasTexture(c); t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
  }
  const mk=(map,bias=0)=>new THREE.MeshLambertMaterial({ map, side:THREE.DoubleSide, vertexColors:true, polygonOffset:bias!==0, polygonOffsetFactor:bias, polygonOffsetUnits:bias });
  const cizgi=x=>{ x.fillStyle='#d9d9d2'; x.fillRect(8,0,4,256); x.fillRect(244,0,4,256); };
  const M = {
    ana: mk(doku('#55565a', x=>{ cizgi(x); x.fillRect(121,0,4,256); x.fillRect(131,0,4,256); }), -2),
    ara: mk(doku('#5b5c60', x=>{ x.fillStyle='#cfcfc8'; x.fillRect(126,0,4,120); }), -1),
    toprak: mk(doku('#8a7454')), banket: mk(doku('#77764f')),
    eski: mk(doku('#55544f', cizgi)), eskiBanket: mk(doku('#77684c')),
    kaldirim: mk(doku('#a9a59c', x=>{ x.fillStyle='rgba(0,0,0,.22)'; for (let i=0;i<256;i+=32) { x.fillRect(0,i,256,2); x.fillRect(i,0,2,256); } })),
    bordur: mk(doku('#d2d0ca')), kavsak: mk(doku('#5b5c60'), -4), ada: mk(doku('#5f7d45'))
  };
  Object.values(M).forEach(m=>m.map.wrapS=THREE.RepeatWrapping);
  // 3+ kollu her kavşağa yuvarlak köşeli tek parça asfalt
  function kavsaklar(id, tekil, yeni, buf) {
    const izgara=new Map();                     // yol noktaları 4 m'lik hücrelerde: her kavşak yalnız çevresine bakar
    for (const yol of yeni) yol.pts.forEach((q,i)=>{ const k=key(Math.floor(q.x/4),Math.floor(q.z/4)); if (!izgara.has(k)) izgara.set(k,[]); izgara.get(k).push([yol,i]); });
    const say=new Map();
    for (const r of tekil) r.points.forEach((p,i)=>{ const k=nokta(p), o=say.get(k)||{p,n:0}; o.n+=(i===0||i===r.points.length-1)?1:2; say.set(k,o); });
    for (const { p:[x,y,z], n } of say.values()) {
      if (n<3 || gobekler.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+6)) continue;
      const kol=[]; let sira=0;
      const yakin=new Map();
      for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) for (const [yol,i] of izgara.get(key(Math.floor(x/4)+a,Math.floor(z/4)+b))||[]) {
        const d=Math.hypot(yol.pts[i].x-x,yol.pts[i].z-z), e=yakin.get(yol);
        if (d<1.5 && (!e || d<e.d)) yakin.set(yol,{i,d}); }
      for (const [yol,{i}] of yakin) {
        sira=Math.max(sira,SIRA[yol.tip]??2);
        for (const yon of [-1,1]) {
          let j=i; while (yol.pts[j+yon] && Math.hypot(yol.pts[j].x-x,yol.pts[j].z-z)<yol.w/2+4) j+=yon;
          const q=yol.pts[j], l=Math.hypot(q.x-x,q.z-z); if (l<3) continue;
          kol.push({ q, h:yol.w/2, dx:(q.x-x)/l, dz:(q.z-z)/l, l });
        }
      }
      if (kol.length<3 || !sira) continue;
      kol.sort((a,b)=>Math.atan2(a.dz,a.dx)-Math.atan2(b.dz,b.dx));
      const kenar=[];
      kol.forEach((a,i)=>{
        const b=kol[(i+1)%kol.length];
        const R=[a.q.x+a.dz*a.h, a.q.y, a.q.z-a.dx*a.h], L=[a.q.x-a.dz*a.h, a.q.y, a.q.z+a.dx*a.h], S=[b.q.x+b.dz*b.h, b.q.y, b.q.z-b.dx*b.h];
        kenar.push(R,L);
        const cr=a.dx*b.dz-a.dz*b.dx; if (Math.abs(cr)<.2) return;
        const t=((L[0]-S[0])*b.dz-(L[2]-S[2])*b.dx)/cr; if (t<0 || t>a.l+4) return;
        const C=[L[0]-a.dx*t, y, L[2]-a.dz*t];
        for (let s=1;s<6;s++) { const u=s/6; kenar.push([0,1,2].map(k=>(1-u)*(1-u)*L[k]+2*u*(1-u)*C[k]+u*u*S[k])); }
      });
      const { v, uv, c, idx }=buf.get(M.kavsak), ilk=v.length/3;
      for (const [a,b,d] of [[x,y,z],...kenar]) { v.push(a,b+.09,d); uv.push(a/8,d/8); c.push(1,1,1); }
      for (let i=0;i<kenar.length;i++) idx.push(ilk, ilk+1+(i+1)%kenar.length, ilk+1+i);   // yüz yukarı
      daireEkle(id,x,z,Math.max(...kol.map(a=>a.h))+3);
    }
  }
  // göbek: halka asfalt, bordür ve ortada yeşil ada
  function gobekCiz(id, buf) {
    for (const [cx,cz,r] of gobekler) {
      if (Math.floor(cx/2048)+'_'+Math.floor(cz/2048)!==id) continue;
      const ic=Math.max(2.5,r-4), dis=r+4.2, N=48, y=(nearest(cx+r,cz,30).y+nearest(cx-r,cz,30).y)/2;
      const halka=(mat,r0,y0,r1,y1)=>{ const { v, uv, c, idx }=buf.get(mat), ilk=v.length/3;
        for (let i=0;i<=N;i++) { const a=i/N*Math.PI*2, co=Math.cos(a), si=Math.sin(a);
          v.push(cx+co*r0,y+y0,cz+si*r0, cx+co*r1,y+y1,cz+si*r1); uv.push(0,i*r1/60, 1,i*r1/60); c.push(1,1,1,1,1,1);
          if (i) { const k=ilk+2*i; r0===r1 ? idx.push(k-2,k-1,k, k,k-1,k+1) : idx.push(k-2,k,k-1, k,k+1,k-1); } } };
      halka(M.kavsak,ic,.12,dis,.12);
      halka(M.bordur,ic,.12,ic,.35); halka(M.bordur,ic-.4,.35,ic,.35);
      halka(M.ada,0,.6,ic-.4,.35);
    }
  }
  function add(id, list, evler = [], hazirYuzey = false) {
    const own = { paths: [], cells: new Set(), meshes: [] };
    const sayi=new Map();                       // bina yoğunluğu: şehir içi tespiti
    for (const b of evler) { const k=key(Math.floor(b.x/CELL),Math.floor(b.z/CELL)); sayi.set(k,(sayi.get(k)||0)+1); }
    const yogun=p=>{ const i=Math.floor(p.x/CELL), j=Math.floor(p.z/CELL); let n=0;
      for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) n+=sayi.get(key(i+a,j+b))||0; const u=Math.hypot(p.x,p.z); return u<MERKEZ || (u<CEVRE && n>=10); };
    const tekil=birlestir(list), duz=yumusat(tekil), yeni=[];
    tekil.forEach((r,ri)=>{
      const c = new THREE.CatmullRomCurve3(duz[ri].map(p => new THREE.Vector3(...p)), false, 'centripetal');
      const hepsi = c.getSpacedPoints(Math.max(1, Math.ceil(c.getLength()/2)));
      const tip=(r.type||'tertiary').replace('_link','');
      // yolu şehir içi / dışı parçalara ayır (80 m'den kısa parça öncekine katılır)
      const ic=hepsi.map(p=>tip!=='track' && yogun(p)), bolum=[0];
      for (let i=1;i<hepsi.length;i++) if (ic[i]!==ic[bolum[bolum.length-1]] && i-bolum[bolum.length-1]>=40 && hepsi.length-i>=20) bolum.push(i);
      bolum.forEach((ilk,n)=>{
        const pts=hepsi.slice(ilk, n+1<bolum.length ? bolum[n+1]+1 : hepsi.length), urban=ic[ilk];
        const w = urban ? Math.max(r.width, SEHIR[tip]||8.5) : r.width;
        const no=++sayac, path={ pts, w }; paths.push(path); own.paths.push(path);
        yeni.push({ pts, w, tip, urban, no });
        for (let s=0;s<pts.length;s++) { const p=pts[s], o=pts[s+1]||p;
          const k = key(Math.floor(p.x/CELL), Math.floor(p.z/CELL));
          if (!hashMap.has(k)) hashMap.set(k, []);
          hashMap.get(k).push({ id, no, urban, x:p.x, y:p.y, z:p.z, w, dx:o.x-p.x, dy:o.y-p.y, dz:o.z-p.z }); own.cells.add(k);
        }
      });
    });
    const buf=new Map(Object.values(M).map(m=>[m,{v:[],uv:[],c:[],idx:[]}]));
    if (hazirYuzey) { for (let i=yeni.length-1;i>=0;i--) if (yeni[i].urban) yeni.splice(i,1); }   // şehir yüzeyi dosyadan, köy yolu aşağıda çizilir
    else kavsaklar(id, tekil, yeni, buf); gobekCiz(id, buf);
    for (const { pts, w, tip, urban, no } of yeni) {
      const yuk=.04+(SIRA[tip]??2)*.007+(no%4)*.0015, h=w/2;
      // [iç uzaklık, iç yükseklik, dış uzaklık, dış yükseklik, malzeme, asfalt mı, dış gölge]
      const serit=[[-h,yuk,h,yuk, tip==='track'?M.eskiBanket : !urban?M.eski : ANA.test(tip)?M.ana:M.ara, true, 1]];
      for (const s of [-1,1]) {
        if (urban && tip!=='service') serit.push([s*h,yuk, s*h,.18, M.bordur,false,1], [s*h,.18, s*(h+.25),.18, M.bordur,false,1],
          [s*(h+.25),.18, s*(h+2.4),.18, M.kaldirim,false,1], [s*(h+2.4),.18, s*(h+2.5),-.35, M.bordur,false,.7]);
        else serit.push([s*h,.02, s*(h+1.6),-.32, urban?M.banket:M.eskiBanket,false,urban?.75:.9]);
      }
      // her noktada kaldırım/banket açık mı; durum değişen ve kıvrılan noktalar korunur
      const acikMi=serit.map(([o0,,o1,,,asfalt])=>asfalt ? null : pts.map((p,i)=>{
        const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)], l=Math.hypot(b.x-a.x,b.z-a.z)||1, nx=-(b.z-a.z)/l, nz=(b.x-a.x)/l;
        return !(dairede(p.x+nx*o0,p.z+nz*o0) || ustunde(p.x+nx*o0,p.z+nz*o0,no) || ustunde(p.x+nx*o1,p.z+nz*o1,no)); }));
      const al=[0]; let son=0;
      for (let i=1;i<pts.length;i++) {
        let tut = i===pts.length-1 || i-son>=12 || acikMi.some(f=>f && (f[i]!==f[i-1] || f[i]!==f[i+1]));
        if (!tut) {                      // i+1'e düz gidilirse aradaki noktalar çizgiden 6 cm'den fazla sapar mı
          const a=pts[son], b=pts[i+1], dx=b.x-a.x, dz=b.z-a.z, l2=dx*dx+dz*dz||1;
          for (let j=son+1;j<=i && !tut;j++) { const p=pts[j], t=((p.x-a.x)*dx+(p.z-a.z)*dz)/l2;
            if (Math.abs((p.x-a.x)*dz-(p.z-a.z)*dx)/Math.sqrt(l2)>.06 || Math.abs(p.y-a.y-(b.y-a.y)*t)>.03) tut=true; }
        }
        if (tut) { al.push(i); son=i; }
      }
      let no_=-1;
      for (let [o0,y0,o1,y1,mat,asfalt,k1] of serit) {
        const f=acikMi[++no_];
        let g0=1, g1=k1;
        if (o0>o1) { [o0,y0,o1,y1,g0,g1]=[o1,y1,o0,y0,g1,g0]; }   // üçgenler hep yukarı baksın (yoksa kararır)
        const { v, uv, c:renk, idx } = buf.get(mat); let len=0, onceki=false;
        let onceki_i=0;
        for (const i of al) {
          const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)], p=pts[i];
          const l=Math.hypot(b.x-a.x,b.z-a.z)||1, nx=-(b.z-a.z)/l, nz=(b.x-a.x)/l;
          len+=p.distanceTo(pts[onceki_i]); onceki_i=i;
          const x0=p.x+nx*o0, z0=p.z+nz*o0, x1=p.x+nx*o1, z1=p.z+nz*o1;
          // kaldırım ve banket diğer yolun üstünden geçmez
          const acik = !f || f[i];
          const k=v.length/3;
          v.push(x0,p.y+y0,z0, x1,p.y+y1,z1); uv.push(0,len/8, 1,len/8); renk.push(g0,g0,g0, g1,g1,g1);
          if (i && acik && onceki) idx.push(k-2,k-1,k, k,k-1,k+1);
          onceki=acik;
        }
      }
    }
    for (const [mat,{v,uv,c:renk,idx}] of buf) {
      if (!idx.length) continue;
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(v.map((_,i)=>i%3===1?1:0),3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(renk,3)); geo.setIndex(idx);
      const m=new THREE.Mesh(geo,mat); m.receiveShadow=true; group.add(m); own.meshes.push(m);
    }
    tiles.set(id, own); surum++;
  }
  function remove(id) {
    const own = tiles.get(id); if (!own) return;
    for (const k of own.cells) { const a = hashMap.get(k).filter(p => p.id !== id); a.length ? hashMap.set(k, a) : hashMap.delete(k); }
    for (const p of own.paths) paths.splice(paths.indexOf(p), 1);
    for (const m of own.meshes) { group.remove(m); m.geometry.dispose(); }
    tiles.delete(id); for (const [k,l] of kapali) { const a=l.filter(c=>c.id!==id); a.length ? kapali.set(k,a) : kapali.delete(k); } surum++;
  }
  function dispose() { [...tiles.keys()].forEach(remove); Object.values(M).forEach(m=>{m.map.dispose(); m.dispose();}); }
  return { nearest, add, remove, dispose, paths, group, get surum() { return surum; }, eski:M.eski, eskiBanket:M.eskiBanket };
}