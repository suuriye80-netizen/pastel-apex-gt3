// Metre; merkez (ORIGIN) = 0,0. x: doğu, z: güney, y: rakım.
export const ORIGIN = { lat: 37.455, lon: 35.815 };
export const RINGS = [ {res:5,half:240}, {res:10,half:480}, {res:20,half:960}, {res:30,half:1920}, {res:60,half:3840} ];
export const SNAP = 60; // tüm çözünürlüklerin ortak katı
/** @typedef {{width:number, points:number[][]}} Road  [x,y,z] */
/** @typedef {{x:number,z:number,yaw:number,width:number,depth:number,levels:?number,archetypeId:number}} Building */
export const hash = (a,b) => { const s = Math.sin(a*127.1 + b*311.7)*43758.5453; return s - Math.floor(s); };
export const SUN = [-110, 100, -150]; // alçak sabah güneşi
