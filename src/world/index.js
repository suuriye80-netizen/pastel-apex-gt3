import { createRoads } from './roadSpline.js';
import { createRings } from './demRings.js';
import { createFoliage } from './foliage.js';
import { createBuildings } from './buildings.js';
import { createKarolar } from './karolar.js';
import { createUzak } from './uzak.js';
import { addDetay } from './detay.js';
import { applyYayla } from './yaylaPreset.js';
export async function createKozanWorld(THREE, { renderer, scene, camera, mobile=false, preset=true, base='/data/'+(typeof location!=='undefined' && new URLSearchParams(location.search).get('harita')==='kilis' ? 'kilis' : 'kozan')+'/' }) {
  const roads=createRoads(THREE), bld=createBuildings(THREE), binalar=new Map(), root=new THREE.Group(), evGrup=new THREE.Group();
  let rings=null, fol=null;
  const tumEvler=()=>[...binalar.values()].flatMap(b=>b.list);
  const degisti=()=>{ if (rings) { rings.yenile(); fol.yenile(tumEvler()); } };
  const bekleyenEv=[];                       // yükseklik hazır olunca kurulacak binalar
  // evin kenarları boyunca 4 m'de bir bak: hiçbir noktası yola / kaldırıma girmesin
  const yolda=b=>{
    const c=Math.cos(b.yaw), s=Math.sin(b.yaw), nx=Math.max(1,Math.ceil(b.width/4)), nz=Math.max(1,Math.ceil(b.depth/4));
    for (let i=0;i<=nx;i++) for (let j=0;j<=nz;j++) {
      const u=(i/nx-.5)*b.width, v=(j/nz-.5)*b.depth, q=roads.nearest(b.x+u*c+v*s, b.z-u*s+v*c, 20);
      if (q.d < q.w/2+(q.urban?2.6:1)) return true;
    }
    return false;
  };
  // sonradan yüklenen komşu karonun yolu, kurulmuş evlerin içinden geçebilir
  const komsuDuzelt=k=>{
    const [i,j]=k.split('_').map(Number), T=2048;
    const yakin=b=>b.x>i*T-40 && b.x<(i+1)*T+40 && b.z>j*T-40 && b.z<(j+1)*T+40;
    for (const [kk,e] of [...binalar]) {
      if (kk===k) continue;
      const kalan=e.list.filter(b=>!yakin(b) || !yolda(b));
      if (kalan.length===e.list.length) continue;
      evGrup.remove(e.g); bld.free(e.g);
      const g=bld.build(kalan, rings); evGrup.add(g); binalar.set(kk,{list:kalan,g});
    }
  };
  const evKur=(k,ham)=>{
    const tum=ham.filter(b=>!yolda(b));
    // telefonda karo başına en büyük 700 bina
    const list=mobile && tum.length>700 ? [...tum].sort((a,b)=>b.width*b.depth-a.width*a.depth).slice(0,700) : tum; const g=bld.build(list, rings); evGrup.add(g); binalar.set(k,{list,g}); };
  const karolar=await createKarolar(base+'full/', mobile, {
    ekle(k,v){ roads.add(k,v.roads,v.buildings); if (rings) { evKur(k,v.buildings); komsuDuzelt(k); degisti(); } else bekleyenEv.push([k,v.buildings]); },
    sil(k){ roads.remove(k); const b=binalar.get(k); if (b) { evGrup.remove(b.g); bld.free(b.g); binalar.delete(k); } degisti(); }
  });
  // başlangıç yeri: ?yer=Göller gibi (yoksa harita merkezi)
  const ara=(typeof location!=='undefined' && new URLSearchParams(location.search).get('yer')||'').toLocaleLowerCase('tr');
  const yer=ara && karolar.index.yerler.find(y=>y.ad.toLocaleLowerCase('tr').includes(ara));
  const start=yer ? { x:yer.x, z:yer.z } : { x:0, z:0 };
  await karolar.hazirla(start.x, start.z);
  rings=createRings(THREE, karolar.heightAt, roads, karolar.hazir, karolar.ortu);
  rings.ortu=karolar.ortu;
  bekleyenEv.forEach(([k,list])=>evKur(k,list));
  // şehir dışındaki yollar eski çatlaklı asfalt ve kızıl toprak banketle
  addDetay(THREE, root, { paths:[] }, { children:[{material:roads.eski},{material:roads.eskiBanket}] }, null, mobile);
  fol=createFoliage(THREE,rings,roads,mobile,tumEvler());
  const uzak=createUzak(THREE,karolar,mobile);
  root.add(rings.group, roads.group, fol.group, evGrup, uzak.group); scene.add(root);
  const restore=preset?applyYayla(THREE,renderer,scene,camera):()=>{};
  return {
    root, roads, start, ortu:karolar.ortu, yerler:karolar.index.yerler, heightAt:(x,z)=>rings.heightAt(x,z),
    update(x,z){ karolar.update(x,z); rings.update(x,z); fol.update(x,z); uzak.update(x,z);
      for (const g of evGrup.children) bld.gorunum(g,x,z,mobile); },
    shiftOrigin(ox,oz){ root.position.set(-ox,0,-oz); },
    dispose(){ scene.remove(root); restore(); rings.dispose(); fol.dispose(); uzak.dispose(); bld.dispose(); roads.dispose(); }
  };
}
