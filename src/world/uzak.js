// Uzak ormanlar: ağaç başına 2 üçgen, karo başına tek çizim. Ekran dışındaki karo hiç çizilmez.
import { hash } from './types.js';
export function createUzak(THREE, karolar, mobile) {
  const T=karolar.index.tile, R=mobile?1:2, ADIM=mobile?32:24, YAKIN=mobile?145:215;
  const c=document.createElement('canvas'); c.width=128; c.height=128; const x=c.getContext('2d');
  for (const [cx,taban,boy,gen] of [[30,128,88,26],[96,128,96,28],[64,128,124,34]]) {   // küçük ağaç öbeği
    for (let k=0;k<6;k++) { const y=taban-boy*.12-k*boy*.14, g=gen*(1-k/7);
      x.fillStyle=k%2?'#2f4a26':'#38552b'; x.beginPath(); x.moveTo(cx-g,y); x.lineTo(cx,y-boy*.3); x.lineTo(cx+g,y); x.fill(); }
  }
  const map=new THREE.CanvasTexture(c);
  const mat=new THREE.MeshBasicMaterial({ map, alphaTest:.5, color:0xc8d2b8 });
  mat.onBeforeCompile=sh=>{ sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',
    `vec3 ip=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
     vec3 cp=-(viewMatrix[3].xyz*mat3(viewMatrix)); vec2 d=normalize(cp.xz-ip.xz+1e-4);
     float g=smoothstep(${(YAKIN-40).toFixed(1)},${YAKIN.toFixed(1)},distance(cp.xz,ip.xz));
     vec3 wp=ip+(vec3(d.y,0.,-d.x)*transformed.x*length(instanceMatrix[0].xyz)+vec3(0.,transformed.y*length(instanceMatrix[1].xyz),0.))*g;
     vec4 mvPosition=viewMatrix*vec4(wp,1.); gl_Position=projectionMatrix*mvPosition;`); };
  const group=new THREE.Group(), var_=new Map(), o=new THREE.Object3D(), renk=new THREE.Color();
  function kur(i,j) {
    const cx=(i+.5)*T, cz=(j+.5)*T, n=Math.floor(T/ADIM), yer=[];
    for (let a=0;a<n;a++) for (let b=0;b<n;b++) {
      const wx=i*T+(a+hash(a+i*131,b+j*57))*ADIM, wz=j*T+(b+hash(b+j*91,a+i*17))*ADIM, s=karolar.ortu(wx,wz);
      if (s===10 || (s===20 && hash(wx,wz)>.8)) yer.push(wx,wz);
    }
    let m=null;
    if (yer.length) {
      const geo=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
      geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,karolar.heightAt(cx,cz),0), T*1.1);
      m=new THREE.InstancedMesh(geo,mat,yer.length/2); m.position.set(cx,0,cz); m.userData.keep=true;
      for (let k=0;k<yer.length/2;k++) { const wx=yer[2*k], wz=yer[2*k+1], h=hash(wx,wz);
        o.position.set(wx-cx, karolar.heightAt(wx,wz)-1, wz-cz); o.scale.set(13+h*8, 12+h*9, 1); o.updateMatrix();
        m.setMatrixAt(k,o.matrix); m.setColorAt(k,renk.setScalar(.78+hash(wz,wx)*.3)); }
      group.add(m);
    }
    var_.set(i+'_'+j,m);
  }
  const sil=k=>{ const m=var_.get(k); if (m) { group.remove(m); m.geometry.dispose(); m.dispose(); } var_.delete(k); };
  let son='';
  function update(px,pz) {
    const ci=Math.floor(px/T), cj=Math.floor(pz/T), simdi=ci+'_'+cj;
    if (simdi!==son) { son=simdi; for (const k of var_.keys()) { const [i,j]=k.split('_').map(Number); if (Math.max(Math.abs(i-ci),Math.abs(j-cj))>R) sil(k); } }
    for (let r=0;r<=R;r++) for (let i=ci-r;i<=ci+r;i++) for (let j=cj-r;j<=cj+r;j++)
      if (!var_.has(i+'_'+j) && karolar.ortu((i+.5)*T,(j+.5)*T)!==null) { kur(i,j); return; }   // karede en çok 1 karo
  }
  return { group, update, dispose(){ for (const k of [...var_.keys()]) sil(k); mat.dispose(); map.dispose(); } };
}
