// Run independently against the control and working trees. These are CPU
// assembly costs per complete patch, excluding imports, shader upload and
// rendering. Fixed interleaved seeds keep timing comparable.
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const repo=fileURLToPath(new URL('../../../../cajas-expedition/',import.meta.url));
const before=process.argv[2]==='before';
if(before)registerHooks({load(url,context,next){
  if(url.startsWith('file:')&&fileURLToPath(url).startsWith(repo+'experiments/flight/')){
    const file=fileURLToPath(url).slice(repo.length);
    const source=execFileSync('git',['show','1978a4e:'+file],{cwd:repo,maxBuffer:4000000});
    return {format:'module',source,shortCircuit:true};
  }
  return next(url,context);
}});
const {milfoil,buttercup,waterSprig}=await import(repo+'experiments/flight/js/illincocha/shallows.js');
const {waterline}=before?{}:await import(repo+'experiments/flight/js/illincocha/waterline.js');
for(const type of [milfoil,buttercup]){
  for(const tier of (before?['batch','walk']:['batch','walk','lens','contact'])){
    const times=[];
    const seeds=tier==='batch'?[25]:[87,13];
    const sizes=new Set(),bytes=new Set();
    for(let i=-12;i<52;i++){
      const seed=seeds[Math.abs(i)%seeds.length];
      const contact=tier==='contact';
      const body=contact?waterSprig(type,seed):null;
      const start=performance.now();
      const sheet=contact?waterline():null;
      const g=waterSprig(type,seed,tier==='batch',contact||tier==='lens',sheet);
      const addition=sheet?.geometry(g,body);
      if(i>=0)times.push(performance.now()-start);
      const bytesUsed=mesh=>Object.values(mesh.attributes).reduce((sum,v)=>sum+v.array.byteLength,mesh.index.array.byteLength);
      sizes.add((g.index.count+(addition?.index.count??0))/3);
      bytes.add(bytesUsed(g)+(addition?bytesUsed(addition):0));
      body?.dispose();addition?.dispose();
      g.dispose();
    }
    times.sort((a,b)=>a-b);
    console.log(type,tier,'tris',...sizes,'KiB',...[...bytes].map(n=>Math.round(n/1024)),
      'median',times[25].toFixed(3),'p95',times[49].toFixed(3));
  }
}
