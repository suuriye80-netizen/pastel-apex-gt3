// Viraj eğimi (banking) + hareket bulanıklığı. index.html'de </body> öncesine, diğer scriptlerden SONRA eklenir.
(function(){
// ---------- VİRAJ EĞİMİ ----------
const EGIM=.16;   // en fazla yanal eğim (0.16 ≈ 9°)
const KATSAYI=7;  // büyüdükçe geniş virajlar da daha çok yatar
const ham=TT.map((_,i)=>{const a=TT[(i+N-3)%N],b=TT[(i+3)%N];
 return clamp(Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z)/24*KATSAYI,-EGIM,EGIM)}); // + = sağ viraj
const BK=ham.map((_,i)=>{let s=0;for(let k=-10;k<=10;k++)s+=ham[(i+k+N)%N];return s/21});
const bank=(i,x,z)=>{const p=TP[i],t=TT[i],s=(x-p.x)*t.x+(z-p.z)*t.z,j=(i+(s>=0?1:N-1))%N,q=TP[j];
 return BK[i]+(BK[j]-BK[i])*Math.min(1,Math.abs(s)/(Math.hypot(q.x-p.x,q.z-p.z)||1))};
const dy=(f,x,z)=>-clamp(f.lat,-13,13)*bank(f.i,x,z)*(1-sstep(20,60,f.d)); // virajın dış tarafı yükselir
const info0=info;
info=function(x,z,h){const f=info0(x,z,h);f.y+=dy(f,x,z);return f};

// Hazır sahneyi (yol, kerb, bariyer, arazi, çizgiler) eğime uydur
const rz=new THREE.Matrix4(),mx=new THREE.Matrix4();
scene.children.forEach(o=>{
 if(o.isInstancedMesh){
  o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox,yol=Math.abs(bb.max.z-bb.min.z-4.2)<.01; // kerb ve bariyer
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,mx);const e=mx.elements,f=info0(e[12],e[14]);
   if(yol)mx.multiply(rz.makeRotationZ(Math.atan(BK[f.i])));
   mx.elements[13]+=dy(f,e[12],e[14]);o.setMatrixAt(i,mx)}
  o.instanceMatrix.needsUpdate=true}
 else if(o.isMesh||o.isLine){
  if(o.position.lengthSq()===0){
   const p=o.geometry.attributes.position;
   for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+dy(info0(p.getX(i),p.getZ(i)),p.getX(i),p.getZ(i)));
   p.needsUpdate=true;o.geometry.computeBoundingSphere();
   if(o.material.map)o.geometry.computeVertexNormals()}
  else{const f=info0(o.position.x,o.position.z);o.position.y+=dy(f,o.position.x,o.position.z);
   if(o.rotation.order==='YXZ')o.rotation.z=Math.atan(BK[f.i]);
   o.updateMatrix()}}});

// Eğimli virajda ek tutuş
const ph=physics;
physics=function(dt){
 const mu=MUK;MUK=mu*(1+Math.max(0,-Math.sin(P.rollG)*Math.sign(P.ay)));
 ph(dt);MUK=mu};

// Rakip arabalar da yola göre yatsın
const mpu=mpUpdate;
mpUpdate=function(dt,now){mpu(dt,now);
 for(const id in MP.cars){const g=MP.cars[id].g,f=info0(g.position.x,g.position.z),t=TT[f.i],y=g.rotation.y;
  g.rotation.order='YXZ';g.rotation.z=-Math.atan(BK[f.i])*(-Math.sin(y)*t.x-Math.cos(y)*t.z)}};

