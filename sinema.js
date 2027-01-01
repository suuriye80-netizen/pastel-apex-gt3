// Sinematik katman (yağmurlu gün batımı). index.html'de grafik.js'ten SONRA yüklenir.
(function(){
const VAR={acik:1,yansima:MOB?1:2,yagmur:0,bloom:MOB?0:60,parlak:100,aces:MOB?0:1,islak:1,rim:1,kapi:1,ao:1,renk:1};
let ay={...VAR};try{Object.assign(ay,JSON.parse(localStorage.getItem('pa_sinema2'))||{})}catch(e){}
const kaydet=()=>{try{localStorage.setItem('pa_sinema2',JSON.stringify(ay))}catch(e){}};
const hemi=scene.children.find(o=>o.isHemisphereLight),D=THREE.DoubleSide,ADD=THREE.AdditiveBlending;
function tuval(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return new THREE.CanvasTexture(c)}
function gecis(w,h,x1,y1,d){return tuval(w,h,x=>{const g=x.createLinearGradient(0,0,x1,y1);d.forEach(([p,c])=>g.addColorStop(p,c));x.fillStyle=g;x.fillRect(0,0,w,h)})}
const gok=gecis(4,256,0,256,[[0,'#24306b'],[.24,'#6a4a8c'],[.38,'#e0708a'],[.45,'#ff9a55'],[.5,'#ffd58a'],[.56,'#b06a58'],[1,'#4a3040']]);
const isik=(color,opacity,map)=>new THREE.MeshBasicMaterial({color,opacity,map,transparent:true,depthWrite:false,blending:ADD,side:D,fog:false});

// ---------- prosedürel gürültü: normal + pürüzlülük haritası ----------
const S=256,yuk=new Float32Array(S*S),ham=new Float32Array(S*S);
const gur=(x,y,f)=>{const i=Math.floor(x*f/S),j=Math.floor(y*f/S),u=x*f/S-i,v=y*f/S-j,a=u*u*(3-2*u),b=v*v*(3-2*v),r=(p,q)=>h2(p%f,q%f);
 return (r(i,j)*(1-a)+r(i+1,j)*a)*(1-b)+(r(i,j+1)*(1-a)+r(i+1,j+1)*a)*b};
for(let y=0;y<S;y++)for(let x=0;x<S;x++){yuk[y*S+x]=gur(x,y,128)*.65+gur(x,y,64)*.35;ham[y*S+x]=gur(x,y,6)*.7+gur(x,y,17)*.3}
function harita(f){const t=tuval(S,S,x=>{const d=x.createImageData(S,S);for(let i=0;i<S*S;i++){const c=f(i%S,i/S|0,i);d.data.set([c[0],c[1],c[2],255],i*4)}x.putImageData(d,0,0)});
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
const H=(x,y)=>yuk[((y+S)%S)*S+(x+S)%S];
// asfalt pürüzü: R,G = eğim, B = yükseklik
const pmap=harita((x,y,i)=>[clamp(128+(H(x-1,y)-H(x+1,y))*260,0,255),clamp(128+(H(x,y-1)-H(x,y+1))*260,0,255),yuk[i]*255]);
// su haritası: değerler sıraya dizilir, böylece eşik doğrudan kaplanan alan oranını verir
const sira=Array.from(ham.keys()).sort((a,b)=>ham[a]-ham[b]),duz=new Uint8Array(S*S);
sira.forEach((i,n)=>duz[i]=n*256/(S*S));
const smap=harita((x,y,i)=>[duz[i],duz[i],duz[i]]);

const yollar=scene.children.filter(o=>o.isMesh&&o.material.map&&o.material.map.wrapS===THREE.RepeatWrapping);
const kuru=yollar[0].material;
// statik yansıma (bir kez, menü açıkken üretilir)
const es=new THREE.Scene();es.background=new THREE.Color(0x6b5348);
[[0xffb070,0,4,-14,30,4],[0xffd9a0,-10,6,0,1,8],[0x9fb4ff,10,8,4,1,6]].forEach(([c,x,y,z,w,h])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,1),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);es.add(m)});
const pm=new THREE.PMREMGenerator(renderer),env=pm.fromScene(es,.02).texture;pm.dispose();
const islak=new THREE.MeshStandardMaterial({map:kuru.map,color:0x96969c,roughness:1,metalness:0,envMap:env,envMapIntensity:.4,side:D});

