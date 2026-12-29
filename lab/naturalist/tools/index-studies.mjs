// node lab/naturalist/tools/index-studies.mjs
// Regenerate the local iteration picker from checked evidence only.
import {albums,additional,films} from '../studies.mjs';
import {readdir,writeFile} from 'node:fs/promises';
const base=new URL('../',import.meta.url);
const folders={birds:'birds/proofs',paperwood:'paperwood',trees:'trees/plates',mammals:'mammals',plants:'plants',small:'small',sward:'sward',puya:'puya','trees/optical':'trees/optical'};
for(const key of Object.keys(additional))folders[key]=key;
const sessions={
  mammals:{'optics cost':['optics-before','optics-current']},
  plants:{
    passiflora:['00-flower','01-tube','02-corona','03-held','04-climber','36-throat'],
    orchid:['00-bouquet','05-lip','06-spots','07-callus','08-raceme','09-arch'],
    bromeliad:['00-cups','10-spike','11-pigment','12-speckles','13-paired','14-tank'],
    carpet:['00-cover','16-rims','17-forks','18-carpet','19-shoots'],
    chuquiraga:['00-stamen','20-heads','21-shrub','35-sweep'],
    fern:['00-fronds','24-tilt','25-rachis','26-scales','27-tuft'],
    shallows:['00-wet','32-sleeves','33-fans'],
    'close detail':['00-37-detail-lens','37-detail-lens'],
    'whole plant':['00-37-detail-survey','37-detail-survey'],
    'field-orchid':['00-field-orchid-24','14-field-orchid-24','39-visit-orchid-24'],
    'field-bromeliad':['00-field-bromeliad-24','15-field-bromeliad-24','38-bell-bromeliad-24'],
    'field-passiflora':['00-field-passiflora-24','09-field-passiflora-24','39-visit-passiflora-24'],
  },
};
const order={birds:'flagship',paperwood:'crown',trees:'habit',mammals:'face',plants:'passiflora',small:'frog',sward:'rabbit',puya:'spike','trees/optical':'bark'};
const families={};
for(const [key,folder] of Object.entries(folders)){
  const sets={};
  const files=(await readdir(new URL(folder+'/',base))).filter(f=>/^[a-z0-9-]+\.(?:jpg|webp)$/i.test(f));
  const comparable=f=>f.replace('before-','00-').replace(/^(?:O|cpu)(\d+)/,'$1');
  files.sort((a,b)=>comparable(a).localeCompare(comparable(b),undefined,{numeric:true}));
  function place(set,file){
    const name=file.split('.')[0];
    const [stage,other]=name.split('-');
    const iteration=stage==='old'||stage==='optics'?other:stage;
    const group=sets[set]??=[];
    group.push([iteration==='before'||iteration==='00'?'Before':iteration==='final'||iteration==='current'?'Current':iteration==='walk'?'Walk':'Pass '+iteration,folder+'/'+file]);
  }
  const used=new Set();
  for(const [set,names] of Object.entries(sessions[key]??{}))for(const name of names){
    const file=files.find(f=>f.split('.')[0]===name);
    if(file){place(set,file);used.add(file);}
  }
  for(const file of files)if(!used.has(file)){
    const name=file.split('.')[0];
    const k=name.replace(/^(?:old-)?(?:(?:O|cpu)?\d+|before|final|walk)-/,'');
    place((name.startsWith('old-')?'earlier mammals · ':'')+k,file);
  }
  const keys=Object.keys(sets).filter(k=>sets[k].length>1).sort((a,b)=>a===order[key]?-1:b===order[key]?1:sets[b].length-sets[a].length);
  const first=additional[key]?.[2];
  if(first&&keys.includes(first))keys.unshift(...keys.splice(keys.indexOf(first),1));
  if(keys.length)families[key]=Object.fromEntries(keys.map(k=>[k,sets[k]]));
  console.log(key,keys.length,'sequences,',files.length,'saved plates');
}
for(const [family,{rows}] of Object.entries(albums)){
  const files=await readdir(new URL(family+'/',base));
  const clips=family==='motion';
  const groups={};
  for(const [name,items] of Object.entries(rows)){
    groups[name]=items.map(([title,path])=>{
      const file=path.endsWith('.jpg')?path:path+'.webp';
      if(clips)return [title,file];
      if(!files.includes(file))throw Error('Missing '+family+'/'+file);
      return [title,family+'/'+file];
    });
  }
  families[family]=groups;
}
for(const f of films)for(const file of [f.still+'.webp',f.clip+'.mp4',f.study]) {
  const k=file.lastIndexOf('/')+1;
  if(!(await readdir(new URL(file.slice(0,k),base))).includes(file.slice(k)))throw Error('Missing '+file);
}
await writeFile(new URL('plates.json',base),JSON.stringify(families,null,1)+'\n');
