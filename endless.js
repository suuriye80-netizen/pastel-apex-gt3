// Sonsuz Yol: seed'li, sabit bellekli chunk dünyası. Fizik koduna dokunmaz.
window.EndlessWorld=(function(){
const LEN=160,ROWS=40,STEP=LEN/ROWS,RING=9,BEHIND=2,SEG=1280,BLEND=480;
const NAMES=['Ova','Hafif Tepeli Ova','Vadi','Dağ Yolları','Sahil'];
const NEXT=[[1],[0,2,4],[1,3],[2,1],[1]]; // yönlü geçiş grafı
// viraj, taban yükseklik, tepe genliği, sol yamaç, sağ yamaç, sis, korkuluk, ağaç sayısı
const DEF=[[6,4,1,0,0,.8,.35,8],[14,12,5,7,5,1,.45,16],[24,10,3,34,34,1.5,.7,30],[42,40,11,38,-28,1.2,1.1,22],[16,3,1,9,-7,.9,.8,5]];
let strips=[];
const col=a=>a.map(c=>new THREE.Color(c));
const GROUND=col([0x7f9a55,0x6b8c46,0x4f7a48,0x6d6a5e,0xb9aa7e]);
const Q={v:new Float32Array(8),a:0,b:0,t:0},R={y:0,lat:0,s:0,m:0};
const tc=new THREE.Color(),dm=new THREE.Object3D();
let seed=0,ph=[0,0,0,0],biomes=[0],slots=null,sea=null,built=false,seedText='';
const hash=n=>{n=Math.imul(n^seed,0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296};
function biome(i){ // sırayla üretilir: aynı seed = aynı sıra
 while(biomes.length<=i){const k=biomes.length,o=NEXT[biomes[k-1]];biomes.push(o[hash(k*7+1)*o.length|0])}
 return biomes[Math.max(0,i)]}
function params(s){
 const u=Math.max(0,s),i=Math.floor(u/SEG),a=biome(i),b=biome(i+1),t=sstep(SEG-BLEND,SEG,u-i*SEG);
 for(let k=0;k<8;k++)Q.v[k]=DEF[a][k]+(DEF[b][k]-DEF[a][k])*t;
 Q.a=a;Q.b=b;Q.t=t;return Q.v}
const roadX=s=>{const v=params(s);return v[0]*Math.sin(s/85+ph[0])+30*Math.sin(s/270+ph[1])};
const roadY=s=>{const v=params(s);return v[1]+v[2]*(.7*Math.sin(s/95+ph[2])+.3*Math.sin(s/47+ph[3]))};
function locate(x,z){
 let s=-z,m=0;
 for(let k=0;k<2;k++){m=(roadX(s+1)-roadX(s-1))/2;s+=((x-roadX(s))*m-(z+s))/(1+m*m)}
 m=(roadX(s+1)-roadX(s-1))/2;
 R.s=s;R.m=m;R.lat=(x-roadX(s)+(z+s)*m)/Math.hypot(1,m);R.y=roadY(s);return R}
function side(s,lat){ // yol kenarından uzaklaştıkça zemin farkı
 const v=params(s),h=lat<0?v[3]:v[4];
 return -.35+h*sstep(10,60,Math.abs(lat))*(.75+.25*Math.sin(s/61+lat*.04+ph[1]))}
function setSeed(text){
 seedText=String(text);seed=2166136261;
 for(const c of seedText)seed=Math.imul(seed^c.charCodeAt(0),16777619);
 for(let k=0;k<4;k++)ph[k]=hash(k+101)*6.283;
 biomes=[0];if(slots)slots.forEach(c=>c.k=null)}

const LAT=[-160,-100,-60,-40,-26,-18,-11,-5.8,5.8,11,18,26,40,60,100,160];
function ribbon(cols,attr,mat,parent=scene){
 const g=new THREE.BufferGeometry(),n=(ROWS+1)*cols,idx=[];
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
 if(attr)g.setAttribute(attr,new THREE.BufferAttribute(new Float32Array(n*(attr==='uv'?2:3)),attr==='uv'?2:3));
 for(let j=0;j<ROWS;j++)for(let i=0;i<cols-1;i++){const a=j*cols+i,b=a+1,c=a+cols,d=c+1;idx.push(a,b,c,b,d,c)}
 g.setIndex(idx);const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;parent.add(m);return m}
function inst(geo,mat,n){
 const g=geo.clone();g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),170);
 const m=new THREE.InstancedMesh(g,mat,n);m.matrixAutoUpdate=false;scene.add(m);return m}
function alloc(){
 const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');
 x.fillStyle='#5c636e';x.fillRect(0,0,128,128);x.fillStyle='#f4f1ea';x.fillRect(5,0,4,128);x.fillRect(119,0,4,128);x.fillRect(62,0,4,44);
 const tex=new THREE.CanvasTexture(cv);tex.wrapT=THREE.RepeatWrapping;
 const rm=new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide}),
  gm=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),
  bm=new THREE.MeshLambertMaterial({color:C.bar}),tm=new THREE.MeshLambertMaterial({color:0x4f7f52}),
  bg=new THREE.BoxGeometry(.4,1,4.6),tg=new THREE.ConeGeometry(2,6,6);
 slots=[];
 for(let i=0;i<RING;i++)slots.push({k:null,road:ribbon(2,'uv',rm),land:ribbon(LAT.length,'color',gm),rail:inst(bg,bm,ROWS*2),tree:inst(tg,tm,32)});
 bg.dispose();tg.dispose();
 sea=new THREE.Mesh(new THREE.PlaneGeometry(700,1800).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x5fa8c4}));
 scene.add(sea)}
