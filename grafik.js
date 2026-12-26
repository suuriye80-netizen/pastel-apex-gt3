// Grafik katmanı: atmosfer, statik yansıma, neon ve araç ışıkları. Tüm diğer scriptlerden SONRA yüklenir.
(function(){
const MODLAR={
 potato:  {ad:'Potato',  res:'0.75',golge:'Kapalı',gok:0x1b2238,hemi:.8, gunes:.85,env:0},
 balanced:{ad:'Balanced',res:'auto',golge:'Normal',gok:0x1b2238,hemi:.75,gunes:.85,env:.7},
 neon:    {ad:'Neon',    res:'auto',golge:MOB?'Normal':'Yüksek',gok:0x10152a,hemi:.55,gunes:.6,env:1}};
let secim='balanced',mod='',surum=0,envMap=null,sonTeker=null;
try{const v=localStorage.getItem('pa_gfx');if(MODLAR[v])secim=v}catch(e){}
const hemi=scene.children.find(o=>o.isHemisphereLight);

// ---------- dokular ----------
function doku(w,h,ciz){const c=document.createElement('canvas');c.width=w;c.height=h;ciz(c.getContext('2d'));return new THREE.CanvasTexture(c)}
function gecis(g,duraklar,w,h){duraklar.forEach(([p,a])=>g.addColorStop(p,'rgba(255,255,255,'+a+')'));return g}
const radyal=doku(64,64,x=>{x.fillStyle=gecis(x.createRadialGradient(32,32,0,32,32,32),[[0,1],[.4,.45],[1,0]]);x.fillRect(0,0,64,64)});
const hale=doku(32,4,x=>{x.fillStyle=gecis(x.createLinearGradient(0,0,32,0),[[0,0],[.5,1],[1,0]]);x.fillRect(0,0,32,4)});
const sizinti=doku(32,4,x=>{x.fillStyle=gecis(x.createLinearGradient(0,0,32,0),[[0,0],[1,1]]);x.fillRect(0,0,32,4)});
const isik=(color,opacity,map,ek)=>Object.assign({color,opacity,map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false},ek);

// ---------- pist neonu ve asfalt yansıması (yalnız neon) ----------
const serit=new THREE.Group();serit.visible=false;scene.add(serit);
function serit1(yan,o0,y0,o1,y1,mat){
 for(let a=0;a<N;a+=30){
  const b=Math.min(N,a+30),pos=[],uv=[],idx=[];
  for(let i=a;i<=b;i++){const k=i%N,p=TP[k],n=TN[k];
   [[o0,y0,0],[o1,y1,1]].forEach(([o,y,u])=>{const x=p.x+n.x*yan*o,z=p.z+n.z*yan*o;pos.push(x,info(x,z,k).y+y,z);uv.push(u,0)});
   if(i<b){const q=(i-a)*2;idx.push(q,q+1,q+2,q+1,q+3,q+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();
  serit.add(new THREE.Mesh(g,mat))}}
let seritHazir=false;
function seritKur(){
 if(seritHazir)return;seritHazir=true;
 [[-1,0xff8a9a],[1,0x7de8cc]].forEach(([yan,renk])=>{
  const D=THREE.DoubleSide;
  serit1(yan,HW+2.68,.66,HW+2.68,.76,new THREE.MeshBasicMaterial({color:renk,side:D}));
  serit1(yan,HW+2.66,.3,HW+2.66,1.12,new THREE.MeshBasicMaterial(isik(renk,.3,hale,{side:D})));
  serit1(yan,HW-2.8,.065,HW,.065,new THREE.MeshBasicMaterial(isik(renk,.13,sizinti,{side:D,fog:true,polygonOffset:true,polygonOffsetFactor:-2})))})}

window.GRAFIK={serit,isik,hale,sizinti,kapat(){seritHazir=true}}; // Sonsuz Yol için

// ---------- statik yansıma haritası (bir kez üretilir) ----------
function envUret(){
 if(envMap)return envMap;
 const s=new THREE.Scene(),g=new THREE.SphereGeometry(20,24,16),p=g.attributes.position,col=[];
 const ust=new THREE.Color(0x2a3560),ufuk=new THREE.Color(0x9aa6d0),taban=new THREE.Color(0x15171f),c=new THREE.Color();
 for(let i=0;i<p.count;i++){const h=p.getY(i)/20;c.copy(ufuk).lerp(h>0?ust:taban,Math.min(1,Math.abs(h)*2.2));col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 s.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
 [[0xffffff,0,11,0,9,3],[0xffb3ba,-12,3,2,.5,14],[0xa8f0da,12,3,-2,.5,14]].forEach(([renk,x,y,z,w,d])=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,.5,d),new THREE.MeshBasicMaterial({color:renk}));m.position.set(x,y,z);s.add(m)});
 const menu=G.menu;G.menu=true; // hareket bulanıklığı bu çizime karışmasın
 const pm=new THREE.PMREMGenerator(renderer);envMap=pm.fromScene(s,.03).texture;pm.dispose();G.menu=menu;
 s.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
 return envMap}

function boya(kok){
 const a=MODLAR[mod];
 kok.traverse(o=>{const m=o.material;if(!o.isMesh||!m||!m.isMeshStandardMaterial)return;
  const e=a.env?envUret():null;
  if(m.envMap!==e){m.envMap=e;m.needsUpdate=true}
  m.envMapIntensity=a.env*(m.roughness>.75?.12:m.roughness<.2?1:.7)})}

function uygula(yeni){
 mod=yeni;surum++;const a=MODLAR[mod],acik=mod!=='potato',neon=mod==='neon';
 scene.background.setHex(a.gok);scene.fog.color.setHex(a.gok);
 hemi.color.setHex(0xc9d4ff);hemi.groundColor.setHex(0x3c4256);hemi.intensity=a.hemi;
 sun.color.setHex(0xd6ddff);sun.intensity=a.gunes;
 if(neon)seritKur();
 serit.visible=neon;
 boya(carRoot)}

const vis=visuals;
visuals=function(dt){
 vis(dt);
 const istek=document.body.classList.contains('patates')?'potato':secim;
 if(istek!==mod)uygula(istek);
 if(wheels[0]!==sonTeker){sonTeker=wheels[0];boya(carRoot)}
 for(const id in MP.cars){const g=MP.cars[id].g,u=g.userData;
  if(u.surum===surum)continue;
  boya(g);u.surum=surum}};

// ---------- ayar düğmeleri ----------
function sec(baslik,etiket){
 const h=[...document.querySelectorAll('#set .sub')].find(e=>e.textContent.startsWith(baslik));
 const b=h&&[...h.nextElementSibling.children].find(e=>e.textContent===etiket);if(b)b.click()}
const bas=document.createElement('div');bas.className='sub';bas.textContent='Grafik kalitesi';
const kutular=document.createElement('div');kutular.className='sec';
Object.entries(MODLAR).forEach(([k,a])=>{const b=document.createElement('button');b.className='opt'+(k===secim?' on':'');b.textContent=a.ad;
 b.onclick=()=>{secim=k;try{localStorage.setItem('pa_gfx',k)}catch(e){}
  [...kutular.children].forEach(x=>x.classList.toggle('on',x===b));
  setRes(a.res);sec('Gölgeler',a.golge);
  if(document.body.classList.contains('patates'))toast('Patates modu açıkken görünüm Potato kalır',3000)};
 kutular.appendChild(b)});
$('setx').before(bas,kutular);
})();