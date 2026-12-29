// Repeat the section measurements through different frame rates, seeds,
// sexes and motion preferences. The normal scheduler steers and picks
// the next action. Only the bearing of the study transect is held fixed.
import * as T from '../../../../../cajas-expedition/experiments/flight/vendor/three.module.js';
import {createWildlife} from '../../../../../cajas-expedition/experiments/flight/js/wildlife.js';
import {world,POND} from '../../../../../cajas-expedition/experiments/flight/js/bird-valley.js';
import {trial,station,shore,swimmers} from './pond.mjs';
const mm=x=>Math.round(x*1000);
const span=values=>[Math.min(...values),Math.max(...values)].map(mm).join('..');
for(const id of [...swimmers,...shore]){
  const rows=[];
  for(const [seed,reduced,hz] of [[203,0,30],[203,0,60],[203,0,120],[2143,1,30],[2143,1,60],[2143,1,120],[89,0,24],[2391,0,48]]){
    const run=trial({T,createWildlife,world,POND},id,seed===2143?1:0,seed,!!reduced);
    const {bird,advance,start,subject,reference}=run;
    try{
      const step=1/hz;
      const sequence=(act,time)=>{
        start(act);
        return Array.from({length:Math.round(time*hz)},()=>{advance(step);return station(T,run)});
      };
      for(let i=0;i<Math.round(.4*hz);i++)advance(step);
      const out={};
      if(bird.sp.groundProbe){
        const period=bird.sp.groundProbe.period;
        const feed=sequence('peck',period*2.25);
        out.tip=Math.min(...feed.map(f=>f.atBill));
        out.tipHeld=Math.max(...feed.filter(f=>f.time%period/period>=.41&&f.time%period/period<=.53).map(f=>f.atBill));
        const toes=subject.children.filter(x=>x.name==='Leg').map(x=>x.children[0]);
        const gaps=[];
        const v=new T.Vector3();
        start('forage');
        for(let j=0;j<Math.round(.44*hz);j++){
          advance(step);
          let support=Infinity;
          for(const leg of toes){
            for(let i=0;i<leg.geometry.attributes.position.count;i++){
              leg.getVertexPosition(i,v).applyMatrix4(leg.matrixWorld);
              support=Math.min(support,v.y-reference(v.x,v.z));
            }
          }
          gaps.push(support);
        }
        out.gap=Math.max(...gaps);
        out.sink=Math.min(...gaps);
      }else {
        const swim=sequence('swim',1.25);
        out.wet=Math.max(...swim.map(f=>f.foot?.high??-1));
        out.freeboard=Math.min(...swim.map(f=>f.back));
        out.depth=Math.min(...swim.map(f=>f.foot?.low??-1));
        if(bird.sp.dives){
          const down=sequence('dive',.55);
          const cross=f=>down.find(f)?.time;
          out.bill=cross(r=>r.tip<0);
          out.eye=cross(r=>r.eye<0);
          out.back=cross(r=>r.back<0);
          out.last=cross(r=>r.high<0);
          out.entry=out.back-out.eye;
          const up=sequence('surface',.63);
          out.crown=up.find(r=>r.head?.high>0)?.time;
          out.rise=up.find(r=>r.back>0)?.time;
        }else if(bird.sp.dabbles){
          const deep=sequence('dabble',2.5).filter(r=>r.time>.9);
          out.tip=Math.min(...deep.map(f=>f.tip));
          out.tail=Math.min(...deep.map(f=>f.tail.high));
          out.foot=Math.max(...deep.map(f=>f.foot.high));
        }
      }
      rows.push(out);
    }finally{run.dispose()}
  }
  console.log(id,Object.keys(rows[0]).map(key=>key+' '+span(rows.map(r=>r[key]))).join(', '));
}
