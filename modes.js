// Ana menü: mod seçimi, koyu tema, oda modu ayrımı. endless.js'ten sonra yüklenir.
(function(){
const EW=window.EndlessWorld,go=$('go'),card=document.querySelector('#start .card');
let mode='track';try{if(localStorage.getItem('pa_mode')==='endless')mode='endless'}catch(e){}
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
const btn=[['track','Yarış Pisti'],['endless','Sonsuz Yol (Açık Dünya)']].map(([v,t])=>{
 const b=document.createElement('button');b.className='opt';b.textContent=t;b.onclick=()=>pick(v);box.appendChild(b);return [v,b]});
card.querySelector('h1').after(box);
function paint(){
 btn.forEach(([v,b])=>{b.classList.toggle('on',v===mode);b.disabled=!!MP.code&&v!==mode});
 go.textContent=G.started&&(mode==='endless')===EW.built?'DEVAM ET':mode==='endless'?'YOLA ÇIK':'PİSTE ÇIK'}
function pick(v){
 if(MP.code)return;mode=v;try{localStorage.setItem('pa_mode',v)}catch(e){}
 if(v==='track'&&EW.built){location.reload();return} // pist temiz kurulur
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
 const on=EW.built;
 for(const id in MP.peers){const p=MP.peers[id];if(p.pr!==undefined&&(p.pr>=5e6)!==on)p.seen=-1e9}
 if(on){G.prog=1e7+Math.round(-P.z);mu(dt,now);G.prog=0}else mu(dt,now)};
paint();
})();