// pistin efektlerini (ıslak yol, AO, neon şerit, kapılar) sonsuz yola taşır
function effects(){
 const S=window.SINEMA,N_=window.GRAFIK,drop=g=>{g.children.forEach(o=>o.geometry.dispose());g.clear()},protos=[];
 strips=[];
 if(S){
  const mat=S.yollar[0]&&S.yollar[0].material;S.yollar.length=0;
  slots.forEach(c=>{if(mat)c.road.material=mat;S.yollar.push(c.road)});
  if(S.ao.children[0])strips.push([HW+1.2,.08,HW+2.75,.08,S.ao.children[0].material,S.ao]);
  protos.push(...S.kapi.children.slice(0,3));drop(S.ao);S.kapi.clear()}
 if(N_){
  N_.kapat();drop(N_.serit);const D=THREE.DoubleSide;
  [[-1,0xff8a9a],[1,0x7de8cc]].forEach(([yan,r])=>strips.push(
   [HW+2.68,.66,HW+2.68,.76,new THREE.MeshBasicMaterial({color:r,side:D}),N_.serit,yan],
   [HW+2.66,.3,HW+2.66,1.12,new THREE.MeshBasicMaterial(N_.isik(r,.3,N_.hale,{side:D})),N_.serit,yan],
   [HW-2.8,.065,HW,.065,new THREE.MeshBasicMaterial(N_.isik(r,.13,N_.sizinti,{side:D,fog:true,polygonOffset:true,polygonOffsetFactor:-2})),N_.serit,yan]))}
 // yönü belirtilmeyen şerit (AO) iki kenara da kurulur
 strips=strips.flatMap(t=>t[6]?[t]:[[...t,-1],[...t,1]]);
 slots.forEach((c,i)=>{
  c.strips=strips.map(t=>ribbon(2,'uv',t[4],t[5]));
  if(protos.length){c.arch=protos[i%protos.length].clone();S.kapi.add(c.arch)}})}
function decorate(c,s0,ox){
 strips.forEach(([o0,y0,o1,y1,,,yan],n)=>{
  const m=c.strips[n],p=m.geometry.attributes.position,uv=m.geometry.attributes.uv;
  for(let j=0;j<=ROWS;j++){
   const s=s0+j*STEP,d=(roadX(s+1)-roadX(s-1))/2,l=Math.hypot(1,d),px=roadX(s)-ox,y=roadY(s);
   for(let i=0;i<2;i++){const o=yan*(i?o1:o0);p.setXYZ(j*2+i,px+o/l,y+(i?y1:y0),-j*STEP+o*d/l);uv.setXY(j*2+i,i,0)}}
  p.needsUpdate=uv.needsUpdate=true;m.geometry.computeBoundingSphere();m.position.set(ox,0,-s0);m.updateMatrix()});
 if(c.arch){c.arch.visible=c.k%3===0;c.arch.position.set(ox,roadY(s0),-s0);c.arch.rotation.y=-Math.atan((roadX(s0+1)-roadX(s0-1))/2)}}
