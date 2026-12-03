import {channel,photos,reaches} from './reach.mjs';
import {streamScene} from './scene.mjs';
const byId=id=>document.getElementById(id==='steps'?'ledge':id);
const settings=['bank','fall','steps'];
const embedded=JSON.parse(byId('packed-photos')?.textContent??'{}');
const photoURL=id=>embedded[id]??('photos/'+id+'.webp');
let scene,request,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const initial=location.hash.slice(1);
if(Object.hasOwn(reaches,initial))byId('reach').value=initial;
function selected(){return reaches[byId('reach').value];}
function adjust(){
  const p={...selected(),bankRocks:byId('bankRocks').checked};
  for(const id of settings){
    p[id]=Number(byId(id).value);
    const text=id==='steps'?p[id]+'%':p[id].toFixed(1)+' m';
    byId(id+'Out').value=text;
    byId(id).setAttribute('aria-valuetext',text);
  }
  const f=channel(p);
  const points=Array.from({length:145},(_,i)=>[2+316*i/144,63-4.8*f.level(-16+32*i/144)]);
  const path='M'+points.map(x=>x.join(' ')).join(' L');
  byId('line').setAttribute('d',path);byId('fill').setAttribute('d',path+' L318 66 L2 66 Z');
  cancelAnimationFrame(request);
  request=requestAnimationFrame(()=>{if(scene)scene.rebuild(p);});
}
function load(){
  const p=selected();
  byId('note').textContent=p.note;
  for(const id of settings)byId(id).value=p[id];
  byId('photos').replaceChildren(...p.photos.map(id=>{
    const b=document.createElement('button'),img=document.createElement('img'),caption=document.createElement('span');
    img.src=photoURL(id);img.alt='';caption.textContent=photos[id];
    b.append(img,caption);b.setAttribute('aria-label','Enlarge photo. '+photos[id]);
    b.onclick=()=>{byId('large').src=img.src;byId('large').alt=photos[id];byId('caption').textContent=photos[id];byId('lightbox').showModal();};
    return b;
  }));
  adjust();
}
function motion(){
  byId('motion').textContent=playing?'Pause water':'Play water';
  scene?.animate(playing&&!document.hidden);
}
for(const id of settings)byId(id).oninput=adjust;
byId('reach').onchange=()=>{location.hash=byId('reach').value;load();};
window.addEventListener('hashchange',()=>{
  const id=location.hash.slice(1);if(Object.hasOwn(reaches,id)&&byId('reach').value!==id){byId('reach').value=id;load();}
});
byId('bankRocks').onchange=adjust;
byId('reset').onclick=()=>{byId('bankRocks').checked=true;load();};byId('motion').onclick=()=>{playing=!playing;motion();};
byId('bankView').onclick=()=>scene.cameraView('bank');byId('above').onclick=()=>scene.cameraView('above');
byId('closer').onclick=()=>scene.zoom(.82);byId('farther').onclick=()=>scene.zoom(1.22);
document.addEventListener('visibilitychange',motion);
load();
try{
  scene=streamScene(byId('scene'),['turfTile','stoneTile'].map(photoURL));
  // Render the initial reach before removing the loading message.
  cancelAnimationFrame(request);scene.rebuild(selected());byId('status').hidden=true;motion();
}catch(error){
  console.error(error);
  byId('status').textContent='The 3D scene needs WebGL 2. The channel profile and field photographs are available below.';
  document.querySelectorAll('.tools button').forEach(b=>b.disabled=true);
}
