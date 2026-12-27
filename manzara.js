// Sonsuz Yol "doğal görünüm". endless.js'ten sonra, modes.js'ten önce yüklenir. Fiziğe dokunmaz.
(function(){
const KALITE={dusuk:{ad:'Düşük',cim:600,agac:120,cimU:0,yakin:0},orta:{ad:'Orta',cim:1800,agac:300,cimU:1,yakin:1},yuksek:{ad:'Yüksek',cim:4000,agac:650,cimU:2,yakin:2}};
let sec='orta';try{const v=localStorage.getItem('pa_manzara');if(KALITE[v])sec=v}catch(e){}
const EW=window.EndlessWorld,MX=KALITE.yuksek,SIS=0xb9d2ea,D=THREE.DoubleSide,dm=new THREE.Object3D(),c1=new THREE.Color(),c2=new THREE.Color();
let M=null,aktif=false;
const q=()=>KALITE[document.body.classList.contains('patates')?'dusuk':sec];
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
function doku(w,h,ciz){const c=document.createElement('canvas');c.width=w;c.height=h;ciz(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}
function benek(x,w,h,n,renkler,b){for(let i=0;i<n;i++){x.fillStyle=renkler[i%renkler.length];x.fillRect(Math.random()*w,Math.random()*h,b,b)}}
// çapraz iki düzlem (çim ve uzak ağaç)
function capraz(w,h){const p=[],uv=[],n=[],ix=[];
 [[1,0],[0,1]].forEach(([a,b],k)=>{[[-1,0],[1,0],[-1,1],[1,1]].forEach(([s,t])=>{p.push(a*s*w/2,t*h,b*s*w/2);uv.push((s+1)/2,t);n.push(0,1,0)});
  const o=k*4;ix.push(o,o+1,o+2,o+1,o+3,o+2)});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);return g}
function cam(){const parca=[[new THREE.CylinderGeometry(.18,.25,1.4,5),.7,0x5a4432],[new THREE.ConeGeometry(2,3.4,7),2.6,0x2f5d33],
  [new THREE.ConeGeometry(1.55,3,7),4,0x376b39],[new THREE.ConeGeometry(1.05,2.4,7),5.3,0x41793f]],p=[],n=[],col=[];
 parca.forEach(([g0,y,r])=>{const g=g0.toNonIndexed();g.translate(0,y,0);c1.setHex(r);
  p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);
  for(let i=0;i<g.attributes.position.count;i++)col.push(c1.r,c1.g,c1.b);g.dispose();g0.dispose()});
 const g=new THREE.BufferGeometry();[['position',p],['normal',n],['color',col]].forEach(([k,a])=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,3)));return g}