// ---------- şeritler: ortam gölgesi (AO) ve neon kapılar ----------
const ao=new THREE.Group(),kapi=new THREE.Group();scene.add(ao,kapi);
const aoMat=new THREE.MeshBasicMaterial({color:0,map:gecis(32,4,32,0,[[0,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,.6)']]),transparent:true,depthWrite:false,side:D,polygonOffset:true,polygonOffsetFactor:-3});
[-1,1].forEach(yan=>{for(let a=0;a<N;a+=30){const pos=[],uv=[],idx=[],b=Math.min(N,a+30);
 for(let i=a;i<=b;i++){const k=i%N;[HW+1.2,HW+2.75].forEach((o,u)=>{const x=TP[k].x+TN[k].x*yan*o,z=TP[k].z+TN[k].z*yan*o;pos.push(x,info(x,z,k).y+.08,z);uv.push(u,0)});
  if(i<b){const q=(i-a)*2;idx.push(q,q+1,q+2,q+1,q+3,q+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);ao.add(new THREE.Mesh(g,aoMat))}});
const yumusak=gecis(32,4,32,0,[[0,'rgba(255,255,255,0)'],[.5,'#fff'],[1,'rgba(255,255,255,0)']]);
const renkler=[0xffd28a,0xc79bff,0x7de8cc].map(c=>[new THREE.MeshBasicMaterial({color:c}),isik(c,.3,yumusak)]);
const W=HW+2.2,dik=new THREE.BoxGeometry(.18,6,.18),ust=new THREE.BoxGeometry(W*2,.18,.18),hd=new THREE.PlaneGeometry(1.4,6),hu=new THREE.PlaneGeometry(1.4,W*2).rotateZ(Math.PI/2);
hu.attributes.uv.array.set([0,1,0,0,1,1,1,0]);
for(let j=1;j<=14;j++){const i=Math.floor(j*N/14)%N,p=TP[i],g=new THREE.Group(),[m,h]=renkler[j%3];
 [[dik,hd,-W,3],[dik,hd,W,3],[ust,hu,0,6]].forEach(([a,b,x,y])=>[[a,m],[b,h]].forEach(([geo,mat])=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,0);g.add(o)}));
 g.position.copy(p);g.rotation.y=Math.atan2(TT[i].x,TT[i].z);kapi.add(g)}

window.SINEMA={yollar,ao,kapi,uygula}; // Sonsuz Yol kendi parçalarını bunlara ekler

// ---------- yağmur (tamamen GPU'da) ----------
const DAMLA=MOB?900:2200,rp=new Float32Array(DAMLA*6),uc=new Float32Array(DAMLA*2);
for(let i=0;i<DAMLA;i++){const x=Math.random(),y=Math.random(),z=Math.random();rp.set([x,y,z,x,y,z],i*6);uc[i*2+1]=1}
const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));rg.setAttribute('uc',new THREE.BufferAttribute(uc,1));
const rm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},c:{value:new THREE.Vector3()}},
 vertexShader:`uniform float t;uniform vec3 c;attribute float uc;varying float a;
 void main(){vec3 k=vec3(40.,20.,40.),p=mod(position*k-vec3(0.,t*24.,0.)-c,k)-k*.5+c;p.y+=uc*.8;p.x+=uc*.08;a=uc;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.8,.84,.92,.12+a*.3);}'});
const yagmur=new THREE.LineSegments(rg,rm);yagmur.frustumCulled=false;scene.add(yagmur);

// ---------- ayna yansımaları: yolda düzlemsel, arabada canlı küp harita ----------
const U={tAyna:{value:null},aynaM:{value:new THREE.Matrix4()},guc:{value:0},tKup:{value:null},kguc:{value:0}};
const aynaRT=new THREE.WebGLRenderTarget(2,2);U.tAyna.value=aynaRT.texture;
const kupYap=n=>{const t=new THREE.WebGLCubeRenderTarget(n,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});return {t,c:new THREE.CubeCamera(.6,400,t)}};
// o: yol yansıması çözünürlük oranı, kup: araba yansıması boyutu, bul/bias: bulanıklık miktarı
const SEV={2:{o:1,kup:512,bul:0,bias:0,yuz:2},5:{o:.7,kup:256,bul:.45,bias:.35,yuz:1},1:{o:.4,kup:128,bul:.8,bias:.7,yuz:1},3:{o:.22,kup:64,bul:1.1,bias:1.2,yuz:1},4:{o:.12,kup:32,bul:1.4,bias:1.6,yuz:1}};
const kupler={};for(const s in SEV)kupler[s]=kupYap(SEV[s].kup);U.tKup.value=kupler[1].t.texture;U.kbias={value:0};
const araRT=new THREE.WebGLRenderTarget(2,2);
const bmat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D t;uniform vec2 d;varying vec2 v;
 void main(){gl_FragColor=texture2D(t,v)*.227+(texture2D(t,v+d*1.385)+texture2D(t,v-d*1.385))*.316+(texture2D(t,v+d*3.23)+texture2D(t,v-d*3.23))*.0705;}`});
