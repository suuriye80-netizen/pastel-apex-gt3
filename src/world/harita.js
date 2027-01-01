// Büyük harita: mini haritaya dokun ya da M. Sürükle: kaydır, tekerlek / iki parmak / + -: yakınlaştır.
export function createHarita({ minimap, roads, yerler, P, base='/data/'+(typeof location!=='undefined' && new URLSearchParams(location.search).get('harita')==='kilis' ? 'kilis' : 'kozan')+'/full/' }) {
  const el=document.createElement('div');
  el.style.cssText='position:fixed;inset:0;z-index:200;display:none;background:#eef0e6;touch-action:none';
  const c=document.createElement('canvas'); c.style.cssText='width:100%;height:100%;display:block'; el.appendChild(c);
  const bar=document.createElement('div'); bar.style.cssText='position:absolute;top:10px;right:10px;display:flex;gap:6px'; el.appendChild(bar);
  document.body.appendChild(el);
  const g=c.getContext('2d');
  let acik=false, olcek=.08, mx=0, mz=0, genel=null, zaman=0;
  const dugme=(yazi,fn)=>{ const b=document.createElement('button'); b.textContent=yazi;
    b.style.cssText='font:bold 16px sans-serif;min-width:44px;height:44px;border:0;border-radius:10px;background:#2d3748;color:#fff';
    b.onclick=fn; bar.appendChild(b); };
  const yakinlas=k=>{ olcek=Math.max(.012,Math.min(2,olcek*k)); ciz(); };
  dugme('+',()=>yakinlas(1.5)); dugme('−',()=>yakinlas(1/1.5));
  dugme('Aracım',()=>{ mx=P.x; mz=P.z; ciz(); }); dugme('✕',()=>ac(false));
  function ciz() {
    if (!acik) return;
    const d=Math.min(2,window.devicePixelRatio||1), W=el.clientWidth, H=el.clientHeight;
    if (c.width!==W*d || c.height!==H*d) { c.width=W*d; c.height=H*d; }
    g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,W,H);
    const X=x=>(x-mx)*olcek+W/2, Y=z=>(z-mz)*olcek+H/2;
    const cizgi=(pts,fx,fz)=>{ g.beginPath(); pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](X(fx(p)),Y(fz(p)))); g.stroke(); };
    g.lineCap=g.lineJoin='round';
    g.strokeStyle='#8a8f9c'; g.lineWidth=1.5; if (genel) for (const r of genel) cizgi(r,p=>p[0],p=>p[1]);
    g.strokeStyle='#4a5266'; g.lineWidth=Math.max(1,6*olcek); for (const {pts} of roads.paths) cizgi(pts,p=>p.x,p=>p.z);
    g.font='bold 12px sans-serif'; g.textAlign='center';
    const dolu=[];                              // üst üste binen isimleri atla
    for (const y of yerler) { const x=X(y.x), z=Y(y.z);
      if (x<0||x>W||z<0||z>H || dolu.some(([a,b])=>Math.abs(a-x)<90&&Math.abs(b-z)<16)) continue;
      dolu.push([x,z]); g.fillStyle='#3f6b3a'; g.fillRect(x-2,z-2,4,4);
      g.lineWidth=3; g.strokeStyle='#eef0e6'; g.strokeText(y.ad,x,z-6); g.fillStyle='#1f2933'; g.fillText(y.ad,x,z-6); }
    // araç oku
    g.save(); g.translate(X(P.x),Y(P.z)); g.rotate(-P.yaw);
    g.fillStyle='#e5484d'; g.strokeStyle='#fff'; g.lineWidth=2;
    g.beginPath(); g.moveTo(0,-13); g.lineTo(9,10); g.lineTo(0,5); g.lineTo(-9,10); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.fillStyle='#1f2933'; g.textAlign='left'; g.fillRect(12,H-22,1000*olcek,3); g.fillText('1 km',12,H-28);
    g.fillText('© OpenStreetMap katkıcıları',12,20);
  }
  function ac(v) {
    acik=v; el.style.display=v?'block':'none'; clearInterval(zaman);
    if (!v) return;
    mx=P.x; mz=P.z; ciz(); zaman=setInterval(ciz,200);
    if (!genel) fetch(base+'harita.json').then(r=>r.ok?r.json():null).then(j=>{ if (j) { genel=j.yollar; ciz(); } }).catch(()=>{});
  }
  const parmak=new Map();
  c.addEventListener('pointerdown',e=>{ c.setPointerCapture(e.pointerId); parmak.set(e.pointerId,[e.clientX,e.clientY]); });
  c.addEventListener('pointermove',e=>{ const o=parmak.get(e.pointerId); if (!o) return;
    const n=[e.clientX,e.clientY], diger=[...parmak].find(([id])=>id!==e.pointerId);
    parmak.set(e.pointerId,n);
    if (diger) { const [a,b]=diger[1], once=Math.hypot(o[0]-a,o[1]-b); if (once) yakinlas(Math.hypot(n[0]-a,n[1]-b)/once); }
    else { mx-=(n[0]-o[0])/olcek; mz-=(n[1]-o[1])/olcek; ciz(); } });
  for (const t of ['pointerup','pointercancel']) c.addEventListener(t,e=>parmak.delete(e.pointerId));
  c.addEventListener('wheel',e=>{ e.preventDefault(); yakinlas(e.deltaY<0?1.2:1/1.2); },{passive:false});
  minimap.style.pointerEvents='auto'; minimap.style.cursor='pointer';
  minimap.addEventListener('pointerdown',()=>ac(true));
  addEventListener('keydown',e=>{ if (e.code==='KeyM') ac(!acik); else if (e.code==='Escape' && acik) ac(false); });
}
