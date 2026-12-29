import * as T from '../../../../../cajas-expedition/experiments/flight/vendor/three.module.js';
import {createWildlife} from '../../../../../cajas-expedition/experiments/flight/js/wildlife.js';
import {world,POND} from '../../../../../cajas-expedition/experiments/flight/js/bird-valley.js';
import {trial,station,shore,swimmers} from './pond.mjs';

const hz=Number(process.argv[2]||60),dt=1/hz;
const mm=x=>Number.isFinite(x)?Math.round(x*1000):'-';
const h=(rows,predicate)=>mm(rows.find(predicate)?.time);
for(const id of [...swimmers,...shore]){
  const run=trial({T,createWildlife,world,POND},id);
  function drift(t){for(let j=0;j<Math.round(t*hz);j++)run.advance(dt)}
  function samples(action,t){
    run.start(action);
    return Array.from({length:Math.round(t*hz)},()=>{
      run.advance(dt);return station(T,run);
    });
  }
  try{
    drift(.4);
    if(shore.includes(id)){
      const feed=samples('peck',2).filter(a=>a.time>=.3);
      console.log(id,'feeding tip minimum',mm(Math.min(...feed.map(a=>a.atBill))));
      continue;
    }
    const row=samples('swim',1).at(-1);
    const freeboard=mm(row.back);
    console.log(id,freeboard,'mm exposed',mm(row.eye),'eye',mm(row.foot?.low),'toe',row.tri,'tri',row.draws,'draws');
    if(run.bird.sp.dives){
      const down=samples('dive',.55),last=down.filter(r=>!r.hidden).at(-1);
      console.log('  ms below surface, tip',h(down,r=>r.tip<0),'eye',h(down,r=>r.eye<0),'back',h(down,r=>r.back<0),'all',h(down,r=>r.high<0),'last visible mm',mm(last.high));
      const up=samples('surface',.61);
      console.log('  ms above, crown',h(up,r=>r.head?.high>0),'back',h(up,r=>r.back>0));
    }else if(run.bird.sp.dabbles){
      const feed=samples('dabble',3);
      const hold=feed.at(-1);
      console.log('  upend mm tip',mm(hold.tip),'eye',mm(hold.eye),'tail',mm(hold.tail.high),'foot',mm(hold.foot?.high));
    }
  }finally{run.dispose()}
}
