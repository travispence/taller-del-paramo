import * as T from '../../vendor/three/three.module.js';
import {mineralGrain} from '../rock-surface/mineral-grain.mjs';
import {generateFungi} from '../fungi/model.mjs';
import {fungiGeometry} from '../fungi/export.mjs';
import {arrange,seatRock,specimen,random} from './placement.mjs';
import {paintHost,pocketRoots,cushionSites,fruitingColony,crustFinish} from './growth.mjs';
import {makeTerrain,terrainHeight,makeGrowthMeshes} from './terrain.mjs';

const el=id=>document.getElementById(id);
const seed=4477, canvas=el('stage'), choices=document.querySelectorAll('[name=view]');
const view=()=>document.querySelector('[name=view]:checked').value;
const fieldNotes={
  meadow:['erratic','A tall fractured block and two low stones in open grass.','Llaviucu meadow · field photograph'],
  bed:['streambed','Coarse blocks and smaller stones along a narrow, partly vegetated channel.','Stony channel · field photograph'],
};
// Pixel windows in the two supplied photographs. The full link always opens
// the uncropped frame so the observer can judge scale and surrounding terrain.
const photoDetails={
  meadow:{width:900,face:[680,201,194,126,'Pale projections alternate with darker windows of stone.'],
    pocket:[560,237,212,138,'Small olive and yellow-green patches step along ledges beside dark clefts.']},
  bed:{width:506,face:[277,613,181,120,'Pale upper faces stand above the shallow channel.'],
    pocket:[203,415,199,132,'Dark margins below the block meet green cover and caught stems.']},
};
function showReference(site,scale) {
  const [name,alt,caption]=fieldNotes[site], detail=photoDetails[site][scale];
  const link=el('full'), image=el('reference');
  link.classList.toggle('detail-crop',Boolean(detail));
  if (detail) {
    const [x,y,w,h,observation]=detail;
    link.style.aspectRatio=w+'/'+h;
    image.style.width=100*photoDetails[site].width/w+'%';
    image.style.left=-100*x/w+'%';image.style.top=-100*y/h+'%';
    image.alt=observation;el('caption').textContent=caption+'. '+observation;
  } else {
    link.style.removeProperty('aspect-ratio');image.removeAttribute('style');
    image.alt=alt;el('caption').textContent=caption;
  }
  link.href='./'+name+'.webp';
}
function start() {
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(37,1,.012,120);
  scene.background=new T.Color('#e1e4d6');scene.fog=new T.Fog('#e1e4d6',18,46);
  scene.add(new T.HemisphereLight('#fff5d9','#636e52',1.65));
  const sun=new T.DirectionalLight('#fff2d3',2.1);
  sun.position.set(-9,15,8);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:48});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.002;sun.shadow.bias=-.00014;scene.add(sun);
  const stoneMat=crustFinish(mineralGrain(new T.MeshStandardMaterial({vertexColors:true,roughness:.96})));
  const fungiMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
  const growthMeshes=makeGrowthMeshes();
  const up=new T.Vector3(0,1,0), target=new T.Vector3();
  let yaw=0,pitch=.65,distance=18,rocks=[],land,placement=[],site='';
  function draw() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    const d=distance*Math.max(1,1.45/camera.aspect);
    camera.position.set(d*Math.sin(yaw)*Math.cos(pitch),d*Math.sin(pitch),d*Math.cos(yaw)*Math.cos(pitch)).add(target);
    camera.lookAt(target);renderer.render(scene,camera);
  }
  function frame(keepAngle=false) {
    const prior=[yaw,pitch];
    const scale=view(), rock=rocks.find(r=>r.pose.id===Number(el('host').value))||rocks[0];
    const {pose,mesh,model}=rock;
    const roots=rock.fruiting.length ? rock.fruiting : rock.roots;
    const h=model.bounds.max[1];
    const root=roots[0];
    if(scale==='patch') {
      target.set(0,.3,0);yaw=site==='bed'?.32:.15;pitch=site==='bed'?.93:.56;
      distance=site==='bed'?12.8:17;
    } else if(scale==='face' && rock.face>=0) {
      const k=rock.face*3;
      mesh.localToWorld(target.fromArray(model.positions,k));
      const normal=new T.Vector3().fromArray(model.normals,k).applyAxisAngle(up,pose.yaw);
      yaw=Math.atan2(normal.x,normal.z);pitch=Math.max(.40,Math.asin(Math.min(.93,normal.y)));
      distance=Math.min(1.32,pose.size*.87);
    } else if(scale==='lichen' && rock.lichens) {
      const site=rock.lichens.userData.inspectionSite;
      const axis=new T.Vector3(...site.normal).applyAxisAngle(up,pose.yaw);
      mesh.localToWorld(target.fromArray(site.point));target.addScaledVector(axis,site.height*.45);
      yaw=Math.atan2(axis.x,axis.z);pitch=.49;distance=.26;
    } else if(scale==='pocket' && root) {
      const face=new T.Vector3(...root.normal).applyAxisAngle(up,pose.yaw);
      target.set(0,0,0);
      for(const hit of roots) target.add(new T.Vector3(...hit.point));
      mesh.localToWorld(target.multiplyScalar(1/roots.length));
      yaw=Math.atan2(face.x,face.z);pitch=1.28;
      distance=Math.min(.90,pose.size*.85);
    } else {
      target.set(pose.x,pose.y+h*.58,pose.z);
      yaw=.35;pitch=.38;distance=pose.size*1.66;
    }
    if(keepAngle) [yaw,pitch]=prior;
    let note=scale==='patch' ? placement.length+' stones · '+(site==='meadow'?'open grass between groups':'mixed sizes along the channel') :
      'Boulder '+pose.id+' · '+pose.size.toFixed(2)+' m modeled span';
    if(scale==='face') note+=rock.face>=0 ? ' · pale crust and open mineral on this face' : ' · no exposed crust on this surface';
    if(scale==='lichen') note+=rock.lichens ? ' · branching lichen on exposed stone' : ' · no raised lichen on this host';
    if(scale==='pocket') note+=root ? ' · mossy ledge · '+rock.fruiting.length+' modeled fruiting bodies' : ' · no eligible moss pocket on this surface';
    if(scale==='patch' && el('layout').value==='scatter') note=placement.length+' stones · independent positions';
    showReference(site,scale);el('readout').textContent=note;draw();
  }
  function removeCushions(rock) {
    if(rock.fringe) {scene.remove(rock.fringe);rock.fringe.geometry.dispose();rock.fringe=null;}
    if(rock.lichens) {rock.lichens.removeFromParent();rock.lichens.dispose();rock.lichens=null;}
    if(!rock.cushions) return;
    rock.mesh.remove(rock.cushions);rock.cushions.dispose();rock.cushions=null;
  }
  function clearFungi(rock) {
    for(const body of rock.bodies) {rock.mesh.remove(body);body.geometry.dispose();}
    rock.bodies=[];
  }
  function setFungi() {
    for (const rock of rocks) {
      clearFungi(rock);const preset=el('fungus').value;
      rock.fruiting=preset==='model' ? fruitingColony(rock.model,rock.growth,rock.pose,el('treatment').value,rock.roots)
        : preset==='none' ? [] : rock.roots.map((root,i)=>({...root,
          recipe:{preset,support:'rock',seed:rock.pose.seed+i,count:1,lod:'game'}}));
      rock.fruiting.forEach(root=>{
        const body=new T.Mesh(fungiGeometry(generateFungi(root.recipe)),fungiMat);
        body.position.fromArray(root.point);body.quaternion.setFromUnitVectors(up,new T.Vector3(...root.normal));
        body.castShadow=true;rock.mesh.add(body);rock.bodies.push(body);
      });
    }
  }
  const terrain=(x,z)=>terrainHeight(site,x,z);
  function paint() {
    for (const rock of rocks) {
      const {pose,model,mesh}=rock;
      pose.y=seatRock(pose,model,terrain,Number(el('burial').value));
      mesh.position.set(pose.x,pose.y,pose.z);mesh.rotation.y=pose.yaw;mesh.updateMatrixWorld();
      const growth=paintHost(model,pose,placement,terrain,el('treatment').value);
      const existing=mesh.geometry.getAttribute('color');
      if(existing) {existing.array.set(growth.color);existing.needsUpdate=true;}
      else mesh.geometry.setAttribute('color',new T.BufferAttribute(growth.color,3));
      const cover=mesh.geometry.getAttribute('lichenCover');
      if(cover) {cover.array.set(growth.lichenMask);cover.needsUpdate=true;}
      else mesh.geometry.setAttribute('lichenCover',new T.BufferAttribute(growth.lichenMask,1));
      rock.growth=growth;rock.face=-1;
      let best=-Infinity;
      for(let v=0;v<growth.above.length;v++) {
        if(growth.lichenMask[v]<.40 || growth.above[v]<pose.size*.10 || model.normals[v*3+1]<.30) continue;
        const score=growth.lichenMask[v]-.4*growth.damp[v]+.40*model.positions[v*3+1]/pose.size;
        if(score>best) {best=score;rock.face=v;}
      }
      rock.roots=pose.size>.65?pocketRoots(model,growth):[];
      removeCushions(rock);
      if(pose.size>.42) {
        rock.fringe=growthMeshes.grass(model,pose,growth,terrain);
        scene.add(rock.fringe);
      }
      if(pose.id<=3) {
        rock.lichens=growthMeshes.lichens(model,growth,pose.seed);
        if(rock.lichens) mesh.add(rock.lichens);
        const sites=cushionSites(model,growth,random(pose.seed));
        if(!sites.length) continue;
        const moss=growthMeshes.cushions(sites);
        mesh.add(moss);rock.cushions=moss;
      }
    }
    setFungi();
  }
  function build() {
    const requested=el('site').value,previousHost=el('host').value;
    if(site!==requested) {
      if(land) {scene.remove(land);land.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});}
      site=requested;land=makeTerrain(site,()=>{if(land)draw();});scene.add(land);
    }
    for(const rock of rocks) {clearFungi(rock);removeCushions(rock);scene.remove(rock.mesh);rock.mesh.geometry.dispose();}
    placement=arrange(site,seed,el('layout').value);
    rocks=placement.map(pose=>{
      const model=specimen(pose), geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(model.positions,3));
      geometry.setAttribute('normal',new T.BufferAttribute(model.normals,3));
      geometry.setIndex(new T.BufferAttribute(model.indices,1));
      const mesh=new T.Mesh(geometry,stoneMat);
      mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return {model,mesh,pose,bodies:[],roots:[]};
    });
    el('host').replaceChildren(...placement.slice(0,3).map(p=>new Option('Boulder '+p.id+' · '+p.size.toFixed(2)+' m',p.id)));
    el('host').value=previousHost||'1';
    el('reference').src='./'+fieldNotes[site][0]+'.webp';
    paint();frame();el('loading').hidden=true;
  }
  for(const id of ['site','layout']) el(id).addEventListener('change',build);
  for(const id of ['burial','treatment']) el(id).addEventListener('change',()=>{paint();frame(true);});
  el('fungus').addEventListener('change',()=>{setFungi();frame(true);});
  el('host').addEventListener('change',()=>{if(view()==='patch') choices[1].checked=true;frame();});
  choices.forEach(input=>input.addEventListener('change',()=>frame()));
  for(const [id,delta] of [['left',-.35],['right',.35]]) el(id).onclick=()=>{yaw+=delta;draw();};
  let drag=null;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw-=(e.clientX-drag[0])*.012;
    pitch=Math.max(.14,Math.min(1.5,pitch+(e.clientY-drag[1])*.009));
    drag=[e.clientX,e.clientY];draw();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  el('export').onclick=()=>{
    const recipe={schema:'taller.llaviucu-boulders.v2',units:'metres',axes:'Y up; yaw in radians',site,seed,
      layout:el('layout').value,burialScale:Number(el('burial').value),treatment:el('treatment').value,
      surfaceRecipe:'llaviucu-microhabitats-v2',fungusMode:el('fungus').value,
      placement:rocks.map(({pose,model,fruiting})=>({...pose,geometry:model.params,
        fungi:fruiting.map(({point,normal,triangle,recipe})=>({point,normal,triangle,recipe}))}))};
    const url=URL.createObjectURL(new Blob([JSON.stringify(recipe,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='llaviucu-'+site+'-'+seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
  };
  const query=new URLSearchParams(location.search);
  for(const id of ['site','layout','burial','treatment','fungus']) {
    const control=el(id), value=query.get(id);
    if(Array.from(control.options).some(option=>option.value===value)) control.value=value;
  }
  for(const choice of choices) if(choice.value===query.get('view')) choice.checked=true;
  build();new ResizeObserver(draw).observe(canvas);
}

try {start();} catch(error) {
  el('loading').textContent='The 3D study could not start. The field photographs and study notes are available below.';
  document.querySelectorAll('select,button,input').forEach(input=>input.disabled=true);
  console.error(error);
}
