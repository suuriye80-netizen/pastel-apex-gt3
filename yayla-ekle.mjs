// Yaylaları yer listesine ekler (proje kökünde: node yayla-ekle.mjs)
import { readFile, writeFile } from 'node:fs/promises';
const f = 'data/kozan/full/index.json', ix = JSON.parse(await readFile(f, 'utf8'));
ix.yerler = ix.yerler.filter(y => !['Çatalgöl Yaylası', 'Hüzüngür Yaylası'].includes(y.ad));
ix.yerler.unshift({ ad: 'Çatalgöl Yaylası', x: 26263, z: -30101 }, { ad: 'Hüzüngür Yaylası', x: 23250, z: -33318 });
await writeFile(f, JSON.stringify(ix));
console.log('Çatalgöl ve Hüzüngür yaylaları eklendi');
