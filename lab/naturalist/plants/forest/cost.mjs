// The first optical build normally follows the near version in the game.
// Measure this sequence in a new process per sample, including normals
// and excluding shader compilation, textures and runtime placement.
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {performance} from 'node:perf_hooks';
const [id,seed]=process.argv.slice(2);
if(id){
  const {makeValleyPlant}=await import(resolve(import.meta.dirname,'../../../../../cajas-expedition/experiments/flight/js/llaviucu/flora.js'));
  const build=d=>makeValleyPlant(id,Number(seed),d).geometry;
  for(const d of [1,2])build(d).dispose();
  const t=performance.now(),mesh=build(3);
  const initial=performance.now()-t;
  const bytes=Object.values(mesh.attributes).reduce((n,a)=>n+a.array.byteLength,mesh.index.array.byteLength);
  mesh.dispose();
  const warm=[];
  for(let i=0;i<5;i++){
    const start=performance.now();
    const g=build(3);
    warm.push(performance.now()-start);
    g.dispose();
  }
  console.log(JSON.stringify({initial,warm,bytes,triangles:mesh.index.count/3}));
}else{
  const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
  for(const id of ['passiflora','orchid']){
    const data=[155,526,6891,155,526,6891,155].map(seed=>JSON.parse(
      execFileSync(process.execPath,[import.meta.filename,id,String(seed)],{encoding:'utf8'})
    ));
    console.log(id,'initial',median(data.map(d=>d.initial)).toFixed(2),'warm',median(data.flatMap(d=>d.warm)).toFixed(2),
      'triangles',data.slice(0,3).map(d=>d.triangles),'bytes',data.slice(0,3).map(d=>d.bytes));
  }
}