const bs=new THREE.Scene();bs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),bmat));
// iki geçişli (yatay + dikey) bulanıklık
function bulaniklastir(r,w,h){
 [[aynaRT,araRT,r/w,0],[araRT,aynaRT,0,r/h]].forEach(([g,c,x,y])=>{bmat.uniforms.t.value=g.texture;bmat.uniforms.d.value.set(x,y);yakala=c;srt(c);ciz(bs,pk)})}
const SU_ESIK=.74; // su miktarı: küçültürsen birikinti artar (.68 çok, .82 az)
islak.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tAyna:U.tAyna,aynaM:U.aynaM,guc:U.guc,tPuruz:{value:pmap},tSu:{value:smap}});
 sh.vertexShader='uniform mat4 aynaM;varying vec4 vAyna;varying vec2 vDunya;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vec4 dp=modelMatrix*vec4(transformed,1.);vAyna=aynaM*dp;vDunya=dp.xz;');
 sh.fragmentShader='uniform sampler2D tAyna,tPuruz,tSu;uniform float guc;varying vec4 vAyna;varying vec2 vDunya;\n'+sh.fragmentShader
 .replace('#include <roughnessmap_fragment>',
 `vec3 pz=texture2D(tPuruz,vDunya/1.6).rgb;
 vec2 yp=vec2(vUv.x*${(2*HW).toFixed(2)},vUv.y*${(4*TP[0].distanceTo(TP[1])).toFixed(2)}); // metre: x = enine, y = boyuna
 float buyuk=texture2D(tSu,vec2(yp.x/14.,yp.y/90.)).r;              // birikintinin ana şekli
 float ufak=texture2D(tSu,vec2(yp.x/5.+.37,yp.y/14.+.61)).r;        // girintili kenarlar
 float iz=exp(-pow((vUv.x-.29)/.09,2.))+exp(-pow((vUv.x-.71)/.09,2.)); // su tekerlek izinde toplanır
 float h=buyuk*.75+ufak*.25+iz*.11;
 float esik=${SU_ESIK.toFixed(3)};
 float su=smoothstep(esik-.02,esik+.035,h);
 float nem=smoothstep(esik-.22,esik,h);
 diffuseColor.rgb*=(1.+(pz.b-.5)*.16*(1.-nem*.6))*mix(1.,.68,nem)*mix(1.,.55,su);
 float roughnessFactor=mix(mix(.9,.55,nem),.03,su);`)
 .replace('#include <normal_fragment_maps>',
 `#include <normal_fragment_maps>
 vec2 eg=(pz.rg*2.-1.)*(1.-su)*(1.-nem*.5);
 normal=normalize(normal+(viewMatrix*vec4(eg.x,0.,eg.y,0.)).xyz*.13);`)
 .replace('#include <dithering_fragment>',
 `#include <dithering_fragment>
 vec2 ek=vAyna.xy/vAyna.w;
 vec3 net=texture2D(tAyna,ek).rgb;                                  // su: düz ayna
 vec3 bulanik=vec3(0.);                                             // susuz yer: pürüzlü, dağınık yansıma
 vec2 dagit=(pz.rg-.5)*vec2(.039,.026);                             // asfalt taneleri yansımayı kırar
 for(int i=0;i<6;i++){float o=(float(i)-2.5)/2.5, yon=mod(float(i),2.)*2.-1.;
  bulanik+=texture2D(tAyna,ek+dagit*yon+vec2(o*yon*.0052,o*.0305)).rgb;}
 bulanik/=6.;
 float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,bulanik,guc*(1.-su)*mix(.14,.55,fr)*mix(.85,1.15,nem));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,net,guc*su*mix(.45,.97,fr));`)};
