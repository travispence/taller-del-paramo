import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {entries,fixedSeeds} from '../catalogue.mjs';
import {bakeFor,fingerprint} from '../bakes.mjs';
import {placeFile,specimen} from './specimen.mjs';

const home=new URL('../../../../cajas-expedition/experiments/flight/data/flora/optical/',import.meta.url);
const scratch=async t=>{
  const dir=await mkdtemp(join(tmpdir(),'review-test-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  return dir;
};

test('Every inspection file has a route from a saved specimen with the exact variant and seed',async()=>{
  const seen=new Set();
  for(const e of entries)for(const kind of e.kinds){
    const settings={kind,variant:0,mode:'seeds',level:3};
    const route=bakeFor(e.id,settings);
    if(!route)continue;
    for(const i of [0,1]){
      const a=bakeFor(e.id,settings,i);
      const bytes=await readFile(new URL(a.file,home));
      const {extras}=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12))).meshes[0];
      assert.deepEqual([a.variant,a.seed],[extras.variant,extras.seed]);
      assert.deepEqual(a,bakeFor(e.id,{...settings,variant:1},1-i));
      assert.equal(a.seed,fixedSeeds(e,kind)[i]);
      assert.equal(bakeFor(e.id,{...settings,level:2},i),undefined);
      seen.add(a.file);
    }
  }
  assert.deepEqual([...seen].sort(),(await readdir(home)).filter(f=>f.endsWith('.glb')).sort());
});

test('Changing the seed, filename, selected edition or reviewed bytes rejects an export',async t=>{
  const dir=await scratch(t);
  const id='plant:salvia',settings={kind:'bake',variant:0,mode:'seeds',level:3,seed:1738,other:2469};
  const a=bakeFor(id,settings,1),bytes=await readFile(new URL(a.file,home));
  const asset={...a,sha256:await fingerprint(bytes)};
  const q={id,schema:'cajas-specimen/1',settings,asset,edition:1};
  const recipe=join(dir,'choice.json'),out=join(dir,'out');
  for(const patch of [{settings:{...settings,other:7319}},{edition:0},{asset:{...asset,file:'../other.glb'}},{asset:{...asset,sha256:'a'.repeat(64)}}]){
    await writeFile(recipe,JSON.stringify({...q,...patch}));
    await assert.rejects(()=>specimen(['--out',recipe,out]),/differ/);
    assert.deepEqual(await readdir(dir),['choice.json']);
  }
  await writeFile(recipe,JSON.stringify(q));
  await specimen(['--out',recipe,out]);
  assert.deepEqual(await readdir(out),[asset.file]);
  assert.deepEqual(await readFile(join(out,asset.file)),bytes);
});

test('An installation exchanges one local model while keeping its neighbour intact',async t=>{
  const dir=await scratch(t),old=Buffer.from('before'),bytes=Buffer.from('after');
  const file='salvia-0.glb',other='salvia-1.glb';
  await writeFile(join(dir,file),old);await writeFile(join(dir,other),old);
  await assert.rejects(()=>placeFile(dir,file,bytes),/EEXIST/);
  await assert.rejects(()=>placeFile(dir,'../invalid.glb',bytes,{install:true}),/Invalid/);
  await placeFile(dir,file,bytes,{install:true});
  assert.deepEqual((await readdir(dir)).sort(),[file,other]);
  assert.deepEqual(await readFile(join(dir,file)),bytes);
  assert.deepEqual(await readFile(join(dir,other)),old);
});

