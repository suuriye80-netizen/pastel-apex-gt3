import { RINGS, SNAP, hash } from './types.js';
export function createRings(THREE, raw, roads, hazir, ortu) {
  function heightAt(x, z, r=0) {                 // yol çevresini düzleştir (testere dişi yok)
    let h = raw(x,z); const res = RINGS[r].res;
    const q = roads.nearest(x, z, 23+res*1.45);
    const flat = q.w/2 + 1 + res*1.45;
    if (q.d < flat+14) {
      let t = Math.min(1, Math.max(0,(q.d-flat)/14)); t = t*t*(3-2*t);
      h = (q.y - .15 - res*.02)*(1-t) + h*t;
    }
    return h;
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors:true, side:THREE.DoubleSide });
  const group = new THREE.Group();
  const rings = RINGS.map(({res,half}, r) => {
    const n = 2*half/res, N=n+1, edge=[];
    for (let i=0;i<n;i++) edge.push(i);                     // kuzey
    for (let j=0;j<n;j++) edge.push(j*N+n);                 // doğu
    for (let i=n;i>0;i--) edge.push(n*N+i);                 // güney
    for (let j=n;j>0;j--) edge.push(j*N);                   // batı
    const count = N*N + edge.length, idx = [], inner = r ? RINGS[r-1].half : 0;
    for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
      const cx=-half+(i+.5)*res, cz=-half+(j+.5)*res;
      if (Math.abs(cx)<inner && Math.abs(cz)<inner) continue;
      const a=j*N+i, b=a+N; idx.push(a,b,a+1, a+1,b,b+1);
    }
    edge.forEach((a,e) => { const b=edge[(e+1)%edge.length], s=N*N+e, t=N*N+(e+1)%edge.length; idx.push(a,s,b, b,s,t); });
    const geo = new THREE.BufferGeometry(), mk = () => new THREE.BufferAttribute(new Float32Array(count*3),3);
    geo.setAttribute('position',mk()); geo.setAttribute('normal',mk()); geo.setAttribute('color',mk());
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled=false; group.add(mesh);
    return { row:0, r,res,half,N,edge,geo,mesh, pos:new Float32Array(count*3), nor:new Float32Array(count*3), col:new Float32Array(count*3) };
  });
  // ESA sınıfı -> zemin rengi: orman tabanı koyu, açık alan parlak
  const renk = h=>new THREE.Color(h), cayir=renk(0x789a38), kaya=renk(0x7d755f);
  const SINIF = { 10:renk(0x2c4420), 20:renk(0x5f7a30), 30:cayir, 40:renk(0x9aa048), 50:renk(0x77804c), 60:renk(0x998c6a), 80:renk(0x48708c) };
  function build(g, cx, cz, end) {
    const {r,res,half,N,edge,pos,nor,col} = g;
    for (; g.row<N; g.row++) { if (performance.now()>end) return false; const j=g.row; for (let i=0;i<N;i++) {
      const k=(j*N+i)*3, x=-half+i*res, z=-half+j*res, wx=cx+x, wz=cz+z;
      let h;
      const ex = i===0||i===N-1, ez = j===0||j===N-1;
      if (r<4 && (ex||ez)) {                     // dış kenarı kaba halkaya dik
        const c=RINGS[r+1].res, p=ex?wz:wx, a=Math.floor(p/c)*c, t=(p-a)/c;
        h = ex ? heightAt(wx,a,r+1)*(1-t)+heightAt(wx,a+c,r+1)*t
               : heightAt(a,wz,r+1)*(1-t)+heightAt(a+c,wz,r+1)*t;
      } else h = heightAt(wx,wz,r);
      pos[k]=x; pos[k+1]=h; pos[k+2]=z;
    } }
    for (let j=0;j<N;j++) for (let i=0;i<N;i++) {
      const v=j*N+i, k=v*3;
      const dx=(pos[(i<N-1?v+1:v)*3+1]-pos[(i?v-1:v)*3+1])/(res*((i&&i<N-1)?2:1));
      const dz=(pos[(j<N-1?v+N:v)*3+1]-pos[(j?v-N:v)*3+1])/(res*((j&&j<N-1)?2:1));
      const l=Math.hypot(dx,1,dz); nor[k]=-dx/l; nor[k+1]=1/l; nor[k+2]=-dz/l;
      const wx=cx+pos[k], wz=cz+pos[k+2];
      const s = ortu(wx,wz), c = s!==10 && Math.hypot(dx,dz)>.45 ? kaya : SINIF[s] || cayir;
      const f = .94 + hash(wx,wz)*.1; col[k]=c.r*f; col[k+1]=c.g*f; col[k+2]=c.b*f;
    }
    edge.forEach((a,e) => { const s=(N*N+e)*3, k=a*3;
      for (let q=0;q<3;q++) { pos[s+q]=pos[k+q]; nor[s+q]=nor[k+q]; col[s+q]=col[k+q]; }
      pos[s+1]-=12; });
    g.row=0; return true;
  }
  let cx=NaN, cz=NaN, tx=0, tz=0, step=-1, kirli=false;
  function swap() {
    for (const g of rings) {
      const a=g.geo.attributes;
      a.position.array.set(g.pos); a.normal.array.set(g.nor); a.color.array.set(g.col);
      a.position.needsUpdate = a.normal.needsUpdate = a.color.needsUpdate = true;
      g.mesh.position.set(tx,0,tz);
    }
    cx=tx; cz=tz; step=-1;
  }
  function update(x, z) {                        // frame başına en çok 1 halka
    if (step<0) {
      if (!kirli && Math.abs(x-cx)<45 && Math.abs(z-cz)<45) return;
      tx=Math.round(x/SNAP)*SNAP; tz=Math.round(z/SNAP)*SNAP;
      if (!hazir(tx,tz)) return;              // yükseklik verisi gelmeden kurma
      step=0; kirli=false;
      if (isNaN(cx)) { rings.forEach(g=>build(g,tx,tz,Infinity)); swap(); return; }
    }
    if (!build(rings[step], tx, tz, performance.now()+3)) return;
    if (++step===rings.length) swap();
  }
  return { group, update, heightAt, yenile(){ kirli=true; }, dispose(){ rings.forEach(g=>g.geo.dispose()); mat.dispose(); } };
}
