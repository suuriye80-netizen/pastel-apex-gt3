// Hacimsel pus: gölge haritası boyunca ışın yürütür; yalnız güneş gören pus parlar.
export function createVolumetric(THREE, renderer, scene, camera, sun, mobile=false) {
  const rt=new THREE.WebGLRenderTarget(4,4), out=new THREE.WebGLRenderTarget(4,4), size=new THREE.Vector2();
  rt.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
  const vs='varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const U={ tDepth:{value:rt.depthTexture}, tShadow:{value:null}, sm:{value:new THREE.Matrix4()}, inv:{value:new THREE.Matrix4()},
    cam:{value:new THREE.Vector3()}, sd:{value:new THREE.Vector3()} };
  const march=new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, uniforms:U, vertexShader:vs, fragmentShader:`
    #include <packing>
    uniform sampler2D tDepth,tShadow; uniform mat4 sm,inv; uniform vec3 cam,sd; varying vec2 v;
    void main(){
      vec4 w=inv*vec4(vec3(v,texture2D(tDepth,v).x)*2.-1.,1.); vec3 ray=w.xyz/w.w-cam;
      float len=min(length(ray),120.); vec3 dir=normalize(ray);
      float st=len/float(STEPS), n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      float c=dot(dir,sd), g=.45, ph=.42+.16*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);
      vec3 col=vec3(0.); float T=1.;
      for(int i=0;i<STEPS;i++){
        vec3 p=cam+dir*st*(float(i)+n);
        vec4 s=sm*vec4(p,1.); vec3 q=s.xyz/s.w; float lit=1.;
        if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.) lit=step(q.z-.002,unpackRGBAToDepth(texture2D(tShadow,q.xy)));
        float d=.0035*exp(-max(p.y-cam.y+3.,0.)/22.);
        float a=1.-exp(-d*st);
        col+=T*a*(vec3(.76,.84,.95)*lit*min(ph,.9) + vec3(.24,.31,.41));
        T*=1.-a;
      }
      gl_FragColor=vec4(col,T);
    }`, defines:{ STEPS: mobile?16:32 } });
  // sonuç ekrana eklenir: renk = pus + sahne * geçirgenlik
  const mix=new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, transparent:true, blending:THREE.CustomBlending,
    blendSrc:THREE.OneFactor, blendDst:THREE.SrcAlphaFactor, uniforms:{ t:{value:out.texture}, px:{value:new THREE.Vector2()} },
    vertexShader:vs, fragmentShader:`uniform sampler2D t; uniform vec2 px; varying vec2 v;
      void main(){ gl_FragColor=(texture2D(t,v+px)+texture2D(t,v-px)+texture2D(t,v+vec2(px.x,-px.y))+texture2D(t,v+vec2(-px.x,px.y)))*.25; }` });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),march), qs=new THREE.Scene(), qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  quad.frustumCulled=false; qs.add(quad);
  function draw(render) {
    if (!sun.castShadow || !sun.shadow.map) return;
    renderer.getDrawingBufferSize(size);
    const w=size.x>>2, h=size.y>>2;
    if (rt.width!==w || rt.height!==h) { rt.setSize(w,h); out.setSize(w,h); mix.uniforms.px.value.set(.75/w,.75/h); }
    const auto=renderer.shadowMap.autoUpdate, clear=renderer.autoClear;
    renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(rt); render(scene,camera);                 // düşük çözünürlüklü derinlik
    U.tShadow.value=sun.shadow.map.texture; U.sm.value.copy(sun.shadow.matrix);
    U.inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    U.cam.value.setFromMatrixPosition(camera.matrixWorld);
    U.sd.value.subVectors(sun.position,sun.target.position).normalize();
    quad.material=march; renderer.setRenderTarget(out); render(qs,qc);
    quad.material=mix; renderer.setRenderTarget(null); renderer.autoClear=false; render(qs,qc);
    renderer.autoClear=clear; renderer.shadowMap.autoUpdate=auto;
  }
  return { draw, dispose(){ rt.dispose(); out.dispose(); march.dispose(); mix.dispose(); quad.geometry.dispose(); } };
}
