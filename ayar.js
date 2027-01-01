// Sürüş ayarları: değerleri değiştirip sayfayı yenile
(function(){
const SPD=1;      // aynı km/h ile alınan yol çarpanı (tutuş da aynı oranda artar)
const TURN=1;     // genel dönüş keskinliği
const BTURN=0;    // fren yaparken ek direksiyon açısı
// fren gücü ve fren+direksiyon ayarı artık index.html'de: BRK, TB, TRAIL, TRAILR
let eksik=0;
function patch(fn,list){
  let s=fn.toString();
  for(const [a,b] of list){ if(!s.includes(a)){eksik++;console.warn('ayar.js bulunamadı:',a)} s=s.replace(a,()=>b) }
  return (0,eval)('('+s+')');
}
physics=patch(physics,[
 ['const TG=MUK<1?Math.min(.97,MUK*1.5):1.12;',`const TG=(MUK<1?Math.min(.97,MUK*1.5):1.12)*${SPD};`],
 ['let lock=Math.min(.5,L*amax/Math.max(uu,1)+.085);',`let lock=Math.min(.68,(L*amax/Math.max(uu,1)+.085)*${TURN}*(1+${BTURN}*brk));`],
 ['dX=M*P.sax*hc/L/2,dY=M*P.say*hc/TRK;',`dX=M*P.sax*hc/L/2/${SPD},dY=M*P.say*hc/TRK/${SPD};`],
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