// Ana menü: mod seçimi, koyu tema, oda modu ayrımı. endless.js'ten sonra yüklenir.
(function(){
const EW=window.EndlessWorld,KM=window.KozanMode,go=$('go'),card=document.querySelector('#start .card');
const harita=new URLSearchParams(location.search).get('harita')==='kilis'?'kilis':'kozan';
const dunya=v=>v==='kozan'||v==='kilis', AD={kozan:'Kozan',kilis:'Kilis'};
let mode='track';try{const s=localStorage.getItem('pa_mode');if(s==='endless'||s==='kozan')mode=s}catch(e){}
if(harita==='kilis')mode='kilis';
const css=document.createElement('style');css.textContent=`
#start{background:linear-gradient(90deg,rgba(18,23,38,.82),transparent 70%)}
#start .card{background:#171c2b;border-color:#2b344a;color:#d7dbe6}
#start .card h1,#start .card h1 span{color:#e6e9f2}
#start .card p,#start .sub,#start .keys{color:#98a1b8}
#start .opt,#start .rm input,#start .rm button{background:#232a3d;color:#d7dbe6;border-color:#343e58}
#start .opt.on,#start #go{background:#a9b8d8;color:#141928}
#start .sw.on{border-color:#a9b8d8}
#start .opt:disabled{opacity:.45}
#start button:focus-visible{outline:2px solid #a9b8d8;outline-offset:2px}
@media(orientation:portrait){#start{background:none}}`;
document.head.appendChild(css);
const box=document.createElement('div');box.className='sec';
const btn=[['track','Yarış Pisti'],['endless','Sonsuz Yol (Açık Dünya)'],['kozan','Kozan 1:1'],['kilis','Kilis 1:1']].map(([v,t])=>{
 const b=document.createElement('button');b.className='opt';b.textContent=t;b.onclick=()=>pick(v);box.appendChild(b);return [v,b]});
card.querySelector('h1').after(box);
function paint(){
 btn.forEach(([v,b])=>{b.classList.toggle('on',v===mode);b.disabled=!!MP.code&&v!==mode});
 const wait=dunya(mode)&&!KM.built;go.disabled=wait;
 go.textContent=wait?'YÜKLENİYOR…':G.started&&mode===built()?'DEVAM ET':mode==='track'?'PİSTE ÇIK':'YOLA ÇIK'}
function built(){return EW.built?'endless':KM.built?harita:'track'}
function kozan(){KM.load().then(paint).catch(e=>{toast(AD[harita]+' yüklenemedi: '+e.message,6000);mode='track';paint()})}
function pick(v){
 if(MP.code)return;mode=v;try{localStorage.setItem('pa_mode',v)}catch(e){}
 if(dunya(v)&&v!==harita){const u=new URL(location.href);
  if(v==='kilis')u.searchParams.set('harita','kilis');else u.searchParams.delete('harita');
  location.href=u.href;return}              // diğer harita: sayfa o adresle yeniden açılır
 if(built()!=='track'&&v!==built()){location.reload();return} // dünya temiz kurulur
 if(dunya(v))kozan();
 paint()}
const prev=go.onclick;
go.onclick=()=>{
 const c=$('rc').value;
 if(mode==='endless'&&(!c||c.length===4)){
  const room=MP.code||c;
  if(!EW.built)EW.start(room||String(Math.random()*1e9|0));
  else if(room&&room!==EW.seed)EW.reseed(room)}
 prev();paint()};
new MutationObserver(paint).observe($('start'),{attributes:true,attributeFilter:['style']});
// Aynı oda, farklı mod: oyuncular birbirine görünmez. Mesaj alanları değişmez,
// Sonsuz Yol'da "pr" değeri 10 000 000 + metre olarak gönderilir.
const mu=mpUpdate;
mpUpdate=(dt,now)=>{
 const on=EW.built,kind=EW.built?1:KM.built?(harita==='kilis'?3:2):0;
 for(const id in MP.peers){const p=MP.peers[id];if(p.pr!==undefined&&(p.pr>=2.5e7?3:p.pr>=1.5e7?2:p.pr>=5e6?1:0)!==kind)p.seen=-1e9}
 if(on){G.prog=1e7+Math.round(-P.z);mu(dt,now);G.prog=0}else if(kind>=2){G.prog=kind*1e7;mu(dt,now);G.prog=0}else mu(dt,now)};
if(dunya(mode))kozan();
paint();
})();