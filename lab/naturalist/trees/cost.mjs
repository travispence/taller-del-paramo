// Uncached CPU generation of exactly the same station plans in both builds.
// Read frozen modules from Git in memory. No checkout or server is needed.
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
const checkout=new URL('../../../../cajas-expedition/',import.meta.url);
const frozen='snapshot://1978a4e/';
const hooks=registerHooks({
  resolve(specifier,ctx,next){
    if(specifier.startsWith(frozen))return {url:specifier,shortCircuit:true};
    if(ctx.parentURL?.startsWith(frozen)&&specifier.startsWith('.')){
      return {url:new URL(specifier,ctx.parentURL).href,shortCircuit:true};
    }
    return next(specifier,ctx);
  },
  load(url,ctx,next){
    if(!url.startsWith(frozen))return next(url,ctx);
    const source=execFileSync('git',['show','1978a4e:'+url.slice(frozen.length)],{cwd:checkout,maxBuffer:8000000});
    return {source,format:'module',shortCircuit:true};
  }
});
const jobs=[];
for(const [root,label] of [[frozen,'1978a4e'],[checkout.href,'current']]){
  const prefix=root+'experiments/flight/js/';
  const {makeValleyPlant,valleyFlora}=await import(prefix+'llaviucu/flora.js');
  const {focalTree,woodPlan,canopy}=await import(prefix+'illincocha/wood.js');
  const ids=valleyFlora.filter(p=>p.kind==='tree').map(p=>p.id);
  const plan=woodPlan({sampleWater:()=>false,sampleHeight:()=>0,sampleBase:()=>0}).plan;
  const levels=label==='current'?[0,1,2,3]:[0,1,2];
  function size(g){
    const n=g.index.count/3;
    g.dispose();
    return n;
  }
  console.log(label);
  for(const id of [...ids,'fallen-log']){
    const active=id==='fallen-log'?[0,1,2]:levels;
    console.log(id,active.map(d=>size(makeValleyPlant(id,155,d).geometry)));
  }
  console.log('Illincocha',plan.map(t=>[t.id,size(focalTree(t))]));
  console.log('Grove',[false,true].map(near=>size(canopy('gynoxys',15,near))));
  for(const d of levels){
    jobs.push({label,d,make:()=>ids.map(id=>makeValleyPlant(id,155,d).geometry),times:[]});
  }
  jobs.push({label,d:'Illincocha',make:()=>plan.map(t=>focalTree(t)),times:[]});
}
hooks.deregister();
for(let i=0;i<11;i++)for(const job of i%2?[...jobs].reverse():jobs){
  const start=performance.now(),batch=job.make();
  job.times.push(performance.now()-start);
  for(const g of batch)g.dispose();
}
for(const job of jobs){
  const times=job.times.slice(4).sort((a,b)=>a-b);
  console.log(job.label,job.d,'median',times[3].toFixed(2),'ms range',times[0].toFixed(2),times.at(-1).toFixed(2));
}
