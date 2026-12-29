import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sites,presets,model,cameraAt,point,controls} from './relief.mjs';

const survey=(x,z)=>900+x*.15-z*.08;
const full=()=>1;
const read=path=>readFileSync(new URL(path,import.meta.url));
const stats=JSON.parse(read('./views/stats.json'));

test('the four locked cameras have complete matched views and increasing peak relief',()=>{
  assert.equal(Object.keys(sites).length,4);
  for(const [id,site] of Object.entries(sites)){
    assert.deepEqual(point(site,0,0),site.origin.slice(0,2));
    assert.ok(Object.values(cameraAt(site)).every(Number.isFinite));
    let previous=-1;
    for(const [key,values] of Object.entries(presets)){
      const name=id+'-'+key;
      const image=read('./views/'+name+'.jpg');
      assert.equal(image.readUInt16BE(),0xffd8);
      assert.equal(image.readUInt16BE(image.length-2),0xffd9);
      const report=stats[name];
      assert.ok(report.maxRise>previous);
      previous=report.maxRise;
      const generated=model(site,values,survey,full);
      assert.equal(report.triangles,generated.triangles);
      assert.ok(report.maxRise<=generated.maxRise+.001);
      if(key==='current')assert.equal(generated.patches.length,0);
    }
  }
});

test('the maximum slider settings produce finite upward faces and buried ends',()=>{
  for(const site of Object.values(sites)){
    const values=controls.map(([,max])=>max);
    const {patches,maxRise}=model(site,values,survey,full);
    assert.ok(maxRise>60&&maxRise<220);
    for(const {positions:p,indices,tones} of patches){
      assert.ok(p.every(Number.isFinite)&&tones.every(Number.isFinite));
      for(let i=0;i<indices.length;i+=3){
        const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
        const ny=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]);
        assert.ok(ny>0,'folded strip or invalid index');
      }
      const stride=indices[1];
      for(let i=0;i<p.length/3;i++){
        if(i<stride||i>=p.length/3-stride||i%stride===0||i%stride===stride-1)
          assert.ok(p[i*3+1]<survey(p[i*3],p[i*3+2]));
      }
    }
  }
});

test('clearance suppresses the new geometry and custom settings are deterministic',()=>{
  const site=sites.togllacocha;
  const masked=model(site,presets.dramatic,survey,()=>0);
  assert.equal(masked.maxRise,0);
  for(const {positions:p} of masked.patches)
    for(let i=0;i<p.length;i+=3)assert.ok(p[i+1]<survey(p[i],p[i+2]));
  const values=[40,43,66,80,85];
  const one=model(site,values,survey,full),two=model(site,values,survey,full);
  assert.deepEqual(one,two);
});
