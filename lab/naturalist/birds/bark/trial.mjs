// Use ordinary perching, triggers and scene meshes. Keep a single known
// crown tip on level ground to make the snag the only variable.
export function trial({T,createWildlife,world},id,variant=0,seed=203,reducedMotion=false){
  const original=Math.random;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const scene=new T.Scene(),cell={props:[],birds:[]};
  const habitat={...world,sampleHeight:()=>0,sampleWater:()=>false,
    perchesNear:()=>[{x:0,z:0,kind:'tree',height:3,id:'studytip',treeName:'montane tree',
      points:[{x:-1,y:3,z:0}]}]};
  const life=createWildlife(scene,habitat,{autoPopulate:false,condors:false});
  const [bird]=life.spawnGroup(id,0,0,{rng:()=>variant?.14:.89,r:.12,cell});
  if(!bird?.slot?.bark)throw Error('Missing trunk for '+id);
  life.pin(bird);life.setCalm(true);
  const subject=bird.model.group,stem=cell.props[0];
  const observer={x:8,y:3,z:-1};
  let elapsed=0;
  function advance(dt){
    elapsed+=dt;
    life.update(dt,elapsed,{observer,atmosphere:'golden',reducedMotion});
    subject.updateMatrixWorld(true);stem.updateMatrixWorld(true);
  }
  function start(act){
    seed=6143;
    if(!life.trigger(bird,act))throw Error(id+' has no '+act);
  }
  function dispose(){life.dispose();Math.random=original;}
  advance(0);
  return {life,bird,subject,advance,start,dispose,scene,stem};
}
