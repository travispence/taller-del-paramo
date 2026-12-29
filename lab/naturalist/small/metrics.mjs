import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
// Count the exact isolated geometries without opening a browser.
// Run "node metrics.mjs before" and "node metrics.mjs live" separately.
if(!['before','live'].includes(process.argv[2]))throw Error('Choose before or live');
const repo=fileURLToPath(new URL('../../../../cajas-expedition/',import.meta.url));
const main=repo+'experiments/flight/js/';
if(process.argv[2]==='before')registerHooks({load(url,context,next){
 if(url.startsWith('file:')&&fileURLToPath(url).startsWith(repo+'experiments/flight/')){
   const path=fileURLToPath(url).slice(repo.length);
   const source=execFileSync('git',['show','1978a4e:'+path],{cwd:repo,maxBuffer:4000000});
   return {format:'module',source,shortCircuit:true};
 }
 return next(url,context);
}});
const {makeValleyAnimal}=await import(main+'llaviucu/fauna-models.js');
const {makeButterflies}=await import(main+'butterflies.js');
const {makeSkimmer}=await import(main+'close-up/field.js');
const {hunter,courses}=await import(main+'close-up/flight.mjs');
const dragon=makeSkimmer();
dragon.pose({dragon:hunter(0,courses[0]),elapsed:0,t:0,midgeVisible:false,conceal:0},{midges:0},null);
for(const id of ['zurucucho-frog','red-bumblebee','priscula','tailless-bat','butterfly-close','butterfly-far','dragonfly']){
 const model=id.startsWith('butterfly')?makeButterflies(1)[0]:id==='dragonfly'?dragon:makeValleyAnimal(id);
 model.fold?.(.4,0,id.endsWith('close'));
 let triangles=0,draws=0;
 model.group.traverseVisible(o=>{
   if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
   if(o.isMesh||o.isLine)draws++;
 });
 console.log(id,triangles,draws);
}
