// Measure only generator work. Game draw costs are reported by the field studio.
import {mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';

const project=path.resolve(import.meta.dirname,'../../../../cajas-expedition');
const before=mkdtempSync(path.join(tmpdir(),'cajas-flowers-'));
const rounds=9;
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
async function generators(root){
  const load=file=>import(pathToFileURL(path.join(root,'experiments/flight/js',file)));
  const {makeValleyPlant,valleyFlora}=await load('llaviucu/flora.js');
  const {wetlandPlant}=await load('montane/wetland.js');
  const {chuquiraga}=await load('illincocha/flowers.js');
  const ids=valleyFlora.filter(x=>!['tree','log'].includes(x.kind)).map(x=>x.id);
  function build(id,d){
    if(id==='chuquiraga')return chuquiraga(51,false,d===3).geometry;
    if(id==='plantago-rigida'||id==='firmoss')return wetlandPlant(id,0);
    return makeValleyPlant(id,155,d).geometry;
  }
  return {ids,build};
}
try{
  const files=['experiments/flight/vendor','experiments/flight/js/llaviucu','experiments/flight/js/illincocha','experiments/flight/js/montane'];
  const archive=execFileSync('git',['archive','1978a4e',...files],{cwd:project,maxBuffer:24e6});
  execFileSync('tar',['-xf','-','-C',before],{input:archive});
  const old=await generators(before),live=await generators(project);
  const modes=[[old,2],[live,2],[live,3]];
  const ids=[...live.ids,'chuquiraga','plantago-rigida','firmoss'].filter(id=>!process.argv[2]||id===process.argv[2]);
  const stats=new Map(ids.map(id=>[id,modes.map(()=>({times:[]}))]));
  for(let run=-2;run<rounds;run++){
    for(const id of ids)for(let i=0;i<modes.length;i++){
      const index=(i+run+3)%3;
      const [factory,d]=modes[index];
      const stat=stats.get(id)[index];
      const time=performance.now();
      const mesh=factory.build(id,d);
      if(run>=0)stat.times.push(performance.now()-time);
      stat.tris=mesh.index.count/3;
      mesh.dispose();
    }
  }
  console.log('| Subject | Original | Near | Optics | Original ms | Near ms | Optics ms |');
  console.log('| --- | --- | --- | --- | --- | --- | --- |');
  for(const [id,values] of stats){
    console.log('| '+[id,...values.map(s=>s.tris),...values.map(s=>median(s.times).toFixed(2))].join(' | ')+' |');
  }
}finally{rmSync(before,{recursive:true,force:true});}
