// Browser and CLI both resolve the seed and file from the game's
// catalogue. Imported recipes never supply executable names or paths.
import {byId,fixedSeeds,inspectionFile} from './catalogue.mjs';

export function bakeFor(id,settings,edition=0){
  const e=byId.get(id);
  const {kind,mode,variant,level}=settings??{};
  if(!e?.kinds.includes(kind)||!['bake','spike'].includes(kind)||level!==3||
    ![0,1].includes(variant)||![0,1].includes(edition)||edition===1&&mode!=='seeds')return;
  const index=edition?1-variant:variant;
  const file=inspectionFile(e,kind,index);
  if(!file)return;
  const seeds=fixedSeeds(e,kind);
  return {file,key:e.key,kind,variant:index,seed:seeds[index]};
}
export async function fingerprint(bytes){
  const buf=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function reviewedBytes(asset,preview){
  const url=preview?'./output/'+preview+'/'+asset.file:'/experiments/flight/data/flora/optical/'+asset.file;
  const r=await fetch(url,{cache:'no-cache'});
  if(!r.ok)throw Error(preview?'Preview missing. Build this variant again.':'The game file could not be loaded.');
  const bytes=await r.arrayBuffer();
  const sha256=await fingerprint(bytes);
  if(preview&&preview!==sha256)throw Error('This preview has changed. Rebuild it to compare the new version.');
  return {bytes,asset:{...asset,sha256}};
}

