import test from 'node:test';
import assert from 'node:assert/strict';
import {Float32BufferAttribute,BufferGeometry} from '../../vendor/three/three.module.js';
import {bankPlacements,bankTerrain} from './banks.mjs';
import {channel,reaches} from './reach.mjs';

test('spacing survives projection to each of the four banks',()=>{
  for(const p of Object.values(reaches)) {
    const rocks=bankPlacements(channel(p));
    assert.equal(rocks.length,18);
    assert.equal(rocks[0].seed,4171015352);
    for(const [i,r] of rocks.entries()) for(const q of rocks.slice(0,i)) {
      assert.ok(Math.hypot(r.x-q.x,r.z-q.z) >= .489*(r.size+q.size));
    }
  }
});

test('terrain seating samples both triangles of a sheared bed cell',()=>{
  const bed=new BufferGeometry();
  bed.setAttribute('position',new Float32BufferAttribute([0,2,0, 2,8,0, 1,4,1, 3,16,1],3));
  const height=bankTerrain(bed,1,1);
  assert.equal(height(.75,.25),4);
  assert.equal(height(2.25,.75),11);
  assert.equal(height(3,1),16);
});
