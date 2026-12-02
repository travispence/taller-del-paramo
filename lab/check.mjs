import assert from 'node:assert/strict';
import {experiments,draw,seeded} from './experiments.mjs';
import {growPlant} from '../scripts/plant_lsystem3d_plants.mjs';
const noop=()=>{};const ctx=new Proxy({}, {get:()=>noop,set:()=>true});
assert.equal(new Set(experiments.map(e=>e.id)).size,experiments.length);
assert.equal(seeded(42)(),seeded(42)());
for(const e of experiments){const mesh=e.id==='rendering'?growPlant('gynoxys',{seed:4477,order:e.initial}):null;for(const p of [0,70,100]){const result=draw(ctx,e.id,e.initial,p,4477,[],mesh);assert.equal(typeof result,'string');assert.ok(!result.includes('Unknown'));}}
console.log('Smoke-tested '+experiments.length+' experiments at three progress values (mock canvas).');
