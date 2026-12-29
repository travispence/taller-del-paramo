// Run under Node beside the Cajas checkout. Check the actual projected
// winding on both sides, not just station lengths on the pattern.
import {createBird,neutralPose,SPECIES} from '../../../../../cajas-expedition/experiments/flight/js/birds.js';
import {Vector3} from '../../../../../cajas-expedition/experiments/flight/vendor/three.module.js';
import assert from 'node:assert/strict';

let patches=0;
const total=(bird,pose)=>{
  bird.apply({...neutralPose(),...pose});
  let triangles=0,calls=0;
  bird.group.traverseVisible(m=>{
    if(!m.isMesh)return;
    const g=m.geometry;
    triangles+=g.index.count/3;
    calls++;
    for(const key of ['position','normal','color'])assert.ok(g.attributes[key].array.every(Number.isFinite));
  });
  return [triangles,calls];
};
for(const [id,sp] of Object.entries(SPECIES)){
  for(let variant=0;variant<(sp.variants?.length??1);variant++){
    const bird=createBird(id,variant,undefined,29);
    const wings=[];
    bird.group.traverse(m=>{
      if(m.name==='Folded wings'||m.name==='Folded wing')wings.push(m);
    });
    for(const wing of wings){
      const {attributes:{position:p},index}=wing.geometry;
      // Only the four overlapping rows in tuckedWing use this layout.
      if(index.count!==560*3)continue;
      const point=i=>new Vector3().fromBufferAttribute(p,index.getX(i));
      const sign=Math.sign(p.getX(0));
      for(let i=84*3;i<index.count;i+=3){
        const a=point(i),b=point(i+1),c=point(i+2);
        const area=b.sub(a).cross(c.sub(a));
        assert.ok(area.lengthSq()>0,id+' degenerate triangle at '+i/3);
        assert.ok(area.x<=1e-12,id+' inverted tip at '+i/3+' on wing '+sign);
      }
      patches++;
    }
    if(!sp.featheredFace)continue;
    const pose=total(bird,{bodyPitch:sp.stance,perch:1});
    const flight=total(bird,{bodyPitch:.1,fold:0,legTuck:1,tailSpread:.42});
    assert.deepEqual([pose[1],flight[1]],[7,7]);
    console.log(id,...pose,...flight);
  }
}
assert.ok(patches>200);
console.log('Tucked wings',patches);
