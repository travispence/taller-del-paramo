// Assemble the small comparison and motion plates from surface.mjs.
// Optional 'base' captures are from the model just before pass 90.
// The actual camera and lake clock should match within each comparison.
import {execFileSync} from 'node:child_process';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';

const [folder='/tmp/cajas-cove',run='95',survey='96',out='.',control='base']=process.argv.slice(2);
const path=file=>join(resolve(folder),file);
const data=async file=>JSON.parse(await readFile(path(file+'.json'),'utf8'));
const exists=file=>stat(file).then(()=>true,()=>false);
const output=name=>join(resolve(out),name+'.webp');
await mkdir(resolve(out),{recursive:true});
function plate(name,rows,width=366){
  const source=rows.flatMap(row=>['(',...row.map(id=>path(id+'.webp')),'-resize',width+'x','+append',')']);
  execFileSync('magick',[...source,'-append','-quality','87',output(name)]);
}
async function compare(tags,subjects){
  for(const key of subjects){
    const a=await data(tags[0]+'-'+key),b=await data(tags[1]+'-'+key);
    const values=rows=>rows.filter(r=>r.views).map(r=>[r.views,r.pos,r.h,r.t,r.tick,r.action,r.waterClock,r.fov]);
    if(JSON.stringify(values(a))!==JSON.stringify(values(b)))
      throw Error(key+' views, poses or clocks differ');
  }
}
const pair=['teal','grebe'];
if(await exists(path(control+'-teal.json'))){
  await compare([control,run],pair);
  plate('surface-pair',[control,run].map(t=>[t+'-teal-dabble-20-side',t+'-grebe-dive-29-side']),456);
}
if(await exists(path('90-teal.json'))){
  plate('surface-steps',['90','91','93',run].map(t=>[
    t+'-teal-dabble-58-edge',t+'-grebe-surface-17-side',t+'-grebe-still-0-side'
  ]),336);
}
plate('surface-dive',[
  [10,18,29,45].map(n=>run+'-grebe-dive-'+n+'-side'),
  [8,17,34].map(n=>run+'-grebe-surface-'+n+'-side').concat(run+'-grebe-still-0-side')
],309);
plate('surface-weather',[run,run+'-quick-reduce-mist'].map(t=>[
  t+'-teal-swim-47-edge',t+'-teal-dabble-58-edge',t+'-grebe-dive-29-side'
]),352);
const ids=['andean-coot','andean-duck','yellow-billed-pintail','gull'];
plate('surface-colour',ids.map(id=>[
  id==='gull'?'still-0-side':'rest-116-side',
  'swim-47-edge','swim-82-aft',
  id==='gull'?'swim-82-side':id==='yellow-billed-pintail'?'dabble-58-side':'dive-18-side'
].map(shot=>survey+'-'+id+'-'+shot)),308);
if(await exists(path('94-gull.json'))&&survey!=='94'){
  await compare(['94',survey],ids);
  plate('surface-depth',['94',survey].map(t=>[t+'-gull-swim-82-aft']),421);
}
// Single playback. Keep alternate bird camera frames at their original times.
for(const key of pair){
  const prefix=run+'-live-'+key, rows=(await data(prefix)).filter(r=>!r.name);
  const args=['-loop','1'];
  for(let n=0;n<rows.length;n+=2){
    const end=Math.min(n+2,rows.length);
    const ms=Math.round(1000*end/24)-Math.round(1000*n/24);
    args.push('-frame',path(prefix+'-live-'+String(n).padStart(3,'0')+'.webp'),'+'+ms);
  }
  execFileSync('webpmux',[...args,'-o',output('surface-'+key+'-watch')]);
}
