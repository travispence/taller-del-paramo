import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access, readdir } from 'node:fs/promises';
import path from 'node:path';
import { examples } from '../examples/catalog.js';
import { LSYSTEM_PLANTS } from './plant_lsystem3d_svg.mjs';

const root = path.resolve(import.meta.dirname, '..');
const files = ['server.mjs', 'workshop-nav.js'];
for (const folder of ['studio', 'scripts', 'examples', 'tools']) {
  const entries = await readdir(path.join(root, folder), { recursive: true });
  files.push(...entries.filter(file => /\.m?js$/.test(file)).map(file => path.join(folder, file)));
}
for (const file of files) {
  execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'inherit' });
}

const ids = new Set();
const paths = new Set();
const growth = new Map(LSYSTEM_PLANTS.map(plant => [plant.id, plant.model]));
for (const asset of examples) {
  assert(!ids.has(asset.id), `Duplicate catalog ID: ${asset.id}`);
  ids.add(asset.id);
  assert.equal(asset.growth, growth.get(asset.id), `Unknown growth model for ${asset.id}`);
  for (const url of [asset.url, asset.model, asset.data, asset.reference?.url, ...(asset.insects ?? []).map(insect => insect.url)]) {
    if (!url) continue;
    assert(url.startsWith('/examples/'), `Unexpected asset location: ${url}`);
    paths.add(url);
  }
}
for (const id of growth.keys()) assert(ids.has(id), `Missing catalog entry for ${id}`);
for (const url of paths) await access(path.join(root, url));
console.log(`Checked ${files.length} JavaScript files, ${ids.size} catalog entries and ${paths.size} asset paths.`);
