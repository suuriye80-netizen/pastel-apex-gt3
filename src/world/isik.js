// Tek seferlik ortam ışığı (IBL) ve gölge yumuşatma. Açılışta bir kez çağrılır.
export function kurIsik(THREE, renderer, scene, sun, mobile) {
  // bulutlu yayla göğü: dosya yok, küçük bir kubbeden üretilir
  const geo=new THREE.SphereGeometry(50,32,16), p=geo.attributes.position, cols=[];
  const ust=new THREE.Color(0x7f9bbd), ufuk=new THREE.Color(0xc3cfda), yer=new THREE.Color(0x4a4a32), c=new THREE.Color();
  for (let i=0;i<p.count;i++) {
    const h=p.getY(i)/50, bulut=.06*Math.max(0,Math.sin(p.getX(i)*.23)*Math.sin(p.getZ(i)*.19+h*6));
    if (h<0) c.copy(ufuk).lerp(yer,Math.min(1,-h*5)); else c.copy(ufuk).lerp(ust,Math.pow(h,.6)).offsetHSL(0,0,bulut);
    cols.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide}), gok=new THREE.Scene();
  gok.add(new THREE.Mesh(geo,mat));
  const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(gok,.04).texture;
  pmrem.dispose(); geo.dispose(); mat.dispose();
  scene.traverse(o=>{ if (o.material) [].concat(o.material).forEach(m=>{ if (m.isMeshStandardMaterial) m.envMapIntensity=.55; }); });
  // gölge: telefonda mevcut filtre kalır (FPS için)
  if (!mobile) renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const s=sun.shadow, n=mobile?1024:2048;
  s.mapSize.set(n,n); s.bias=-.0002; s.normalBias=.06;
  if (s.map) { s.map.dispose(); s.map=null; }
}
