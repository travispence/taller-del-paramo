import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stations} from './stations.mjs';
import {overlap,marks} from './water.mjs';

const data=JSON.parse(readFileSync(new URL('survey.json',import.meta.url)));
test('water spans respect occlusion gaps, pitch and missing water',()=>{
  const marks=[[10,20,60]];
  assert.equal(overlap(marks,[]),0);
  assert.equal(overlap(marks,[[0,20,5,60],null,[20,20,25,60]]),0);
  assert.equal(overlap(marks,[[0,10,5,30],[20,30,25,70]]),50);
  assert.equal(overlap(marks,[[0,10,0,70],[20,10,20,70]]),100);
});
test('each saved comparison includes the same two terrain measurements and both plates',()=>{
  for(const name of Object.keys(stations)){
    const {original,revised}=data.stations[name];
    assert.equal(original.water.length,128);
    assert.equal(revised.water.length,128);
    assert.ok(revised.eye>0);
    assert.ok(overlap(marks[name],revised.water)>overlap(marks[name],original.water));
    for(const suffix of ['','-original','-revised']){
      const bytes=readFileSync(new URL(name+suffix+'.webp',import.meta.url));
      assert.equal(bytes.toString('ascii',8,12),'WEBP');
    }
  }
});

test('the ridge pass improves the central silhouette at the same eye height',async()=>{
  const {skylineError}=await import('./water.mjs');
  const {prior,revised}=data.stations.margins;
  assert.equal(prior.eye,revised.eye);
  assert.deepEqual(prior.water,revised.water);
  for(const {skyline} of [prior,revised]){
    assert.equal(skyline.length,128);
    assert.ok(skyline.every(([x,y],i)=>x===10*i && Number.isFinite(y)));
  }
  assert.ok(skylineError(revised.skyline)<skylineError(prior.skyline));
  assert.equal(readFileSync(new URL('margins-prior.webp',import.meta.url)).toString('ascii',8,12),'WEBP');
});