const vk=new THREE.PerspectiveCamera(),n=new THREE.Vector3(),p0=new THREE.Vector3(),v=new THREE.Vector3(),ileri=new THREE.Vector3(),duzlem=new THREE.Plane(),kp=new THREE.Vector4(),q=new THREE.Vector4();
let yuz=0;
function yansit(cam){
 const kal=aktif&&!potato?ay.yansima:0;U.guc.value=0;const sv=SEV[kal];U.kguc.value=sv?(kal===2?1:.85):0;
 if(!sv)return;
 U.kbias.value=sv.bias;
 const menu=G.menu,golge=renderer.shadowMap.autoUpdate;G.menu=true;renderer.shadowMap.autoUpdate=false;
 // araba: her karede küp haritanın bir (yüksekte iki) yüzü yenilenir
 const k=kupler[kal];U.tKup.value=k.t.texture;
 k.c.position.copy(carRoot.position);k.c.position.y+=1;k.c.updateMatrixWorld(true);
 carRoot.visible=false;for(const id in MP.cars)MP.cars[id].g.visible=false;
 for(let i=0;i<sv.yuz;i++){yuz=(yuz+1)%6;yakala=k.t;srt(k.t,yuz);ciz(scene,k.c.children[yuz])}
 carRoot.visible=true;for(const id in MP.cars)MP.cars[id].g.visible=true;
 // yol: kamera, arabanın altındaki yol düzlemine göre aynalanır
 renderer.getDrawingBufferSize(boyut);const o=sv.o,w=Math.round(boyut.x*o),h=Math.round(boyut.y*o);
 if(aynaRT.width!==w||aynaRT.height!==h){aynaRT.setSize(w,h);araRT.setSize(w,h)}
 n.set(0,1,0).applyQuaternion(carRoot.quaternion);p0.copy(carRoot.position).addScaledVector(n,.04);
 cam.updateMatrixWorld();
 v.setFromMatrixPosition(cam.matrixWorld).sub(p0);if(v.dot(n)>0){
  vk.position.copy(v.reflect(n)).add(p0);
  vk.up.setFromMatrixColumn(cam.matrixWorld,1).reflect(n);
  cam.getWorldDirection(ileri).reflect(n).add(vk.position);
  vk.lookAt(ileri);vk.updateMatrixWorld();vk.projectionMatrix.copy(cam.projectionMatrix);
  U.aynaM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vk.projectionMatrix).multiply(vk.matrixWorldInverse);
  // yol düzleminin altındakiler yansımaya girmesin (eğik yakın düzlem)
  duzlem.setFromNormalAndCoplanarPoint(n,p0).applyMatrix4(vk.matrixWorldInverse);
  kp.set(duzlem.normal.x,duzlem.normal.y,duzlem.normal.z,duzlem.constant);
  const e=vk.projectionMatrix.elements;
  q.set((Math.sign(kp.x)+e[8])/e[0],(Math.sign(kp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  kp.multiplyScalar(2/kp.dot(q));e[2]=kp.x;e[6]=kp.y;e[10]=kp.z+1;e[14]=kp.w;
  yollar.forEach(y=>y.visible=false);
  yakala=aynaRT;srt(aynaRT);renderer.clear();ciz(scene,vk);
  yollar.forEach(y=>y.visible=true);
  if(sv.bul)bulaniklastir(sv.bul,w,h);
  U.guc.value=ay.islak?1:0}
 yakala=null;srt(null);renderer.shadowMap.autoUpdate=golge;G.menu=menu}

// ---------- Fresnel kenar ışığı ----------
const rim={value:0};
function kenar(sh){Object.assign(sh.uniforms,{rim,tKup:U.tKup,kguc:U.kguc,kbias:U.kbias});sh.fragmentShader='uniform float rim,kguc,kbias;uniform samplerCube tKup;\n'+sh.fragmentShader.replace('#include <dithering_fragment>',
 '#include <dithering_fragment>\n gl_FragColor.rgb+=vec3(1.,.72,.45)*rim*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);\n vec3 vd=normalize(vViewPosition),yr=inverseTransformDirection(reflect(-vd,normal),viewMatrix);\n gl_FragColor.rgb=mix(gl_FragColor.rgb,textureCube(tKup,yr,kbias).rgb,kguc*(.35+.55*pow(1.-abs(dot(normal,vd)),3.))*(1.-roughnessFactor*.85));')}
function kapla(o){const m=o.material;if(m&&m.isMeshStandardMaterial&&m.onBeforeCompile!==kenar){m.onBeforeCompile=kenar;m.needsUpdate=true}}

// ---------- bloom + ACES (tek geçiş) ----------
const boyut=new THREE.Vector2(),RT=renderer.capabilities.isWebGL2?THREE.WebGLMultisampleRenderTarget:THREE.WebGLRenderTarget,hedef=new RT(2,2);
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const tam=(uniforms,fragmentShader)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:VS,fragmentShader});
// parlak yerleri ayır ve küçült (yumuşak eşik)
const emat=tam({t:{value:null},px:{value:new THREE.Vector2()},e:{value:0}},
`uniform sampler2D t;uniform vec2 px;uniform float e;varying vec2 v;
 void main(){vec3 c=(texture2D(t,v+px*vec2(-.5,-.5)).rgb+texture2D(t,v+px*vec2(.5,-.5)).rgb+texture2D(t,v+px*vec2(-.5,.5)).rgb+texture2D(t,v+px*vec2(.5,.5)).rgb)*.25;
 float m=max(c.r,max(c.g,c.b));if(e>0.)c*=smoothstep(e,1.,m);gl_FragColor=vec4(c,1.);}`);
