// Local handoff from a reviewed specimen. Generate from the two source
// trees, never from an uploaded mesh or settings supplied as source code.
import {readFile,writeFile,mkdir,mkdtemp,rename,rm,realpath,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {bakeFor,fingerprint} from '../bakes.mjs';

const lab=resolve(import.meta.dirname,'..');
const studio=resolve(lab,'../..');
const root=resolve(studio,'../cajas-expedition');
const game=join(root,'experiments/flight');
const destination=join(game,'data/flora/optical');
const fromGame=name=>import(pathToFileURL(join(root,name)));
const message='Use --preview <plant-id|estrellascocha> <0|1>, --check <recipe>, --out <recipe> <folder> or --install <recipe>.';

async function rebuild({kind,key,file,variant,seed}){
  const folder=await mkdtemp(join(tmpdir(),'specimen-'));
  try{
    const opts={studio,output:folder,ids:[key]};
    if(kind==='spike'||key==='puya-clava-herculis'){
      const {buildPuya}=await fromGame('tools/build-naturalist-puya.mjs');
      await buildPuya(opts);
    }else{
      const {opticalTreeIds}=await fromGame('experiments/flight/js/optical-trees.js');
      const {opticalMontaneIds}=await fromGame('experiments/flight/js/optical-montane.js');
      if(opticalTreeIds.includes(key)){
        const {buildOpticalTrees}=await fromGame('tools/build-naturalist-trees.mjs');
        await buildOpticalTrees(opts);
      }else if(opticalMontaneIds.includes(key)){
        const {buildMontane}=await fromGame('tools/build-naturalist-montane.mjs');
        await buildMontane(opts);
      }else{
        const {buildOpticalFlowers}=await fromGame('tools/build-naturalist-flowers.mjs');
        await buildOpticalFlowers(opts);
      }
    }
    const bytes=await readFile(join(folder,file));
    const {extras}=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12))).meshes[0];
    if(extras.units!=='metres'||extras.seed!==seed||extras.variant!==variant)throw Error('Unexpected seed, variant or units in '+file);
    return bytes;
  }finally{await rm(folder,{recursive:true,force:true});}
}

async function recipe(file){
  if((await stat(file)).size>65536)throw Error('The recipe is too large.');
  const q=JSON.parse(await readFile(file,'utf8'));
  if(q.schema!=='cajas-specimen/1')throw Error('Choose a specimen recipe from the workshop.');
  const entry=bakeFor(q.id,q.settings,q.edition);
  if(!entry||!q.asset)throw Error('Choose Inspection for a baked plant or flowering spike, then save its recipe.');
  const selectedSeed=q.edition===1?q.settings.other:q.settings.seed;
  if(entry.seed!==selectedSeed||!Object.keys(entry).every(k=>entry[k]===q.asset[k])||!/^[a-f0-9]{64}$/.test(q.asset.sha256))
    throw Error('The selected file, seed or variant differs from the review.');
  return {entry,approved:q.asset.sha256};
}

export async function placeFile(folder,file,bytes,{install=false}={}){
  if(basename(file)!==file||!/^[a-z0-9-]+\.glb$/.test(file))throw Error('Invalid inspection filename.');
  const dest=join(folder,file);
  if(!install){
    await mkdir(folder,{recursive:true});
    if(await realpath(folder)===await realpath(destination))throw Error('Use --install for the game directory.');
    try{await writeFile(dest,bytes,{flag:'wx'});}
    catch(e){
      if(e.code!=='EEXIST'||!(await readFile(dest)).equals(bytes))throw e;
    }
  }else{
    const temp=await mkdtemp(join(folder,'.specimen-'));
    try{
      await writeFile(join(temp,file),bytes,{flag:'wx'});
      await rename(join(temp,file),dest);
    }finally{await rm(temp,{recursive:true,force:true});}
  }
  if(!(await readFile(dest)).equals(bytes))throw Error('Written file differs from the selected build.');
  return dest;
}

export async function specimen(args){
  const [mode,source,option]=args;
  let entry,approved,link;
  if(mode==='--preview'&&args.length===3&&['0','1'].includes(option)){
    const spike=source==='estrellascocha';
    const id=spike?'study:puya':'plant:'+source.replace(/^plant:/,'');
    const settings={kind:spike?'spike':'bake',variant:Number(option),level:3,mode:'compare'};
    entry=bakeFor(id,settings);
    if(!entry)throw Error('Unknown inspection model '+source);
    link=new URLSearchParams({id,...settings});
  }else if((mode==='--check'||mode==='--install')&&args.length===2||mode==='--out'&&args.length===3){
    ({entry,approved}=await recipe(source));
  }else throw Error(message);
  const {file}=entry;
  const list=JSON.parse(await readFile(join(root,'files.json'),'utf8'));
  if(!list.includes('/experiments/flight/data/flora/optical/'+file))throw Error('File absent from the game manifest.');
  const bytes=await rebuild(entry);
  const hash=await fingerprint(bytes);
  if(link){
    await placeFile(join(lab,'output',hash),file,bytes);
    link.set('preview',hash);
    return 'http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/lab/naturalist/?'+link;
  }
  if(hash!==approved)throw Error('The generator now produces different bytes. Preview this variant again before installing.');
  if(mode==='--out')return 'Exported '+await placeFile(resolve(option),file,bytes);
  const live=join(destination,file);
  const installed=await readFile(live).catch(e=>{if(e.code!=='ENOENT')throw e;});
  if(installed?.equals(bytes))return 'Verified game file '+file+' · seed '+entry.seed+' · unchanged';
  if(mode==='--check')throw Error('The reviewed build differs from the game. No files changed.');
  return 'Installed '+await placeFile(destination,file,bytes,{install:true});
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{console.log(await specimen(process.argv.slice(2)));}
  catch(e){console.error(e.message);process.exitCode=1;}
}

