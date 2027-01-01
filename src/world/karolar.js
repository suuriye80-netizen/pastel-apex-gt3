// data/kozan/full/ karolarını aracın çevresinde yükler ve uzaktakileri siler.
export async function createKarolar(base, mobile, { ekle, sil }) {
  const get = async f => { const r=await fetch(base+f); if(!r.ok) throw new Error(f+' '+r.status); return r; };
  const ix = await (await get('index.json')).json(), T=ix.tile, N=ix.n, S=T/(N-1);
  const R = mobile?1:2;            // yol ve bina yarıçapı (karo)
  const DEM = 2;                   // arazi halkaları (±3840 m) için gereken yarıçap
  const dem=new Map(), veri=new Map(), ortuler=new Map(), acik=new Set(), bekleyen=new Map();
  let sabit=null;                  // başlangıç bölgesi hiç silinmez (yarış başlangıcı)
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const no = v => Math.floor(v/T);
  function cevre(x,z,r) {
    const out=[];
    for (let i=no(x)-r;i<=no(x)+r;i++) for (let j=no(z)-r;j<=no(z)+r;j++)
      if (i>=ix.i0 && i<=ix.i1 && j>=ix.j0 && j<=ix.j1) out.push({i,j,k:i+'_'+j,u:(i-no(x))**2+(j-no(z))**2});
    return out.sort((a,b)=>a.u-b.u);
  }
  function yukle(k) {
    if (dem.has(k)) return null;
    if (!bekleyen.has(k)) bekleyen.set(k, Promise.all([get(`t_${k}.bin`).then(r=>r.arrayBuffer()), get(`t_${k}.json`).then(r=>r.json()),
        get(`o_${k}.bin`).then(r=>r.arrayBuffer()).catch(()=>null)])        // orman verisi isteğe bağlı
      .then(([b,j,o])=>{ dem.set(k,new Float32Array(b)); veri.set(k,j); if (o) ortuler.set(k,new Uint8Array(o)); })
      .catch(e=>console.warn('karo',k,e.message))
      .finally(()=>bekleyen.delete(k)));
    return bekleyen.get(k);
  }
  function heightAt(x,z) {
    x=clamp(x, ix.i0*T, (ix.i1+1)*T-.01); z=clamp(z, ix.j0*T, (ix.j1+1)*T-.01);
    const d=dem.get(no(x)+'_'+no(z)); if (!d) return 0;
    const u=(x-no(x)*T)/S, v=(z-no(z)*T)/S, i=Math.min(N-2,u|0), j=Math.min(N-2,v|0), fx=u-i, fz=v-j, k=j*N+i;
    return (d[k]*(1-fx)+d[k+1]*fx)*(1-fz) + (d[k+N]*(1-fx)+d[k+N+1]*fx)*fz;
  }
  function ortu(x,z) {             // ESA WorldCover sınıfı; veri yoksa null
    const o=ortuler.get(no(x)+'_'+no(z)); if (!o) return null;
    return o[Math.floor((z/T-no(z))*128)*128+Math.floor((x/T-no(x))*128)];
  }
  const hazir = (x,z) => cevre(x,z,DEM).every(c=>dem.has(c.k));
  function ac(k) { acik.add(k); ekle(k, veri.get(k)); }
  async function hazirla(x,z) {    // açılışta: her şey gelene kadar bekle
    sabit={x,z};
    await Promise.all(cevre(x,z,DEM).map(c=>yukle(c.k)));
    if (!hazir(x,z)) throw new Error('Karolar yüklenemedi');
    for (const c of cevre(x,z,R)) if (!acik.has(c.k)) ac(c.k);
  }
  let son='', sayac=0;
  function update(x,z) {
    const simdi=no(x)+'_'+no(z);
    if (simdi!==son || ++sayac>120) {          // karo değişince (ve arada bir, hatalıları yeniden dene)
      son=simdi; sayac=0;
      for (const c of cevre(x,z,DEM+1)) yukle(c.k);
      const tut=(k,r)=>{ const [i,j]=k.split('_').map(Number);
        const yakin=(p,q,m)=>Math.max(Math.abs(i-no(p)),Math.abs(j-no(q)))<=m;
        return yakin(x,z,r) || (sabit && yakin(sabit.x,sabit.z,r)); };
      for (const k of acik) if (!tut(k,R)) { acik.delete(k); sil(k); }
      for (const k of dem.keys()) if (!tut(k,DEM+2)) { dem.delete(k); veri.delete(k); ortuler.delete(k); }
    }
    for (const c of cevre(x,z,R)) if (!acik.has(c.k) && dem.has(c.k)) { ac(c.k); break; } // kare başına en çok 1
  }
  return { index:ix, heightAt, ortu, hazir, hazirla, update };
}
