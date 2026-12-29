// Read the actual posed low skin of both animals. Mirror the material's
// dual quaternion transform including its bind scale so the sole at rest
// and the exact same part of that pad on the following frame can be tested.
// The shader and skeleton belong to threejs-procedural-animals (MIT).
import {readFile} from 'node:fs/promises';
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
import {pose} from '../skin.mjs';
const q=(xs,p)=>xs.length?+xs.sort((a,b)=>a-b)[Math.floor((xs.length-1)*p)].toFixed(2):null;
const stats=a=>[0,.5,.95,1].map(p=>q(a,p));
const hz=Number(process.argv[2]||60),dt=1/hz;
for(const id of (process.argv[3]||'rabbit,bear').split(',')){
  const rabbit=id==='rabbit',seed=rabbit?56:7,span=rabbit?.17:.86;
  let slope=0;
  const ground=(x,z)=>slope?.091*x-slope*z+span*.019*Math.sin((x*3+z*5)/span):0;
  const config=book[id].providers.procedural;
  const actions=rabbit?['idle','walk','run','graze','alert','groom','thump','rest']:['idle','walk','run','graze','sniff','manipulate','standup','rest'];
  for(const action of actions){
    if(process.argv[4]&&!process.argv[4].split(',').includes(action))continue;
    for(slope of (process.argv[5]||'0,.21,-.21').split(',').map(Number)){
      const model=createVisual(config,{base,seed,position:{x:0,y:0,z:0},heading:0,meshQuality:rabbit?'medium':'low',ground,water:()=>null});
      await model.ready;
      const a=model.animal,r=a.render,sk=r.skeleton,point=pose(r);
      const p=r.base.geometry.attributes.position;
      const legs=Array.from({length:4},()=>({indices:[],last:new Vector3(),support:false}));
      const face=[];
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        if(y<(rabbit?.027:.09))legs[(z>0?0:2)+(x>0?0:1)].indices.push(i);
        if(z>(rabbit?.147:.787)&&y<(rabbit?.196:.76)&&i%4===0)face.push(i);
      }
      const dy=v=>1000*(v.y-ground(v.x,v.z)),lip=new Vector3();
      const speed=action==='walk'?1:action==='run'?(rabbit?3.5:5.5):0;
      let minSupport=4,flights=0,frames=0;
      const stance=[],front=[],rear=[],faceFloor=[],mouth=[],skid=[],loaded=[],under=[],allFront=[],allRear=[];
      for(let frame=0;frame<=hz*3.5;frame++){
        if(!frame){if(speed)a.move({speed,heading:Math.PI});else model.act(action,{loop:action==='graze'});}
        model.update(dt);
        const u=frame*dt;
        if(u<(action==='thump'?.28:speed?1:.9))continue;
        let support=0,low=Infinity;
        for(const i of face)low=Math.min(low,dy(point(i)));
        faceFloor.push(low);mouth.push(dy(model.attachment('mouth',lip)));
        for(let j=0;j<4;j++){
          const l=legs[j];
          let low=Infinity,idx;
          for(const i of l.indices){
            const y=dy(point(i));if(y<low){low=y;idx=i;}
          }
          (j<2?allFront:allRear).push(low);
          const contact=low<(rabbit?2:5);
          if(contact)support++;
          const planted=a.state.legs[j].stance;
          if(planted){
            (j<2?front:rear).push(low);
            stance.push(low);
            if(l.support){
              const v=point(l.idx);
              const step=1000*Math.hypot(v.x-l.last.x,v.z-l.last.z);
              skid.push(step);
              // Keep both measures. The leading pad or heel can roll
              // off the surface while another point carries the load.
              const band=rabbit?2:5;
              if(Math.abs(dy(v))<band&&Math.abs(dy(l.last))<band)loaded.push(step);
            }
          }
          l.support=planted;l.idx=idx;l.last.copy(point(idx));
          if(low<0)under.push(low);
        }
        if(!support)flights++;
        minSupport=Math.min(minSupport,support);frames++;
      }
      console.log(JSON.stringify({id,action,slope,frames,speed:+a.speed.toFixed(2),stance:stance.length,front:stats(front),rear:stats(rear),skid:stats(skid),loaded:stats(loaded),loadedSteps:loaded.length,minSupport,flights,penetration:stats(under),mouth:stats(mouth),face:stats(faceFloor),allFront:stats(allFront),allRear:stats(allRear)}));
      model.dispose();
    }
  }
}
