// Ağaçların arasından süzülen ışık hüzmeleri: tek düşük çözünürlüklü geçiş + tek additive bindirme.
// Maske, çizilmiş karenin kopyasından çıkar (parlak gök geçirir, koyu ağaç keser). shadowMap'e dokunmaz.
export function createHuzme(THREE, renderer, scene, camera, sun, mobile) {
  const VS = 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const FS = `
    in vec2 vUv; out vec4 renk;
    uniform sampler2D uSahne;
    uniform vec3 uSunDir, uFogColor, uIleri, uSag, uUst;
    uniform vec2 uSunScreen, uTan;
    uniform float uTime, uIntensity, uOran;
    #define ADIM ${mobile ? 14 : 24}
    float parlaklik(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
    void main(){
      vec2 ndc = vUv*2.-1.;
      vec3 bakis = normalize(uIleri + uSag*ndc.x*uTan.x + uUst*ndc.y*uTan.y);
      float mu = max(dot(bakis, uSunDir), 0.);
      vec2 gunes = uSunScreen*.5+.5;
      vec2 fark = gunes - vUv;
      vec2 adim = fark * (min(1., .75/max(length(fark), 1e-4)) / float(ADIM));
      float titrek = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
      vec2 p = vUv + adim*titrek;
      float isik=0., agirlik=0., w=1.;
      for (int i=0;i<ADIM;i++){
        vec3 s = texture(uSahne, clamp(p, .001, .999)).rgb;
        float gok = smoothstep(.58, .76, parlaklik(s)) * smoothstep(-.08, .04, s.b-s.r);
        isik += gok*w; agirlik += w; w *= .94; p += adim;
      }
      isik /= agirlik;
      // güneşten yayılan, yavaşça kayan kırık şeritler
      vec2 d = (vUv-gunes)*vec2(uOran,1.);
      float a = atan(d.y, d.x);
      float serit = .75 + .25*smoothstep(-.6, .9, sin(a*38.+uTime*.35)*.6 + sin(a*17.-uTime*.22)*.6);
      float uzak = 1.-smoothstep(.25, 1.7, length(d));
      float huzme = smoothstep(.04, .75, isik) * serit * uzak;
      float sacilma = pow(mu, 12.)*.12;                       // güneş çevresinde puslu parıltı
      vec3 sicak = mix(uFogColor, vec3(1.,.86,.62), .65);
      vec3 taban = texture(uSahne, vUv).rgb;
      float koru = 1.-smoothstep(.5, .84, parlaklik(taban)); // zaten parlak yere ekleme
      float yol = mix(.45, 1., smoothstep(.1, .55, vUv.y));
      vec3 c = sicak * (huzme*.42 + sacilma) * koru * yol * uIntensity;
      renk = vec4(clamp(c, 0., .26), 1.);
    }`;
  const u = { uSahne:{value:null}, uSunDir:{value:new THREE.Vector3()}, uFogColor:{value:new THREE.Color()},
    uIleri:{value:new THREE.Vector3()}, uSag:{value:new THREE.Vector3()}, uUst:{value:new THREE.Vector3()},
    uSunScreen:{value:new THREE.Vector2()}, uTan:{value:new THREE.Vector2()},
    uTime:{value:0}, uIntensity:{value:0}, uOran:{value:1} };
  const ortak = { glslVersion:THREE.GLSL3, vertexShader:VS, depthTest:false, depthWrite:false };
  const uretim = new THREE.ShaderMaterial({ ...ortak, uniforms:u, fragmentShader:FS });
  const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer:false, stencilBuffer:false });
  const bindir = new THREE.ShaderMaterial({ ...ortak, uniforms:{ uHuzme:{value:rt.texture} }, transparent:true, blending:THREE.AdditiveBlending,
    fragmentShader:'in vec2 vUv; out vec4 renk; uniform sampler2D uHuzme; void main(){ renk=vec4(texture(uHuzme,vUv).rgb,1.); }' });
  const geo = new THREE.BufferGeometry();                     // ekranı kaplayan tek üçgen
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0,0, 2,0, 0,2], 2));
  const ucgen = new THREE.Mesh(geo, uretim); ucgen.frustumCulled = false;
  const sahne = new THREE.Scene(); sahne.add(ucgen);
  const kam = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const boyut = new THREE.Vector2(), kose = new THREE.Vector2(), v = new THREE.Vector3();
  let kopya = null;
  function hazirla() {                                        // yalnız boyut değişince tahsis
    renderer.getDrawingBufferSize(boyut);
    if (kopya && kopya.image.width === boyut.x && kopya.image.height === boyut.y) return;
    if (kopya) kopya.dispose();
    kopya = new THREE.DataTexture(null, boyut.x, boyut.y, THREE.RGBFormat);
    kopya.minFilter = kopya.magFilter = THREE.LinearFilter; kopya.generateMipmaps = false;
    u.uSahne.value = kopya;
    const olcek = Math.max(.5, renderer.getPixelRatio()*.5) / renderer.getPixelRatio();
    rt.setSize(Math.max(1, Math.round(boyut.x*olcek)), Math.max(1, Math.round(boyut.y*olcek)));
    u.uOran.value = boyut.x / boyut.y;
  }
  function gecis(draw) {
    renderer.copyFramebufferToTexture(kose, kopya);
    const oto = renderer.autoClear;
    ucgen.material = uretim; renderer.setRenderTarget(rt); draw.call(renderer, sahne, kam);
    ucgen.material = bindir; renderer.setRenderTarget(null); renderer.autoClear = false; draw.call(renderer, sahne, kam);
    renderer.autoClear = oto;
  }
  const mix=(a,b,k)=>a+(b-a)*k;
  function ciz(draw) {
    u.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize();
    camera.getWorldDirection(u.uIleri.value);
    // güneşe bakarken 1, sırt dönükken en fazla 0.3'ün altında taban
    const sunAlign = Math.min(1, Math.max(0, u.uIleri.value.dot(u.uSunDir.value)*.5+.5));
    const guc = .22 + .78*sunAlign*sunAlign;
    hazirla();
    u.uSag.value.setFromMatrixColumn(camera.matrixWorld, 0); u.uUst.value.setFromMatrixColumn(camera.matrixWorld, 1);
    u.uTan.value.y = Math.tan(camera.fov*Math.PI/360) / camera.zoom; u.uTan.value.x = u.uTan.value.y*camera.aspect;
    // güneş kamera uzayında: bölen sıfıra inmez, arkadayken ekranın üstündeki noktaya yumuşakça geçer
    const sx=u.uSunDir.value.dot(u.uSag.value), sy=u.uSunDir.value.dot(u.uUst.value), sz=u.uSunDir.value.dot(u.uIleri.value);
    const bolen=Math.max(sz,.35), t=Math.min(1,Math.max(0,(sz+.2)/.7)), k=t*t*(3-2*t);
    u.uSunScreen.value.set(mix(Math.max(-1,Math.min(1,sx)), Math.max(-3,Math.min(3,sx/(bolen*u.uTan.value.x))), k),
                           mix(1.6, Math.max(-3,Math.min(3,sy/(bolen*u.uTan.value.y))), k));
    if (scene.fog) u.uFogColor.value.copy(scene.fog.color);
    u.uTime.value = performance.now()*.001; u.uIntensity.value = guc;
    gecis(draw);
  }
  // ısınma: shader'lar ve dokular açılışta bir kez derlenip ayrılır (yoğunluk 0, görünmez)
  hazirla(); gecis((s, c) => renderer.render(s, c));
  return { draw: ciz };
}
