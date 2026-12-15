import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { decodeTerrain } from '../../studio/dem-render.js';
import { catchment, event, reading, baseFlow, storms } from './basin.mjs';
import { nx, nz, count, X, Z, makeBed, crown, rocks } from './bed.mjs';
import { levels, pack, unpack, reach } from './fields.mjs';
import { carry, release } from './tracer.mjs';
import { solver } from './solve.mjs';

const data = file => readFile(new URL(file,import.meta.url));
const bytes = buffer => buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength);
const terrain = '../../examples/dem-scenes/cajas/terrain.';
const basin = catchment(decodeTerrain(bytes(await data(terrain+'bin')),JSON.parse(await data(terrain+'json'))));
const blob = bytes(await data('flow.bin'));
const fields = unpack(blob);
const near=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b);

test('all 107 modeled sources drain to the named gauge',()=>{
  assert.equal(basin.sources.length,107);
  assert.equal(basin.area,171200);
  for(const {i,delay} of basin.sources){
    assert.ok(delay>=0 && delay<16);
    let j=i;
    while(j!==basin.station && j>=0)j=basin.receiver[j];
    assert.equal(j,basin.station);
  }
});

test('all weather combinations account for the water and keep a distinct base flow',()=>{
  for(const storm of Object.keys(storms))for(const soil of ['wet','dry']){
    const run=event(basin,storm,soil);
    near(run.rainVolume,basin.area*storms[storm]/1000);
    near(run.rainVolume,run.absorbed+run.discharged+run.store+run.inTransit);
    near(run.discharged,run.series.reduce((n,p)=>n+(p.q-baseFlow)*60,0));
    assert.ok(run.series.every(p=>p.q>=baseFlow&&p.q<=levels.at(-1)));
    assert.equal(reading(run,0).q,baseFlow);
    assert.equal(reading(run,13).mm,0);
    if(run.peak!==baseFlow) assert.ok(run.atPeak>13);
  }
  const wet=event(basin);
  assert.equal(wet.atPeak,17);near(wet.peak,3.4918527669);
  assert.equal(event(basin,'downpour','dry').atPeak,19);
  assert.equal(event(basin,'shower','dry').peak,baseFlow);
  assert.throws(()=>event(basin,'snow'));
});

test('solver preserves a still pool and conserves inflow on a draining bed',()=>{
  const box=Float64Array.from({length:count},(_,i)=>Math.abs(X(i))>2||Math.abs(Z(i))>3?1:0);
  const lake=solver(box);
  lake.h.set(box.map(v=>v?0:.125));
  const still=lake.settle(0,.7);
  near(still.residual,0);near(still.lastOut,0);
  assert.ok(still.uz.every(v=>v===0)&&still.ux.every(v=>v===0));
  const f=solver();
  for(const q of [.105,3.6,.1]){
    const s=f.settle(q,1);
    near(s.residual,0);
    assert.ok(s.depth.every(v=>v>=0));
  }
});

test('shared ford geometry, valid stored stages, dry side boundaries',()=>{
  const bed=makeBed();
  for(const rock of rocks.filter(r=>r.step)) {
    const i=Math.round(rock.z*8+84)*nx+Math.round(rock.x*8+32);
    near(bed[i],crown(rock,X(i),Z(i)));
  }
  assert.equal(nx*nz,count);
  assert.deepEqual(pack(fields),blob);
  assert.throws(()=>unpack(blob.slice(0,100)));
  for(const field of fields) for(let i=0;i<count;i++){
    assert.ok(field.depth[i]>=0);
    assert.ok(Math.hypot(field.ux[i],field.uz[i])<5);
    if(Math.abs(X(i))===4)assert.equal(field.depth[i],0);
  }
  const r=reach(fields);
  assert.deepEqual(levels.map(q=>r.setFlow(q).exposed),[5,4,3,2,1,1,0,0,0]);
});

test('high water opens the side course and rewinding restores the crossing',()=>{
  const f=reach(fields);
  const before=f.setFlow(baseFlow),initial=f.y.slice();
  const wet=f.setFlow(event(basin).peak);
  assert.equal(before.branch,0);near(wet.branch,.399,.001);
  assert.equal(before.exposed,5);assert.equal(wet.exposed,0);
  assert.deepEqual(f.setFlow(baseFlow),before);
  assert.deepEqual(f.y,initial);
});

test('the same release takes opposite sides at low and peak flow, independently of frame rate',()=>{
  const f=reach(fields);
  for(const [q,side,ford] of [[baseFlow,'left',21.275],[event(basin).peak,'right',4.825],[.42,null,null]]){
    f.setFlow(q);
    const a=release(f),b=release(f);
    assert.equal(release(f,3.9,-2),null);
    carry(f,a,37);
    for(let k=0;k<60*37;k++)carry(f,b,1/60);
    assert.equal(a.status,side?'downstream':'stranded');
    assert.equal(a.side,side);
    if(ford===null)assert.equal(a.ford,null);
    else near(a.ford,ford);
    assert.deepEqual(a.path,b.path);
    assert.equal(a.ford,b.ford);
  }
});
