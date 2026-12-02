import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { random } from '../scripts/seeded-random.mjs';
import { decodeTerrain } from '../studio/dem-render.js';
import { terrainWindow, toreadora } from './drainage/routing.mjs';
import { classifyHabitat, placeCommunity } from './community-habitat.mjs';

test('shore weights use physical distances, exclude water and decrease on steep ground', () => {
  const width = 9;
  const height = 9;
  const heights = new Float32Array(width * height).fill(100);
  const lakes = new Uint8Array(heights.length);
  lakes[0] = 1;
  const grid = { width, height, heights, lakes, cell: 40 };
  const flat = classifyHabitat(grid);
  assert.equal(flat.distance[1], 40);
  assert.ok(Math.abs(flat.distance[width + 1] - 40 * Math.SQRT2) < .00001);
  assert.equal(flat.distance[heights.length - 1], Infinity);
  assert.equal(flat.wet[0], 0);
  assert.equal(flat.upland[0], 0);
  assert.ok(flat.wet[1] > flat.wet[3] && flat.upland[1] < flat.upland[3]);
  heights[2] = 128;
  const steep = classifyHabitat(grid);
  assert.ok(steep.wet[1] < flat.wet[1]);
  assert.ok(steep.upland[1] < flat.upland[1]);
});

const asset = name => new URL('../examples/dem-scenes/cajas/' + name, import.meta.url);
const [meta, bytes] = await Promise.all([
  readFile(asset('terrain.json'), 'utf8').then(JSON.parse),
  readFile(asset('terrain.bin')),
]);
const terrain = decodeTerrain(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), meta);
const habitat = classifyHabitat(terrainWindow(terrain, toreadora));

test('Toreadora selections match a full pairwise spacing scan', () => {
  const { width, height, cell, lakes, wet, upland } = habitat;
  const seed = 4477;
  const attempts = 525;
  for (const spacing of [40, 100, 220]) {
    const expected = [];
    const draw = random(seed);
    for (let trial = 0; trial < attempts; trial++) {
      const x = draw() * width * cell;
      const y = draw() * height * cell;
      const suitability = draw();
      const form = draw();
      const i = Math.floor(y / cell) * width + Math.floor(x / cell);
      if (lakes[i] || suitability >= Math.max(wet[i], upland[i])) continue;
      if (expected.some(other => Math.hypot(x - other.x, y - other.y) < spacing)) continue;
      expected.push({ trial, x, y, kind: form * (wet[i] + upland[i]) < wet[i] ? 'wet' : 'upland' });
    }
    const actual = placeCommunity(habitat, { seed, spacing, attempts });
    assert.deepEqual(actual.plants, expected);
    assert.equal(actual.plants.length + actual.rejected.length, attempts);
    for (const { x, y } of actual.plants) {
      assert.equal(lakes[Math.floor(y / cell) * width + Math.floor(x / cell)], 0);
    }
  }
});

test('progress is a deterministic prefix and a held-out seed retains both growth forms', () => {
  const options = { seed: 4477, spacing: 100 };
  const partial = placeCommunity(habitat, { ...options, attempts: 525 });
  const full = placeCommunity(habitat, { ...options, attempts: 750 });
  assert.deepEqual(full.plants.filter(p => p.trial < 525), partial.plants);
  assert.deepEqual(full.rejected.filter(p => p.trial < 525), partial.rejected);
  assert.deepEqual(partial.counts, { wet: 29, upland: 137, lake: 40, suitability: 185, spacing: 134 });
  assert.deepEqual(placeCommunity(habitat, { ...options, attempts: 0 }).plants, []);
  assert.deepEqual(placeCommunity(habitat, { ...options, attempts: 525 }), partial);
  const heldOut = placeCommunity(habitat, { ...options, seed: 6913, attempts: 525 });
  assert.deepEqual(heldOut.counts, { wet: 21, upland: 128, lake: 35, suitability: 212, spacing: 129 });
});
