// npm i pngjs  &&  node tools/kozan-fetch.mjs [yarıKenar_m=4000]
import { PNG } from 'pngjs'; import { write } from './write.mjs';
import { ORIGIN } from '../src/world/types.js';
const HALF=+process.argv[2]||4000, Z=14, my=111132, mx=111320*Math.cos(ORIGIN.lat*Math.PI/180);
const lat=z=>ORIGIN.lat-z/my, lon=x=>ORIGIN.lon+x/mx;
const X=o=>(o+180)/360*2**Z, Y=a=>(1-Math.asinh(Math.tan(a*Math.PI/180))/Math.PI)/2*2**Z;
const tiles=new Map();
for (let i=Math.floor(X(lon(-HALF)));i<=Math.floor(X(lon(HALF))+.01);i++)
  for (let j=Math.floor(Y(lat(-HALF)));j<=Math.floor(Y(lat(HALF))+.01);j++) {
    const r=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${i}/${j}.png`);
    if(!r.ok) throw new Error('DEM '+r.status);
    tiles.set(i+','+j, PNG.sync.read(Buffer.from(await r.arrayBuffer())).data);
  }
const px=(u,v)=>{ const d=tiles.get((u>>8)+','+(v>>8)); if(!d) return null; const k=((v&255)*256+(u&255))*4; return d[k]*256+d[k+1]+d[k+2]/256-32768; };
function height(x,z) {
  const u=X(lon(x))*256-.5, v=Y(lat(z))*256-.5, i=Math.floor(u), j=Math.floor(v), a=u-i, b=v-j, c=px(i,j)??0;
  return (c*(1-a)+(px(i+1,j)??c)*a)*(1-b)+((px(i,j+1)??c)*(1-a)+(px(i+1,j+1)??c)*a)*b;
}
const box=`${lat(HALF)},${lon(-HALF)},${lat(-HALF)},${lon(HALF)}`;
const W={motorway:14,trunk:12,primary:10,secondary:9,tertiary:8,unclassified:6,residential:6,service:4,track:3.5};
const res=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'User-Agent':'pastel-apex-build'},
  body:new URLSearchParams({data:`[out:json][timeout:180];(way[highway](${box});way[building](${box}););out geom;`})});
if(!res.ok) throw new Error('Overpass '+res.status);
const roads=[], buildings=[];
for (const w of (await res.json()).elements) {
  const p=w.geometry.map(g=>[(g.lon-ORIGIN.lon)*mx,(ORIGIN.lat-g.lat)*my]);
  if (w.tags.building) {
    let best=0, yaw=0;
    for (let i=1;i<p.length;i++) { const dx=p[i][0]-p[i-1][0], dz=p[i][1]-p[i-1][1], l=Math.hypot(dx,dz); if(l>best){best=l;yaw=-Math.atan2(dz,dx);} }
    const c=Math.cos(yaw), s=Math.sin(yaw), u=p.map(q=>q[0]*c-q[1]*s), v=p.map(q=>q[0]*s+q[1]*c);
    const cu=(Math.min(...u)+Math.max(...u))/2, cv=(Math.min(...v)+Math.max(...v))/2;
    buildings.push({x:cu*c+cv*s, z:-cu*s+cv*c, yaw, width:Math.max(...u)-Math.min(...u), depth:Math.max(...v)-Math.min(...v),
      levels:parseInt(w.tags['building:levels'])||null, archetypeId:w.id%4});
  } else if (W[w.tags.highway] && p.length>1) {
    const ys=p.map(q=>height(...q));
    roads.push({width:W[w.tags.highway], points:p.map((q,i)=>[q[0], (ys[i-1]??ys[i])*.25+ys[i]*.5+(ys[i+1]??ys[i])*.25, q[1]])});
  }
}
write(HALF,height,roads,buildings); console.log(roads.length,'yol',buildings.length,'bina');