// 4 kademeli parlama: 1/2, 1/4, 1/8, 1/16
const kademe=[0,1,2,3].map(()=>[new THREE.WebGLRenderTarget(2,2),new THREE.WebGLRenderTarget(2,2)]);
const pmat=tam({t:{value:hedef.texture},b0:{value:kademe[0][0].texture},b1:{value:kademe[1][0].texture},b2:{value:kademe[2][0].texture},b3:{value:kademe[3][0].texture},b:{value:0},a:{value:0},r:{value:0}},
`uniform sampler2D t,b0,b1,b2,b3;uniform float b,a,r;varying vec2 v;
 void main(){vec3 c=texture2D(t,v).rgb;
 vec3 s=texture2D(b0,v).rgb*.18+texture2D(b1,v).rgb*.22+texture2D(b2,v).rgb*.28+texture2D(b3,v).rgb*.32;
 c+=s*b*(1.-c*.6);
 if(a>0.){vec3 x=c*.85;c=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 if(r>0.){float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,1.08);
  c+=vec3(.035,.022,.065)*(1.-l)*(1.-l);            // gölgeler: yumuşak lavanta
  c*=mix(vec3(1.),vec3(1.04,1.,.93),l);             // açık tonlar: sıcak krem
  c*=1.-smoothstep(.4,.85,distance(v,vec2(.5)))*.22; // vinyet
 }
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; // gökyüzünde bantlanmayı önler
 gl_FragColor=vec4(c,1.);}`);
