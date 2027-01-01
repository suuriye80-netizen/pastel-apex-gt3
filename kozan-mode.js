// Kozan açık dünya modu: pist fonksiyonlarını devralır, fizik koduna dokunmaz.
window.KozanMode=(function(){
let world=null,job=null;
async function start(){
 const {createKozanWorld}=await import('./src/world/index.js');
 world=await createKozanWorld(THREE,{renderer,scene,camera,mobile:MOB,preset:false}); // hata olursa pist yerinde kalır
 (window.TRACK_OBJS||[]).forEach(o=>{scene.remove(o);o.geometry.dispose()});window.TRACK_OBJS=null;
 const drop=g=>{g.children.forEach(o=>o.geometry.dispose());g.clear()};
 window.DOGAL=true;window.KOZAN=true; // KOZAN: bloom geçişi atlanır
 if(window.SINEMA){SINEMA.yollar.length=0;drop(SINEMA.ao);SINEMA.kapi.clear();SINEMA.uygula()}
 if(window.GRAFIK){GRAFIK.kapat();drop(GRAFIK.serit)}
 world.root.traverse(o=>{if(o.isMesh){if(!o.userData.keep){o.castShadow=!!o.isInstancedMesh;o.receiveShadow=!o.isInstancedMesh}}});
 SUNOFF.set(-110,100,-150);LM.lookAt(SUNOFF,new THREE.Vector3(),new THREE.Vector3(0,1,0));LMI.copy(LM).invert();
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 const {kurIsik}=await import('./src/world/isik.js');
 kurIsik(THREE,renderer,scene,sun,MOB);
 scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});
 const roads=world.roads,bas=world.start;
 const ground=(x,z)=>{const q=roads.nearest(x,z),e=q.d-q.w/2;if(q.urban&&e<2.5)return q.y+(e<0?.06:.18);return e<1.6?q.y+.05-.37*Math.max(0,e)/1.6:world.heightAt(x,z)};
 // yol dışında "çimen" bildirilir; yanal değer bariyer sınırının altında kaldığı için duvar yok
 info=(x,z)=>{const q=roads.nearest(x,z),on=q.d<q.w/2+.6;TN[0].set(1,0,0);
  return{i:0,y:ground(x,z),lat:on?0:HW+1.6,d:on?0:HW+5}};
 surf=ground;
 const snap=(x,z)=>{let best=1e18,r=null;
  for(const {pts} of roads.paths)for(let i=0;i<pts.length-1;i++){const p=pts[i],d=(p.x-x)**2+(p.z-z)**2;if(d<best){best=d;r=[p,pts[i+1]]}}
  return r};
 const place=(x,z,back=0,lat=0)=>{const [a,b]=snap(x,z)||[{x,z},{x:x+1,z}],l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l;
  P.x=a.x-tx*back-tz*lat;P.z=a.z-tz*back+tx*lat;P.y=ground(P.x,P.z);P.yaw=P.camYaw=Math.atan2(-tx,-tz);
  P.u=P.v=P.r=P.ax=P.ay=P.steer=P.ax0=P.ay0=0;P.w=null;P.gear=1;P.shift=0;P.idx=0};
 resetCar=()=>place(P.x,P.z);
 grid=n=>{place(bas.x,bas.z,n*6,n%2?-2:2);G.prog=0;G.lapTime=0};
 // gökyüzü kubbesi: mavi ve bulutlu; ufuk rengi = sis rengi
 const fog=new THREE.Color(0xbcd6f0);
 const gc=document.createElement('canvas');gc.width=2048;gc.height=1024;const gx=gc.getContext('2d');
 const gr=gx.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#3f7fd6');gr.addColorStop(.55,'#6fa9ec');gr.addColorStop(1,'#bcd6f0');
 gx.fillStyle='#bcd6f0';gx.fillRect(0,0,2048,1024);gx.fillStyle=gr;gx.fillRect(0,0,2048,512);
 let tohum=5;const rs=()=>(tohum=(tohum*16807)%2147483647)/2147483647;
 for(let i=0;i<70;i++){const cx=rs()*2048,cy=200+rs()*250,en=40+rs()*140;
  for(let k=0;k<16;k++){const px=cx+(rs()-.5)*en*2,py=cy+(rs()-.5)*en*.22,r=10+rs()*en*.35;
   const rg=gx.createRadialGradient(0,0,0,0,0,r);rg.addColorStop(0,'rgba(255,255,255,.16)');rg.addColorStop(1,'rgba(255,255,255,0)');
   for(const kay of [-2048,0,2048]){gx.save();gx.translate(px+kay,py);gx.scale(1,.35);gx.fillStyle=rg;gx.beginPath();gx.arc(0,0,r,0,6.2832);gx.fill();gx.restore()}}}
 const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,24),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(gc),side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false}));
 sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);
 const hemi=scene.children.find(o=>o.isHemisphereLight),far=5000;
 // ormanın içinde ışık kısılır, açıklıkta açılır
 let orman=0,hedef=0,olcum=0;
 const ormanOlc=()=>{let n=0;for(let i=0;i<12;i++){const a=i*.5236,r=i%2?12:28;if(world.ortu(P.x+Math.cos(a)*r,P.z+Math.sin(a)*r)===10)n++}hedef=n/12};
 // hata ayıklama satırı
 const dbg=document.createElement('div');dbg.style.cssText='position:fixed;left:8px;bottom:4px;z-index:40;font:11px monospace;color:#fff;background:#0008;padding:2px 6px;pointer-events:none';
 document.body.appendChild(dbg);let frames=0,worst=0,t0=performance.now(),prev=t0;
 const vis=visuals;visuals=dt=>{vis(dt);
  scene.background.copy(fog);scene.fog.color.copy(fog);scene.fog.density=.00038;sky.position.copy(camera.position);
  if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}
  if(PR>1.5)setPR(1.5);
  hemi.color.setHex(0xb8c8da);hemi.groundColor.setHex(0x4a4a32);sun.color.setHex(0xfff1d6);
  if(++olcum>15){olcum=0;ormanOlc()}orman+=(hedef-orman)*Math.min(1,(dt||.016)*1.5);
  hemi.intensity=.8-.35*orman;sun.intensity=1.35-.6*orman;renderer.toneMappingExposure=1.05-.3*orman; // soğuk gölge, sıcak güneş
  world.update(P.x,P.z);
  const now=performance.now();frames++;worst=Math.max(worst,now-prev);prev=now;
  if(now-t0>500){const r=renderer.info;dbg.textContent='FPS '+Math.round(frames*1000/(now-t0))+' · en uzun kare '+worst.toFixed(0)+' ms · calls '+r.render.calls+' · tris '+r.render.triangles+' · geo '+r.memory.geometries;frames=worst=0;t0=now}};
 // mini harita (yüklü yollar değiştikçe aracın çevresine yeniden çizilir) ve km
 const S=.25,size=2048,map=document.createElement('canvas');map.width=map.height=size;
 const g=map.getContext('2d');let mx=0,mz=0,cizilen=-1;
 const ciz=()=>{cizilen=roads.surum;mx=P.x;mz=P.z;g.clearRect(0,0,size,size);g.strokeStyle='rgba(45,55,72,.6)';g.lineWidth=3;
  for(const {pts} of roads.paths){g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo']((p.x-mx)*S+size/2,(p.z-mz)*S+size/2));g.stroke()}};
 const lap=$('lap').parentNode,km=document.createElement('div');km.className='vl mono';
 lap.previousElementSibling.textContent='Km';lap.style.display='none';lap.after(km);
 let dist=0,px=null,pz=0;const hd=hud;
 hud=()=>{hd();const step=px===null?0:Math.hypot(P.x-px,P.z-pz);if(step<50)dist+=step;px=P.x;pz=P.z;
  const t=(dist/1000).toFixed(1);if(km.textContent!==t)km.textContent=t;
  if(cizilen!==roads.surum||Math.hypot(P.x-mx,P.z-mz)>2000)ciz();
  mini.clearRect(0,0,140,140);mini.drawImage(map,70-((P.x-mx)*S+size/2),70-((P.z-mz)*S+size/2));
  mini.fillStyle='#f58a82';mini.beginPath();mini.arc(70,70,4.5,0,6.2832);mini.fill()};
 const {createHarita}=await import('./src/world/harita.js');
 createHarita({minimap:mini.canvas,roads,yerler:world.yerler,P});
 G.prog=0;G.lap=1;G.lapTime=0;place(bas.x,bas.z)}
return{get built(){return !!world},load(){return job||(job=start().catch(e=>{job=null;throw e}))}}})();
