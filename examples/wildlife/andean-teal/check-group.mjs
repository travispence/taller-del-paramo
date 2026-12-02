import assert from 'node:assert/strict';
import { duration, frameAt, measure, replay, seeds, spacing } from './group-motion.mjs';

const runs = seeds.map(seed => {
  const frames = replay(seed);
  const repeat = replay(seed);
  const control = replay(seed, { avoid: false });
  const adjusted = measure(frames);
  const unadjusted = measure(control);

  assert.equal(frames.length, 721, 'Twelve seconds at 60 Hz include both endpoints');
  assert.equal(frames[0].length, 3);
  assert.deepEqual(frames, repeat, 'The same seed produces identical trajectories');
  assert.deepEqual(frames[0], control[0], 'The control starts from the same state');
  for (const time of [duration, 9.051, 0.012, 3.183, 0, 9.051]) {
    assert.deepEqual(frameAt(frames, time), frameAt(repeat, time), 'Seeking is independent of playback order');
  }
  assert.deepEqual(frameAt(frames, -1), frames[0]);
  assert.deepEqual(frameAt(frames, duration + 1), frames.at(-1));

  // Check playback interpolation between fixed steps as well as stored frames.
  for (let i = 0; i < (frames.length - 1) * 2; i++) {
    const { pair, shallows } = spacing(frameAt(frames, i / 120));
    assert.ok(pair.metres > 0.46, 'The bird centers stay farther apart than one rig length');
    assert.ok(shallows.metres > 0.32, 'All birds stay on the open side of the shallow edge');
  }
  assert.ok(unadjusted.pair.metres < 0.16, 'The control exhibits crowding without a neighbor response');
  assert.ok(adjusted.shallows.metres > unadjusted.shallows.metres + 0.08);
  assert.ok(adjusted.pairTurn.strength > 0.15 && adjusted.shoreTurn.strength > 0.15);
  assert.ok(frames.at(-1).every((bird, index) => bird.x > frames[0][index].x + 2.5));
  return {
    seed, frames, measurements: {
      closestPair: adjusted.pair.metres.toFixed(3),
      shoreline: adjusted.bank.metres.toFixed(3),
      shallowEdge: adjusted.shallows.metres.toFixed(3),
      controlPair: unadjusted.pair.metres.toFixed(3),
      controlShoreline: unadjusted.bank.metres.toFixed(3),
      controlShallowEdge: unadjusted.shallows.metres.toFixed(3),
    },
  };
});

assert.notDeepEqual(runs[0].frames, runs[1].frames);
console.table(runs.map(({ seed, measurements }) => ({ seed, ...measurements })));
