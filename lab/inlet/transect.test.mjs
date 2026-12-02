import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanPreset, community, createInlet, DEFAULT_PRESET, visitPlantStems, project } from './model.mjs';
import { binRange, FIELD_PROFILE, measureTransect, transectStats } from './transect.mjs';

const scenarios = [
  ['fitted', 483, 'clustered', 513, 1, 6, 6, 11],
  ['fitted', 483, 'independent', 483, 3, 0, 0, 4],
  ['seeded', 4477, 'clustered', 480, 1, 6, 5, 11],
  ['seeded', 4477, 'independent', 499, 1, 0, 0, 7],
  ['seeded', 6913, 'clustered', 491, 1, 5, 4, 10],
  ['seeded', 6913, 'independent', 550, 4, 1, 1, 7],
];

test('manual bins share exact frame edges and exclude unclear intervals from agreement', () => {
  assert.deepEqual(binRange(0), [480, 504]);
  assert.deepEqual(binRange(FIELD_PROFILE.length - 1), [864, 888]);
  assert.deepEqual(transectStats(FIELD_PROFILE), { clumps: 2, open: 5, longestGap: 3 });
  assert.equal(FIELD_PROFILE.filter(label => label === 'unclear').length, 5);
});

test('fixed and variation seeds compare clumps and gaps under both proposal distributions', () => {
  for (const [mode, seed, placement, reedRoots, clumps, open, longestGap, agreements] of scenarios) {
    const model = createInlet({ ...DEFAULT_PRESET, mode, seed, placement });
    const result = measureTransect(model);
    assert.deepEqual(measureTransect(model), result);
    assert.equal(result.legible, 12);
    assert.deepEqual([result.reedRoots, result.clumps, result.open, result.longestGap, result.agreements],
      [reedRoots, clumps, open, longestGap, agreements]);
    assert.equal(result.bins.length, FIELD_PROFILE.length);
    assert.ok(result.bins.every(bin => bin.cover >= 0 && bin.cover <= 1 && bin.water >= 0 && bin.water <= 1));
  }
});

test('proposal choice preserves bank and bed geometry, and water level leaves every root anchored', () => {
  assert.deepEqual(cleanPreset({ ...DEFAULT_PRESET, placement: 'clustered' }), DEFAULT_PRESET);
  assert.throws(() => cleanPreset({ ...DEFAULT_PRESET, placement: 'unknown' }));
  for (const [mode, seed] of [['fitted', 483], ['seeded', 4477], ['seeded', 6913]]) {
    const baseline = createInlet({ ...DEFAULT_PRESET, mode, seed });
    const independent = createInlet({ ...DEFAULT_PRESET, mode, seed, placement: 'independent' });
    for (const point of [[-.5, .1], [1.2, 2.0], [-.8, 7.4], [3, 15]]) {
      const [x, z] = point;
      assert.equal(baseline.bed(x, z), independent.bed(x, z));
      assert.equal(baseline.nearEdge(x), independent.nearEdge(x));
      assert.equal(baseline.bank(0, z), independent.bank(0, z));
      assert.equal(baseline.bank(1, z), independent.bank(1, z));
    }
    assert.deepEqual(independent.rock, baseline.rock);
    for (const placement of ['clustered', 'independent']) {
      const state = { ...DEFAULT_PRESET, mode, seed, placement };
      const low = createInlet({ ...state, stage: -.20 });
      const high = createInlet({ ...state, stage: .20 });
      assert.deepEqual(community(low), community(high));
      assert.ok(community(low).every(root => root.elevation === low.bed(root.x, root.z) &&
        root.ground[1] === project(root.x, root.z, root.elevation)[1]));
      for (const model of [low, high]) {
        const roots = community(model);
        visitPlantStems(model, roots, stem => {
          assert.ok(stem.base[1] > stem.tip[1], 'cached geometry only describes visibly emerged strokes');
        });
      }
    }
  }
});
