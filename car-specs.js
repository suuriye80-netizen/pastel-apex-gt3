// Sınıf profilleri + fizik yamaları. ayar.js'den SONRA, viraj-blur.js'den ÖNCE yüklenir.
(function(){
// aero: downforce katsayısı | aon: ön aero payı | mu: tutuş | ap: tepe kayma | C: lastik eğrisi (küçük = limit daha yumuşak)
// om: yük transferi hızı | hc: ağırlık merkezi (m) | fren: ön fren payı | eb: motor freni | sht: vites süresi (s)
// yol: km/h başına alınan yol (1 = gerçek) | cam: kamera sıkılığı | susp: gövde yayı
const S=window.CAR_SPECS={
 f1:{aero:3.7,aon:.45,mu:1.04,ap:.085,C:1.45,om:32,hc:.27,fren:.58,eb:1.6,sht:.06,stab:0,yol:1,cam:14,
  susp:{hz:5.5,son:.7,yat:.0007,maxYat:.014,dal:.0004,maxDal:.008,tit:.018,titHz:17,kick:.42}},
 gt3:{aero:1.7,aon:.41,mu:.93,ap:.1,C:1.35,om:25,hc:.36,fren:.61,eb:1.35,sht:.1,stab:.45,yol:1,cam:12,
  susp:{hz:4.4,son:.72,yat:.0009,maxYat:.018,dal:.0007,maxDal:.012,tit:.012,titHz:16,kick:.36}},
 stock:{aero:null,aon:.44,mu:1,ap:.1,C:1.4,om:null,hc:null,fren:.62,eb:1,sht:null,stab:null,yol:1.5,cam:5}
};
for(const k in S)S[k].B=Math.tan(Math.PI/(2*S[k].C));
window.SP=S.f1;window.FZ=[0,0,0,0];window.WXs=[0,0,0,0];window.WYs=[-.825,.825,-.825,.825];
window.DRV={a:[0,1,2,3],f:[0,1],r:[2,3]};window.CF=[0,0];
let eksik=0;
function patch(fn,list){let s=fn.toString();
 for(const [a,b] of list){if(!s.includes(a)){eksik++;console.warn('car-specs.js bulunamadı:',a)}s=s.replace(a,()=>b)}
 return (0,eval)('('+s+')')}
const src=physics.toString(), yolEski=src.includes(')*h*1.5;P.z')?'*h*1.5':'*h';
physics=patch(physics,[
 ['WX=[A,A,-B,-B],WY=[-TRK/2,TRK/2,-TRK/2,TRK/2];','WX=WXs,WY=WYs;WX[0]=WX[1]=A;WX[2]=WX[3]=-B;'],
 ['drv=AWD?[0,1,2,3]:FWD?[0,1]:[2,3]','drv=AWD?DRV.a:FWD?DRV.f:DRV.r'],
 ['const n=Math.max(1,Math.ceil(dt/.0015)),h=dt/n;',"const h=document.body.classList.contains('patates')?1/450:1/600;P.acc=(P.acc||0)+dt;const n=Math.floor(P.acc/h);P.acc-=n*h;"],
 ['om=SUS<1?26:15','om=SP.om||(SUS<1?26:15)'],
 ['hc=SUS<1?.36:DFK>1?.3:.5','hc=SP.hc||(SUS<1?.36:DFK>1?.3:.5)'],
 ['const Fz=WX.map((x,i)=>{const f=i<2,','const Fz=FZ;for(let i=0;i<4;i++){const f=i<2,'],
 ['return Math.max(0,(W*(f?B:A)/L+df*(f?.44:.56))/2+(f?-dX:dX)-side*dY*(f?.56:.44))});',
  'Fz[i]=Math.max(0,(W*(f?B:A)/L+df*(f?SP.aon:1-SP.aon))/2+(f?-dX:dX)-side*dY*(f?.56:.44))}'],
 ['if(P.shift<.1){','{'],
 ['*32*Math.abs(ratio)','*32*SP.eb*Math.abs(ratio)'],
 ['let Fx=0,Fy=0,Mz=0,roll=0;','if(thr>0)T*=1-Math.min(1,P.shift/SHT);let Fx=0,Fy=0,Mz=0,roll=0;'],
 ['const kp=.09,ap=.1,','const kp=.09,ap=SP.ap,'],
 ['const mu=MU[i].mu*','const mu=SP.mu*MU[i].mu*'],
 ['Math.sin(1.4*Math.atan(2.08*rho))','Math.sin(SP.C*Math.atan(SP.B*rho))'],
 ['(f?.31:.19)','(f?SP.fren:1-SP.fren)*.5'],
 [`P.x+=(-sn2*P.u+cs*P.v)${yolEski};P.z+=(-cs*P.u-sn2*P.v)${yolEski}}`,
  'P.x+=(-sn2*P.u+cs*P.v)*h*SP.yol;P.z+=(-cs*P.u-sn2*P.v)*h*SP.yol}']
]);
const rollEski=visuals.toString().includes('P.u*1.5*dt/WR')?'P.u*1.5*dt/WR':'P.u*dt/WR';
visuals=patch(visuals,[
 [rollEski,'P.u*SP.yol*dt/WR'],
 ['d*Math.min(1,dt*5)','d*(1-Math.exp(-SP.cam*dt))'],
 ['const f=fwd(P.camYaw),','CF[0]=-Math.sin(P.camYaw);CF[1]=-Math.cos(P.camYaw);const f=CF,']
]);
// Zemin takibi: eğim hızını önceden hesaba katan sönüm (rampada geride kalma/gömülme olmaz)
window.zeminSonum=function(dt,y,pt,rl){
 const vy=P.u*Math.tan(pt)*SP.yol, hy=y+vy*(P.acc||0); // x/z ile aynı ana taşınmış yükseklik
 if(P.sy===undefined||Math.abs(hy-P.sy)>1.5){P.sy=hy;P.sp=pt;P.sr=rl} // ışınlanma / pist başı
 else{
  const ky=1-Math.exp(-14*dt),ka=1-Math.exp(-16*dt);
  P.sy+=vy*dt;P.sy+=(hy-P.sy)*ky;
  P.sp+=(pt-P.sp)*ka;P.sr+=(rl-P.sr)*ka}
 P.y=P.sy;P.pitchG=P.sp;P.rollG=P.sr};
const core=physics;
physics=function(dt){
 const p=SP=G.car===0?S.f1:G.car===1?S.gt3:S.stock;
 if(p.aero!==null){DFK=p.aero;SHT=p.sht;STAB=p.stab}
 // sabit adımdan artan süre yalnızca görüntü için ileri taşınır (takılma olmasın)
 if(P.ex!==undefined){P.x-=P.ex;P.z-=P.ez}
 core(dt);
 const c=Math.cos(P.yaw),s=Math.sin(P.yaw),t=P.acc*p.yol;
 P.ex=(-s*P.u+c*P.v)*t;P.ez=(-c*P.u-s*P.v)*t;P.x+=P.ex;P.z+=P.ez;
 zeminSonum(dt,P.y,P.pitchG,P.rollG);
 P.frontLoad=FZ[0]+FZ[1];P.rearLoad=FZ[2]+FZ[3];
};
if(eksik)setTimeout(()=>toast('car-specs.js: '+eksik+' yama uygulanamadı'),900);
})();