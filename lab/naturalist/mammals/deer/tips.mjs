// Minimum and maximum clearance in millimetres, in sequence through
// graze, kneel, lie, rise and walk. Use the actual skinned loose ends.
import {readFile} from 'node:fs/promises';
import {pose} from '../skin.mjs';
const game=new URL('../../../../../cajas-expedition/experiments/flight/',import.meta.url);
const {createVisual}=await import(new URL('js/fauna/visuals.js',game));
const base=new URL('data/fauna/',game).href;
const book=JSON.parse(await readFile(new URL('models.json',base)));
for(const seed of [39,13,4,14]){
  for(const slope of [0,.21,-.21]){
    const ground=(x,z)=>slope?.091*x-slope*z+.031*Math.sin((x*3+z*5)/1.65):0;
    const m=createVisual(book.horse.providers.procedural,{base,seed,position:{x:0,y:0,z:0},
      heading:0,meshQuality:'low',quality:'low',ground,water:()=>null});
    await m.ready;
    m.setQuality('crowd',350000);
    const a=m.animal,r=a.render,hair=r.base.getObjectByName('Loose mane ends');
    const probe=pose({base:hair,dqs:r.dqs});
    const {position:p}=hair.geometry.attributes;
    const tuft=[];
    for(let i=0;i<p.count;i++)if(p.getZ(i)<0)tuft.push(i);
    const low=Array(5).fill(Infinity),high=Array(5).fill(-Infinity);
    for(let i=0;i<483;i++){
      if(i===5)m.act('graze');
      if(i===120)m.act('rest');
      if(i===306)m.act('idle');
      if(i===384)a.move({speed:1.3,heading:Math.PI});
      m.update(1/60);
      let floor=Infinity;
      for(const j of tuft){
        const q=probe(j);
        floor=Math.min(floor,q.y-ground(q.x,q.z));
      }
      const k=i<120?0:i<225?1:i<306?2:i<384?3:4;
      low[k]=Math.min(low[k],floor);
      high[k]=Math.max(high[k],floor);
    }
    const mm=n=>Math.round(n*1000);
    console.log(seed,slope,low.map(mm).join(','),high.map(mm).join(','));
    m.dispose();
  }
}
