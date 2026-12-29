// Adapters keep the game factories in charge of shape, placement, motion,
// pigment and unit systems. Historical modules come from a second URL root.
import * as T from '/experiments/flight/vendor/three.module.js';
import {flight} from './catalogue.mjs';
import {bakeFor,reviewedBytes} from './bakes.mjs';
import {frameTissue} from '/experiments/flight/botanical/focus.js';
import {avianRig,animalRig,valleyRig} from './anatomy.mjs';

const shared=new Map();
const rootFor=before=>(before?'/before':'')+flight;
const source=(root,name)=>import(root+'js/'+name+'.js');
async function json(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('Could not load '+url);
  return response.json();
}
function resources(root){
  if(!shared.has(root))shared.set(root,(async()=>{
    const [p,art,forest]=await Promise.all([source(root,'polylepis'),source(root,'plant-art'),
      import(root+'js/llaviucu/forest.js?study')]);
    const sun={value:new T.Vector3(-.43,.74,.55).normalize()},strength={value:.94};
    const tree=await p.loadPolylepis(sun,strength);
    const sheet=art.createLandscapePlants(true).texture;
    const barkMaps=tree.barkMaps??{bark:tree.wood.map,moss:tree.textures.find(m=>m.image.width===128),leaves:tree.crown.map,sun,strength};
    const material=forest.forestMaterial({lightPlants:()=>{},barkMaps},sheet);
    for(const painted of [material,tree.wood,tree.observationMaterial])
      if(painted)painted.userData.studioWood=barkMaps;
    return {tree,p,material,wrap:forest.wrapBark,sun,strength};
  })());
  return shared.get(root);
}
const v=(...a)=>new T.Vector3(...a);
function aim(label,p){return {label,point:p.clone()};}
function attached(pieces,object){
  const list=[];
  object?.updateMatrixWorld(true);
  for(const [name,points] of Object.entries(pieces)){
    for(const p of points??[]){
      const q=p.clone();if(object)q.applyMatrix4(object.matrixWorld);
      list.push(aim(name,q));
    }
  }
  return list;
}

// Trunk rings keep a dedicated strip of the packed tissue coordinates.
// Select their *actual triangles*, including forks and roots, for study.
// Retain the original shader and geometry for the return to natural colour.
function isolateAxes(mesh,allocated){
  const g=mesh.geometry,uv=g.attributes.uv;
  if(!uv)return;
  const indices=[];
  for(let i=0;i<(g.index?.count??uv.count);i+=3){
    const a=g.index?.getX(i)??i,u=uv.getX(a);
    if(u>.125&&u<1.75)indices.push(a,g.index?.getX(i+1)??i+1,g.index?.getX(i+2)??i+2);
  }
  if(indices.length<30||indices.length===(g.index?.count??uv.count))return;
  let axes;
  return show=>{
    if(show&&!axes){
      axes=g.clone();
      axes.setIndex(indices);
      axes.computeBoundingBox();axes.computeBoundingSphere();
      allocated.push(axes);
    }
    mesh.geometry=show?axes:g;
  };
}

