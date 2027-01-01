import fs from 'fs';
export function write(half, height, roads, buildings) {
  const dir='data/kozan', rings=[]; fs.mkdirSync(dir,{recursive:true});
  [5,10,20,30,60].forEach((res,r) => {
    const n=Math.round(2*half/res)+1, s=2*half/(n-1), a=new Float32Array(n*n);
    for (let j=0;j<n;j++) for (let i=0;i<n;i++) a[j*n+i]=height(-half+i*s,-half+j*s);
    fs.writeFileSync(`${dir}/dem-${r}.bin`, Buffer.from(a.buffer)); rings.push(n);
  });
  for (const [f,o] of [['meta',{half,rings}],['roads',{roads}],['buildings',buildings]])
    fs.writeFileSync(`${dir}/${f}.json`, JSON.stringify(o));
}
