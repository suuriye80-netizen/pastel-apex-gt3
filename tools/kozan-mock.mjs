import { write } from './write.mjs';
const h=(x,z)=>130+35*Math.sin(x/420)*Math.cos(z/510)+12*Math.sin((x+z)/130)+Math.max(0,-z)*.04;
const rx=z=>90*Math.sin(z/230)+35*Math.sin(z/90);
const points=[]; for (let z=1000;z>=-1000;z-=40) points.push([rx(z), h(rx(z),z), z]);
const b=[]; for (let i=0;i<160;i++) { const z=950-i*12, side=i%2?1:-1;
  b.push({x:rx(z)+side*(18+(i*7)%30), z, yaw:Math.atan(90/230*Math.cos(z/230)), width:7+i%5, depth:8+i%4, levels:null, archetypeId:i%4}); }
write(2048, h, [{width:8,points}], b); console.log('mock hazır: data/kozan');