function hazirla(){
 if(M)return;M={};
 const asfalt=doku(512,512,(x,w,h)=>{x.fillStyle='#77756f';x.fillRect(0,0,w,h);benek(x,w,h,26000,['#8d8a82','#605e59','#9b978d','#6b6963'],2);
  x.fillStyle='#ecebe4';[14,490,243,261].forEach(a=>x.fillRect(a,0,8,h))});
 asfalt.wrapT=THREE.RepeatWrapping;asfalt.repeat.y=2;
 const zemin=doku(256,256,(x,w,h)=>{x.fillStyle='#d8d8d8';x.fillRect(0,0,w,h);benek(x,w,h,5000,['#fff','#b0b0b0','#c4c4c4','#ececec'],3)});
 zemin.wrapS=zemin.wrapT=THREE.RepeatWrapping;
 const ot=doku(128,128,x=>{for(let i=0;i<70;i++){const a=8+Math.random()*112;x.fillStyle=['#5f8a2f','#76a23b','#8fb34a'][i%3];
  x.beginPath();x.moveTo(a-3,128);x.lineTo(a+(Math.random()-.5)*34,20+Math.random()*70);x.lineTo(a+3,128);x.fill()}});
 const agacT=doku(128,256,x=>{x.fillStyle='#5a4432';x.fillRect(59,220,10,36);
  [['#2f5d33',40,230,60],['#376b39',20,165,46],['#41793f',4,105,32]].forEach(([r,u,a,g])=>{x.fillStyle=r;x.beginPath();x.moveTo(64,u);x.lineTo(64+g,a);x.lineTo(64-g,a);x.fill()})});
 M.yol=new THREE.MeshLambertMaterial({map:asfalt,side:D});
 M.zemin=new THREE.MeshLambertMaterial({map:zemin,vertexColors:true,side:D});
 M.cim=new THREE.MeshLambertMaterial({map:ot,alphaTest:.45,side:D});
 M.uzak=new THREE.MeshLambertMaterial({map:agacT,alphaTest:.5,side:D});
 M.agac=new THREE.MeshLambertMaterial({vertexColors:true});
 M.metal=new THREE.MeshLambertMaterial({color:0xaeb4b8,side:D});
 M.cimG=capraz(1.3,.75);M.uzakG=capraz(4,6.8);M.agacG=cam();M.direkG=new THREE.BoxGeometry(.12,.75,.16);
 const gok=doku(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h/2);g.addColorStop(0,'#4a88d8');g.addColorStop(1,'#b9d2ea');
  x.fillStyle='#b9d2ea';x.fillRect(0,0,w,h);x.fillStyle=g;x.fillRect(0,0,w,h/2);
  for(let i=0;i<420;i++){const a=rnd(i)*w,b=60+rnd(i+999)*150+Math.sin(rnd(i)*19)*25,r=10+rnd(i+5)*34;
   for(const o of [-w,0,w]){const rg=x.createRadialGradient(a+o,b,0,a+o,b,r);rg.addColorStop(0,'rgba(255,255,255,.16)');rg.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=rg;x.fillRect(a+o-r,b-r,r*2,r*2)}}});
 M.gok=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({map:gok,side:THREE.BackSide,depthWrite:false,fog:false}));
 // uzak tepe silueti: kamerayı izleyen tek halka
 const tg=new THREE.CylinderGeometry(1,1,1,96,1,true),p=tg.attributes.position;
 for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i));p.setY(i,p.getY(i)>0?.055+.03*Math.sin(a*5)+.018*Math.sin(a*11+2):-.1)}
 M.tepe=new THREE.Mesh(tg,new THREE.MeshBasicMaterial({color:0x86a5ab,side:THREE.BackSide,depthWrite:false,fog:false}));
 M.golge=new THREE.Mesh(new THREE.PlaneGeometry(2.8,5.2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,
  map:doku(64,64,x=>{const g=x.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64)})}));
 M.gok.renderOrder=-3;M.tepe.renderOrder=-2;M.gok.frustumCulled=M.tepe.frustumCulled=false;
 scene.add(M.gok,M.tepe,M.golge);M.parcalar=[]}
function inst(geo,mat,n){const g=geo.clone();g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),125);
 const m=new THREE.InstancedMesh(g,mat,n);m.matrixAutoUpdate=false;scene.add(m);return m}
