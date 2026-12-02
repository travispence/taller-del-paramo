import assert from 'node:assert/strict';
import { cameraAt, chooseDetail, lastSample, policies, routes, scheduleWalk, specimens } from './walk-path.mjs';

assert.deepEqual(specimens.map(({ seed }) => seed), [2611, 7319, 1841]);
assert.deepEqual(cameraAt(0), cameraAt(lastSample));
assert.notDeepEqual(cameraAt(lastSample / 2, 'trail'), cameraAt(lastSample / 2, 'edge'));

for (const route of Object.keys(routes)) {
  for (const policy of policies) {
    const run = scheduleWalk(route, policy);
    assert.equal(run.frames.length, lastSample + 1);
    assert.deepEqual(run, scheduleWalk(route, policy));
    assert.ok(run.frames.every(frame => frame.measurements.every(({ pixels, distance }) =>
      Number.isFinite(pixels) && pixels >= 0 && Number.isFinite(distance) && distance > 0)));
    if (policy === 'full') {
      assert.equal(run.changes.length, 0);
      assert.ok(run.frames.every(frame => frame.detail.every(detail => detail === 'full')));
      continue;
    }
    assert.ok(run.changes.some(change => change.sample < lastSample / 2));
    assert.ok(run.changes.some(change => change.sample > lastSample / 2));
    for (const { seed } of specimens) {
      const changes = run.changes.filter(change => change.seed === seed);
      assert.ok(changes.length >= 2 && changes.length <= 4);
      for (const [index, change] of changes.entries()) {
        if (index) assert.ok(change.sample - changes[index - 1].sample > 20);
      }
    }
  }
}

for (const [policy, enter, middle, leave] of [
  ['distance', { distance: 3.2 }, { distance: 3.7 }, { distance: 4.3 }],
  ['projected', { pixels: 72 }, { pixels: 64 }, { pixels: 55 }]
]) {
  assert.equal(chooseDetail(policy, 'mid', enter), 'full');
  assert.equal(chooseDetail(policy, 'full', middle), 'full');
  assert.equal(chooseDetail(policy, 'mid', middle), 'mid');
  assert.equal(chooseDetail(policy, 'full', leave), 'mid');
}
console.log('Both woodland paths replay deterministically with stable hysteresis for all three Puya individuals.');
