import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {toGLB} from '../../scripts/plant_lsystem3d.mjs';
import {growTucshiCompactTerminalV1} from '../../scripts/plant_lsystem3d_plants.mjs';
import {preset} from './preset.mjs';

export function encodeCandidate(seed) {
  if (!Object.hasOwn(preset.seeds,seed)) throw new Error('Choose experiment seed 8127 or 9473.');
  const name = `${preset.id}-${seed}`;
  const mesh = growTucshiCompactTerminalV1({seed});
  const bytes = toGLB(mesh,{name,extras:{
    preset:preset.id,seed,identification:'Gynoxys cf. miniphylla, provisional model',
    units:'metres',up:'Y',origin:'ground point at the base of the plant'
  }});
  return {name,bytes,triangles:mesh.triangles};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {name,bytes,triangles} = encodeCandidate(Number(process.argv[2] ?? 8127));
  const out = process.argv[3] ?? import.meta.dirname;
  await mkdir(out,{recursive:true});
  const file = path.join(out,name+'.glb');
  await writeFile(file,bytes);
  console.log(`${file}: ${triangles} triangles, ${bytes.length} bytes`);
}