// ---------- HAREKET BULANIKLIĞI ----------
let acik=!MOB;
try{const v=localStorage.getItem('pa_blur');if(v!==null)acik=v==='1'}catch(e){}
const boyut=new THREE.Vector2(),
 RT=renderer.capabilities.isWebGL2?THREE.WebGLMultisampleRenderTarget:THREE.WebGLRenderTarget,
 hedef=new RT(2,2),sahne2=new THREE.Scene(),kam2=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{t:{value:hedef.texture},g:{value:0}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D t;uniform float g;varying vec2 v;
 void main(){
  vec2 d=v-vec2(.5,.52);
  float m=smoothstep(.16,.6,length((v-vec2(.5,.38))*vec2(1.,1.2)));
  vec4 c=vec4(0.);
  for(int i=0;i<10;i++)c+=texture2D(t,v-d*g*m*float(i)/9.);
  gl_FragColor=c/10.;
 }`});
sahne2.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat));
const ciz=renderer.render.bind(renderer);
renderer.render=function(s,c){
 const g=acik&&!G.menu?clamp((P.kmh-60)/220,0,1)*.11:0; // .11 = en yüksek şiddet
 if(!g){ciz(s,c);return}
 renderer.getDrawingBufferSize(boyut);
 if(hedef.width!==boyut.x||hedef.height!==boyut.y)hedef.setSize(boyut.x,boyut.y);
 renderer.setRenderTarget(hedef);ciz(s,c);
 renderer.setRenderTarget(null);mat.uniforms.g.value=g;ciz(sahne2,kam2)};

// Ayarlar düğmesi
const b=document.createElement('button');b.className='opt';b.style.cssText='width:100%;margin-bottom:6px';
const yaz=()=>{b.textContent='Hareket bulanıklığı: '+(acik?'Açık':'Kapalı');b.classList.toggle('on',acik)};
b.onclick=()=>{acik=!acik;try{localStorage.setItem('pa_blur',acik?'1':'0')}catch(e){}yaz()};
yaz();$('setx').before(b);
})();

// ---------- SÜSPANSİYON ----------
(function(){
// hz: yay sertliği, son: sönüm (küçükse daha çok sallanır), yat/dal: yatma ve dalma miktarı, tit: kerb/çim titremesi
const F1AYAR={hz:5.5,son:.6,yat:.0011,maxYat:.03,dal:.0006,maxDal:.015,tit:.022,titHz:17},
      DIGER ={hz:2.1,son:.35,yat:.0048,maxYat:.09,dal:.003,maxDal:.05,tit:.035,titHz:10};
// Porsche (GT3): sert yarış süspansiyonu
const GT3AYAR={hz:5,son:.75,yat:.0007,maxYat:.012,dal:.0005,maxDal:.008,tit:.012,titHz:16};
const tekerler=new THREE.Group();carRoot.add(tekerler);
const yay=()=>({x:0,v:0}),yat=yay(),dal=yay(),zip=yay();
let vites=P.gear,t=0,kerb=1.4,suspY=0;
function adim(s,hedef,a,h){const w=6.2832*a.hz;s.v+=((hedef-s.x)*w*w-2*a.son*w*s.v)*h;s.x+=s.v*h}
const vis=visuals;
visuals=function(dt){
 vis(dt);
 // tekerlekler gövdeyle birlikte yatmasın
 if(wheels.length&&wheels[0].st.parent!==tekerler){tekerler.clear();wheels.forEach(w=>tekerler.add(w.st))}
 const C=window.CAR_SPECS,a=C&&G.car<2?C[G.car?'gt3':'f1'].susp:G.car?DIGER:F1AYAR,dur=G.menu;
 // kerb: her dişte tek, sönümlü dikey darbe
 if(!dur&&P.surf===1&&P.kmh>15){kerb+=P.kmh/3.6*dt;if(kerb>=1.4){kerb%=1.4;zip.v+=a.kick||.3;yat.v+=(a.kick||.3)*.08*(kerb>.7?1:-1)}}else kerb=1.4;
 const hy=dur?0:clamp(P.ay*a.yat,-a.maxYat,a.maxYat),  // virajda dışa yatar
       hd=dur?0:clamp(P.ax*a.dal,-a.maxDal,a.maxDal);  // gazda çömelir, frende dalar
 if(P.gear!==vites){if(!dur)dal.v-=a.maxDal*6;vites=P.gear} // vites sarsıntısı
 const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;
 for(let i=0;i<n;i++){adim(yat,hy,a,h);adim(dal,hd,a,h);adim(zip,0,a,h)}
 t+=dt;
 const zemin=dur||P.kmh<15?0:P.surf===2?.7:0;
 const titre=Math.sin(t*6.2832*a.titHz)*a.tit*zemin;
 body.rotation.set(dal.x,0,yat.x+titre*.4);
 suspY+=(zip.x+titre-Math.abs(yat.x)*.15-suspY)*(1-Math.exp(-30*dt));
 body.position.set(yat.x*.35,suspY,0)};
})();

// ---------- AĞAÇLARI KALDIRMA ----------
(function(){
const agaclar=scene.children.filter(o=>{if(!o.isInstancedMesh)return false;
 const p=o.geometry;p.computeBoundingBox();
 return Math.abs(p.boundingBox.max.z-p.boundingBox.min.z-4.2)>.01}); // kerb/bariyer dışındakiler ağaç
let acik=true;
try{acik=localStorage.getItem('pa_agac')!=='0'}catch(e){}
const b=document.createElement('button');b.className='opt';b.style.cssText='width:100%;margin-bottom:6px';
const yaz=()=>{agaclar.forEach(o=>o.visible=acik);b.textContent='Ağaçlar: '+(acik?'Açık':'Kapalı (daha hızlı)');b.classList.toggle('on',acik)};
b.onclick=()=>{acik=!acik;try{localStorage.setItem('pa_agac',acik?'1':'0')}catch(e){}yaz()};
yaz();$('setx').before(b);
})();

// ---------- PATATES MODU (zayıf telefonlar) ----------
(function(){
let acik=false;
try{acik=localStorage.getItem('pa_patates')==='1'}catch(e){}
const css=document.createElement('style');
css.textContent='.patates *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important}';
document.head.appendChild(css);
// Ayarlar penceresindeki seçeneği adıyla bulup seçer
function sec(baslik,etiket){
 const h=[...document.querySelectorAll('#set .sub')].find(e=>e.textContent.startsWith(baslik));
 const b=h&&[...h.nextElementSibling.children].find(e=>e.textContent===etiket);if(b)b.click()}
// Araç boyalarını ucuz malzemeye çevirir
const ucuz=new Map();
function sadelestir(){
 scene.traverse(o=>{const m=o.material;if(!o.isMesh||!m||!m.isMeshStandardMaterial)return;
  let l=ucuz.get(m);if(!l)ucuz.set(m,l=new THREE.MeshLambertMaterial({color:m.color,side:m.side}));
  o.material=l})}
let sayac=0;
const vis=visuals;
visuals=function(dt){vis(dt);if(acik&&sayac++%60===0)sadelestir()};
const b=document.createElement('button');b.className='opt';b.style.cssText='width:100%;margin-bottom:6px';
const yaz=()=>{b.textContent='Patates modu: '+(acik?'Açık':'Kapalı');b.classList.toggle('on',acik);document.body.classList.toggle('patates',acik)};
function uygula(){
 setRes('0.75');
 sec('Görüş mesafesi','Kısa');sec('Gölgeler','Kapalı');sec('FPS sınırı','30');
 [...document.querySelectorAll('#set button.on')].forEach(x=>{if(/^(Ağaçlar|Hareket bulanıklığı)/.test(x.textContent))x.click()})}
b.onclick=()=>{acik=!acik;try{localStorage.setItem('pa_patates',acik?'1':'0')}catch(e){}
 if(acik)uygula();else toast('Diğer ayarları elle geri açabilirsin; boyalar yenileyince düzelir',4000);yaz()};
yaz();$('setx').before(b);
})();