async function forest(e,o,root){
  const {tree,p,material,wrap,sun,strength}=await resources(root);
  const object=new T.Group(),markers=[],allocated=[];
  const light=cloud=>{strength.value=cloud ? .09 : .94;};
  const add=(g,name,at,shader=material)=>{
    if(shader===material)wrap(g);
    const part=new T.Mesh(g,shader);
    part.name=name;if(at)part.position.copy(at);
    object.add(part);allocated.push(g);
    return part;
  };
  let structure,info='',yaw=.25;
  if(o.kind==='paper'){
    const [wood,crown]=p.woodlandDetail(tree.forms[o.variant]);
    add(wood,'Wood',null,tree.wood);
    const sprays=add(crown,'Leaf sprays',null,tree.paperCrown??tree.crown);
    const close=o.level>=3?tree.observation?.(o.variant,o.seed):null;
    if(close){
      object.add(close);allocated.push(close.geometry);
      info=close.userData.shoots+' terminal shoots';
      for(const q of close.userData.study??[])markers.push(aim('Shoot',v(...q)));
    }
    structure=show=>{sprays.visible=!show;if(close)close.visible=!show;};
    markers.unshift(aim('Bark',v(...(o.variant===2?[-.5,.16,.13]:[0,.18,0]))));
    object.scale.setScalar(o.height);
    for(const a of markers)a.point.multiplyScalar(o.height);
  }else if(o.kind==='stand'){
    const {makeValleyPlant}=await source(root,'llaviucu/flora');
    const use=o.before?Math.min(2,o.level):o.level;
    const plant=makeValleyPlant(e.key,o.seed,use);
    const mesh=add(plant.geometry,e.name);
    markers.push(...attached({Flower:plant.flowers,Fruit:plant.fruit,Perch:plant.perches,Fork:plant.forks},mesh));
    const mounts=[];
    const axes=isolateAxes(mesh,allocated);
    if(axes)structure=axes;
    if(o.mounts&&e.key==='myrcianthes'){
      for(const [fork,id] of [[0,'orchid'],[1,'bromeliad'],[2,'lichen'],[0,'moss']]){
        const epiphyte=makeValleyPlant(id,o.seed,use);
        const child=add(epiphyte.geometry,id,plant.forks[fork]);
        mounts.push(child);
        const tips=epiphyte.flowers.length?epiphyte.flowers:[epiphyte.geometry.boundingSphere.center];
        markers.unshift(...attached({[id[0].toUpperCase()+id.slice(1)]:[tips[0]]},child));
      }
      structure=on=>{axes?.(on);for(const child of mounts)child.visible=!on;};
    }
    if(e.key==='passiflora')yaw=.06;
    info=['Silhouette','Walking','Close','Inspection'][use];
  }else if(o.kind==='flower'){
    const {chuquiraga}=await source(root,'illincocha/flowers');
    const plant=chuquiraga(o.seed,o.level<2,o.level===3);
    const mesh=add(plant.geometry,e.name);
    markers.push(...attached({Flower:plant.flowers,Perch:[plant.perch]},mesh));
  }else if(o.kind==='grove'){
    const {canopy}=await source(root,'illincocha/wood');
    const mesh=add(canopy(e.key==='quishuar'?'quishuar':'gynoxys',o.seed,o.level>=2),e.name);
    structure=isolateAxes(mesh,allocated);
  }else if(o.kind==='shallows'){
    const {waterSprig}=await source(root,'illincocha/shallows');
    const mesh=add(waterSprig(e.key,o.seed,o.level<2,o.level>=3),e.name);
    markers.push(...attached(mesh.geometry.userData.organs??{},mesh));
  }
  return {object,markers,light,structure,info,yaw,dispose(){for(const g of allocated)g.dispose();}};
}

