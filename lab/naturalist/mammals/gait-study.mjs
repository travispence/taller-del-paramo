// Deterministic camera-site gait and contact checks. Uses the actual
// 24-second path, with synthetic planar grade plus shallow rolls so the
// terrain contribution can be reproduced independently of world streaming.
import {performance} from 'node:perf_hooks';
import {Vector3} from '../../../../cajas-expedition/experiments/flight/vendor/three.module.js';
import {visits} from '../../../../cajas-expedition/experiments/flight/js/llaviucu/site.js';
import {createValleyFauna} from '../../../../cajas-expedition/experiments/flight/js/llaviucu/fauna.js';
const hz=Number(process.argv[2]??30);
const point=new Vector3();
const pctl=(values,p)=>+(values.slice().sort((a,b)=>a-b)[Math.floor(values.length*p)]??0).toFixed(3);
for(const key of ['pasture','coati','log','paca']){
  const {x,z,hour,look:[x0,z0]}=visits[key];
  const focus={x,y:161,z};
  const height=(x,z)=>160+.093*(x-x0)-.066*(z-z0)+.008*Math.sin((x-x0)*9)*Math.cos((z-z0)*5.1);
  const fauna=createValleyFauna({sampleHeight:height,sampleWater:()=>false,vegetationEnabled:false});
  fauna.update(focus,0,hour);
  const [{animal:a}]=fauna.photoTargets();
  const mesh=a.model.group.getObjectByName('Limbs'),pos=mesh.geometry.attributes.position;
  const toes=Array.from({length:4},()=>({index:-1,min:99,prior:new Vector3(),ground:false}));
  for(let i=0;i<pos.count;i++){
    const k=2*(pos.getX(i)>0)+(pos.getZ(i)>0);
    if(pos.getY(i)<toes[k].min){toes[k].index=i;toes[k].min=pos.getY(i);}
  }
  const times=[],flat=[],pivot=[],still=[],penetration=[],grounded=[];
  for(let i=0;i<hz*24;i++){
    const now=performance.now();
    fauna.update(focus,1/hz,hour);
    times.push(performance.now()-now);
    a.model.group.updateMatrixWorld(true);
    let support=0;
    for(const toe of toes){
      point.fromBufferAttribute(pos,toe.index).applyMatrix4(mesh.matrixWorld);
      const d=point.y-height(point.x,point.z);
      if(d<0)penetration.push(-d*1000);
      if(d<.004){
        support++;
        if(toe.ground){
          const speed=hz*Math.hypot(point.x-toe.prior.x,point.z-toe.prior.z);
          const segment=a.activity!=='Walking'?still:Math.abs(a.drive.yaw)>.1?pivot:flat;
          segment.push(speed*100);
        }
      }
      toe.ground=d<.004;
      toe.prior.copy(point);
    }
    grounded.push(support);
  }
  console.log(JSON.stringify({key,hz,frames:times.length,ms:[pctl(times,.5),pctl(times,.95)],supportMin:Math.min(...grounded),
    penetrationMM:[pctl(penetration,.5),pctl(penetration,.95),pctl(penetration,.999)],
    stanceCmPerSec:Object.fromEntries(Object.entries({still,flat,pivot}).map(([k,a])=>[k,[pctl(a,.5),pctl(a,.95),pctl(a,.999)]]))}));
  fauna.dispose();
}