function koy(m,i,x,y,z,sc,don){dm.position.set(x,y,z);dm.rotation.set(0,don,0);dm.scale.setScalar(sc);dm.updateMatrix();m.setMatrixAt(i,dm.matrix)}
function chunk(c,k,A){
 const {roadX,roadY,side,params,Q,LAT,LEN,ROWS,HW}=A,STEP=LEN/ROWS,s0=k*LEN,ox=roadX(s0),K=q();
 // zemin yüksekliği: görünen ağ ile birebir aynı doğrusal ara değer
 const yer=(s,o)=>{let i=0;while(i<LAT.length-2&&o>LAT[i+1])i++;const t=(o-LAT[i])/(LAT[i+1]-LAT[i]);
  const s1=s0+Math.floor((s-s0)/STEP)*STEP,u=(s-s1)/STEP,h=v=>roadY(v)+side(v,LAT[i])*(1-t)+side(v,LAT[i+1])*t;return h(s1)*(1-u)+h(s1+STEP)*u};
 let z=c.mz;
 if(!z){z=c.mz={k:null,cim:inst(M.cimG,M.cim,MX.cim),yakin:inst(M.agacG,M.agac,MX.agac),uzak:inst(M.uzakG,M.uzak,MX.agac),direk:inst(M.direkG,M.metal,ROWS*2)};
  const g=new THREE.BufferGeometry(),ix=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((ROWS+1)*4*3),3));
  for(let j=0;j<ROWS;j++)for(let y=0;y<2;y++){const a=j*4+y*2,b=a+4;ix.push(a,a+1,b,a+1,b+1,b)}
  g.setIndex(ix);z.ray=new THREE.Mesh(g,M.metal);z.ray.matrixAutoUpdate=false;scene.add(z.ray);
  c.land.geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array((ROWS+1)*LAT.length*2),2));M.parcalar.push(z)}
 z.k=k;c.road.material=M.yol;c.land.material=M.zemin;c.tree.visible=c.rail.visible=false;
 const uv=c.land.geometry.attributes.uv,lc=c.land.geometry.attributes.color,rp=z.ray.geometry.attributes.position;
 for(let j=0;j<=ROWS;j++){
  const s=s0+j*STEP,d=(roadX(s+1)-roadX(s-1))/2,l=Math.hypot(1,d),px=roadX(s)-ox,y=roadY(s);
  params(s);const kum=(Q.a===4?1-Q.t:0)+(Q.b===4?Q.t:0);
  for(let i=0;i<LAT.length;i++){const o=LAT[i],n=j*LAT.length+i,a=Math.max(0,i-1),b=Math.min(LAT.length-1,i+1);
   const egim=Math.abs(side(s,LAT[b])-side(s,LAT[a]))/(LAT[b]-LAT[a]),g=rnd(Math.floor(s/12)*31+i);
   c1.setHex(0x6d9440).multiplyScalar(.85+.3*g);c2.setHex(0xc4b47f);c1.lerp(c2,kum*(o>0?.8:.15));
   c2.setHex(0x8b8272).multiplyScalar(.8+.4*g);if(Math.abs(o)>HW+4)c1.lerp(c2,Math.min(1,Math.max(0,(egim-.45)*3)));
   lc.setXYZ(n,c1.r,c1.g,c1.b);uv.setXY(n,o/8,j*STEP/8)}
  for(let i=0;i<2;i++){const o=(i?1:-1)*(HW+2),x=px+o/l,zz=-j*STEP+o*d/l;
   rp.setXYZ(j*4+i*2,x,y+.45,zz);rp.setXYZ(j*4+i*2+1,x,y+.75,zz);
   if(j<ROWS){koy(z.direk,j*2+i,x,y+.35,zz,1,-Math.atan(d))}}}
 lc.needsUpdate=uv.needsUpdate=rp.needsUpdate=true;
 z.ray.geometry.computeVertexNormals();z.ray.geometry.computeBoundingSphere();
 // çim: yol kenarına yakın yoğun
 let n=0;
 for(let t=0;t<K.cim;t++){const h=k*9973+t*4,j=rnd(h)*LEN,s=s0+j,yon=rnd(h+1)<.5?-1:1,o=yon*(HW+2.3+rnd(h+2)**2*22);
  params(s);if(o>0&&(Q.a===4||Q.b===4))continue;
  koy(z.cim,n++,roadX(s)-ox+o,yer(s,o)-.05,-j,.7+rnd(h+3)*.8,rnd(h+3)*6.28)}
 z.cim.count=n;
 // ağaçlar: kümeler halinde orman
 n=0;const oran=Math.min(1,params(s0+LEN/2)[7]/22);
 for(let t=0;n<K.agac*oran&&t<K.agac*2;t++){const h=k*7919+t*5,g=Math.floor(t/14)*3+k*101,
  j=Math.min(LEN,Math.max(0,rnd(g)*LEN+(rnd(h)-.5)*34)),s=s0+j,yon=rnd(g+1)<.5?-1:1,o=yon*Math.min(150,Math.max(HW+10,HW+14+rnd(g+2)*110+(rnd(h+1)-.5)*30));
  params(s);if(o>0&&(Q.a===4||Q.b===4))continue;
  const x=roadX(s)-ox+o,y=yer(s,o)-.3,sc=.7+rnd(h+2)*.9;koy(z.yakin,n,x,y,-j,sc,rnd(h)*6);koy(z.uzak,n,x,y,-j,sc,rnd(h)*6);n++}
 z.yakin.count=z.uzak.count=n;
 const orta=new THREE.Vector3(roadX(s0+LEN/2)-ox,roadY(s0+LEN/2),-LEN/2);
 for(const m of [z.cim,z.yakin,z.uzak,z.direk]){m.instanceMatrix.needsUpdate=true;m.geometry.boundingSphere.center.copy(orta);m.geometry.boundingSphere.radius=m===z.yakin||m===z.uzak?190:125}
 for(const m of [z.cim,z.yakin,z.uzak,z.direk,z.ray]){m.position.set(ox,0,-s0);m.updateMatrix()}
 gorunum(z,Math.floor(Math.max(0,-P.z)/LEN),K)}
