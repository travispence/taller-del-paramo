// Decode from resident GLB bytes through the same loader used by the walk.
// This excludes I/O, placement, vertex uploads and rendering.
import {readFile} from 'node:fs/promises';
import {loadPlantGeometry} from '../../../../cajas-expedition/experiments/flight/js/plant-geometry.js';
import {loadInspection} from '../../../../cajas-expedition/experiments/flight/js/optical-plants.js';
import {opticalFlowerIds,opticalFlowerURL} from '../../../../cajas-expedition/experiments/flight/js/optical-flowers.js';

import {opticalMontaneIds,opticalMontaneURL} from '../../../../cajas-expedition/experiments/flight/js/optical-montane.js';
const montane=process.argv.includes('--montane');
const game=new URL('../../../../cajas-expedition/',import.meta.url);
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
const fetch=globalThis.fetch;
const cache=new Map();
globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>cache.get(url)});
const results=[];
try{
  for(const id of montane?opticalMontaneIds:opticalFlowerIds)for(const variant of [0,1]){
    const old=montane?'experiments/flight/data/flora/'+id+'-'+variant+'.glb':variant?'experiments/flight/data/flora/'+id+'.glb':'examples/plants/'+id+'/model.glb';
    const paths=[new URL(old,game).href,(montane?opticalMontaneURL:opticalFlowerURL)(id,variant)];
    const samples=[[],[]],triangles=[],lengths=[];
    for(const path of paths){
      const raw=await readFile(new URL(path));
      cache.set(path,raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
      lengths.push(raw.byteLength);
    }
    for(let run=-4;run<17;run++)for(let j=0;j<2;j++){
      const i=(run+j+4)%2;
      const start=performance.now();
      const geometry=await (i?loadInspection:loadPlantGeometry)(paths[i]);
      if(run>=0)samples[i].push(performance.now()-start);
      triangles[i]=geometry.index.count/3;
      geometry.dispose();
    }
    cache.clear();
    results.push([id,variant,...triangles,...lengths,...samples.map(x=>median(x).toFixed(3))]);
  }
}finally{globalThis.fetch=fetch;}
console.log('| Specimen | Variant | Base △ | New △ | Base B | New B | Base ms | New ms |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
for(const row of results)console.log('| '+row.join(' | ')+' |');
