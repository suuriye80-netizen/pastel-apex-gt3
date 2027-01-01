// Test virajı: yalnız |x|<ZONE arasındaki yol kenarını ayrıntılandırır.
const ZONE=150;
export function addDetay(THREE, root, roads, road, heightAt, mobile){
  let s=7; const R=()=>(s=(s*16807)%2147483647)/2147483647;
  const tex=(n,draw)=>{const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t};
  const specks=(x,n,count,cols,max)=>{for(let i=0;i<count;i++){x.fillStyle=cols[i%cols.length];const r=1+R()*max;x.fillRect(R()*n,R()*n,r,r)}};
  // yol: çatlaklı, yamalı asfalt ve kırmızımsı toprak banket
  const zemin=(mat,draw)=>{const t=tex(512,draw);t.wrapT=THREE.RepeatWrapping;mat.map.dispose();mat.map=t;mat.needsUpdate=true};
  zemin(road.children[0].material,(x,n)=>{x.fillStyle='#67645f';x.fillRect(0,0,n,n);specks(x,n,9000,['#6f6b66','#5e5b57','#75716b'],1);
    for(const c of [140,372]){const g=x.createLinearGradient(c-55,0,c+55,0);g.addColorStop(0,'rgba(30,28,28,0)');g.addColorStop(.5,'rgba(30,28,28,.14)');g.addColorStop(1,'rgba(30,28,28,0)');x.fillStyle=g;x.fillRect(c-55,0,110,n)}
    x.strokeStyle='rgba(30,26,24,.3)';for(let i=0;i<4;i++){let a=R()*n,b=R()*n;x.beginPath();x.moveTo(a,b);for(let k=0;k<5;k++)x.lineTo(a+=R()*12-6,b+=R()*30);x.stroke()}
    for(const [e,d] of [[0,1],[n,-1]]){const g=x.createLinearGradient(e,0,e+d*40,0);g.addColorStop(0,'rgba(132,104,82,.9)');g.addColorStop(1,'rgba(132,104,82,0)');x.fillStyle=g;x.fillRect(Math.min(e,e+d*40),0,40,n)}});
  zemin(road.children[1].material,(x,n)=>{x.fillStyle='#96674d';x.fillRect(0,0,n,n);specks(x,n,9000,['#a0775c','#8a5f47','#9c8a76'],2)});
  const blades=tex(128,(x,n)=>{for(let i=0;i<90;i++){const b=6+R()*116;x.fillStyle=['#8d9a5a','#a6ad72','#6f8246','#b9b27c'][i%4];x.beginPath();x.moveTo(b-2,n);x.lineTo(b+R()*30-15,R()*90);x.lineTo(b+2,n);x.fill()}});
  const leaves=tex(256,(x,n)=>{for(let i=0;i<900;i++){const a=R()*6.283,r=Math.sqrt(R())*118;x.fillStyle=['#3f5a2a','#54722f','#6d8a3a','#2f4522'][i%4];x.beginPath();x.ellipse(n/2+Math.cos(a)*r,n/2+Math.sin(a)*r,7,4,R()*3,0,6.283);x.fill()}});
  const cards=(w,h,y,n)=>{const pos=[],uv=[];for(let k=0;k<n;k++){const g=new THREE.PlaneGeometry(w,h).rotateY(k*Math.PI/n).translate(0,y,0).toNonIndexed();pos.push(...g.attributes.position.array);uv.push(...g.attributes.uv.array);g.dispose()}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));return g};
  const leafy=map=>new THREE.MeshLambertMaterial({map,alphaTest:.5,side:THREE.DoubleSide});
  const pts=roads.paths.flatMap(p=>p.pts.filter(q=>Math.abs(q.x)<ZONE).map(q=>({x:q.x,y:q.y,z:q.z,w:p.w})));
  if(!pts.length)return;
  const o=new THREE.Object3D();
  // yoldan min..max metre uzağa serp; pow>1 yola yakını yoğunlaştırır
  const scatter=(geo,mat,count,min,max,pow,size)=>{const m=new THREE.InstancedMesh(geo,mat,count);let n=0;
    for(let i=0;i<count*3&&n<count;i++){const p=pts[(R()*pts.length)|0],off=p.w/2+min+Math.pow(R(),pow)*(max-min),a=R()*6.283,x=p.x+Math.cos(a)*off,z=p.z+Math.sin(a)*off;
      const q=roads.nearest(x,z),e=q.d-q.w/2;if(e<min)continue;
      o.position.set(x,e<1.6?q.y+.03-.35*e/1.6:heightAt(x,z),z);o.rotation.y=R()*6.283;o.scale.setScalar(size*(.7+R()*.6));o.updateMatrix();m.setMatrixAt(n++,o.matrix)}
    m.count=n;m.frustumCulled=false;m.userData.keep=true;m.receiveShadow=true;root.add(m);return m};
  scatter(cards(1,.55,.25,2),leafy(blades),mobile?2500:9000,.7,16,1.8,1);
  const trees=mobile?150:420;
  s=99;const trunk=scatter(new THREE.CylinderGeometry(.12,.22,6,5,1,true).translate(0,3,0),new THREE.MeshLambertMaterial({color:0x6b5a48}),trees,8,45,1.3,1);
  s=99;const crown=scatter(cards(5,5.5,6.5,3),leafy(leaves),trees,8,45,1.3,1); // aynı tohum: taç gövdeye oturur
  const bush=scatter(cards(3,2.4,1,3),leafy(leaves),mobile?120:400,6,30,1.2,1);
  if(!mobile){trunk.castShadow=crown.castShadow=bush.castShadow=true;
    crown.customDepthMaterial=bush.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:leaves,alphaTest:.5})}
  // viraj variller
  const varil=new THREE.CylinderGeometry(.34,.34,.95,14),vm=new THREE.MeshLambertMaterial({color:0x8e9299});
  const mid=pts.reduce((a,b)=>Math.abs(b.x-25)<Math.abs(a.x-25)?b:a);
  for(const dx of [0,3]){const b=new THREE.Mesh(varil,vm),x=mid.x+dx,z=mid.z-mid.w/2-.9;b.position.set(x,mid.y+.45,z);b.userData.keep=true;b.castShadow=true;root.add(b)}
}
