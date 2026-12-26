// Mobil direksiyon + yol tutuşuna göre direksiyon yardımı
// index.html içinde EN SONA eklenir: <script src="direksiyon.js"></script>
(function(){
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem('pa_'+k));return v??d}catch(e){return d}},
save=(k,v)=>{try{localStorage.setItem('pa_'+k,JSON.stringify(v))}catch(e){}};
let mode=load('stw',0),help=load('stas',1); // mode: 0 buton, 1 direksiyon / help: 0 kapalı, 1 normal, 2 güçlü
const MAXA=120; // direksiyonun bir yana en fazla dönüşü (derece)

const css=document.createElement('style');
css.textContent=`
#wheel{display:none;width:clamp(140px,calc(100vw - 230px),210px);aspect-ratio:1;pointer-events:auto;touch-action:none;filter:drop-shadow(0 6px 14px rgba(45,65,90,.25))}
#wheel svg{width:100%;height:100%;display:block;will-change:transform}
#wheel .rim{fill:none;stroke:#2b303a;stroke-width:15}
#wheel .grip{fill:none;stroke:#34d399;stroke-width:4}
@media(max-width:640px){#touch.stw .gas{width:70px}#touch.stw .frn{width:62px}#touch.stw .gs{width:40px}}
#touch.stw #wheel{display:block}
#touch.stw #tL,#touch.stw #tR{display:none}`;
document.head.appendChild(css);

const wheel=document.createElement('div');wheel.id='wheel';
wheel.innerHTML=`<svg viewBox="0 0 120 120" aria-label="Direksiyon">
<circle cx="60" cy="60" r="50" fill="rgba(255,255,255,.3)"/><circle class="rim" cx="60" cy="60" r="50"/>
<circle class="grip" cx="60" cy="60" r="50"/>
<path d="M12 57 Q60 44 108 57 L108 68 Q78 66 68 76 L66 108 L54 108 L52 76 Q42 66 12 68Z" fill="#2b303a"/>
<circle cx="60" cy="64" r="11" fill="#fb7185"/><rect x="57" y="2" width="6" height="16" rx="2" fill="#fbbf24"/></svg>`;
document.getElementById('tL').parentNode.prepend(wheel);
const svg=wheel.firstElementChild,grip=svg.querySelector('.grip');

// --- parmakla çevirme
let pid=null,prevA=0,ang=0;
const angle=e=>{const r=wheel.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI};
wheel.addEventListener('pointerdown',e=>{if(pid!==null)return;e.preventDefault();pid=e.pointerId;prevA=angle(e);try{wheel.setPointerCapture(pid)}catch(x){}});
wheel.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;const a=angle(e);let d=a-prevA;d=((d+540)%360)-180;prevA=a;ang=clamp(ang+d,-MAXA,MAXA)});
['pointerup','pointercancel','lostpointercapture'].forEach(t=>wheel.addEventListener(t,e=>{if(e.pointerId===pid)pid=null}));

// --- yardım: direksiyonu lastiklerin tutuşuna göre sınırlar ve düzeltir
let counter=0,cut=0,shown=0;
const read=readInput;
readInput=function(dt){
 read(dt);
 if(!mode||G.menu){ang=0;pid=null;counter=cut=0;return}
 // parmak kalkınca ortaya döner; hız arttıkça daha çabuk
 if(pid===null)ang-=ang*Math.min(1,dt*(5+P.kmh/30));
 const k=inp.keys;if(k.KeyA||k.KeyD||k.ArrowLeft||k.ArrowRight)return;
 const x=ang/MAXA,raw=Math.sign(x)*Math.pow(Math.abs(x),1.25); // ortada hassas
 let out=raw,tc=0,tk=0;
 if(help&&P.u>8){
  const str=help===2?1:.6,uu=P.u*P.u,TG=MUK<1?Math.min(.97,MUK*1.5):1.12,g=9.81+DFK*uu/M;
  const beta=Math.atan2(P.v,P.u+1),lock=Math.min(.5,L*1.7*TG*g/uu+.085);
  // 1) tutuş sınırından fazla direksiyon verme
  const cap=Math.min(.5,L*(help===2?1.2:1.4)*TG*g/uu+.075);
  out=raw*Math.min(1,cap/lock);
  // 2) arka kayınca kontra
  const slide=Math.sign(beta)*Math.max(0,Math.abs(beta)-.06);
  tc=clamp(slide*str/Math.min(.5,lock+Math.abs(beta)),-1,1);
  // 3) ön lastikler kayınca direksiyonu biraz aç
  if(P.a&&Math.abs(beta)<.1)tk=clamp(((Math.abs(P.a[0])+Math.abs(P.a[1]))/2-.11)*4,0,.45)*str;
 }
 counter+=(tc-counter)*Math.min(1,dt*12);cut+=(tk-cut)*Math.min(1,dt*8);
 const base=out*(1-cut);
 inp.steer=clamp(base+counter,-1,1);
 shown=clamp(raw*(1-cut)+counter,-1,1); // direksiyon görseli yardımın düzeltmesini de gösterir
};

// --- görüntü: açı ve tutuş rengi
const vis=visuals;
visuals=function(dt){
 vis(dt);if(!mode)return;
 const active=help&&P.u>8&&!G.menu;
 svg.style.transform='rotate('+((active?shown*MAXA:ang)).toFixed(1)+'deg)';
 const s=P.kmh>25?P.slipAng:0;
 grip.style.stroke=s>.17?'#f43f5e':s>.11?'#fbbf24':'#34d399';
};

// --- ayarlar
function group(title,items,cur,pick){
 const end=document.getElementById('setx'),h=document.createElement('div'),w=document.createElement('div');
 h.className='sub';h.textContent=title;w.className='sec';
 items.forEach((t,i)=>{const b=document.createElement('button');b.className='opt'+(i===cur?' on':'');b.textContent=t;b.style.flex='1';
  b.onclick=()=>{[...w.children].forEach(x=>x.classList.toggle('on',x===b));pick(i)};w.appendChild(b)});
 end.before(h,w)}
const apply=()=>{document.getElementById('touch').classList.toggle('stw',!!mode);ang=0;pid=null;counter=cut=0;inp.keys.TouchLeft=inp.keys.TouchRight=false};
group('Mobil yönlendirme',['Butonlar','Direksiyon'],mode,v=>{mode=v;save('stw',v);apply()});
group('Direksiyon yardımı (direksiyon modunda)',['Kapalı','Normal','Güçlü'],help,v=>{help=v;save('stas',v)});
apply();
})();