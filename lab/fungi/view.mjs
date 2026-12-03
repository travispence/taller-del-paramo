import * as T from '../../vendor/three/three.module.js';
import {specimenHost, fitColony, centreHost} from './hosts.mjs';
import {generateFungi, PRESETS} from './model.mjs';
import {encodeFungiGLB, fungiGeometry} from './export.mjs';

const $=id=>document.getElementById(id);
const fields=['preset','support','seed','count','scale','lod'];
const query=new URLSearchParams(location.search);
for(const [value,p] of Object.entries(PRESETS)) $('preset').add(new Option(p.name,value));
let model, body, context, renderer, camera, scene;
let aim=new T.Vector3(), radius=.4, yaw=.48, pitch=.47, distance=1;
try {
  renderer=new T.WebGLRenderer({canvas:$('stage'),antialias:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setClearColor('#141b16');
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(36,1,.001,100);
  scene.add(new T.HemisphereLight('#fff2d7','#657a70',1.65));
  const key=new T.DirectionalLight('#fff2da',2.15);
  key.position.set(-2,3,4);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-.75,right:.75,top:.75,bottom:-.75,near:3,far:8});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias=.0006;
  scene.add(key);
  const fill=new T.DirectionalLight('#b6c8d3',.65);
  fill.position.set(3,0,-1);scene.add(fill);
} catch {
  renderer=null;
  $('stage-error').hidden=false;
}
function frame(){
  if(!renderer)return;
  const c=$('stage'),w=c.clientWidth,h=c.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  const d=radius*distance*(w/h<1?1/(w/h):1);
  camera.position.set(d*Math.cos(pitch)*Math.sin(yaw),d*Math.sin(pitch),d*Math.cos(pitch)*Math.cos(yaw)).add(aim);
  camera.lookAt(aim);renderer.render(scene,camera);
}
function floorPatch(span){
  const geometry=new T.PlaneGeometry(span*1.44,span*1.38,40,37);
  geometry.rotateX(-Math.PI/2);
  const p=geometry.attributes.position, colors=new Float32Array(p.count*3);
  const dark=new T.Color('#241f17'), moss=new T.Color('#516339'), c=new T.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)/span,z=p.getZ(i)/span;
    const grain=Math.sin(x*32+z*47)*Math.sin(z*41-x*9);
    c.copy(dark).lerp(moss,.44+grain*.30).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  return new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
}
function drop(mesh){
  if(!mesh)return;
  scene.remove(mesh);
  mesh.geometry.dispose();
  mesh.material.map?.dispose();
  mesh.material.dispose();
}
function regenerate(){
  model=generateFungi(Object.fromEntries(fields.map(k=>[k,$(k).value])));
  $('stats').textContent=`${(model.indices.length/3).toLocaleString()} triangles`;
  $('mount-hint').hidden=model.recipe.support==='floor' || !$('context').checked;
  const photo=PRESETS[model.recipe.preset].photo;
  $('field-photo').hidden=!photo;
  if(photo) {
    const photoPath = './references/' + model.recipe.preset + '.webp';
    $('field-image').src = photoPath;
    $('field-image').alt=photo.title;$('field-location').textContent=photo.place;
    $('field-record').href = photoPath;
  }
  $('notes').textContent=PRESETS[model.recipe.preset].note;
  $('status').textContent='Exports the fungi only, in metres, with the recipe embedded.';
  if(renderer){
    drop(body);
    const fieldPhoto=Boolean(PRESETS[model.recipe.preset].photo);
    if(context?.userData.support !== model.recipe.support || model.recipe.support === 'floor' || model.recipe.support === 'log'){
      drop(context);
      context=model.recipe.support==='floor' && !fieldPhoto ? null : specimenHost(model.recipe.support,model.recipe.seed,model.recipe.preset,model.roots);
    }
    const geometry=fungiGeometry(context ? fitColony(model,context) : model);
    body=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.86,wireframe:$('wire').checked}));
    body.castShadow=true;body.receiveShadow=true;
    scene.add(body);
    const size=geometry.boundingBox.getSize(new T.Vector3());
    geometry.boundingBox.getCenter(aim);
    const span=Math.max(size.x,size.y,size.z,.04);
    radius=span*2.25;
    context ??= floorPatch(span);context.receiveShadow=true;context.userData.support=model.recipe.support;context.visible=$('context').checked;scene.add(context);
    frame();
  }
}
const selectDefaults=()=>{
  const p=PRESETS[$('preset').value];$('support').value=p.support;$('count').value=p.count;
};
if(Object.hasOwn(PRESETS,query.get('preset')))$('preset').value=query.get('preset');
selectDefaults();
const studyPitch=()=>({'brown-ground':1.18,'red-litter':.66,'pale-wood':.25}[$('preset').value]??.47);
pitch=studyPitch();
for(const k of fields.slice(1))if(query.has(k))$(k).value=query.get(k);
$('preset').addEventListener('change',()=>{selectDefaults();pitch=studyPitch();regenerate();});
for(const k of fields.slice(1))$(k).addEventListener('change',regenerate);
$('variant').addEventListener('click',()=>{$('seed').value=crypto.getRandomValues(new Uint32Array(1))[0];regenerate();});
$('context').addEventListener('change',()=>{if(context){context.visible=$('context').checked;$('mount-hint').hidden=!context.visible || model.recipe.support==='floor';frame();}});
$('wire').addEventListener('change',()=>{if(body){body.material.wireframe=$('wire').checked;frame();}});
$('angle').addEventListener('click',()=>{pitch=pitch<0?.47:-.34; $('angle').textContent=pitch<0?'Top view':'Underside view';frame();});
$('reset-view').addEventListener('click',()=>{yaw=.48;pitch=studyPitch();distance=1;$('angle').textContent='Underside view';frame();});
$('export').addEventListener('click',()=>{
  const url=URL.createObjectURL(new Blob([encodeFungiGLB(model)],{type:'model/gltf-binary'}));
  const a=document.createElement('a');a.href=url;
  a.download=`fungi-${model.recipe.preset}-${model.recipe.seed}-${model.recipe.support}-${model.recipe.lod}.glb`;
  a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  $('status').textContent=`Downloaded ${a.download}`;
});
const c=$('stage'), pointers=new Map();
const separation=()=>{const [a,b]=pointers.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
let tap;
c.addEventListener('pointerdown',e=>{tap=pointers.size ? null : {id:e.pointerId,x:e.clientX,y:e.clientY};c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});});
c.addEventListener('pointermove',e=>{
  const last=pointers.get(e.pointerId);if(!last)return;
  if(tap && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>4) tap=null;
  const before=separation();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(before>0){const now=separation();if(now>0)distance=Math.max(.46,Math.min(4,distance*before/now));}
  else{yaw-=(e.clientX-last.x)*.009;pitch=Math.max(-1.32,Math.min(1.32,pitch+(e.clientY-last.y)*.009));}
  frame();
});
c.addEventListener('pointerup',e=>{
  if(tap?.id!==e.pointerId || !context?.visible || model.recipe.support==='floor')return;
  const rect=c.getBoundingClientRect(), picker=new T.Raycaster();
  picker.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera);
  const hit=picker.intersectObject(context)[0];
  if(!hit || (model.recipe.support==='rock' && hit.face.normal.y<.45))return;
  centreHost(context,model.recipe.support,hit,picker.ray.direction);
  regenerate();
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,e=>pointers.delete(e.pointerId));
c.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(.46,Math.min(4,distance*Math.exp(e.deltaY*.001)));frame();},{passive:false});
new ResizeObserver(frame).observe(c);
regenerate();
