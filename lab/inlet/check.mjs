import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CAMERA, DEFAULT_PRESET, FIELD_MARKS, cleanPreset, community, createInlet, flowTracks, modelMarks, onPlane, project } from './model.mjs';

const example = JSON.parse(await readFile(new URL('./preset-v1.json', import.meta.url), 'utf8'));
assert.deepEqual(cleanPreset(example), example);
assert.throws(() => cleanPreset({ ...example, stage: NaN }));
assert.throws(() => cleanPreset({ ...example, version: 2 }));
assert.throws(() => cleanPreset({ ...example, seed: 0.5 }));
assert.throws(() => cleanPreset({ ...example, layers: ['shoreline'] }));

const fitted = createInlet();
const markers = modelMarks(fitted);
const residuals = markers.map(([x, y], index) => Math.hypot(x - FIELD_MARKS[index].photo[0], y - FIELD_MARKS[index].photo[1]));
assert.ok(residuals.every(error => error < 10));
const fromPixel = onPlane(673, 163, -.17);
assert.ok(Math.hypot(project(fromPixel.x, fromPixel.z, -.17)[0] - 673, project(fromPixel.x, fromPixel.z, -.17)[1] - 163) < 1e-8);
assert.deepEqual(modelMarks(createInlet({ ...DEFAULT_PRESET, seed: 617 })), markers);
const revised = createInlet(example);
const throatZ = onPlane(CAMERA.x, 153).z;
assert.ok(revised.bank(1, throatZ) - revised.bank(0, throatZ) < .8 * (fitted.bank(1, throatZ) - fitted.bank(0, throatZ)));
assert.notDeepEqual(revised.rock, fitted.rock);

for (const [mode, seed] of [['fitted', 483], ...[0, 42, 4477, 73642, 999999].map(value => ['seeded', value])]) {
  const preset = { ...DEFAULT_PRESET, mode, seed };
  const low = createInlet({ ...preset, stage: -.28 });
  const middle = createInlet(preset);
  const high = createInlet({ ...preset, stage: .28 });
  const roots = community(low);
  assert.deepEqual(roots, community(high));
  assert.ok(roots.length > 500);
  assert.ok(roots.some(root => root.species === 'reed'));
  assert.ok(roots.some(root => root.species === 'sedge'));
  assert.ok(roots.some(root => root.species === 'tussock'));
  const flooded = model => roots.filter(root => model.waterAt(root.x, root.z)).length;
  assert.ok(flooded(low) < flooded(middle) && flooded(middle) < flooded(high));
  for (const model of [low, middle, high]) {
    const rock = model.rock;
    assert.ok(model.waterAt(rock.x, rock.z));
    for (const track of flowTracks(model)) {
      assert.ok(track.length > 50);
      for (const [index, point] of track.entries()) {
        assert.ok(model.waterAt(point.x, point.z));
        assert.ok(model.bed(point.x, point.z) < model.stage);
        assert.ok(Math.hypot(point.x - rock.x, (point.z - rock.z) / 1.5) >= rock.halfWidth + .25 - 1e-8);
        if (index > 0) assert.ok(point.z > track[index - 1].z);
      }
    }
  }
}
console.log(`Taitachugo geometry: 6 fitted landmarks, max registration residual ${Math.max(...residuals).toFixed(1)} px; 6 seeds/modes by 3 levels.`);