const es2=new THREE.Scene(),eq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),emat);es2.add(eq);
function parlama(w,h){
 let kaynak=hedef.texture,kw=w,kh=h;
 kademe.forEach(([A,B],i)=>{const x=Math.max(1,w>>(i+1)),y=Math.max(1,h>>(i+1));
  if(A.width!==x||A.height!==y){A.setSize(x,y);B.setSize(x,y)}
  emat.uniforms.t.value=kaynak;emat.uniforms.px.value.set(1/kw,1/kh);emat.uniforms.e.value=i?0:(window.DOGAL?.86:.72);
  yakala=A;srt(A);ciz(es2,pk);
  [[A,B,1/x,0],[B,A,0,1/y]].forEach(([g,c,dx,dy])=>{bmat.uniforms.t.value=g.texture;bmat.uniforms.d.value.set(dx,dy);yakala=c;srt(c);ciz(bs,pk)});
  kaynak=A.texture;kw=x;kh=y})}
const ps=new THREE.Scene(),pk=new THREE.OrthographicCamera(-1,1,1,-1,0,1);ps.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),pmat));
let aktif=false,yakala=null;
const srt=renderer.setRenderTarget.bind(renderer),ciz=renderer.render;
renderer.setRenderTarget=(t,...r)=>srt(t||yakala,...r); // hareket bulanıklığı da bu hedefe çizsin
renderer.render=function(s,c){
 if(s!==scene){ciz(s,c);return}
 const cikis=renderer.getRenderTarget(); // FSR hedefi varsa sonuç oraya yazılmalı
 yansit(c);
 const d=window.DOGAL; // doğal görünümde yalnız bloom
 if(window.KOZAN||!(aktif||d)||potato||!(ay.bloom||(!d&&(ay.aces||ay.renk)))){yakala=cikis;srt(cikis);ciz(s,c);yakala=null;return}
 if(cikis)boyut.set(cikis.width,cikis.height);else renderer.getDrawingBufferSize(boyut);
 if(hedef.width!==boyut.x||hedef.height!==boyut.y)hedef.setSize(boyut.x,boyut.y);
 yakala=hedef;srt(hedef);ciz(s,c);
 const menu=G.menu;G.menu=true; // hareket bulanıklığı ikinci kez uygulanmasın
 if(ay.bloom)parlama(boyut.x,boyut.y);
 pmat.uniforms.b.value=ay.bloom/100;pmat.uniforms.a.value=d?0:ay.aces;pmat.uniforms.r.value=d?0:ay.renk;
 yakala=cikis;srt(cikis);ciz(ps,pk);yakala=null;G.menu=menu};

// ---------- uygulama ----------
const kubbe=new THREE.Mesh(new THREE.SphereGeometry(200,24,16),new THREE.MeshBasicMaterial({map:gok,side:THREE.BackSide,depthWrite:false,fog:false}));
kubbe.renderOrder=-1;
SUNOFF.set(180,60,110);LM.lookAt(SUNOFF,new THREE.Vector3(),new THREE.Vector3(0,1,0));LMI.copy(LM).invert();
const gunes=new THREE.Mesh(new THREE.SphereGeometry(7,20,14),new THREE.MeshBasicMaterial({color:0xfff0c0,fog:false}));
gunes.position.copy(SUNOFF).setLength(190);kubbe.add(gunes);kubbe.frustumCulled=false;scene.add(kubbe);
const TABAN={potato:[.8,.85],balanced:[.75,.85],neon:[.55,.6]};
let kalite='balanced',potato=false,onceki=false,kare=0;
function oku(){let k=null;try{k=localStorage.getItem('pa_gfx')}catch(e){}
 kalite=TABAN[k]?k:'balanced';potato=kalite==='potato'||document.body.classList.contains('patates')}
function renk(){
 if(aktif){const p=ay.parlak/100;scene.fog.color.setHex(0xb9776a);
  hemi.color.setHex(0xffd0c0);hemi.intensity=.7*p;sun.color.setHex(0xffa25c);sun.intensity=1.25*p}
 else{scene.fog.color.copy(scene.background);
  hemi.color.setHex(0xc9d4ff);hemi.intensity=TABAN[kalite][0];sun.color.setHex(0xd6ddff);sun.intensity=TABAN[kalite][1]}}
