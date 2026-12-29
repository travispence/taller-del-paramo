// Recover the three upper separated Orthrosanthus tubes for each approved
// bake. Print tepal origin (0.1 mm), opening normal and petal direction
// (1e-4) in model space, followed by the six corresponding foot targets.
import * as T from 'three';
import {growPlantDetailV1} from '../../../scripts/plant_lsystem3d_optics.mjs';
import {readFileSync} from 'node:fs';
const root=new URL('../../../../cajas-expedition/experiments/flight/',import.meta.url);
const {forms}=JSON.parse(readFileSync(new URL('data/flora/forms.json',root)));
const output=[];
for(const {id,seed,side} of forms){
 if(id!=='orthrosanthus-fan')continue;
 const iris=[],chosen=[];
 const mesh=growPlantDetailV1('orthrosanthus',{seed},(name,f,params,start,end)=>{if(name==='flower')iris.push({...f,start,end});});
 for(const h of iris.sort((a,b)=>b.pos[1]-a.pos[1])){
  if(chosen.every(p=>Math.hypot(...p.pos.slice(0,3).map((x,i)=>x-h.pos[i]))>.112*side))chosen.push(h);
  if(chosen.length===3)break;
 }
 for(const f of chosen){
   const axis=new T.Vector3(...f.H);
   const out=axis.clone().setY(0).projectOnPlane(axis).normalize();
   const pos=new T.Vector3(...f.pos);
   const heading=new T.Vector3(...f.U).negate();
   // A leg can rest on a tepal but must not reach through the stem. Take
   // the nearest of the six radii to the heading away from the branch.
   const turns=Array.from({length:6},(_,j)=>heading.clone().applyAxisAngle(axis,j*Math.PI/3));
   const z=turns.sort((a,b)=>b.dot(out)-a.dot(out))[0];
   const x=new T.Vector3().crossVectors(axis,z);
   const tissue=[];
   // Only the six tepal patches at the start of the open flower.
   // The pistil and stamens are for the probe.
   for(let i=f.start;i<f.start+6*8*10*6;i++){
     const p=new T.Vector3().fromArray(mesh.pos,mesh.idx[i]*3).sub(pos).multiplyScalar(1000);
     tissue.push(new T.Vector3(x.dot(p),axis.dot(p),z.dot(p)));
   }
   console.log(seed,JSON.stringify([...f.pos,...f.H,...z.toArray()].map(v=>Math.round(v*10000))));
   output.push({tissue});
 }
}
function heights(dx,dz){
 return output.map(({tissue})=>{
   const hit=new T.Vector3(),ray=new T.Ray(new T.Vector3(dx,22,dz),new T.Vector3(0,-1,0));
   let hi=-10;
   for(let i=0;i<tissue.length;i+=3){
     if(ray.intersectTriangle(tissue[i],tissue[i+1],tissue[i+2],false,hit))hi=Math.max(hi,hit.y);
   }
   return hi;
 });
}
// Search a 0.2 mm grid near each natural foot position. Reject uncovered
// points and minimise the reach plus twice the across-flower height spread.
// Undo the 0.74 display scale, 0.12 rad tilt and extended proboscis offset.
for(const i of [-1,0,1])for(const s of [-1,1]){
  const goal=[[4.2,12.7],[7.1,8.2],[5.3,-3.9]][i+1];
  let record=Infinity,best;
  for(let x=goal[0]-3.9;x<=goal[0]+3.9;x+=.2)for(let z=goal[1]-3.9;z<=goal[1]+3.9;z+=.2){
   const h=heights(x*s,z);
   if(Math.min(...h)<-1)continue;
   const span=Math.max(...h)-Math.min(...h),loss=Math.hypot(x-goal[0],z-goal[1])+span*2;
   if(loss>=record)continue;
   const lift=h.reduce((sum,v)=>sum+v,0)/6-1.65;
   const t=.12,c=Math.cos(t),b=Math.sin(t);
   record=loss;
   best=[x*s,z,h.map(v=>+v.toFixed(2)),[20.4+(b*lift-c*z)/.74,-15.7+(c*lift+b*z)/.74,x*s/.74].map(v=>+v.toFixed(2))];
  }
  const [x,z,rim,body]=best;
  console.log(i,s,JSON.stringify(body),'mm · height spread',+(Math.max(...rim)-Math.min(...rim)).toFixed(2));
}