async function fieldPlant(e,o,root){
  let light;
  if(!o.before&&['nectar','thicket'].includes(o.kind)){
    const {shrubWeather}=await source(root,'avifauna/shrub-lens');
    light=cloud=>shrubWeather(cloud?.74:0);
  }
  if(o.kind==='thicket'){
    const {createThicket}=await source(root,'avifauna/thickets');
    const elevation={'viburnum-triphyllum':3300,'miconia-salicifolia':3600,'hesperomeles-obtusifolia':3800}[e.key];
    const {mesh:object,perch}=createThicket(o.seed,{elevation},o.level-1);
    if(object.userData.plantId!==e.key)throw Error('Wrong thicket for '+e.key);
    return {object,light,markers:attached({...object.geometry.userData.organs,Perch:[perch]},object)};
  }
  if(o.kind==='nectar'){
    const {createNectarPlant}=await source(root,'avifauna/nectar');
    const site=({'ribes-lehmannii':{elevation:3800,scrub:true},'brachyotum-bells':{elevation:3850},
      'oreocallis-racemes':{elevation:3230,forest:true}})[e.key]??{elevation:3230,bill:.03};
    for(let tries=0;tries<48;tries++){
      const seed=o.seed+tries;
      const {mesh,flowers,axes,perch}=createNectarPlant(seed,site,o.level-1);
      if(mesh.userData.plantId===e.key){
        const markers=attached({Flower:flowers,Perch:[perch]},mesh);
        for(const [i,d] of (axes??[]).entries())markers[i].axis=d.clone().transformDirection(mesh.matrixWorld);
        return {object:mesh,light,markers,info:tries?'Chosen habitat seed '+seed:''};
      }
    }
    throw Error('No matching flowering shrub');
  }
  if(o.kind==='grass'){
    const {createGrassBlades,focusGrass}=await source(root,'vegetation/blades');
    const form=['tussock','fringe','meadow','rush','fern'][o.variant];
    const {geometry,material:wind}=createGrassBlades({value:0,gain:{value:1}},{value:new T.Vector4()},form,undefined,undefined,undefined,true);
    wind.dispose();
    focusGrass?.(geometry,geometry,o.level===3?12:1);
    geometry.computeVertexNormals();
    const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    return {object:new T.Mesh(geometry,material),info:'Geometry and pigment · still air',dispose(){geometry.dispose();material.dispose();}};
  }
  const {loadPlantGeometry}=await source(root,'plant-geometry');
  const f=e.baked[o.variant],spike=o.kind==='spike';
  const path=spike?root+'js/close-up/puya-'+[2611,7319][o.variant]+'.glb':
    f.file||f.variant?root+'data/flora/'+(f.file??e.key+'.glb'):(o.before?'/before':'')+'/examples/plants/'+e.key+'/model.glb';
  const study=!o.before&&o.level===3?await source(root,'optical-plants'):null;
  const pub=study&&await source(root,'optical-puya');
  const optical=spike?pub?.floweringSpike([2611,7319][o.variant]):study?.inspectionURL(e.key,f?.variant);
  const inspected=optical?await reviewedBytes(bakeFor(e.id,o),o.preview):null;
  const geometry=optical?await study.loadInspection(optical,inspected.bytes):await loadPlantGeometry(path);
  if(!optical)geometry.computeVertexNormals();
  const wetness={value:0};
  const material=optical?study.specimenSurface(!!geometry.attributes.lamina,wetness):new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,roughness:1});
  if(geometry.attributes.puyaSurface)pub.puyaFleece(material);
  const bark=optical&&e.key==='polylepis-3d'?await resources(root):null;
  if(bark)study.opticalBark(material,bark.tree.barkMaps);
  const markers=[];
  if(spike)for(const site of (await json(path.replace('.glb','.json'))).flowers)markers.push({...aim('Flower',v(...site.mouth)),axis:v(...site.outward).normalize()});
  const object=new T.Mesh(geometry,material);
  const spans=geometry.userData.studySpans;
  const findDetail=camera=>frameTissue(object,camera);
  const targetName=spans?.length?'Visible flower or fruit':'Visible surface';
  return {object,asset:inspected?.asset,markers,findDetail,targetName,light:cloud=>{if(bark)bark.strength.value=cloud?.09:.94;wetness.value=cloud?.74:0;},info:spike?(optical?'Estrellascocha · inspection':'Estrellascocha · compact'):optical?'Inspection · same stem positions':'Baked plant',
    dispose(){geometry.dispose();material.dispose();}};
}

