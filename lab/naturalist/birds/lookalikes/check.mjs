// Read artist-independent values from the actual indexed meshes.
import assert from 'node:assert/strict';
import {createBird, neutralPose, GUIDE_IDS} from '../../../../../cajas-expedition/experiments/flight/js/birds.js';
import {Vector3} from '../../../../../cajas-expedition/experiments/flight/vendor/three.module.js';

let poses=0, wings=0, max=0;
for(const n of [83,84,85,86,87,88,89,90,110,111,136,137,138]){
  for(let variant=0;variant<(n>=136?2:1);variant++){
    const bird=createBird(GUIDE_IDS[n],variant,undefined,203);
    const sp=bird.profile;
    const lightBand=sp.tailColor(.61,.91).r>.5;
    assert.equal(lightBand,n===138);
    if(lightBand){
      for(const [u,v] of [[.35,.91],[.9,.91],[.61,.5]])assert.ok(sp.tailColor(u,v).r<.5);
    }
    for(const fold of [1,.65,0]){
      bird.apply({...neutralPose(),bodyPitch:fold*sp.stance,legTuck:1-fold,fold,
        wingPhase:.488,flapAmp:.53,headYaw:.38,tailSpread:.37});
      bird.group.updateMatrixWorld(true);
      let triangles=0,calls=0;
      bird.group.traverseVisible(mesh=>{
        if(!mesh.isMesh)return;
        calls++;
        const {attributes:a,index}=mesh.geometry;
        triangles+=index.count/3;
        for(const attr of Object.values(a))assert.ok(attr.array.every(Number.isFinite),mesh.name);
        if(fold||!a.underwing)return;
        wings++;
        const point=i=>new Vector3().fromBufferAttribute(a.position,index.getX(i));
        for(let i=0;i<index.count;i+=3){
          const p=point(i),q=point(i+1),r=point(i+2);
          assert.ok(q.sub(p).cross(r.sub(p)).y>=-1e-12,sp.name+' inverted primary');
        }
        assert.equal(a.underwing.count,a.position.count);
        // White and buff covert tips never project through the lining.
        if(sp.covertTips)assert.ok(Math.max(...a.underwing.array) < .55*Math.max(...a.color.array));
      });
      if(fold===1||fold===0){
        assert.equal(calls,7);
        assert.ok(triangles<5000);
        max=Math.max(max,triangles);
      }
      poses++;
    }
  }
}
assert.equal(wings,32);
console.log({poses,wings,max});