function gorunum(z,kc,K){const f=z.k-kc;z.cim.visible=f>=-1&&f<=K.cimU;z.yakin.visible=f>=-1&&f<=K.yakin;z.uzak.visible=!z.yakin.visible}
const basla=EW.start;
EW.start=function(t){
 hazirla();aktif=true;window.MANZARA={chunk};
 basla(t);
 if(window.SINEMA){window.DOGAL=true;SINEMA.uygula()} // ıslak yol, ayna, yağmur, bloom: hiç çizilmez
 const hemi=scene.children.find(o=>o.isHemisphereLight),vis=visuals;
 visuals=dt=>{vis(dt);const K=q(),kc=Math.floor(Math.max(0,-P.z)/160),f=camera.far;
  M.parcalar.forEach(z=>gorunum(z,kc,K));
  if(window.SINEMA)SINEMA.yollar.forEach(o=>o.material=M.yol);
  if(window.GRAFIK)GRAFIK.serit.visible=false;
  scene.background.setHex(SIS);scene.fog.color.setHex(SIS);scene.fog.density=1.1/f;
  hemi.color.setHex(0xcfe4ff);hemi.groundColor.setHex(0x66753f);hemi.intensity=.75;sun.color.setHex(0xfff0d6);sun.intensity=.85;
  M.gok.position.copy(camera.position);M.gok.scale.setScalar(f*.95);
  M.tepe.position.set(camera.position.x,camera.position.y-f*.01,camera.position.z);M.tepe.scale.setScalar(f*.9);
  M.golge.position.set(P.x,surf(P.x,P.z)+.07,P.z);M.golge.rotation.y=P.yaw}};
// ayar düğmeleri
const bas=document.createElement('div');bas.className='sub';bas.textContent='Sonsuz Yol manzarası';
const kutu=document.createElement('div');kutu.className='sec';
Object.entries(KALITE).forEach(([k,a])=>{const b=document.createElement('button');b.className='opt'+(k===sec?' on':'');b.textContent=a.ad;
 b.onclick=()=>{sec=k;try{localStorage.setItem('pa_manzara',k)}catch(e){}
  [...kutu.children].forEach(x=>x.classList.toggle('on',x===b));if(aktif)EW.refresh()};kutu.appendChild(b)});
$('setx').before(bas,kutu);
})();