async function birdModel(e,o,root){
  const {id}=e;
  const [B,C]=await Promise.all([source(root,'birds'),id==='condor'?source(root,'characters'):null]);
  const yaw=e.bird?.barkReach?1.32:1.88;
  if(C){
    const condor=C.createCondor();
    return {object:condor.group,yaw,rig:avianRig(condor.group,null,condor),animate(t,m,dt){condor.update(dt,t,{phase:m==='Glide'?'glide':'perched',reducedMotion:!dt});}};
  }
  if(id==='andean-guan'){
    const {createGuan}=await source(root,'montane/guan');
    const guan=createGuan('close');
    return {object:guan.group,yaw,rig:avianRig(guan.group),animate(t,m){guan.pose(t,m==='Flight'?{tuck:1,spread:1,flap:Math.sin(t*9)*.54}:{});}};
  }
  let jay;
  if(id==='turquoise-jay')jay=(await source(root,'montane/jay')).createJay('close');
  const bird=jay?.bird??B.createBird(id,o.variant,undefined,o.seed);
  bird.portrait?.(true);
  const sp=bird.profile;
  const pose=B.neutralPose();
  let support,clinging,light;
  if(sp.barkReach){
    const [{createBough},asset,climber]=await Promise.all([
      source(flight,'avifauna/bough'),resources(flight),
      source(root,root===flight?'avifauna/climbing':'avifauna/forest')]);
    const {mesh,perch}=createBough(o.seed,{length:sp.length,barkReach:sp.barkReach,barkMaps:asset.tree.barkMaps});
    support=mesh;
    mesh.position.copy(perch).negate();
    light=cloud=>{asset.strength.value=cloud?.09:.94;};
    // Replay the same trunk and body clock on both sides. The old
    // controller could hammer, but never stepped up the snag.
    clinging=(t,m)=>{
      if(!climber.barkSearch)return climber.barkPose(t,m!=='Cling');
      const rise=m==='Climb';
      const p=climber.barkSearch(sp,t%3.28,m!=='Cling',false,rise&&t<3.28);
      if(rise&&t>=3.28)p.hitch=climber.barkSearch(sp,2).hitch;
      return p;
    };
  }
  function animate(t,m){
    const flight=['Flight','Hover','Probe'].includes(m);
    if(jay){
      for(const name of ['Left wing','Right wing'])bird.group.getObjectByName(name).visible=flight;
      bird.group.getObjectByName('Folded wings').visible=!flight;
      if(!flight){jay.scan(t);return;}
    }
    const beat=t*(sp.blurWings?51:sp.swimmer?18:12);
    Object.assign(pose,B.neutralPose());
    if(support){
      support.visible=m==='Cling'||m==='Climb'||m==='Probe bark';
      pose.release=pose.hitch=pose.blink=0;
      if(support.visible){
        bird.apply(Object.assign(pose,clinging(t,m)));
        return;
      }
    }
    pose.bodyPitch=sp.stance??.18;
    pose.headYaw=.19*Math.sin(t*1.6);
    pose.perch=(sp.brain==='percher'||sp.blurWings)&&!flight?1:0;
    if(flight)Object.assign(pose,{fold:0,wingPhase:beat,flapAmp:.62,bodyPitch:.12,legTuck:1,tailSpread:.42});
    else if(sp.swimmer)pose.hideLegs=1;
    if(m==='Hover'||m==='Probe')Object.assign(pose,{hover:1,bodyPitch:.85,legTuck:.7,headPitch:m==='Probe'?.9275:0});
    if(m==='Fold wings'){
      const fold=.5+.5*Math.cos(2*t);
      Object.assign(pose,{fold,bodyPitch:.14+.2*fold,wingPhase:beat,flapAmp:.6*(1-fold),legTuck:Math.max(0,1-fold*1.9),perch:fold>.79?1:0});
    }
    if(m==='Step')Object.assign(pose,{legSwing:.55,legPhase:t*8,bodyLift:Math.abs(Math.sin(t*8))*sp.length*.025,perch:0});
    if(m==='Preen')Object.assign(pose,{headYaw:1.86+.12*Math.sin(t*6),headPitch:-.42,crouch:.19});
    if(m==='Dive')Object.assign(pose,{bodyPitch:-.93,headPitch:-.51,hideLegs:1});
    bird.apply(pose);
  }
  const extent=t=>['Flight','Hover','Probe','Fold wings'].includes(t)
    ?[.26,.57,.81].map(f=>f*Math.PI*2/(sp.blurWings?51:sp.swimmer?18:12)):support?[.1,.333,.96,1.246,1.58,2.38]:null;
  return {object:bird.group,yaw,extent,support,light,rig:avianRig(bird.group,sp),animate,info:support?'Woodpecker · study snag':sp.swimmer?'Waterbird':sp.blurWings?'Hummingbird':null};
}

