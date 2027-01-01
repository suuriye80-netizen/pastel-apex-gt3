import { hash } from './types.js';
function facade(THREE, floors) {
  const c=document.createElement('canvas'); c.width=128; c.height=256; const x=c.getContext('2d'), h=256/floors;
  x.fillStyle='#fff'; x.fillRect(0,0,128,256);
  for (let f=0;f<floors;f++) for (let i=0;i<3;i++) {
    x.fillStyle='#d8d2c4'; x.fillRect(14+i*40,f*h+h*.22,24,h*.52);
    x.fillStyle='#3d4a52'; x.fillRect(17+i*40,f*h+h*.25,18,h*.45); }
  x.fillStyle='#6d665c'; x.fillRect(0,256-h*.16,128,h*.16);
  dipGolge(x,128,256);
  const t=new THREE.CanvasTexture(c); t.anisotropy=4; return t;
}
// Yayla merkezleri: 1,5 km içindeki evler tek katlı ahşap / taş görünür
const YAYLA=[[26263,-30101],[26658,-28003],[23250,-33318]];   // Çatalgöl, Göller, Hüzüngür
const KILIS=typeof location!=='undefined' && new URLSearchParams(location.search).get('harita')==='kilis';
const yaylada=b=>!KILIS && YAYLA.some(([x,z])=>Math.hypot(b.x-x,b.z-z)<1500);
// duvar dibine temas gölgesi (dokuya çizilir, ek üçgen yok)
function dipGolge(x,w,h) {
  const g=x.createLinearGradient(0,h*.72,0,h); g.addColorStop(0,'rgba(20,16,10,0)'); g.addColorStop(1,'rgba(20,16,10,.5)');
  x.fillStyle=g; x.fillRect(0,h*.72,w,h*.28);
}
function ahsap(THREE) {
  const c=document.createElement('canvas'); c.width=128; c.height=128; const x=c.getContext('2d');
  x.fillStyle='#fff'; x.fillRect(0,0,128,128);
  x.fillStyle='rgba(60,40,25,.35)'; for (let y=0;y<100;y+=12) x.fillRect(0,y,128,2);   // tahtalar
  x.fillStyle='#8d877c'; x.fillRect(0,100,128,28);                                     // taş temel
  x.fillStyle='#4a3424'; x.fillRect(18,34,30,34); x.fillRect(80,34,30,34);             // pencere
  x.fillStyle='#2c3a40'; x.fillRect(22,38,22,26); x.fillRect(84,38,22,26);
  dipGolge(x,128,128);
  const t=new THREE.CanvasTexture(c); t.anisotropy=4; return t;
}
export function createBuildings(THREE) {
  const box=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
  box.setIndex([...box.index.array].filter((_,i)=>i<18||i>=24));   // alt yüz
  const roof=new THREE.ConeGeometry(.74,1,4,1,true).rotateY(Math.PI/4).translate(0,.5,0);
  const d=new THREE.Object3D(), c=new THREE.Color();
  const walls=[0xe4e0d4,0xc4b294,0xd9ccaa], tiles=[0x80503f,0x6f483a,0x8a5c48];
  const levels=b=>b.levels || 2+Math.floor(hash(b.x,b.z)*3);
  const duvar=[2,3,4].map(f=>new THREE.MeshLambertMaterial({map:facade(THREE,f)})), cati=new THREE.MeshLambertMaterial();
  const yaylaDuvar=new THREE.MeshLambertMaterial({map:ahsap(THREE)});
  const ahsapRenk=[0xa87c52,0x8f6a48,0xc2b7a3], sac=[0x8b3a2f,0x7d8488,0x6f483a];
  const place=(m,i,b,y,h,color)=>{ d.position.set(b.x,y,b.z); d.rotation.y=b.yaw; d.scale.set(b.width,h,b.depth); d.updateMatrix();
    m.setMatrixAt(i,d.matrix); m.setColorAt(i,c.set(color)); };
  // 512 m'lik parçalar: ekran dışındaki ve uzaktaki parça hiç çizilmez
  const PARCA=512;
  function parca(group, list, rings, cx, cz) {
    let y0=Infinity, y1=-Infinity; const taban=list.map(b=>{ const y=rings.heightAt(b.x,b.z); y0=Math.min(y0,y); y1=Math.max(y1,y); return y; });
    const kure=new THREE.Sphere(new THREE.Vector3(cx,(y0+y1)/2,cz), Math.hypot(PARCA*.75,(y1-y0)/2+15));
    const add=(geo,mat,n,cati)=>{ const g=geo.clone(); g.boundingSphere=kure; const m=new THREE.InstancedMesh(g,mat,n);
      m.userData={ keep:true, cati, cx, cz }; group.add(m); return m; };
    const y=new Map(list.map((b,i)=>[b,taban[i]]));
    for (const floors of [2,3,4]) {
      const items=list.filter(b=>!yaylada(b) && Math.max(2,Math.min(4,levels(b)))===floors); if (!items.length) continue;
      const m=add(box,duvar[floors-2],items.length,false);
      items.forEach((b,i)=>place(m,i,b,y.get(b)-.3,levels(b)*3+.3,walls[b.archetypeId%3]));
    }
    const yayla=list.filter(yaylada);
    if (yayla.length) { const m=add(box,yaylaDuvar,yayla.length,false);
      yayla.forEach((b,i)=>place(m,i,b,y.get(b)-.3,3.4,ahsapRenk[b.archetypeId%3])); }
    const m=add(roof,cati,list.length,true);
    list.forEach((b,i)=>{ const yy=yaylada(b), k=(hash(b.z,b.x)*3)|0;
      place(m,i,b,y.get(b)+(yy?3.1:levels(b)*3),yy?2.2:1.5,(yy?sac:tiles)[k]); });
  }
  function build(list, rings) {
    const group=new THREE.Group(), kume=new Map();
    for (const b of list) { const k=Math.floor(b.x/PARCA)+'_'+Math.floor(b.z/PARCA); if (!kume.has(k)) kume.set(k,[]); kume.get(k).push(b); }
    for (const [k,l] of kume) { const [i,j]=k.split('_').map(Number); parca(group,l,rings,(i+.5)*PARCA,(j+.5)*PARCA); }
    return group;
  }
  // uzaklığa göre: duvarlar uzakta da görünür, çatı ve gölge yalnız yakında (tahsis yok)
  function gorunum(group, px, pz, mobile) {
    for (const m of group.children) {
      const u=m.userData, d=Math.hypot(Math.max(0,Math.abs(px-u.cx)-PARCA/2), Math.max(0,Math.abs(pz-u.cz)-PARCA/2));
      m.visible = d < (u.cati ? (mobile?300:650) : (mobile?700:1500));
      m.castShadow = d < 60;
    }
  }
  const free=group=>group.children.forEach(m=>{ m.geometry.dispose(); m.dispose(); });
  return { build, gorunum, free, dispose(){ box.dispose(); roof.dispose(); [...duvar,yaylaDuvar,cati].forEach(m=>{m.map&&m.map.dispose(); m.dispose();}); } };
}