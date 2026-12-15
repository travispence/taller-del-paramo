import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../../vendor/three/three.module.js';
import { growEstrellascochaPuyaDetailV1 } from '../../scripts/plant_lsystem3d_plants.mjs';
import { createVisitor } from './bird.mjs';
import { specimen, plan, sample, lastFrame, letters, tolerance } from './watch.mjs';

const paths = {
  2611: ['CABCB', 'CACBA', 'ABCBA'],
  7319: ['BACAB', 'CACBA', 'BACAB']
};
const route = rounds => rounds.map(r => letters[r.target]).join('');
const vec = p => new THREE.Vector3(...p);
for (const seed of [2611, 7319]) {
  const { flowers, full, middle } = growEstrellascochaPuyaDetailV1({ seed });
  const plant = specimen(seed, flowers);

  test(seed + ' · all flower mouths land on retained vertices in both models', () => {
    assert.equal(flowers.length, seed === 2611 ? 13 : 19);
    assert.equal(new Set(flowers.map(f => f.bract)).size, flowers.length);
    for (const { mouth, outward } of flowers) {
      assert.ok(Math.abs(vec(outward).length() - 1) < 1e-10);
      for (const mesh of [full, middle]) {
        const matches = mesh.idx.some(i => mouth.every((v, k) => Math.abs(mesh.pos[i * 3 + k] - v) < 1e-10));
        assert.ok(matches);
      }
    }
    assert.throws(() => specimen(seed, []), /Missing open flower/);
  });

  test(seed + ' · changing one assumption affects only its own route', () => {
    const runs = [plan(plant), plan(plant, { memory: false }), plan(plant, { wind: false })];
    assert.deepEqual(runs.map(route), paths[seed]);
    const reward = rounds => rounds.reduce((total, round) => total + round.reward, 0).toFixed(2);
    assert.deepEqual(runs.map(reward), seed === 2611 ? ['4.75','4.13','4.72'] : ['4.80','4.28','4.80']);
    for (const rounds of runs) {
      for (const r of rounds) {
        assert.notEqual(r.target, r.previous);
        assert.notEqual(r.target, r.hover);
        assert.ok(r.fill.every(v => v >= 0 && v <= 1));
        if (r.previous !== null) assert.equal(r.fill[r.previous], plant.sites[r.previous].refill);
      }
    }
    const variant = structuredClone(plant);
    const j = seed === 2611 ? 2 : 0;
    const threshold = seed === 2611 ? 48 : 37;
    variant.sites[j].refill = (threshold - 1) / 100;
    assert.equal(route(plan(variant)), seed === 2611 ? 'CABCB' : 'BACBA');
    variant.sites[j].refill = threshold / 100;
    assert.equal(route(plan(variant)), seed === 2611 ? 'CACBC' : 'BACAB');
    assert.deepEqual(plan(plant), runs[0]);
  });

  test(seed + ' · every refill setting offers a hover and a reachable photo', () => {
    const varied = structuredClone(plant);
    const paths = new Map();
    for (let value = 0; value <= 100; value++) {
      varied.sites[seed === 2611 ? 2 : 0].refill = value / 100;
      for (const round of plan(varied)) {
        // Fullness determines the flight but plays no role in posing it.
        paths.set([round.index, round.previous, round.hover, round.target].join('/'), round);
      }
    }
    for (const round of paths.values()) {
      assert.ok(sample(plant, round, 72).hovering);
      assert.equal(sample(plant, round, 234).contact, round.target);
      for (let i = 0; i <= lastFrame; i++) {
        const { contact } = sample(plant, round, i);
        assert.ok(contact === null || contact === round.target);
      }
    }
  });

  test(seed + ' · every bill contact is a single continuous, replayable window', () => {
    const bird = createVisitor();
    const bill = bird.root.children[0];
    // Most forward vertex of the merged head, transformed by the actual rig.
    const p = bill.geometry.attributes.position;
    let apex = 0;
    for (let i = 1; i < p.count; i++) if (p.getX(i) < p.getX(apex)) apex = i;
    const tip = new THREE.Vector3().fromBufferAttribute(p, apex);
    assert.ok(tip.length() < 1e-5);
    const rounds = plan(plant);
    for (const round of rounds) {
      const frames = Array.from({ length: lastFrame + 1 }, (_, i) => sample(plant, round, i));
      assert.ok(frames[72].gap > .04);
      assert.equal(frames[72].nearest, round.hover);
      const hovers = frames.filter(p => p.hovering);
      assert.deepEqual(hovers.map(p => p.frame), Array.from({ length: 35 }, (_, i) => i + 57));
      assert.ok(hovers.every(p => p.contact === null && p.nearest === round.hover));
      const contacts = frames.filter(p => p.contact !== null);
      assert.ok(contacts.length >= 52 && contacts.length <= 53);
      assert.equal(contacts.at(-1).frame - contacts[0].frame + 1, contacts.length);
      assert.ok(contacts.every(p => p.contact === round.target && p.focus === 1));
      if (round.index) {
        const previous = sample(plant, rounds[round.index - 1], lastFrame);
        assert.ok(vec(previous.bill).distanceTo(vec(frames[0].bill)) < 1e-10);
        assert.ok(Math.abs(previous.direction - frames[0].direction) < 1e-12);
      }
      for (const state of frames.reverse()) {
        assert.deepEqual(sample(plant, round, state.frame), state);
        bird.pose(state);
        const end = bill.localToWorld(tip.clone());
        assert.ok(end.distanceTo(vec(state.bill)) < 1e-8);
        const gap = end.distanceTo(vec(state.mouths[round.target]));
        assert.equal(gap <= tolerance, state.contact !== null);
      }
    }
  });
}
