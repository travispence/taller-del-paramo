import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { decodeTerrain } from '../../studio/dem-render.js';
import { compareReach, crossedCells, onTerrainGrid } from './channel.mjs';
import { routeDrainage, terminalKind, terrainWindow, toreadora } from './routing.mjs';

const data = new URL('../../examples/dem-scenes/cajas/', import.meta.url);
const meta = JSON.parse(await readFile(new URL('terrain.json', data), 'utf8'));
const buffer = await readFile(new URL('terrain.bin', data));
const fixture = JSON.parse(await readFile(new URL('mapped-reach.json', import.meta.url), 'utf8'));

test('source lon-lat axes and registration align to grid sample centers', () => {
  const [west, south] = meta.bounds;
  assert.deepEqual(onTerrainGrid([west, south], meta), [0, 0]);
  const point = onTerrainGrid([west + meta.cell / meta.metresPerDegree[0], south + meta.cell / meta.metresPerDegree[1]], meta);
  assert.ok(Math.hypot(point[0] - 1, point[1] - 1) < 1e-8);
  assert.equal(fixture.coordinateReference, 'OGC:CRS84 (longitude, latitude)');
  assert.equal(fixture.license, 'ODbL-1.0');
});

test('a line through a grid corner visits positive-length cells only', () => {
  const grid = { x: 10, y: 20, width: 3, height: 3 };
  const cells = crossedCells([[10.05, 20.05], [12.12, 22.12]], grid);
  assert.deepEqual(cells.map(entry => entry.cell), [0, 4, 8]);
  assert.deepEqual(crossedCells([[12.12, 22.12], [10.05, 20.05]], grid).map(entry => entry.cell), [8, 4, 0]);
  assert.deepEqual(crossedCells([[9.5, 22.4], [12.5, 22.4]], grid).map(entry => entry.cell), [6, 7, 8]);
});

test('two independently mapped stream reaches retain distinct raw D8 outcomes', () => {
  const world = decodeTerrain(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength), meta);
  const grid = terrainWindow(world, toreadora);
  const flow = routeDrainage(grid);
  const [west, northwest] = fixture.features.map(feature => compareReach(feature, meta, grid, flow));
  assert.deepEqual(west.counts, { aligned: 13, divergent: 3, unrouted: 0, water: 0, indeterminate: 0, endsAtPitOrFlat: 7 });
  assert.deepEqual(northwest.counts, { aligned: 6, divergent: 6, unrouted: 0, water: 1, indeterminate: 0, endsAtPitOrFlat: 11 });
  assert.deepEqual([west.near, west.stations.length, northwest.near, northwest.stations.length], [50, 55, 6, 33]);
  assert.deepEqual([west, northwest].map(reach => Math.round(reach.maxOffset)), [45, 203]);
  assert.deepEqual(west.trace[0], [307, 317]);
  assert.deepEqual(west.trace.at(-1), [318, 311]);
  assert.deepEqual(northwest.trace[0], [301, 323]);
  assert.deepEqual(northwest.trace.at(-1), [300, 323]);
  for (const reach of [west, northwest]) {
    assert.equal(reach.traceEnd, terminalKind.lake);
    assert.equal(reach.unresolvedEnds.size, 1);
    assert.equal(flow.endKind[[...reach.unresolvedEnds][0]], terminalKind.pit);
  }
  const invalid = { geometry: { type: 'LineString', coordinates: [[0, 0], [0.1, 0.1]] } };
  assert.throws(() => compareReach(invalid, meta, grid, flow), /outside the fixed terrain window/);
});
