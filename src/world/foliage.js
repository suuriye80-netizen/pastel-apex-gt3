import { hash, SUN } from './types.js';
function tex(THREE, tur) {                       // 0 yaprak, 1 ot, 2 beyaz çiçekli ot
  const n=tur?128:64, c=document.createElement('canvas'); c.width=c.height=n; const x=c.getContext('2d'); x.fillStyle='#fff';
  if (tur) { for (let i=0;i<150;i++) { const b=6+hash(i,1)*116, h=45+hash(i,2)*80, lean=(hash(i,3)-.5)*46, k=(175+hash(i,4)*80)|0;
      x.fillStyle=`rgb(${k},${k},${k})`; x.beginPath(); x.moveTo(b-3,n); x.quadraticCurveTo(b,n-h*.6,b+lean,n-h); x.quadraticCurveTo(b+3,n-h*.5,b+3,n); x.fill(); }
    if (tur===2) { x.fillStyle='#fff'; for (let i=0;i<46;i++) { x.beginPath(); x.arc(14+hash(i,6)*100, 14+hash(i,7)*55, 3+hash(i,8)*2.5, 0, 6.283); x.fill(); } } }
  else for (let i=0;i<64;i+=3) for (let j=0;j<64;j+=3) { if (hash(i,j)>.15 || (i<9&&j>52)) x.fillRect(i,j,3,3); }
  return new THREE.CanvasTexture(c);
}
function merge(THREE, parts) {
  const pos=[], nor=[], uv=[], col=[], c=new THREE.Color();
  for (const [src,hex,solid] of parts) {
    const g=src.toNonIndexed(), n=g.attributes.position.count; c.set(hex);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i=0;i<n;i++) { uv.push(solid?.01:g.attributes.uv.getX(i), solid?.01:g.attributes.uv.getY(i)); col.push(c.r,c.g,c.b); }
    g.dispose(); src.dispose();
  }
  const out=new THREE.BufferGeometry();
  [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]].forEach(([k,a,s])=>out.setAttribute(k,new THREE.Float32BufferAttribute(a,s)));
  return out;
}
export function createFoliage(THREE, rings, roads, mobile, houses=[]) {
  const trunk=()=>[new THREE.CylinderGeometry(.18,.28,2,5,1,true).translate(0,1,0), 0x5a4a38, true];
  const cone=(r,h,y,c)=>[new THREE.ConeGeometry(r,h,8,1,true).translate(0,y,0), c];
  const geos=[
    merge(THREE,[trunk(), ...[0,1,2,3,4,5].map(i=>cone(2.2-i*.3,2,2.4+i*.85,0x46593a))]),
    merge(THREE,[trunk(), cone(3.4,2.6,4,0x56663a), cone(2.6,2,5.2,0x647244)]),
    merge(THREE,[trunk(), cone(1,8,5,0x3a4c34), cone(.8,5,7,0x435738)])
  ];
  const treeTex=tex(THREE,0), grassTex=tex(THREE,1), cicekTex=tex(THREE,2);
  const lambert=map=>new THREE.MeshLambertMaterial({ map, vertexColors:true, alphaTest:.5, transparent:false, depthWrite:true, side:THREE.DoubleSide });
  const treeMat=lambert(treeTex);
  // çim: kameraya dönük tek renk kart
  const R=mobile?30:68;
  const tuft=new THREE.PlaneGeometry(1.5,.75).translate(0,.34,0);
  const n=tuft.attributes.normal.array; for (let i=0;i<n.length;i+=3) { n[i]=0; n[i+1]=1; n[i+2]=0; }
  const card=new THREE.MeshLambertMaterial({ map:grassTex, color:0x83a83a, alphaTest:.35 });
  card.onBeforeCompile=sh=>{ sh.vertexShader=sh.vertexShader
    .replace('#include <project_vertex>', `vec3 ip=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
      vec3 cam=-(viewMatrix[3].xyz*mat3(viewMatrix)); vec2 f=normalize(cam.xz-ip.xz); float fade=1.-smoothstep(${(R*.7).toFixed(1)},${R.toFixed(1)},distance(cam.xz,ip.xz));
      vec3 wp=ip+vec3(f.y,0.,-f.x)*transformed.x*length(instanceMatrix[0].xyz)*fade+vec3(0.,transformed.y*length(instanceMatrix[1].xyz)*fade,0.);
      vec4 mvPosition=viewMatrix*vec4(wp,1.); gl_Position=projectionMatrix*mvPosition;`)
    .replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(wp,1.);'); };
  const cicek=card.clone(); cicek.map=cicekTex; cicek.color.set(0xdfe8c8); cicek.onBeforeCompile=card.onBeforeCompile;
  const group=new THREE.Group(), dummy=new THREE.Object3D(), color=new THREE.Color();
  const tones=[0xffffff,0xd9d8a8,0xb4ccc0].map(c=>new THREE.Color(c));
  const inst=(g,m,cap)=>{ const im=new THREE.InstancedMesh(g,m,cap); im.frustumCulled=false; im.setColorAt(0,color.set(0xffffff)); im.count=0; group.add(im);
    return { im, n:0, m:new Float32Array(cap*16), c:new Float32Array(cap*3) }; };
  const trees=[...geos,...geos].map((g,i)=>inst(i<3?g:g.clone(),treeMat,i<3?(mobile?200:500):(mobile?900:2400))), grass=inst(tuft,card,mobile?6000:24000), flowers=inst(tuft.clone(),cicek,mobile?300:1500);
  const depth=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking, map:treeTex, alphaTest:.5 }); // yaprak desenli gölge
  trees.forEach((t,i)=>{ t.im.castShadow=i<3; // yalnız yakın ağaçlar gölge atar
    t.im.customDepthMaterial=depth; t.im.userData.keep=true; });
  grass.im.receiveShadow=true; grass.im.userData.keep=flowers.im.userData.keep=true; flowers.im.receiveShadow=true; flowers.plain=true;
  const busy=new Set();
  const evler=list=>{ for (const b of list) for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) busy.add(Math.floor(b.x/8+i*.8)+','+Math.floor(b.z/8+j*.8)); };
  evler(houses);
  function put(s, x, y, z, seed, sx, sy) {
    if (s.n>=s.im.instanceMatrix.count) return;
    dummy.position.set(x,y,z); dummy.rotation.y=hash(seed,5)*6.283; dummy.scale.set(sx,sy,sx); dummy.updateMatrix();
    dummy.matrix.toArray(s.m, s.n*16);
    if (s.plain) color.setScalar(1); else if (s===grass) color.setScalar(isikli); else color.copy(tones[(hash(seed,8)*3)|0]).multiplyScalar(.85+hash(seed,3)*.3);
    color.toArray(s.c, s.n*3); s.n++;
  }
  let ox=0, oz=0, isikli=1;                        // o anki yerleştirmenin merkezi
  function tree(x,z,s) {
    const q=roads.nearest(x,z), edge=q.d-q.w/2;
    if (edge<(q.urban?4.5:3) || busy.has(Math.floor(x/8)+','+Math.floor(z/8))) return;
    const clump=hash(Math.floor(x/60),Math.floor(z/60));
    const o=rings.ortu ? rings.ortu(x,z) : null;
    let boyut=1;
    if (o===null) { if (edge<26 ? (clump<.15 || s<.12) : (clump<.55 || s<.65)) return; }   // veri yoksa eski düzen
    else if (o===10) { if (s<(edge<26?.25:.65)) return; }          // orman (sınır: ağaç sayısı kapasiteyi aşmasın)
    else if (o===20) { if (s<.75) return; boyut=.35; }              // çalılık
    else if (o===80 || s<.985) return;                              // tarla, çayır, yerleşim: tek tük
    const k=hash(s,9), size=(.8+k*k*1.1)*boyut, y=rings.heightAt(x,z)-.1;
    const tur=s<.8?0:s<.92?1:2, uzak2=(x-ox)**2+(z-oz)**2, koy=n=>put(trees[n], x, y, z, s, size*(.8+hash(s,11)*.45), size*(.9+hash(s,13)*.6));
    if (trees.gecis) { if (uzak2<80*80) koy(tur); if (uzak2>20*20) koy(tur+3); }
    else koy(tur+(uzak2<(mobile?130*130:55*55)?0:3));
  }
  function herb(x,z,s) {
    const q=roads.nearest(x,z), edge=q.d-q.w/2;
    if (edge<(q.urban?2.9:.5)) return;
    const o=rings.ortu ? rings.ortu(x,z) : null;
    if (o===80 || (o===50 && s<.8)) return;
    const y=edge<1.6 ? q.y+.03-.35*edge/1.6 : rings.heightAt(x,z);
    const b=(o===50||q.urban?.45:o===40?.75:1)*(edge<1.6?.6:1);
    isikli=o===10?.55:1;                       // orman altı loş
    put(grass, x, y-.05, z, s, .8+s*.6, (.6+s*.8)*b);
    if (edge<12) put(grass, x+.55, y-.05, z+.45, s+.37, .9, (.7+hash(s,21)*.9)*b);
    if (edge<5) put(grass, x-.5, y-.05, z-.4, s+.71, 1, .9*b);
    if (edge>1 && edge<14 && b>.5 && hash(Math.floor(x/7),Math.floor(z/7))>.72 && s>.55) put(flowers, x+.2, y-.02, z-.3, s+.13, .8, .9+s*.4);
  }
  const job=(cell,radius,snap,fn,list)=>({ cell, snap, fn, list, r:Math.ceil(radius/cell), a:0, b:0, ci:0, cj:0, key:NaN, busy:false });
  const jobs=[job(8,mobile?150:220,16,tree,[...trees]), job(mobile?1.3:1.05,R,6,herb,[grass,flowers])];
  function run(j, end) {
    let k=0; ox=j.ci*j.cell; oz=j.cj*j.cell;
    while (j.a<=j.r) {
      while (j.b<=j.r) {
        const a=j.a, b=j.b++;
        if (a*a+b*b<=j.r*j.r) { const i=j.ci+a, l=j.cj+b; j.fn((i+hash(l,i))*j.cell, (l+hash(i+7,l))*j.cell, hash(i,l)); }
        if (!(++k&31) && performance.now()>end) return;
      }
      j.a++; j.b=-j.r;
    }
    for (const s of j.list) { s.im.instanceMatrix.array.set(s.m); s.im.instanceColor.array.set(s.c); s.im.count=s.n;
      s.im.instanceMatrix.needsUpdate=s.im.instanceColor.needsUpdate=true; }
    j.busy=false;
  }
  let first=true, gecisli=false;
  function update(x,z) {
    const end=first?Infinity:performance.now()+2;
    if (trees.gecis && !gecisli) { gecisli=true; jobs[0].key=NaN; }   // model gelince yeniden yerleştir
    for (const j of jobs) {
      if (!j.busy) {
        const key=Math.round(x/j.snap)*1e5+Math.round(z/j.snap);
        if (key===j.key) continue;
        j.key=key; j.busy=true; j.ci=Math.floor(x/j.cell); j.cj=Math.floor(z/j.cell); j.a=j.b=-j.r;
        for (const s of j.list) s.n=0;
      }
      run(j,end);
    }
    first=false;
  }
  hazirAgac(THREE, trees, depth, mobile);
  // karo eklenip silinince ağaç ve çimleri yeniden yerleştir
  const yenile=list=>{ busy.clear(); evler(list); for (const j of jobs) j.key=NaN; };
  return { group, update, yenile, dispose(){ [...trees,grass,flowers].forEach(s=>{s.im.geometry.dispose(); s.im.dispose();}); treeMat.dispose(); card.dispose(); cicek.dispose(); cicekTex.dispose(); depth.dispose(); treeTex.dispose(); grassTex.dispose(); } };
}

