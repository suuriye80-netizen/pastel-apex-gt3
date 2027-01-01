// Gerçekçi gökyüzü + yansıma (yalnız Kozan). sinema.js'ten sonra, modes.js'ten önce yüklenir.
(function(){
if(!THREE.Sky){console.warn('Sky.js yüklenemedi');return}
// hüzmeleri ilk açılışta bir kez kapat (ayarlardan geri açılabilir)
try{if(!localStorage.getItem('pa_gercek')){localStorage.setItem('pa_pus','0');localStorage.setItem('pa_gercek','1')}}catch(e){}
const SIS=new THREE.Color(0xb4c8dc),ciz=renderer.render;
let gok=null,envRT=null,sayac=0;
function gokYap(){
 const s=new THREE.Sky();s.scale.setScalar(450000);
 const u=s.material.uniforms;
 u.turbidity.value=3;u.rayleigh.value=1.4;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.8;
 u.sunPosition.value.copy(SUNOFF).normalize();
 s.material.fragmentShader=s.material.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.rgb*=.55;\n#include <tonemapping_fragment>');
 s.frustumCulled=false;s.renderOrder=-1;return s}
function kur(){
 gok=gokYap();
 // ufku sis rengine bağla
 const m=gok.material;
 m.uniforms.sisR={value:new THREE.Vector3(SIS.r,SIS.g,SIS.b)};
 m.fragmentShader='uniform vec3 sisR;\n'+m.fragmentShader.replace('#include <encodings_fragment>',
  '#include <encodings_fragment>\ngl_FragColor.rgb=mix(sisR,gl_FragColor.rgb,smoothstep(0.,.14,normalize(vWorldPosition).y));');
 scene.add(gok);
 // yansıma haritası: üstte aynı gökyüzü, altta arazi rengi
 const es=new THREE.Scene();es.add(gokYap());
 es.add(new THREE.Mesh(new THREE.SphereGeometry(50,24,8,0,Math.PI*2,Math.PI*.51,Math.PI*.49),
  new THREE.MeshBasicMaterial({color:0x5c6340,side:THREE.BackSide})));
 const menu=G.menu;G.menu=true;
 const pm=new THREE.PMREMGenerator(renderer);envRT=pm.fromScene(es,.02);pm.dispose();G.menu=menu;
}
// araç malzemeleri: boya parlak ve yansıtıcı olsun
const yeni=new Map();
function boya(kok){kok.traverse(o=>{
 if(!o.isMesh||Array.isArray(o.material))return;
 let m=o.material;
 if(m.isMeshLambertMaterial||m.isMeshPhongMaterial){
  let y=yeni.get(m);
  if(!y){y=new THREE.MeshStandardMaterial({color:m.color,map:m.map,side:m.side,transparent:m.transparent,opacity:m.opacity,vertexColors:m.vertexColors,emissive:m.emissive});yeni.set(m,y)}
  o.material=m=y}
 if(!m.isMeshStandardMaterial||m.userData.gercek)return;
 m.userData.gercek=1;
 const h={};m.color.getHSL(h);
 if(h.l<.12){m.roughness=.75;m.metalness=0;m.envMapIntensity=.4} // lastik, plastik
 else{m.roughness=.22;m.metalness=.35;m.envMapIntensity=.9}
 m.envMap=envRT.texture;m.needsUpdate=true})}
renderer.render=function(s,c){
 if(s===scene&&window.KOZAN&&!document.body.classList.contains('patates')){
  if(!gok)kur();
  if(sayac++%60===0){
   // eski düz kubbeyi gizle (dünya yüklenirken sonradan eklenir)
   scene.children.forEach(o=>{const p=o.geometry&&o.geometry.parameters;if(p&&p.radius===900)o.visible=false});
  boya(carRoot);for(const id in MP.cars)boya(MP.cars[id].g)}}
 ciz.call(renderer,s,c)};
})();