function uygula(){
 aktif=!!ay.acik&&!window.DOGAL; // gökyüzü ve ışık patates modunda da kalır
 const on=aktif&&!potato; // ağır efektler yalnız patates kapalıyken
 yollar.forEach(o=>o.material=on&&ay.islak?islak:kuru);
 kubbe.visible=aktif;yagmur.visible=on&&ay.yagmur>0;rg.setDrawRange(0,Math.floor(DAMLA*ay.yagmur/100)*2);
 ao.visible=on&&!!ay.ao;kapi.visible=on&&!!ay.kapi;rim.value=on&&ay.rim?.6:0;
 renk()}
const vis=visuals;
visuals=function(dt){
 vis(dt);
 if(kare%20===0){oku();if(onceki!==potato||kare===0){onceki=potato;uygula()}}
 if(aktif)renk();
 if(kare%60===0){carRoot.traverse(kapla);for(const id in MP.cars)MP.cars[id].g.traverse(kapla)}
 kare++;
 rm.uniforms.t.value=(rm.uniforms.t.value+dt)%100;rm.uniforms.c.value.copy(camera.position);kubbe.position.copy(camera.position)};

// ---------- ayarlar ----------
const son=$('setx'),ekle=e=>son.before(e);
const h=document.createElement('div');h.className='sub';h.textContent='Sinematik efektler';ekle(h);
function dugme(k,ad){const b=document.createElement('button');b.className='opt';b.style.cssText='width:100%;margin-bottom:6px';
 const yaz=()=>{b.textContent=ad+': '+(ay[k]?'Açık':'Kapalı');b.classList.toggle('on',!!ay[k])};
 b.onclick=()=>{ay[k]=ay[k]?0:1;kaydet();yaz();uygula()};yaz();ekle(b)}
function surgu(k,ad,min,max){const l=document.createElement('label'),i=document.createElement('input'),v=document.createElement('span'),a=document.createElement('span');
 a.textContent=ad;v.textContent=ay[k]+'%';l.append(a,v);i.type='range';i.min=min;i.max=max;i.value=ay[k];i.style.cssText='width:100%;accent-color:#10b981;margin-bottom:8px';
 i.oninput=()=>{ay[k]=+i.value;v.textContent=i.value+'%';kaydet();uygula()};ekle(l);ekle(i)}
dugme('acik','Gün batımı görünümü');const yb=document.createElement('div');yb.className='sec';
const ybas=document.createElement('div');ybas.className='sub';ybas.textContent='Ayna yansıması';ekle(ybas);ekle(yb);
const yansiSec=k=>{ay.yansima=k;kaydet();[...yb.children].forEach(b=>b.classList.toggle('on',+b.dataset.k===k));uygula()};
[[2,'Yüksek'],[5,'Orta-yüksek'],[1,'Orta'],[3,'Düşük'],[4,'Çok düşük'],[0,'Kapalı']].forEach(([k,ad])=>{const b=document.createElement('button');b.className='opt'+(ay.yansima===k?' on':'');b.textContent=ad;b.dataset.k=k;b.onclick=()=>yansiSec(k);yb.appendChild(b)});
// kalite modu seçilince yansıma da ona göre ayarlanır
document.querySelectorAll('#set button').forEach(b=>{const k={Neon:2,Balanced:1}[b.textContent];if(k)b.addEventListener('click',()=>yansiSec(k))});
surgu('yagmur','Yağmur',0,100);surgu('bloom','Bloom (parlama)',0,100);surgu('parlak','Parlaklık',60,180);
[['islak','Islak yol ve yansıma'],['rim','Kenar ışığı'],['kapi','Neon kapılar'],['ao','Ortam gölgesi'],['aces','Sinema renkleri (ACES)'],['renk','Pastel renk ayarı']].forEach(a=>dugme(...a));
})();