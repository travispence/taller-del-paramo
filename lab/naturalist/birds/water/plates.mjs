// Pair complete game frames only when the tripod, action and elapsed time
// agree. Keep these plates small enough to read side by side in a browser.
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const [folder='/tmp/cajas-water',before='ref',after='set',dest='paired']=process.argv.slice(2);
if(![before,after].every(x=>/^[\w-]+$/.test(x)))throw Error('Use capture labels');
const path=id=>resolve(folder,id);
const read=id=>JSON.parse(readFileSync(path(id+'.json'),'utf8'));
const destination=resolve(folder,dest);
mkdirSync(destination,{recursive:true});
const pair=(id,list)=>{
  const actions=list.split(' ');
  const logs=[before,after].map(b=>read(b+'-'+id));
  for (const act of actions) {
    const [a,b]=logs.map(rows=>rows.find(r=>r.name===act));
    const same=key=>a[key].every((v,i)=>Math.abs(v-b[key][i])<1e-5);
    if(!a||!b||a.act!==b.act||Math.abs(a.actT-b.actT)>1e-5||
      Math.abs(a.fov-b.fov)>.0001||!same('eye')||!same('gaze'))throw Error('Unmatched '+id+' '+act);
  }
  return [before,after].map(tag=>actions.map(act=>path(tag+'-'+id+'-'+act+'.webp')));
};
const print=(name,width,panels)=>{
  const rows=panels.flatMap(row=>['(',...row,'-resize',width+'x','+append',')']);
  execFileSync('magick',[...rows,'-append','-quality','86',resolve(destination,name+'.webp')]);
};
const dive='travel approach entry emerge';
print('grebe',465,pair('grebe',dive));
print('dive',374,['andean-duck','andean-coot'].flatMap(id=>pair(id,dive)));
print('dabble',360,['teal','yellow-billed-pintail'].flatMap(id=>pair(id,'profile flank tip upend')));
print('preen',330,['grebe','teal','yellow-billed-pintail','andean-coot'].map(id=>pair(id,'preen rest').flat()));
print('probe',368,['night-heron','spotted-sandpiper','bairds-sandpiper','andean-snipe','lapwing'].map(id=>pair(id,'profile peck').flat()));