async function animal(e,o,root){
  if(o.kind==='skimmer'){
    const [{makeSkimmer},{perch}]=await Promise.all([source(root,'close-up/field'),import(root+'js/close-up/flight.mjs')]);
    const a=makeSkimmer();
    // Keep the live hinge timing and claw pivot. Pin the thorax in
    // flight so that the inspector can follow a single wing stroke.
    const object=a.group;
    return {object,elevation:.71,yaw:.26,
      animate(t,m){
        const flying=Number(m==='Flying');
        a.pose({t,elapsed:t,conceal:0,dragon:{...perch,flying,pitch:flying?.02:-.12,facing:1}},
          {midges:0},null);
        object.position.setScalar(0);
      },
      dispose(){
        for(const part of [a.root,object])part.traverse(p=>{
          p.geometry?.dispose();
          for(const material of [].concat(p.material??[]))material.dispose();
        });
      }};
  }
  if(o.kind==='butterfly'){
    const {makeButterflies}=await source(root,'butterflies');
    const b=makeButterflies(1)[0];
    return {object:b.group,elevation:1.06,animate(t,m){
      const phase=t*16,stroke=Math.sin(phase);
      const feeding=Number(m==='Feeding');
      const cup=Math.max(0,stroke)**4;
      const dip=feeding*.41*(.5+.5*Math.sin(7*t+.84*Math.sin(4.2*t)))**3;
      if(m==='Flight')b.fold(.42+.9*stroke+.076*cup,o.variant,true,0,1,0,-Math.cos(phase),0,cup);
      else b.fold(.28,o.variant,true,feeding,0,0,0,dip);
    }};
  }
  if(o.kind==='valley'){
    const {makeValleyAnimal}=await source(root,'llaviucu/fauna-models');
    const a=makeValleyAnimal(e.id,o.seed);
    const tilt={priscula:.96,'zurucucho-frog':.36,'red-bumblebee':.40,'tailless-bat':.62};
    const rig=valleyRig(a);
    return {object:a.group,rig,yaw:.32,elevation:tilt[e.id]??.04,
      animate(t,m){
        const running=m==='Retreating',walking=m==='Walking';
        const phase=(running?15.1:walking?7.21:0)*t+.41;
        if(!rig){a.animate(t,m,phase);return;}
        a.animate(t,m,phase,undefined,undefined,rig.drive);
      },dispose:()=>a.dispose()};
  }
  const base=new URL(root+'data/fauna/',location.href).href;
  const [{createVisual},book]=await Promise.all([source(root,'fauna/visuals'),json(base+'models.json')]);
  const rec=book[e.id],config=rec.providers[rec.default];
  const member=e.id==='deer'?{sex:o.variant===1?'male':'female',age:o.variant===2?'juvenile':'adult',seed:o.seed}:undefined;
  const a=createVisual(config,{base,position:{x:0,y:0,z:0},heading:0,seed:o.seed,member,
    meshQuality:member||e.id==='rabbit'?'medium':'low',quality:'low',ground:()=>0,water:()=>null});
  await a.ready;
  a.setTransform?.(0,0,0,0);
  a.setQuality(o.level===3?'crowd':'low',o.level===3?350000:0);
  const frame=new T.Group();frame.add(a.object);
  const goal=v(),eyes=a.animal?.render?.eyeRig?.override;
  let last,ticks=0;
  function step(m,index){
    if(last!==m){
      if(last==='Walk'||last==='Run')a.steer?.({});
      a.stopAction?.();
      const act=({Graze:'graze',Rest:'rest',Alert:'alert',Sniff:'sniff',Dig:'manipulate'})[m];
      if(act)a.act(act,{target:goal.copy(a.position??a.object.position).add(v(0,0,-.45)),loop:act==='graze'});
      last=m;
    }
    if(m==='Walk'||m==='Run'){
      if(a.steer&&a.position){
        goal.copy(a.position);goal.z-=8;
        const pace=({bear:.83,rabbit:.54,deer:1,horse:1.24})[e.id]??.8;
        a.steer({target:goal,speed:pace*(m==='Run'?3.68:1)});
      }
      a.setGait?.(.68);
    }else a.setGait?.(0);
    // The library normally samples blinks and saccades with Math.random.
    // Use its cinematic controls to keep both plates in the same instant.
    if(eyes){
      const t=(index+28)/60,phase=t+.18*(o.seed%17);
      eyes.blink=Math.max(0,1-Math.abs(phase%4.43-1.7)/.093);
      eyes.gaze=[.054*Math.tanh(Math.sin(phase*1.18)*9),.032*Math.sin(t*.81)];
    }
    a.update(1/60);
  }
  for(let i=-28;i<0;i++)step('Idle',i);
  const rig=animalRig(a);
  // Reproduce the same intermediate poses even when a GPU misses frames.
  // A backward seek or new action builds a fresh provider in the caller.
  return {object:frame,rig,yaw:1.85,info:rec.default,incremental:true,
    animate(t,m){
      let target=Math.round(t*60);
      if(last!==m&&ticks)ticks=0;
      while(ticks<target)step(m,++ticks);
      if(a.position)frame.position.set(-a.position.x,0,-a.position.z);
    },
    dispose:()=>a.dispose()};
}