// data/kozan/cam.bin (uzantısı değiştirilmiş GLB) varsa koni ağaçların yerine onu koyar; yoksa koniler kalır.
async function hazirAgac(THREE, trees, depth, mobile) {
  const url='/data/kozan/cam.bin', boy=15, gen=1.15; // ağaç boyu (m) ve genişlik çarpanı
  try {
    const r=await fetch(url); if (!r.ok) return;
    const veri=await r.arrayBuffer();
    if (!THREE.GLTFLoader) await new Promise((ok,no)=>{ const s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js'; s.onload=ok; s.onerror=no; document.head.appendChild(s); });
    const gltf=await new Promise((ok,no)=>new THREE.GLTFLoader().parse(veri,'/data/kozan/',ok,no));
    const geo=new THREE.BufferGeometry(), mats=[], pos=[], nor=[], uv=[];
    gltf.scene.updateMatrixWorld(true);
    let duzlem=null;                               // yalnız ilk dik levha tutulur
    const a=new THREE.Vector3(), b0=new THREE.Vector3(), c=new THREE.Vector3(), yon=new THREE.Vector3();
    // kameraya dönme: çimdekiyle aynı yöntem
    const don=m=>{ const eski=m.onBeforeCompile; m.onBeforeCompile=sh=>{ eski.call(m,sh);
      sh.vertexShader=sh.vertexShader
        .replace('#include <project_vertex>',`vec3 ip=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          vec3 cp=-(viewMatrix[3].xyz*mat3(viewMatrix)); vec2 d=normalize(cp.xz-ip.xz+1e-4);
          vec3 wp=ip+vec3(d.y,0.,-d.x)*transformed.x*length(instanceMatrix[0].xyz)+vec3(0.,transformed.y*length(instanceMatrix[1].xyz),0.);
          vec4 mvPosition=viewMatrix*vec4(wp,1.); gl_Position=projectionMatrix*mvPosition;`)
        .replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(wp,1.);'); }; };
    gltf.scene.traverse(o=>{ if(!o.isMesh) return;
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
      const n=g.attributes.position.count, src=[].concat(o.material)[0];
      if (src.map) src.map.encoding=THREE.LinearEncoding;
      const bas=pos.length/3;
      mats.push(new THREE.MeshLambertMaterial({ map:src.map, color:src.color, alphaTest:.5, side:THREE.DoubleSide, emissive:0x333333, emissiveMap:src.map }));
      // arka yüz de ön yüzün ışığını kullanır (yoksa simsiyah görünür)
      mats[mats.length-1].onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader.replace(/\( gl_FrontFacing \)/g,'( true )'); };
      for (let i=0;i<n;i++) { const p=g.attributes.position, t=g.attributes.uv;
        if (i%3===0) { a.fromBufferAttribute(p,i); b0.fromBufferAttribute(p,i+1).sub(a); c.fromBufferAttribute(p,i+2).sub(a); yon.crossVectors(b0,c).normalize();
          if (!duzlem && Math.abs(yon.y)<.3) duzlem=yon.clone();
          if (!duzlem || Math.abs(yon.dot(duzlem))<.95) { i+=2; continue; } }
        pos.push(p.getX(i),p.getY(i),p.getZ(i)); nor.push(0,1,0); uv.push(t?t.getX(i):0, t?t.getY(i):0); }
      if (pos.length/3>bas) geo.addGroup(bas,pos.length/3-bas,mats.length-1); else mats.pop();
    });
    [['position',pos,3],['normal',nor,3],['uv',uv,2]].forEach(([k,a,s])=>geo.setAttribute(k,new THREE.Float32BufferAttribute(a,s)));
    if (!duzlem) return;
    geo.rotateY(-Math.atan2(duzlem.x,duzlem.z));
    geo.computeBoundingBox(); const b=geo.boundingBox, k=boy/(b.max.y-b.min.y);
    geo.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2); geo.scale(k*gen,k,k);
    const tris=pos.length/9, golge=mats.length===1&&mats[0].map ? new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking, map:mats[0].map, alphaTest:.5 }) : undefined;
    mats.forEach(don); if (golge) { golge.onBeforeCompile=()=>{}; don(golge); }
    const uc=mobile?null:cam3D(THREE,boy);
    trees.forEach((t,i)=>{ if (uc && i<3) { t.im.geometry=uc.geo; t.im.material=uc.mats; t.im.customDepthMaterial=uc.golge; return; }
      if (i>=3 && tris>400) return;   // ağır modelde uzak ağaçlar koni kalır
      t.im.geometry=geo; t.im.material=mats; t.im.customDepthMaterial=golge; });
    console.log('cam.glb yüklendi, üçgen:',tris);
    if (uc && tris<=400) { uc.mats.forEach(m=>gec(m,false)); mats.forEach(m=>gec(m,true)); trees.gecis=true; }
  } catch (e) { console.warn('cam.glb yüklenemedi', e); }
}

