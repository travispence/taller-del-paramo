// Controlled runs use the game's bird sandbox, the shared wildlife scheduler,
// flock triggers and animated meshes. Align the destination along a transect
// so a turn does not obscure the section view. All units are SI.
export const swimmers=['grebe','teal','yellow-billed-pintail','andean-duck','andean-coot','gull'];
export const shore=['night-heron','spotted-sandpiper','bairds-sandpiper','andean-snipe','lapwing'];
export const cards=[...swimmers,...shore];

export function trial({T,createWildlife,world,POND},id,variant=0,seed=203,reducedMotion=false){
  const original=Math.random;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const scene=new T.Scene(), shorebird=shore.includes(id);
  Math.random=rng;
  const life=createWildlife(scene,world,{autoPopulate:false,condors:false});
  const x=POND.x, z=shorebird?14:POND.z;
  const spot={x,z};
  const [bird]=life.spawnGroup(id,x,z,{rng:()=>id==='andean-coot'?(variant+.5)/3:variant?.14:.8,spots:[spot],r:13,cell:{props:[],birds:[]}});
  if(!bird)throw Error('No '+id);
  life.pin(bird);life.setCalm(true);
  const subject=bird.model.group;
  const observer={x:x-12,y:2,z:z-4};
  let elapsed=0;
  const reference=(x=bird.x,z=bird.z)=>shorebird?world.sampleHeight(x,z):bird.wy;
  function advance(dt){
    elapsed+=dt;
    life.update(dt,elapsed,{observer,atmosphere:'golden',reducedMotion});
    subject.updateMatrixWorld(true);
  }
  function start(act){
    if(shorebird)bird.heading=0;
    // Stable random look direction and preening side across geometry edits.
    seed=6143;
    if(!life.trigger(bird,act))throw Error(id+' has no '+act);
    if(act==='dive'||act==='swim'||act==='forage'){
      bird.heading=0;
      bird.target={x:bird.x,z:bird.z+(shorebird?-.8:-4)};
    }
  }
  function dispose(){life.dispose();Math.random=original;}
  return {life,bird,subject,reference,advance,start,dispose,scene};
}

// Signed distances from water or ground, including the actual skinned
// torso and any active toe morphs. Positive means above the plane.
export function station(T,run){
  const {bird:b,subject,reference}=run;
  const level=reference(), p=new T.Vector3();
  const out={act:b.act,time:b.actT,y:b.y-level,hidden:!subject.visible,pitch:b.pose.bodyPitch};
  let draws=0,tri=0;
  const parts={};
  let back=-Infinity;
  if(!out.hidden){
    subject.traverseVisible(m=>{
      if(!m.isMesh)return;
      const {index,attributes:{position:a}}=m.geometry;
      const name=m.name==='Leg'?'foot':m.name==='Tail'?'tail':m.name==='Head'?'head':m.name==='Body'?'body':'wing';
      draws++;tri+=index.count/3;
      const part=parts[name]??={low:Infinity,high:-Infinity};
      let first=Infinity;
      for(let i=0;i<a.count;i++){
        m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld);
        const y=p.y-level;
        if(name==='body'&&i<250)back=Math.max(back,y);
        if(name==='wing')back=Math.max(back,y);
        part.low=Math.min(part.low,y);part.high=Math.max(part.high,y);
        if(name==='head'&&a.getZ(i)<first){
          first=a.getZ(i);
          out.tip=y;
          out.atBill=p.y-reference(p.x,p.z);
        }
      }
    });
    const face=subject.getObjectByName('Head');
    const {r,up,forward}=b.sp.head;
    out.eye=face.localToWorld(p.set(0,up+.22*r,-forward-.48*r)).y-level;
    out.high=Math.max(...Object.values(parts).map(p=>p.high));
  }
  return {...out,back,...parts,draws,tri};
}
