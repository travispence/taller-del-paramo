// Read-only bridge to an adjacent Cajas checkout. Run the four Puya
// exports first. No server, external downloads or game changes required.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fitVisitor } from './cajas-visitor.mjs';
import { plan, presets, sample, specimen, tolerance, lastFrame } from './watch.mjs';

const checkout = resolve(process.argv[2] || '../cajas-expedition');
const game = file => import(pathToFileURL(resolve(checkout, 'experiments/flight', file)));
const { createBird } = await game('js/birds.js');
const { loadPlantGeometry } = await game('js/plant-geometry.js');
const { Vector3, Group } = await game('vendor/three.module.js');
console.log('Cajas', execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim());

const bird = createBird('metaltail');
const { billWorld, pose, hover } = fitVisitor(bird);

// Control from wildlife.js. Freeze a centered approach at maximum extension
// with no yaw jitter, vertical bob or easing lag. This is an offset check.
bird.apply(hover);
bird.group.position.set(0, -.028, .068 - .02);
const control = billWorld().length();
console.log('Unadjusted probe at maximum extension (mm)', (control * 1000).toFixed(3));

const stage = new Group();
stage.position.set(50, 960, -31);
stage.rotation.y = -.73;
const stem = new Group(), headMesh = new Group();
stem.add(headMesh);
stage.add(stem, bird.group);

for (const seed of Object.keys(presets).map(Number)) {
  const folder = new URL('../../out/puya/estrellascocha-wool-v1-' + seed + '/', import.meta.url);
  const data = JSON.parse(await readFile(new URL('flowers.json', folder)));
  assert.equal(data.version, 1);
  assert.equal(data.seed, seed);
  const plant = specimen(seed, data.flowers);
  headMesh.rotation.y = plant.rotation;
  for (const tier of ['candidate', 'candidate-mid']) {
    const bytes = await readFile(new URL(tier + '.glb', folder));
    const geometry = await loadPlantGeometry('data:model/gltf-binary;base64,' + bytes.toString('base64'));
    const positions = geometry.attributes.position;
    const mouths = new Map();
    for (const { mouth, bract } of data.flowers) {
      const point = new Vector3(...mouth), v = new Vector3();
      for (let i = 0; i < positions.count; i++) {
        if (v.fromBufferAttribute(positions, i).distanceTo(point) < 1e-7) {
          mouths.set(bract, v);
          break;
        }
      }
      assert.ok(mouths.has(bract), 'Missing petal anchor ' + bract);
    }
    let maxError = 0, touches = 0, falsePositives = 0;
    for (const round of plan(plant)) {
      for (let frame = 0; frame <= lastFrame; frame++) {
        const state = sample(plant, round, frame);
        stem.rotation.z = state.bend;
        pose(state);
        const bill = billWorld();
        const gaps = plant.sites.map(s => bill.distanceTo(headMesh.localToWorld(mouths.get(s.bract).clone())));
        const gap = Math.min(...gaps);
        maxError = Math.max(maxError, Math.abs(gap - state.gap));
        if (gap <= tolerance) {
          touches++;
          if (state.contact !== gaps.indexOf(gap)) falsePositives++;
        } else assert.equal(state.contact, null);
      }
    }
    assert.ok(maxError < 1e-7 && touches > 0 && !falsePositives);
    console.log({ seed, tier, mouths: mouths.size, touches, falsePositives, maxErrorMicrons: +(maxError * 1e6).toFixed(4) });
    geometry.dispose();
  }
}
