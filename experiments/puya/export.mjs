import { mkdir, writeFile } from 'node:fs/promises';
import { toGLB } from '../../scripts/plant_lsystem3d.mjs';
import { LSYSTEM_PLANTS, renderPlantSvg } from '../../scripts/plant_lsystem3d_svg.mjs';
import { growComparison, preset } from './preset.mjs';

const view = process.argv[2] ?? 'reference';
const { candidate, camera } = growComparison(view);
const { seed } = preset.cases[view];
const id = preset.id + '-' + seed;
const folder = new URL('../../out/puya/' + id + '/', import.meta.url);
const plant = LSYSTEM_PLANTS.find(entry => entry.model === 'puya');
const variant = {
  ...plant,
  id,
  title: 'Woolly Puya field candidate',
  desc: 'Experimental Puya clava-herculis mesh interpreting visible wool, bracts and flowers in the Estrellascocha crop.'
};
const { svg } = renderPlantSvg(variant, candidate, camera.yaw);
const glb = toGLB(candidate, {
  name: id,
  extras: { observation: 'puya-clava-herculis', preset: preset.id, seed, stage: 'experimental' }
});
await mkdir(folder, { recursive: true });
await Promise.all([
  writeFile(new URL('candidate.svg', folder), svg),
  writeFile(new URL('candidate.glb', folder), glb)
]);
console.log('Wrote SVG and GLB to ' + folder.pathname);
