import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, prepareLayer, layerSources } from './sound.mjs';
import { createBird, perches, gustAt, descend, stations, walk, field, rock, edge, ground, pathX } from './land.mjs';

test('descent follows the same shore as the sound and stops on land', () => {
  const p = {...stations[0]};
  for (let i=0; i<500; i++) walk(p,0,1,.03);
  assert.ok(Math.abs(field(p).distance - .45)<1e-6);
  assert.ok(ground(p.x,p.z)>0);
  assert.equal(ground(p.x,edge(p.x)),0);
  assert.ok(field(p).shore > field(stations[0]).shore * 8);
});
test('turn, strafe and stop beside the outcrop in its wind shadow', () => {
  const p = { x:12, z:rock.z, yaw:Math.PI };
  for (let i=0; i<100; i++) walk(p,1,0,.03);
  assert.equal(p.x,rock.x + rock.radius);
  assert.ok(field(p).wind < .2 * field({...p,x:-p.x}).wind);
  assert.ok(field(p).grass > field({...p,x:pathX(p.z)}).grass);
});

test('trail ends on dry land while the listener turns', () => {
  const p = {...stations[0], yaw:1.5};
  for(let i=0;i<900;i++) {
    descend(p,1/60);
    assert.equal(p.x,pathX(p.z));
    assert.ok(field(p).distance>0);
  }
  assert.equal(p.z,stations[2].z);
  assert.equal(p.yaw,1.5);
});

function tone(hz) {
  const data = Float32Array.from({length:96000},(_,i)=>.5*Math.sin(2*Math.PI*i*hz/48000));
  return {duration:2, sampleRate:48000, length:data.length, numberOfChannels:1, getChannelData:()=>data};
}
test('measures levels and discriminates low and high textures',()=>{
  const low=analyse(tone(220)), high=analyse(tone(6000));
  assert.ok(Math.abs(low.stats.peak+6.02)<.01);
  assert.ok(Math.abs(low.stats.average+9.03)<.01);
  assert.ok(low.stats.wind > low.stats.grass+12);
  assert.ok(high.stats.grass > high.stats.wind+12);
  assert.equal(low.levels.length,20);
  assert.throws(()=>analyse(tone(0)),/silent/);
  assert.throws(()=>analyse({...tone(220),duration:1}),/2 seconds/);
});

test('the guided path flushes a calling bird across the trail, then it perches',()=>{
  const advance=createBird(), p={...stations[0]};
  const calls=[];
  let last, crossing=false;
  for(let i=0;i<850;i++){
    const moving=descend(p,1/60)>0;
    const bird=advance(p,i/60,moving);
    if(bird.call) calls.push([bird.call,bird.flying]);
    if(bird.flying && Math.abs(bird.position[0])<.2) crossing=true;
    if(last) assert.ok(Math.hypot(...bird.position.map((n,k)=>n-last[k]))<.16);
    last=bird.position;
  }
  assert.ok(crossing);
  assert.deepEqual(calls.slice(0,2),[['reply',false],['birds',true]]);
  assert.deepEqual(last,perches[1]);
});
test('standing near a perch allows calls without flushing the bird',()=>{
  const advance=createBird();
  const bird=advance({x:-4,z:16},1,false);
  assert.equal(bird.call,'reply');
  assert.equal(bird.flying,false);
  assert.equal(advance({x:-4,z:16},1,false).call,null);
  for(let t=0;t<50;t+=.125) assert.ok(gustAt(t)>=0 && gustAt(t)<=1);
});
test('field layers taper, retain pitch and expose only loaded slots',()=>{
  const grass=prepareLayer(tone(220));
  assert.equal(Math.abs(grass[0]),0);
  assert.equal(Math.abs(grass.at(-1)),0);
  const crossings=grass.reduce((n,x,i)=>n+Number(x>0 && grass[i-1]<=0),0);
  assert.equal(crossings,440);
  assert.ok(grass.every(n=>Math.abs(n)<=.75));
  assert.throws(()=>prepareLayer(tone(0)),/silent/);
  assert.throws(()=>prepareLayer({...tone(220),duration:46}),/45 seconds/);
  assert.deepEqual(layerSources({grass,lap:grass,reply:grass,filename:'hidden'}),
    {wind:[],grass:['grass'],shore:['lap'],birds:['reply']});
});