function build(c,k){
 c.k=k;const s0=k*LEN,ox=roadX(s0),rp=c.road.geometry.attributes.position,uv=c.road.geometry.attributes.uv,
  lp=c.land.geometry.attributes.position,lc=c.land.geometry.attributes.color;
 for(let j=0;j<=ROWS;j++){
  const s=s0+j*STEP,m=(roadX(s+1)-roadX(s-1))/2,l=Math.hypot(1,m),nx=1/l,nz=m/l,px=roadX(s)-ox,y=roadY(s),z=-j*STEP;
  for(let i=0;i<2;i++){const o=i?HW:-HW;rp.setXYZ(j*2+i,px+nx*o,y+.04,z+nz*o);uv.setXY(j*2+i,i,j*.25)}
  for(let i=0;i<LAT.length;i++){const o=LAT[i],n=j*LAT.length+i;
   lp.setXYZ(n,px+nx*o,y+side(s,o),z+nz*o);
   params(s);tc.copy(GROUND[Q.a]).lerp(GROUND[Q.b],Q.t).multiplyScalar(.88+.12*Math.sin(s/23+i*2.1));
   lc.setXYZ(n,tc.r,tc.g,tc.b)}
  if(j<ROWS){const h=params(s)[6];
   for(let i=0;i<2;i++){const o=(i?1:-1)*(HW+2);
    dm.position.set(px+nx*o,y+h/2,z+nz*o);dm.rotation.set(0,-Math.atan(m),0);dm.scale.set(1,h,1);dm.updateMatrix();c.rail.setMatrixAt(j*2+i,dm.matrix)}}}
 const count=Math.round(params(s0+LEN/2)[7]);
 for(let t=0;t<count;t++){
  const h=k*97+t*5,j=hash(h)*LEN,s=s0+j,right=hash(h+1)<.5?-1:1,o=right*(14+hash(h+2)*55),sc=.7+hash(h+3)*.8;
  dm.position.set(roadX(s)-ox+o,roadY(s)+side(s,o)+3*sc,-j);dm.rotation.set(0,0,0);
  params(s);const wet=o>0&&(Q.a===4||Q.b===4);
  dm.scale.setScalar(wet?0:sc);dm.updateMatrix();c.tree.setMatrixAt(t,dm.matrix)}
 c.tree.count=count;
 for(const a of [rp,uv,lp,lc])a.needsUpdate=true;
 c.rail.instanceMatrix.needsUpdate=c.tree.instanceMatrix.needsUpdate=true;
 c.road.geometry.computeVertexNormals();c.land.geometry.computeVertexNormals();
 c.road.geometry.computeBoundingSphere();c.land.geometry.computeBoundingSphere();
 c.rail.geometry.boundingSphere.center.set(0,roadY(s0+LEN/2),-LEN/2);
 c.tree.geometry.boundingSphere.center.copy(c.rail.geometry.boundingSphere.center);
 for(const m of [c.road,c.land,c.rail,c.tree]){m.position.set(ox,0,-s0);m.updateMatrix()}
 decorate(c,s0,ox);
 if(window.MANZARA)MANZARA.chunk(c,k,{roadX,roadY,side,params,Q,LAT,LEN,ROWS,HW})}
function stream(s){
 const k=Math.floor(s/LEN);
 for(let j=k-BEHIND;j<k-BEHIND+RING;j++){const c=slots[((j%RING)+RING)%RING];if(c.k!==j)build(c,j)}}
function atmosphere(s){
 const v=params(s);
 scene.fog.density=1.3/camera.far*v[5];
 sea.visible=Q.a===4||(Q.b===4&&Q.t>.3);sea.position.set(roadX(s)+375,-1,-s-500)}

function start(text){
 setSeed(text);built=true;
 (window.TRACK_OBJS||[]).forEach(o=>{scene.remove(o);o.geometry.dispose();
  const m=o.material;if(m.map)m.map.dispose();m.dispose()});
 window.TRACK_OBJS=null;alloc();effects();
 const place=(s,lat)=>{const m=(roadX(s+1)-roadX(s-1))/2;
  P.x=roadX(s)+lat;P.z=-s;P.y=roadY(s);P.yaw=P.camYaw=Math.atan2(-m,1);
  P.u=P.v=P.r=P.ax=P.ay=P.steer=P.ax0=P.ay0=0;P.w=null;P.gear=1;P.shift=0;P.idx=0;stream(s)};
 resetCar=()=>place(Math.max(0,-P.z),0);
 grid=n=>{place(Math.max(0,60-n*6),n%2?-3:3);G.prog=0;G.lapTime=0};
 info=(x,z)=>{const r=locate(x,z),l=Math.hypot(1,r.m);TN[0].set(1/l,0,r.m/l);
  return{i:0,y:r.y,lat:r.lat,d:Math.abs(r.lat)}};
 surf=(x,z)=>{const r=locate(x,z);return Math.abs(r.lat)<HW+1.3?r.y:r.y+side(r.s,r.lat)};
 const vis=visuals;visuals=dt=>{vis(dt);const s=-P.z;stream(s);atmosphere(s)};
 // km göstergesi ve ileriye bakan mini harita
 const lap=$('lap').parentNode,label=lap.previousElementSibling,km=document.createElement('div');
 km.className='vl mono';lap.style.display='none';lap.after(km);label.textContent='Km';
 const hd=hud;let last=-1;
 hud=()=>{hd();const s=-P.z;setT2(km,(Math.max(0,s)/1000).toFixed(1));
  mini.clearRect(0,0,140,140);mini.strokeStyle='rgba(45,55,72,.55)';mini.lineWidth=5;mini.beginPath();
  const x0=roadX(s);
  for(let d=-60;d<=420;d+=20){const px=70+(roadX(s+d)-x0)*.25,py=112-d*.25;d<-40?mini.moveTo(px,py):mini.lineTo(px,py)}
  mini.stroke();mini.fillStyle='#f58a82';mini.beginPath();mini.arc(70+(P.x-x0)*.25,112,4.5,0,6.2832);mini.fill();
  params(s);const now=Q.t>.5?Q.b:Q.a;if(now!==last){last=now;toast(NAMES[now])}};
 P.z=0;G.prog=0;G.lap=1;G.lapTime=0;place(0,0)}
function setT2(e,v){if(e.textContent!==v)e.textContent=v}
return{start,refresh(){if(slots)slots.forEach(c=>c.k=null)},reseed(t){setSeed(t);P.z=0;resetCar(0)},get built(){return built},get seed(){return seedText}}})();