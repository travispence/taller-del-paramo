// Probe the posed skin throughout a wipe and an alternating bear rake.
// For the rabbit, measure the nearest forepaw vertex to the side of the
// face. For the bear, separate claw keratin, pads and loose pelt.
import {readFile} from 'node:fs/promises';
import {pose} from '../skin.mjs';
const game=new URL('../../../../../cajas-expedition/experiments/flight/',import.meta.url);
const {Vector3}=await import(new URL('vendor/three.module.js',game));
const {createVisual}=await import(new URL('js/fauna/visuals.js',game));
const base=new URL('data/fauna/',game).href;
globalThis.fetch=async req=>{
  const u=new URL(req.url??req);
  if(u.href!==new URL('models/spectacled-bear-7-high.animal',base).href)throw Error(u.href);
  return new Response(await readFile(u));
};
const book=JSON.parse(await readFile(new URL('models.json',base)));
const mm=n=>Math.round(n*10000)/10;
const fps=60;
for(const [id,seed] of [['rabbit',56],['rabbit',9],['bear',14],['bear',7]]){
  const rabbit=id==='rabbit',span=rabbit?.17:.86;
  for(const slope of [0,-.21,.21]){
    const ground=(x,z)=>slope?.091*x-slope*z+span*.019*Math.sin((x*3+z*5)/span):0;
    const model=createVisual(book[id].providers.procedural,{base,seed,position:{x:0,y:0,z:0},heading:0,
      meshQuality:rabbit?'medium':'low',ground,water:()=>null,canGraze:()=>true});
    await model.ready;
    const a=model.animal,r=a.render,point=pose(r);
    const {position:p,aTint}=r.geometry.attributes,front=[[],[]],cheek=[[],[]];
    const eye=r.eyes[0].userData.c;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=x>0?0:1;
      if(y<(rabbit?.014:.075)&&z>(rabbit?.07:.24))front[side].push(i);
      if(rabbit&&y>.152&&y<.207&&z>eye.z-.028&&Math.abs(x)>.009)cheek[side].push({i,v:new Vector3()});
    }
    model.setQuality('crowd',350000,false);
    model.act(rabbit?'groom':'manipulate');
    const rows=[];
    for(let i=0;i<2.26*fps;i++){
      model.update(1/fps);
      const act=a.motion.actionsLayer.oneshots.find(x=>x.name===(rabbit?'groom':'dig'));
      if(!act||act.t<.72)continue;
      const row=[+act.t.toFixed(3)];
      for(const side of [0,1]){
        const floor=[1,1,1],contact=cheek[side];
        for(const obj of contact)obj.v.copy(point(obj.i));
        let gap=1;
        for(const k of front[side]){
          const v=point(k);
          if(rabbit){
            for(const obj of contact)gap=Math.min(gap,v.distanceToSquared(obj.v));
          }else{
            const mat=Math.round(aTint.getW(k));
            const j=mat===5?0:mat===1?1:2;
            floor[j]=Math.min(floor[j],v.y-ground(v.x,v.z));
          }
        }
        if(rabbit)row.push(mm(Math.sqrt(gap)));
        else row.push(...floor.map(mm));
      }
      if(!rabbit)row.push(+(a.object.getObjectByName('Raked stems')?.visible??false));
      rows.push(row);
    }
    console.log(JSON.stringify({id,seed,slope,columns:rabbit?'seconds L-nearest-cheek R-nearest-cheek':
      'seconds L-claw L-pad L-fur R-claw R-pad R-fur raked-stems',rows}));
    model.dispose();
  }
}
