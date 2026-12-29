// Use the same glTF and transform convention as the wildlife manager.
// Measure submitted skin vertices rather than the invisible asset's feet.
import {readFile} from 'node:fs/promises';
const game=new URL('../../../../cajas-expedition/experiments/flight/',import.meta.url);
const {Vector3}=await import(new URL('vendor/three.module.js',game));
const {createVisual}=await import(new URL('js/fauna/visuals.js',game));
const base=new URL('data/fauna/',game).href;
globalThis.ProgressEvent??=class {};
globalThis.fetch=async req=>{
  const u=new URL(req.url??req);
  if(!['models/Llama.gltf','models/Llama.bin'].some(path=>u.href===new URL(path,base).href))throw Error(u.href);
  return new Response(await readFile(u));
};
const config=JSON.parse(await readFile(new URL('models.json',base))).llama.providers.quaternius;
const hz=Number(process.argv[2]||60),dt=1/hz,spin=Number(process.argv[3]||.59);
const percentile=(xs,p)=>xs.length?+xs.sort((a,b)=>a-b)[Math.floor((xs.length-1)*p)].toFixed(2):null;
const round=x=>+x.toFixed(2);
const scenarios=[['walk',1,.135],['forage',.37,-.16],['stride',.59,0],['turn',.67,.1],['graze',0,0],['graze',0,.2],['graze',0,-.2]];
for(const [action,speed,slope] of scenarios){
  if(process.argv[4]&&action!==process.argv[4])continue;
  const ground=(x,z)=>-slope*z+(slope?.087*x+.021*Math.sin(z*5+x*3):0);
  const m=createVisual(config,{base,seed:2,ground});
  await m.ready;
  const leg=m.object.getObjectByName('Llama legs'),face=m.object.getObjectByName('Llama face');
  const points=leg.geometry.attributes.position,span=points.count/4;
  const legs=Array.from({length:4},()=>({prior:false,low:0,idx:-1,last:new Vector3(),swing:0}));
  const q=new Vector3(),lip=new Vector3(),last=new Vector3(),drift=[],gaps=[],nose=[],faceFloor=[],rates=[];
  let x=0,z=0,minSupport=4,flight=0;
  for(let frame=0;frame<hz*6;frame++){
    const u=frame*dt,yaw=action==='turn'?u*spin:0,fx=Math.sin(yaw),fz=-Math.cos(yaw);
    const v=Math.min(speed,u*2);
    x+=fx*v*dt;z+=fz*v*dt;
    const pitch=Math.atan2(ground(x+.65*fx,z+.65*fz)-ground(x-.65*fx,z-.65*fz),1.3);
    const roll=.6*Math.atan2(ground(x+.4*fz,z-.4*fx)-ground(x-.4*fz,z+.4*fx),.8);
    m.act(speed||u<.33?'idle':u<4.7?'graze':'alert');m.setGait(v);
    m.setTransform(x,ground(x,z),z,yaw,pitch,roll);m.update(dt);
    m.object.updateMatrixWorld(true);
    m.attachment('mouth',lip);
    rates.push(frame===0?0:lip.distanceTo(last)*hz);
    last.copy(lip);
    if(u>1.65&&u<4.7){
      nose.push((lip.y-ground(lip.x,lip.z))*1000);
      let low=Infinity;
      const pos=face.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        q.fromBufferAttribute(pos,i).applyMatrix4(face.matrixWorld);
        low=Math.min(low,q.y-ground(q.x,q.z));
      }
      faceFloor.push(low*1000);
    }
    let support=0;
    for(const [j,a] of legs.entries()){
      let low=Infinity,idx=-1;
      for(let i=j*span;i<(j+1)*span;i++){
        q.fromBufferAttribute(points,i).applyMatrix4(leg.matrixWorld);
        const dy=q.y-ground(q.x,q.z);
        if(dy<low){low=dy;idx=i;}
      }
      if(frame===0)a.idx=idx;
      const planted=low<.005;
      q.fromBufferAttribute(points,a.idx).applyMatrix4(leg.matrixWorld);
      if(u>1.3){
        if(planted&&a.prior)drift.push(1000*Math.hypot(q.x-a.last.x,q.z-a.last.z));
        if(planted)gaps.push(low*1000);
        a.swing=Math.max(low,a.swing);
      }
      if(planted)support++;
      a.prior=planted;a.last.copy(q);
    }
    if(u>1.3){
      if(!support)flight++;
      minSupport=Math.min(support,minSupport);
    }
  }
  console.log(JSON.stringify({action,speed,slope,hz,spin:action==='turn'?spin:undefined,contact:drift.length,drift50:percentile(drift,.5),drift95:percentile(drift,.95),
    minSupport,flight,swing:legs.map(a=>round(a.swing*1000)),below:percentile(gaps,0),mouth:[percentile(nose,0),percentile(nose,1)],
    faceFloor:[percentile(faceFloor,0),percentile(faceFloor,1)],peak:percentile(rates,1)}));
  m.dispose();
}
