// Sürüş ayarları: değerleri değiştirip sayfayı yenile
(function(){
const SPD=1.5;    // aynı km/h ile alınan yol çarpanı (tutuş da aynı oranda artar)
const TURN=1.12;  // genel dönüş keskinliği
const BGRIP=1.3;  // fren gücü
const BTURN=.25;  // fren yaparken ek direksiyon açısı
const TRAIL=.32;  // fren + direksiyonda ön fren payından dönüşe aktarılan
const TRAILR=.14; // fren + direksiyonda arkanın dönüşe yardımı
let eksik=0;
function patch(fn,list){
  let s=fn.toString();
  for(const [a,b] of list){ if(!s.includes(a)){eksik++;console.warn('ayar.js bulunamadı:',a)} s=s.replace(a,()=>b) }
  return (0,eval)('('+s+')');
}
physics=patch(physics,[
 ['lock=.5/(1+(ua/16)**2)+.012;',`lock=Math.min(.68,(.5/(1+(ua/16)**2)+.012)*${SPD*TURN}*(1+${BTURN}*inp.brk));`],
 ['const mu=[1.85,1.5,.5][P.surf]',`const mu=[1.85,1.5,.5][P.surf]*${SPD}`],
 ['const n=6,h=dt/n;','const n=10,h=dt/n;'],
 ['W*B/L+df*.45-M*P.ax*H/L',`W*B/L+df*.45-M*P.ax*H/L/${SPD}`],
 ['W*A/L+df*.55+M*P.ax*H/L',`W*A/L+df*.55+M*P.ax*H/L/${SPD}`],
 ['let bf=brk*BRK*.72,br=brk*BRK*.28;',`let bf=brk*BRK*${BGRIP*.72},br=brk*BRK*${BGRIP*.28};const blf=lf*${BGRIP},blr=lr*${BGRIP},bk=brk>.01?${BGRIP}:1;`],
 ['const rb=(.6-.22*STAB*tb)*lr;','const rb=(.6-.22*STAB*tb)*blr;'],
 ['const cf=(.88-TB*tb)*lf;',`const cf=(.88-Math.max(TB,${TRAIL})*tb)*blf;`],
 ['Math.min(bf,lf);','Math.min(bf,blf);'],
 ['const fxt=clamp(fxf+fdf,-lf,lf),fxr=clamp(fdr-sg*Math.min(br+(inp.hb?9000:0),lr),-lr,lr);',
  'const fxt=clamp(fxf+fdf,-blf,blf),fxr=clamp(fdr-sg*Math.min(br+(inp.hb?9000:0),inp.hb?lr:blr),-blr,blr);'],
 ['const fyf=fy(af,lf,fxt,1),fyr=fy(ar,lr,fxr,inp.hb?.35:1.12-TRAILR*tb*(1-STAB)+.1*STAB*brk);',
  `const fyf=fy(af,lf,fxt/bk,1+.15*tb),fyr=fy(ar,lr,inp.hb?fxr:fxr/bk,inp.hb?.35:1.12-${TRAILR}*tb*(1-STAB)+.1*STAB*brk);`],
 ['P.x+=(-sn2*P.u+cs*P.v)*h;P.z+=(-cs*P.u-sn2*P.v)*h}',`P.x+=(-sn2*P.u+cs*P.v)*h*${SPD};P.z+=(-cs*P.u-sn2*P.v)*h*${SPD}}`]
]);
visuals=patch(visuals,[['const roll=P.u*dt/WR;',`const roll=P.u*${SPD}*dt/WR;`]]);
if(eksik)setTimeout(()=>toast('ayar.js: '+eksik+' ayar uygulanamadı'),500);
// Kademeli direksiyon
const DON=2;      // tam kırmaya gidiş hızı (2 = yaklaşık 0,5 sn; küçüldükçe yavaşlar)
const TOPLA=5;    // tuşu bırakınca düzelme hızı
let d=0;
const oku=readInput;
readInput=function(dt){
  oku(dt);
  const h=inp.steer, v=(h===0||h*d<0)?TOPLA:DON;
  d+=clamp(h-d,-v*dt,v*dt);
  inp.steer=d;
};
})();