// Yakın ağaçlar için 3D çam: gövde + kat kat sarkan dallar (yaklaşık 220 üçgen).
function cam3D(THREE, boy) {
  let s=11; const R=()=>(s=(s*16807)%2147483647)/2147483647;
  const c=document.createElement('canvas'); c.width=128; c.height=64; const x=c.getContext('2d');
  x.fillStyle='#4a3b2a'; x.fillRect(0,29,110,6);
  for (let i=0;i<420;i++) { const u=R()*124, yay=(1-u/128)*30+3, yon=i%2?1:-1;
    x.strokeStyle=['#35502a','#47652f','#587636','#2c4324'][i%4]; x.lineWidth=2.5;
    x.beginPath(); x.moveTo(u,32); x.lineTo(u+8+R()*8, 32+yon*yay*(.5+R()*.5)); x.stroke(); }
  const map=new THREE.CanvasTexture(c);
  const pos=[], nor=[], uv=[], col=[];
  const ekle=(p,n,t,k)=>{ pos.push(...p); nor.push(...n); uv.push(...t); col.push(k,k,k); };
  const govde=new THREE.CylinderGeometry(.05,.3,boy*.93,6,1,true).translate(0,boy*.465,0).toNonIndexed();
  const gp=govde.attributes.position, gn=govde.attributes.normal;
  for (let i=0;i<gp.count;i++) ekle([gp.getX(i),gp.getY(i),gp.getZ(i)], [gn.getX(i),gn.getY(i),gn.getZ(i)], [.05,.5], 1);
  const ilk=gp.count; govde.dispose();
  const KAT=14, DAL=7;
  for (let k=0;k<KAT;k++) { const f=k/(KAT-1), y=boy*(.18+.78*f), r=boy*.24*(1-f)+.7;
    for (let d=0;d<DAL;d++) { const a=(d+R()*.6)/DAL*6.283+k*1.9, ca=Math.cos(a), sa=Math.sin(a), L=r*(.8+R()*.35), w=L*.34, dus=L*(.22+R()*.18);
      const n=[ca*.65,.76,sa*.65];
      const i0=[-sa*w*.35, y+.35, ca*w*.35], i1=[sa*w*.35, y+.35, -ca*w*.35];
      const o0=[ca*L-sa*w, y-dus, sa*L+ca*w], o1=[ca*L+sa*w, y-dus, sa*L-ca*w];
      // uv: u gövdeden uca, v dalın eni
      ekle(i0,n,[0,.2],.6); ekle(o0,n,[1,0],1.15); ekle(o1,n,[1,1],1.15);
      ekle(i0,n,[0,.2],.6); ekle(o1,n,[1,1],1.15); ekle(i1,n,[0,.8],.6); } }
  const geo=new THREE.BufferGeometry();
  [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]].forEach(([ad,v,n])=>geo.setAttribute(ad,new THREE.Float32BufferAttribute(v,n)));
  geo.addGroup(0,ilk,0); geo.addGroup(ilk,pos.length/3-ilk,1);
  const dal=new THREE.MeshLambertMaterial({ map, vertexColors:true, alphaTest:.4, side:THREE.DoubleSide, emissive:0x1c2418, emissiveMap:map });
  dal.onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader.replace(/\( gl_FrontFacing \)/g,'( true )'); };
  return { geo, mats:[new THREE.MeshLambertMaterial({ color:0x5a4634 }), dal],
    golge:new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking, map, alphaTest:.4 }) };
}

// 40–55 m arasında 3D ağaç noktalar halinde silinirken levha aynı noktalarda belirir.
function gec(m, uzak) {
  const eski=m.onBeforeCompile, anahtar='gec'+uzak+eski.toString();
  m.customProgramCacheKey=()=>anahtar;
  m.onBeforeCompile=sh=>{ eski.call(m,sh);
    sh.vertexShader='varying float vGec;\n'+sh.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
      vec3 gm=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 gk=-(viewMatrix[3].xyz*mat3(viewMatrix)); vGec=smoothstep(40.,55.,distance(gk.xz,gm.xz));
      if (${uzak?'vGec<=0.':'vGec>=1.'}) gl_Position=vec4(2.,2.,2.,1.);`);
    sh.fragmentShader='varying float vGec;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if (fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))) ${uzak?'>=':'<'} vGec) discard;`);
  };
}