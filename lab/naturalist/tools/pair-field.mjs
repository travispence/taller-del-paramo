// node tools/pair-field.mjs <input> <candidate> <stop,stop>
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const [input,stage,list,base='control']=process.argv.slice(2);
const out=fileURLToPath(new URL('../proof/',import.meta.url));
const from=(stage,name)=>resolve(input,stage+'-'+name);
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const index=join(out,'index.json');
const labels={
  'shrub.fuchsia-vulcanica':['Fuchsia vulcanica','plant:fuchsia-vulcanica','24x','Look at the taper above the red tube and the cream anthers beyond the inner petals.'],
  'shrub.ribes-lehmannii':['Ribes lehmannii','plant:ribes-lehmannii','12x','Look down the arc of the raceme. The youngest bud at the end is still closed.'],
  'shrub.miconia-salicifolia':['Miconia salicifolia','plant:miconia-salicifolia','12x','Trace the rust-coloured branchlets up to the rolled leaves and the blue and purple fruit beneath the perch.'],
  'shrub.hesperomeles-obtusifolia':['Casha jalo','plant:hesperomeles-obtusifolia','12x','Follow a shoot beyond the red pomes to the spine at the tip.'],
  'shrub.viburnum-triphyllum':['Rañas','plant:viburnum-triphyllum','12x','A spinetail sits between the cream flower heads. Look at the small stalks branching away from the last leaf whorl.'],
  fruit:['Gray-breasted Mountain-Toucan','mountain-toucan','24x','Look at the toe grip, bill sheath, blue breast and feathers along the folded wing.'],
  stream:['Zurucucho robber frog','zurucucho-frog','24x','Follow the bars around the eye to the lifted pads on the front feet.'],
  nectar:['Sword-billed Hummingbird','sword-billed-hummingbird','24x','Look for the long bill, then follow the vine to the hanging pink flowers. The bird moves during this visit.'],
  'nectar.passiflora':['Passionflower','plant:passiflora','24x','Trace the tube to the flower mouth and its ring of filaments.'],
  epiphyte:['Orchid on arrayán','plant:orchid','24x','The host fork is fixed. Look for the lip, column and dark broken blotches on the yellow petals.'],
  'epiphyte.bromeliad':['Bromeliad','plant:bromeliad','12x','Both visits aim at the same flower. The original visit received the current camera target for this comparison.'],
  'epiphyte.moss':['Moss mat','plant:moss','12x','Look beneath the lip of the mat where it meets the fork.'],
  'epiphyte.lichen':['Lichen','plant:lichen','12x','Watch the separate branches near the tip.'],
  shade:['San Antonio canopy','plant:ocotea','12x','Follow the trogon perch into the shaded canopy.'],
  flock:['Forest edge','plant:weinmannia','6x','The birds change position during this stop. Compare the supporting branches and foliage.'],
  coati:['Mountain coati','mountain-coati','12x','The ringed tail, arched shoulders and long muzzle belong to a moving animal. Timing is matched, poses can differ.'],
  pasture:['Culpeo','culpeo','12x','Watch the grey back and dark brush through the pasture. Poses and grass cover can differ.'],
  paca:['Mountain paca','mountain-paca','12x','Look for white spots and the lowered head at dusk. Poses can differ.'],
  log:['Dwarf red brocket','brocket','6x','Look for the neck and ears against the nurse log. The animal can leave the view.'],
  web:['Cellar spider','priscula','24x','Check the join between the thin legs and the silk inside the hollow.'],
  bat:['Nectar bat','tailless-bat','12x','Look for the wing fingers and folded membrane at dusk.'],
  meadow:['Red bumblebee','red-bumblebee','24x','Trace the translucent wings back to the fine hairs of the thorax.'],
  flowers:['Chuquiraga','plant:chuquiraga-shrub','24x','Look between the spirals of orange bracts for narrow florets.'],
  leaves:['Quishuar','plant:quishuar','12x','Compare the pale reverse of the leaves with their upper surfaces.'],
  bark:['Tucshi grove','study:tucshi','12x','Look for the shoulders of the fork and the changes in bark direction.'],
  'polylepis.9':['Reclining Polylepis','plant:polylepis-3d','6x','The camera turns to a fixed tree from the practice start. Follow the mossy shoulder towards the peeling trunk.'],
  'polylepis.6':['Paper bark','plant:polylepis-3d','6x','A second fixed tree from the practice start. Follow the ridges along the surface.'],
};
await mkdir(out,{recursive:true});
const record=await read(index).catch(e=>{if(e.code==='ENOENT')return {};throw e;});
for(const name of list.split(',')){
  const [title,id,best,note]=labels[name];
  const [a,b]=await Promise.all([base,stage].map(v=>read(from(v,name)+'.json')));
  if(a.query!==b.query||a.seed!==b.seed)throw Error('Different visits to '+name);
  const guided=name.startsWith('shrub.');
  const place=guided?'Guided watch':a.query.includes('illincocha')?'Illincocha':a.query.includes('polylepis')?'Polylepis woodland':
    ['shade','paca','log'].includes(name)?'Bosque de San Antonio':'Llaviucu';
  const detail={name:title,id,place,best,note,journey:'/experiments/flight/?'+a.query,zooms:{},seed:a.seed,baseline:base,study:stage,poses:{}};
  if(guided){
    for(const k of ['eye','point','root'])if(!a.target[k].every((x,j)=>Math.abs(x-b.target[k][j])<1e-6))
      throw Error('Different '+k+' for '+name);
    detail.target=a.target;
    detail.note+=' The camera repeats the opening angle from the original visit. The bird can move.';
    if(b.notebook?.ids?.includes(id))detail.recorded=b.notebook.subjects.find(s=>s.speciesId===id)?.stars;
  }
  for(const label of [guided?'finder':'walk','6x','12x','24x']){
    const [old,now]=[a,b].map(v=>v.frames.find(f=>f.label===label));
    for(const field of ['yaw','pitch','hour','xyz','buffer','renderer','zoom']){
      const equal=(p,q)=>typeof p==='number'?Math.abs(p-q)<1e-6:p===q;
      if(![].concat(old[field]).every((x,i)=>equal(x,[].concat(now[field])[i])))throw Error(name+' '+label+' differs in '+field);
    }
    const key=label==='finder'?'walk':label;
    const pair=detail.zooms[key]=[];
    const {xyz,yaw,pitch,hour,buffer,zoom}=old;
    detail.poses[key]={xyz,yaw,pitch,hour,buffer,zoom};
    for(const [v,frame,side] of [[base,old,'before'],[stage,now,'current']]){
      const filename=name+'-'+side+'-'+label+'.webp';
      await copyFile(from(v,name)+'-'+label+'.webp',join(out,filename));
      pair.push([filename,frame.triangles,frame.draws]);
    }
  }
  record[name]=detail;
  console.log(name,detail.best);
}
await writeFile(index,JSON.stringify(record,null,1)+'\n');
