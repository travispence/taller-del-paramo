import test from 'node:test';
import assert from 'node:assert/strict';
import {generateFungi,PRESETS,SUPPORTS} from '../lab/fungi/model.mjs';
import {encodeFungiGLB,fungiGeometry} from '../lab/fungi/export.mjs';

test('seven recipes yield closed, consistently wound, finite meshes for all mounts',()=>{
  for(const preset of Object.keys(PRESETS))for(const support of SUPPORTS){
    const options={preset,support,seed:7619,count:16};
    const close=generateFungi(options), game=generateFungi({...options,lod:'game'});
    assert(close.indices.length>game.indices.length);
    for(const mesh of [close,game]){
      const {positions,indices,colors}=mesh;
      assert.equal(positions.length,colors.length);
      assert(positions.every(Number.isFinite));
      assert(colors.every(v=>v>=0&&v<=1));
      const v=positions.length/3, edges=new Map();
      const edge=(a,b)=>{
        const key=Math.min(a,b)*v+Math.max(a,b), e=edges.get(key)??[0,0];
        e[0]++;e[1]+=a<b?1:-1;edges.set(key,e);
      };
      for(let i=0;i<indices.length;i+=3){
        const [a,b,c]=indices.subarray(i,i+3);
        assert(a<v&&b<v&&c<v&&a!==b&&b!==c&&a!==c);
        edge(a,b);edge(b,c);edge(c,a);
      }
      assert([...edges.values()].every(([n,balance])=>n===2&&balance===0),preset);
      const g=fungiGeometry(mesh);assert(g.attributes.normal.array.every(Number.isFinite));
      if(support!=='trunk')assert.equal(g.boundingBox.min.y,0);
      g.dispose();
    }
  }
});

test('seeds reproduce and export self-contained GLB at metre scale',()=>{
  for(const preset of Object.keys(PRESETS)){
    const options={preset,seed:27,lod:'game'},model=generateFungi(options);
    assert.deepEqual(model,generateFungi(options));
    assert.notDeepEqual(model.positions,generateFungi({...options,seed:87}).positions);
    const b=encodeFungiGLB(model),v=new DataView(b.buffer);
    assert.equal(v.getUint32(0,true),0x46546c67);
    assert.equal(v.getUint32(4,true),2);assert.equal(v.getUint32(8,true),b.length);
    const n=v.getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(b.subarray(20,20+n)));
    assert.equal(v.getUint32(20+n,true),doc.buffers[0].byteLength);
    assert.equal(28+n+doc.buffers[0].byteLength,b.length);
    assert.deepEqual(doc.nodes[0].extras.recipe,model.recipe);
    assert.equal(doc.nodes[0].extras.units,'metres');
    assert(!doc.buffers[0].uri&&!doc.images);
  }
});
