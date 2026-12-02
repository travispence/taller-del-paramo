import assert from 'node:assert/strict';
import {experiments,draw,seeded} from './experiments.mjs';
import {growPlant} from '../scripts/plant_lsystem3d_plants.mjs';
import { random as plantRandom } from '../scripts/plant_lsystem3d.mjs';
import { randomFrom as inletRandom } from './inlet/model.mjs';
import { seededRandom as landscapeRandom } from '../studio/dem-render.js';
const noop=()=>{};const ctx=new Proxy({}, {get:()=>noop,set:()=>true});
assert.equal(new Set(experiments.map(e=>e.id)).size,experiments.length);
assert.equal(seeded(42)(),seeded(42)());
const expected = [2581720956, 1925393290, 3661312704, 2876485805];
for (const makeRandom of [seeded, plantRandom, inletRandom]) {
  const next = makeRandom(42);
  assert.deepEqual(expected.map(() => next() * 2 ** 32), expected);
}
const ranged = landscapeRandom(42);
assert.deepEqual(expected.map(() => ranged(-2, 8)), expected.map(word => -2 + word / 2 ** 32 * 10));
for(const e of experiments){const mesh=e.id==='rendering'?growPlant('gynoxys',{seed:4477,order:e.initial}):null;for(const p of [0,70,100]){const result=draw(ctx,e.id,e.initial,p,4477,[],mesh);assert.equal(typeof result,'string');assert.ok(!result.includes('Unknown'));}}
console.log('Smoke-tested '+experiments.length+' experiments at three progress values (mock canvas).');
