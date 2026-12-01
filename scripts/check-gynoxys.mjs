import assert from 'node:assert/strict';
import { growPlant } from './plant_lsystem3d_plants.mjs';
import { LSYSTEM_PLANTS, plantFiles } from './plant_lsystem3d_svg.mjs';
for (const id of ['gynoxys-miniphylla', 'gynoxys-buxifolia']) {
  const plant = LSYSTEM_PLANTS.find(p => p.id === id);
  const baseline = growPlant(plant.model);
  assert.deepEqual(growPlant(plant.model), baseline);
  for (const form of [0, 1, 2]) for (const maturity of [0, 0.55, 1]) {
    const mesh = growPlant(plant.model, {form, maturity});
    assert(mesh.pos.length > 0 && mesh.pos.every(Number.isFinite));
    assert.equal(mesh.col.length, mesh.pos.length);
    assert(mesh.idx.every(i => Number.isInteger(i) && i >= 0 && i < mesh.pos.length / 3));
  }
  assert(growPlant(plant.model, {flowering: 0}).triangles < baseline.triangles);
  const stress = growPlant(plant.model, {seed:42,form:0,stems:8,order:3,twigPairs:9,heads:10,foliage:1,flowering:1});
  assert(stress.triangles < 500000);
  const files = plantFiles(plant);
  assert(files.svg.includes('<svg'));
  const view = new DataView(files.glb.buffer);
  assert.equal(view.getUint32(0, true), 0x46546c67);
  assert.equal(view.getUint32(8, true), files.glb.length);
}
console.log('Gynoxys field shrubs: deterministic growth, forms, stages and exports checked.');
