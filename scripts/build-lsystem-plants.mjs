// Write the 3-D L-system plants as plant masters and glTF models:
// examples/plants/<id>/master.svg and model.glb. Settings saved from the
// Workbench's Plant growth controls live in examples/plants/<id>/params.json;
// without that file a plant grows from the defaults in PLANT_PARAMS.
//
//   node scripts/build-lsystem-plants.mjs            all plants
//   node scripts/build-lsystem-plants.mjs puya 40    one plant, SVG turned 40°
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import {LSYSTEM_PLANTS, VIEW, plantFiles} from './plant_lsystem3d_svg.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

export function readSettings(plant) {
  const file = path.join(ROOT, 'examples/plants', plant.id, 'params.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
}

// Write a plant's files; params.json is kept only when settings differ from the defaults.
export function writePlant(plant, options, yaw = VIEW.yaw) {
  const folder = path.join(ROOT, 'examples/plants', plant.id);
  const files = plantFiles(plant, options, yaw);
  fs.mkdirSync(folder, {recursive: true});
  fs.writeFileSync(path.join(folder, 'master.svg'), files.svg);
  fs.writeFileSync(path.join(folder, 'model.glb'), files.glb);
  const params = path.join(folder, 'params.json');
  if (files.isDefault) fs.rmSync(params, {force: true});
  else fs.writeFileSync(params, JSON.stringify(files.settings, null, 2) + '\n');
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [only, yaw] = process.argv.slice(2);
  for (const plant of LSYSTEM_PLANTS.filter(p => !only || p.model === only || p.id === only)) {
    const {svg, glb, stats, isDefault} = writePlant(plant, readSettings(plant), yaw === undefined ? VIEW.yaw : Number(yaw));
    console.log(`${plant.id}${isDefault ? '' : ' (saved settings)'}: SVG ${stats.faces} faces in ${stats.paths} paths, ${(svg.length / 1024).toFixed(0)} KB; GLB ${stats.triangles} triangles, ${(glb.length / 1024).toFixed(0)} KB, ${stats.height.toFixed(2)} m tall`);
  }
}
