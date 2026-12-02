import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { decodeTerrain } from '../../studio/dem-render.js';
import { routeDrainage, terminalKind, terrainWindow, toreadora } from './routing.mjs';

const example = (heights, lakes = Array(9).fill(0)) => ({
  width: 3,
  height: 3,
  cell: 40,
  heights: Float32Array.from(heights),
  lakes: Uint8Array.from(lakes),
});

test('D8 compares physical gradients and breaks ties in a fixed order', () => {
  const grid = example([10, 10, 10, 10, 10, 6, 10, 6, 5]);
  assert.equal(routeDrainage(grid).receiver[4], 7, 'north wins a cardinal tie and a steeper net drop on a longer diagonal does not win');
  grid.heights[8] = 4;
  assert.equal(routeDrainage(grid).receiver[4], 8, 'the diagonal wins if it has the greater drop per metre');
});

test('land flows into lake cells without routing through them', () => {
  const grid = example([0, 0, 0, 1, 1, 1, 2, 2, 2], [0, 1, 0, 0, 0, 0, 0, 0, 0]);
  const flow = routeDrainage(grid);
  assert.equal(flow.receiver[1], -1);
  assert.equal(flow.endKind[1], terminalKind.lake);
  assert.equal(flow.accumulation[1], 2, 'the lake counts only contributing land');
  assert.equal(flow.destination[7], 1);
  assert.deepEqual(flow.budget, { lake: 2, edge: 6, flat: 0, pit: 0 });
});

test('unfilled pits and flats are reported separately from crop edges', () => {
  const grid = example([9, 9, 9, 9, 8, 9, 9, 9, 9]);
  assert.equal(routeDrainage(grid).endKind[4], terminalKind.pit);
  assert.equal(routeDrainage(grid).accumulation[4], 9);
  grid.heights[4] = 9;
  const flow = routeDrainage(grid);
  assert.equal(flow.endKind[4], terminalKind.flat);
  assert.equal(flow.endKind[0], terminalKind.edge);
  assert.deepEqual(flow.budget, { lake: 0, edge: 8, flat: 1, pit: 0 });
});

test('the Toreadora DEM preset yields a deterministic, conserving downstream graph', async () => {
  const root = new URL('../../examples/dem-scenes/cajas/', import.meta.url);
  const [meta, bytes] = await Promise.all([
    readFile(new URL('terrain.json', root), 'utf8').then(JSON.parse),
    readFile(new URL('terrain.bin', root)),
  ]);
  const terrain = decodeTerrain(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), meta);
  const grid = terrainWindow(terrain, toreadora);
  const lake = meta.lakes.find(entry => entry.name === toreadora.lakeName);
  const index = (x, y) => (y - grid.y) * grid.width + x - grid.x;
  assert.equal(grid.lakes[index(Math.round(lake.x), Math.round(lake.y))], 1);
  assert.equal(grid.cell, 40);
  assert.equal(grid.heights[0], terrain.height[grid.y * terrain.nx + grid.x]);
  assert.throws(() => terrainWindow(terrain, { ...toreadora, x: terrain.nx }), RangeError);
  const flow = routeDrainage(grid);
  assert.deepEqual(flow, routeDrainage(grid));
  assert.deepEqual(flow.budget, { lake: 887, edge: 764, flat: 158, pit: 1350 });
  assert.equal(Object.values(flow.budget).reduce((sum, value) => sum + value, 0), grid.lakes.filter(value => !value).length);
  assert.equal(flow.destination[index(315, 315)], index(318, 311));
  for (let i = 0; i < flow.receiver.length; i++) {
    const target = flow.receiver[i];
    assert.equal(flow.receiver[flow.destination[i]], -1);
    if (target === -1) continue;
    assert.ok(grid.heights[target] < grid.heights[i], 'receiver is strictly lower');
    assert.ok(Math.abs(target % grid.width - i % grid.width) <= 1, 'receiver stays in the neighboring columns');
    assert.ok(Math.abs(Math.floor(target / grid.width) - Math.floor(i / grid.width)) <= 1, 'receiver stays in the neighboring rows');
    assert.ok(flow.accumulation[target] >= flow.accumulation[i]);
  }
});
