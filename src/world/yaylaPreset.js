export function applyYayla(THREE, renderer, scene, camera) {
  const old={ fog:scene.fog, bg:scene.background, tm:renderer.toneMapping, ex:renderer.toneMappingExposure, far:camera.far };
  scene.fog=new THREE.FogExp2(0xbcc4b4, .0005); scene.background=new THREE.Color(0xbcc4b4);
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.1;
  camera.far=6000; camera.updateProjectionMatrix();
  const lights=new THREE.Group(), sun=new THREE.DirectionalLight(0xfff0d4, .9); sun.position.set(.5,.8,.3);
  lights.add(sun, new THREE.HemisphereLight(0xdde6ea, 0x6b6a48, .7)); scene.add(lights);
  return () => { scene.remove(lights); scene.fog=old.fog; scene.background=old.bg; renderer.toneMapping=old.tm;
    renderer.toneMappingExposure=old.ex; camera.far=old.far; camera.updateProjectionMatrix(); };
}
