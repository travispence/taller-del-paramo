import { mkdir, writeFile } from 'node:fs/promises';
import { toGLB } from '../../scripts/plant_lsystem3d.mjs';
import { growEstrellascochaPuyaDetailV1 } from '../../scripts/plant_lsystem3d_plants.mjs';
import { LSYSTEM_PLANTS, renderPlantSvg } from '../../scripts/plant_lsystem3d_svg.mjs';
import { preset } from './preset.mjs';

const [view = 'reference', detail = 'full'] = process.argv.slice(2);
if (!Object.hasOwn(preset.cases, view) || !['full', 'mid'].includes(detail)) {
  throw new Error('Choose reference or variation, followed by full or mid.');
}
const { seed, yaw } = preset.cases[view];
const { full, middle, flowers } = growEstrellascochaPuyaDetailV1({ seed });
const candidate = detail === 'mid' ? middle : full;
const id = preset.id + '-' + seed;
const file = detail === 'mid' ? 'candidate-mid' : 'candidate';
const assetId = detail === 'mid' ? id + '-mid' : id;
const folder = new URL('../../out/puya/' + id + '/', import.meta.url);
const anchors = JSON.stringify({ version: 1, preset: preset.id, seed, units: 'm', up: '+Y', flowers }) + '\n';
const plant = LSYSTEM_PLANTS.find(entry => entry.model === 'puya');
const variant = {
  ...plant,
  id: assetId,
  title: 'Woolly Puya field candidate',
  desc: 'Experimental Puya clava-herculis mesh interpreting visible wool, bracts and flowers in the Estrellascocha crop.'
};
const { svg } = renderPlantSvg(variant, candidate, yaw);
const glb = toGLB(candidate, {
  name: assetId,
  extras: {
    observation: 'puya-clava-herculis', preset: preset.id, seed, stage: 'experimental',
    ...(detail === 'mid' && { detail: 'mid-v1' })
  }
});
await mkdir(folder, { recursive: true });
await Promise.all([
  writeFile(new URL(file + '.svg', folder), svg),
  writeFile(new URL(file + '.glb', folder), glb),
  writeFile(new URL('flowers.json', folder), anchors)
]);
console.log(flowers.length + ' open flowers · ' + Buffer.byteLength(anchors) + ' JSON bytes');
console.log(`${file} · ${candidate.triangles} triangles · ${glb.length} GLB bytes · ${Buffer.byteLength(svg)} SVG bytes`);
console.log('Wrote SVG and GLB to ' + folder.pathname);
