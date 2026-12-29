// Verify how the actual bill meets the dorsal mantle. Use the nearest point
// on the triangles spanning the first ten rings of the skinned trunk.
import * as T from '../../../../../cajas-expedition/experiments/flight/vendor/three.module.js';
import {createWildlife} from '../../../../../cajas-expedition/experiments/flight/js/wildlife.js';
import {world,POND} from '../../../../../cajas-expedition/experiments/flight/js/bird-valley.js';
import {trial,swimmers} from './pond.mjs';
const p=new T.Vector3(),h=new T.Vector3(),candidate=new T.Vector3();
const mm=n=>Math.round(1000*n);
for(const id of swimmers)for(const act of ['preen','rest']){
  if(id==='gull'&&act==='rest')continue;
  const run=trial({T,createWildlife,world,POND},id);
  const {subject}=run;
  const body=subject.getObjectByName('Body').children[0],head=subject.getObjectByName('Head').children[0];
  const a=head.geometry.attributes.position;
  let tip=0;
  for(let i=0;i<a.count;i++)if(a.getZ(i)<a.getZ(tip))tip=i;
  const points=Array.from({length:250},()=>new T.Vector3());
  const tris=[];
  for(let j=0;j<9;j++)for(let i=0;i<24;i++){
    const t=j*25+i;
    tris.push(new T.Triangle(points[t],points[t+1],points[t+25]),new T.Triangle(points[t+1],points[t+26],points[t+25]));
  }
  try{
    for(let i=0;i<30;i++)run.advance(1/60);
    run.start(act);
    const samples=[];
    for(let k=0;k<125;k++){
      run.advance(1/60);
      if(k<60 || k%5)continue;
      head.getVertexPosition(tip,p).applyMatrix4(head.matrixWorld);
      for(let i=0;i<points.length;i++)body.getVertexPosition(i,points[i]).applyMatrix4(body.matrixWorld);
      let distance=Infinity,dy;
      for(const tri of tris){
        tri.closestPointToPoint(p,candidate);
        if(candidate.distanceTo(p)<distance){
          distance=candidate.distanceTo(p);
          dy=p.y-candidate.y;h.copy(candidate);
        }
      }
      samples.push(distance*Math.sign(dy));
    }
    console.log(id,act,mm(Math.min(...samples)),mm(Math.max(...samples)),'mm | end XYZ',p.sub(subject.position).toArray().map(mm).join(' '),'near',h.sub(subject.position).toArray().map(mm).join(' '));
  }finally{run.dispose()}
}