async function illustration(e,o,root){
  if(o.kind==='lake'){
    const [{lakeLife},{drawLife}]=await Promise.all([source(root,'llaviucu/lake-transect'),source(root,'llaviucu/lake-life')]);
    const get=t=>lakeLife(t).find(p=>p.id===e.id);
    const p=get(0);
    return {size:[p.w*1.28,p.h*1.44],info:'Water study · '+Math.max(p.w,p.h)+' mm',draw:(ctx,t)=>drawLife(ctx,get(t),t,true)};
  }
  if(o.kind==='amphipod'){
    const {drawAmphipod}=await source(root,'illincocha/amphipod');
    return {size:[16,10],draw:(ctx,t,m)=>drawAmphipod(ctx,t,m==='Swimming'?1:0)};
  }
  if(o.kind==='fish'){
    const {drawFish}=await source(root,'fishing/fish');
    return {size:[630,310],draw:(ctx,t)=>drawFish(ctx,'brown',0,0,500,t*5)};
  }
  const {dragonfly}=await import(root+'js/close-up/plate.mjs');
  return {size:[208,156],draw:(ctx,t,m)=>dragonfly(ctx,{x:40,y:25,flying:m==='Flying',pitch:0,facing:1},t)};
}

export async function build(e,settings,before=false){
  const o={...settings,before},root=rootFor(before),start=performance.now();
  let m;
  if(['stand','paper','flower','grove','shallows'].includes(o.kind))m=await forest(e,o,root);
  else if(['bake','spike','thicket','nectar','grass'].includes(o.kind))m=await fieldPlant(e,o,root);
  else if(o.kind==='bird')m=await birdModel(e,o,root);
  else if(['valley','original','butterfly','skimmer'].includes(o.kind))m=await animal(e,o,root);
  else m=await illustration(e,o,root);
  m.animate?.(o.time,o.motion,0);
  m.ms=performance.now()-start;
  return m;
}

