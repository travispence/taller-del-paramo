// Run against the Cajas checkout next to Taller. Measure the actual
// deformed surfaces in the bird's frame, where bark is at z = -reach.
// The runtime tests also cast rays against the generated substrate.
import * as T from '../../../../../cajas-expedition/experiments/flight/vendor/three.module.js';
import {createWildlife} from '../../../../../cajas-expedition/experiments/flight/js/wildlife.js';
import {world} from '../../../../../cajas-expedition/experiments/flight/js/bird-valley.js';
import {GUIDE_IDS} from '../../../../../cajas-expedition/experiments/flight/js/birds.js';
import {trial} from './trial.mjs';

console.log('Distances in mm, extrema over three seconds after Probe bark');
for(const i of [64,65,66])for(const reduced of [false,true]){
  const form={minBill:1,restGap:1,minBody:1,minTail:1,liftTail:0,liftFoot:0,gripError:0,rise:0};
  const contacts=[];
  for(const variant of [0,1]){
    const run=trial({T,createWildlife,world},GUIDE_IDS[i],variant,203+variant,reduced);
    const {subject,bird}=run;
    for(let j=0;j<21;j++)run.advance(1/60);
    run.start('peck');
    let last=false,n=0;
    for(let j=1;j<180;j++){
      run.advance(1/60);
      const fromWorld=subject.matrixWorld.clone().invert(),p=bird.pose;
      const local=new T.Vector3(),matrix=new T.Matrix4();
      form.rise=Math.max(form.rise,p.hitch*bird.sp.length);
      subject.traverseVisible(o=>{
        if(!o.isMesh)return;
        matrix.multiplyMatrices(fromWorld,o.matrixWorld);
        let gap=Infinity;
        for(let k=0;k<o.geometry.attributes.position.count;k++){
          const v=o.getVertexPosition(k,local).applyMatrix4(matrix);
          gap=Math.min(gap,v.z+bird.sp.barkReach);
        }
        if(o.name==='Head'){
          if(j===1)form.restGap=Math.min(form.restGap,gap);
          form.minBill=Math.min(form.minBill,gap);
          const touch=gap<=.00001;
          if(touch&&!last)n++;
          last=touch;
        }else if(o.name==='Tail'){
          form.minTail=Math.min(form.minTail,gap);
          form.liftTail=Math.max(form.liftTail,gap);
        }else if(o.name==='Leg'){
          form.liftFoot=Math.max(form.liftFoot,gap);
          if(!p.release)form.gripError=Math.max(form.gripError,Math.abs(gap));
        }else form.minBody=Math.min(form.minBody,gap);
      });
    }
    contacts.push(n);
    run.dispose();
  }
  console.log(i,reduced?'reduced':'regular',contacts,
    Object.fromEntries(Object.entries(form).map(([k,v])=>[k,+(v*1000).toFixed(3)])));
}
