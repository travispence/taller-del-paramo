import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute } from 'three';
import { lakeField } from './lake-field.mjs';
import { liveLakes, livePlacements } from './live-lakes.mjs';

// Two small lakes clip the same DEM triangle. The strip between them
// has one bank on each lake, even though neither edge has a grid node.
function setup() {
  const meta = { nx:13, ny:3, cell:40, lakes:[
    { sourceId:41, outline:[[6,1],[6.25,1],[6,1.25]], waterLevel:100 },
    { sourceId:42, outline:[[6.75,1],[7,1],[6.75,1.25]], waterLevel:60, mappedLevel:90 },
  ] };
  const shoreData = { triangulatedPatches:[{
    key:36, waterLakes:[0,1],
    water:[6,1,100, 6.25,1,100, 6,1.25,100, 6.75,1,60, 7,1,60, 6.75,1.25,60],
    land:[6.25,1,100, 6.75,1,60, 6.75,1.25,60],
  }] };
  // Give the two shores their nearest half-cell samples. The clipped
  // faces above determine the exact weights between the water planes.
  const columns = 2*meta.nx-1, count = columns*(2*meta.ny-1);
  const nearest = Int16Array.from({length:count},(_,i)=>+(i%columns>13));
  const second = nearest.map(id=>1-id);
  const distance = ids=>Float32Array.from(ids,(id,i)=>(i%columns-12-2*id)**2);
  const field = lakeField({meta,shoreData},{columns,nearest,second,d1:distance(nearest),d2:distance(second)});
  const world = { lakes:meta.lakes, baseElevation:50, sampleBase:()=>7, sampleHeight:()=>8,
    sampleWaterLevel:x=>x===0 ? 50 : undefined, gridToWorld:(x,z,y=7)=>({x,y,z}) };
  return { world, levels:liveLakes(world,field) };
}

const attribute = (data, stride=3) => new BufferAttribute(new Float32Array(data),stride);

test('opposite lake edits meet on a shared bank and fade into the surrounding hills', () => {
  const { world, levels } = setup();
  levels.set({41:20,42:-40});
  assert.equal(world.lakes[1].waterLevel,50);
  assert.equal(world.lakes[1].worldY,0);
  assert.equal(world.lakes[1].mappedLevel,90);
  const height = levels.field.sample;
  assert.equal(height(5,-1),20);
  assert.equal(height(35,-1),-10);
  assert.equal(height(20,-2),5);
  assert.ok(height(-80,0)>0 && height(-80,0)<20);
  assert.equal(height(-240,0),0);
  assert.equal(height(-250,0),0);
  assert.equal(world.sampleHeight(20,-2),13);
  assert.equal(world.sampleBase(20,-2),12);
  assert.equal(world.sampleWaterLevel(0,0),70);
  assert.equal(world.sampleWaterLevel(20,-2),undefined);
  assert.equal(world.gridToWorld(20,-2).y,12);
  assert.equal(world.gridToWorld(20,-2,4).y,4);
});

test('live mesh updates are reversible, bounded and apply to newly opened cells', () => {
  const { levels } = setup();
  const p = attribute([0,20,0, 20,32,-2, 40,4,0, -240,14,0]);
  const lift = attribute([0,0,0,0],1);
  const original = p.array.slice();
  levels.bind(p,{lift});
  for (let i=-500; i<=500; i++) levels.set({41:i/10,42:-i/10});
  assert.deepEqual([...lift.array],[50,15,-20,0]);
  assert.deepEqual(p.updateRanges,[{start:0,count:9}]);
  assert.deepEqual(lift.updateRanges,[{start:0,count:3}]);
  const detail = attribute([20,32,-2]);
  const close = levels.bind(detail);
  assert.equal(detail.getY(0),47);
  close();
  levels.set({42:-30});
  assert.equal(detail.getY(0),47);
  assert.deepEqual(p.array,original);
  const version = p.version;
  levels.set({42:-30});
  assert.equal(p.version,version);
});

test('resident plants and recycled grass batches follow the same bank exactly once', () => {
  const { levels } = setup();
  const pose = (x,y,z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
  const matrix = attribute(pose(20,32,-2),16);
  const mesh = { count:1, instanceMatrix:matrix.clone() };
  const update = livePlacements(levels);
  levels.bind(matrix);
  levels.set({41:30,42:-40});
  update(mesh);
  update(mesh);
  assert.deepEqual([...matrix.array],pose(20,42,-2));
  assert.deepEqual(mesh.instanceMatrix.array,matrix.array);
  mesh.instanceMatrix.array.set(pose(5,24,-1));
  mesh.instanceMatrix.needsUpdate = true;
  update(mesh);
  assert.deepEqual([...mesh.instanceMatrix.array],pose(5,54,-1));
  levels.set({42:-30});
  update(mesh);
  assert.deepEqual([...mesh.instanceMatrix.array],pose(5,24,-1));
});
