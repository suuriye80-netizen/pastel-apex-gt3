// Araba yansıması: gökyüzü renkli, yer ve cisimler koyu siluet. Ayarlardan açılır/kapanır.
(function(){
const SIL=new THREE.Color(0x0b0e10);
const LV={1:{size:256,faces:1},2:{size:512,faces:2}};
// varsayılan: telefonda kapalı, bilgisayarda Normal (oyuncu ayarlardan değiştirebilir)
const DEF=matchMedia('(pointer:coarse)').matches?0:1;
let mode=DEF,rt=null,cam=null,back=null,face=0,full=true;
try{mode=JSON.parse(localStorage.getItem('pa_yansima')??String(DEF))}catch(e){}

function setup(){
 if(rt){rt.dispose();back.dispose()}rt=back=cam=null;face=0;
 if(!mode)return;
 const make=()=>new THREE.WebGLCubeRenderTarget(LV[mode].size,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
 rt=make();back=make();
 cam=new THREE.CubeCamera(.5,20000,rt);full=true}

// Yansıma arabanın kendi malzemesinde: three.js'in envMap özelliği (ek kaplama ya da özel gölgelendirici yok)
const ORJ=new WeakMap();
function sync(){
 body.traverse(o=>{
  const m=o.isMesh&&o.material;if(!m||!m.isMeshStandardMaterial)return;
  let a=ORJ.get(m);
  if(!a){
   const r=m.roughness,tip=r>.7?null:r<.2?'cam':m.metalness>.4?'metal':'boya';
   a={tip,r,met:m.metalness,col:m.color.clone(),env:m.envMap,k:m.envMapIntensity};ORJ.set(m,a)}
  if(!a.tip)return; // lastik ve mat plastik yansıtmaz
  const env=mode?rt.texture:a.env;
  if(!!m.envMap!==!!env)m.needsUpdate=true;
  m.envMap=env;
  if(!mode){m.roughness=a.r;m.metalness=a.met;m.color.copy(a.col);m.envMapIntensity=a.k;return}
  if(a.tip==='boya'){m.roughness=.12;m.metalness=.45;m.envMapIntensity=1.2}
  else if(a.tip==='cam'){m.roughness=.02;m.metalness=.85;m.envMapIntensity=1;m.color.setHex(0x8796a8)}
  else{m.roughness=.18;m.metalness=.8;m.envMapIntensity=1.1}})}

function capture(){
 const fog=scene.fog,oc=fog&&fog.color.clone(),od=fog&&fog.density,on=fog&&fog.near,of=fog&&fog.far;
 const target=renderer.getRenderTarget(),sh=renderer.shadowMap.autoUpdate,vis=carRoot.visible;
 // sis hilesi: sisten etkilenen her şey siluet olur (yaprak boşlukları korunur), gökyüzü renkli kalır
 if(fog){fog.color.copy(SIL);if(fog.isFogExp2)fog.density=10;else{fog.near=0;fog.far=.01}}
 carRoot.visible=false;renderer.shadowMap.autoUpdate=false;
 if(face===0){cam.position.set(P.x,P.y+.9,P.z);cam.updateMatrixWorld(true)}
 const n=full?6:LV[mode].faces;full=false;
 for(let i=0;i<n;i++){renderer.setRenderTarget(back,face);renderer.render(scene,cam.children[face]);
  if(++face===6){face=0;[rt,back]=[back,rt];break}}
 renderer.setRenderTarget(target);renderer.shadowMap.autoUpdate=sh;carRoot.visible=vis;
 if(fog){fog.color.copy(oc);if(fog.isFogExp2)fog.density=od;else{fog.near=on;fog.far=of}}}

const vis=visuals;
visuals=function(dt){vis(dt);
 sync();
 if(mode)capture()};

// Ayar düğmeleri
const end=document.getElementById('setx'),h=document.createElement('div'),w=document.createElement('div');
h.className='sub';h.textContent='Araba yansıması';w.className='sec';
[[0,'Kapalı'],[1,'Normal'],[2,'Ultra']].forEach(([v,t])=>{
 const b=document.createElement('button');b.className='opt'+(v===mode?' on':'');b.textContent=t;
 b.onclick=()=>{mode=v;try{localStorage.setItem('pa_yansima',v)}catch(e){}
  [...w.children].forEach(x=>x.classList.toggle('on',x===b));setup()};
 w.appendChild(b)});
end.before(h,w);
setup();
})();