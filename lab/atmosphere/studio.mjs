import {comparison} from './observation.mjs';
import {scenes,loadSequence,positionAt,localTime,DURATION} from '../terrain/cajas/experiments/flight/js/satellite-weather.js';

const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search);
const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const number=(key,a,b,d)=>q.has(key)&&Number.isFinite(+q.get(key))?limit(+q.get(key),a,b):d;
const canvas=$('land'),place=$('place'),notice=$('notice');
const state={
  view:['shore','ridge','clouds'].includes(q.get('view'))?q.get('view'):'shore',
  seconds:number('t',0,DURATION,30),reference:q.get('sky')==='original',
  yaw:number('yaw',-Math.PI,Math.PI,0),tilt:number('tilt',-1.55,1.55,0),zoom:number('zoom',1,4,1),
  sequence:null,
};
const notes={
  morning:'The basin is mostly clear. Look east from the summit for scattered cloud beyond the lake.',
  inversion:'Low cloud tops appear around the basin. The fog below the peaks illustrates a possible inversion. The scan cannot confirm it.',
  ridge:'A low deck covers most of the study area. The shader models how its underside might brush the western ridges.',
  storm:'High, cold cloud covers the basin. The dark base and rain are simulated. GOES imagery alone does not confirm a thunderstorm at the lake.',
  sunset:'Watch the light change over the western ridge. At this low sun angle, infrared guides the cloud shading.',
  recent:'Saved locally from NOAA. The date above is the scan time. This snapshot does not update while you watch.',
};
const tabs={morning:'Morning',inversion:'Inversion',ridge:'Ridge cloud',storm:'Storm',sunset:'Sunset',recent:'Local scan'};
const views={shore:'Toreadora shore',ridge:'Summit',clouds:'Condor flight'};
const defaultScene=Object.hasOwn(scenes,q.get('scene'))?q.get('scene'):'sunset';
let viewer,pending,playing=false,last=0,request=0,reading,drawQueued=false,automatic,failed=false;
let frames=0,elapsed=0,info='';
const preview=$('preview');
function showPreview(name){
  if(viewer && !failed)return;
  preview.hidden=name==='recent';
  if(!preview.hidden)preview.src='views/'+name+'-'+state.view+'.webp';
  set(place,views[state.view]+(name==='recent'?'':' · Midpoint preview'));
}
function fallback(error){
  failed=true;
  state.reference=false;
  state.seconds=30;
  setPlaying(false);
  reading=null;
  $('compare').setAttribute('aria-pressed','false');
  set($('elevation'),'');
  $('play').disabled=$('seek').disabled=$('compare').disabled=true;
  canvas.hidden=true;
  showPreview(state.sequence?.name??defaultScene);
  message(info=error.message);
  queue();
}

function set(el,s){if(el.textContent!==s)el.textContent=s;}
function message(s){notice.hidden=!s;set(notice,s);}
function temporary(text){
  message(text);
  notice.dataset.hold=text;
  setTimeout(()=>{
    if(notice.dataset.hold!==text)return;
    delete notice.dataset.hold;
    if(notice.textContent===text)message(info);
  },3500);
}
function options(id,selected){
  for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.value===selected));
}
function sync(){
  const params=new URLSearchParams({scene:state.sequence.name,view:state.view,t:state.seconds.toFixed(1)});
  if(state.reference)params.set('sky','original');
  for(const key of ['yaw','tilt','zoom'])if(state[key]!== (key==='zoom'?1:0))params.set(key,state[key].toFixed(3));
  if($('band').value!=='visible')params.set('band',$('band').value);
  history.replaceState(null,'','?'+params);
}
function setPlaying(value){
  const changed=playing!==value;
  playing=value;last=0;elapsed=frames=0;
  $('play').querySelector('span').textContent=value?'Pause':state.seconds>=DURATION?'Replay':'Play';
  $('play').querySelector('path').setAttribute('d',value?'M5 4h3v12H5zm7 0h3v12h-3z':'M5 4v12l10-6z');
  if(!value && state.sequence)sync();
  if(changed)queue();
}
function queue(){
  if(drawQueued)return;
  drawQueued=true;requestAnimationFrame(render);
}
const compare=comparison(()=>{if(state.sequence){updateMap();sync()}});
function updateMap(){
  compare(state.sequence,Math.round(state.seconds*2/DURATION),reading);
}
function render(now){
  drawQueued=false;
  if(!state.sequence)return;
  if(playing&&last){
    const delta=Math.min(.25,(now-last)/1000);
    state.seconds=Math.min(DURATION,state.seconds+delta);
    if(state.seconds>=DURATION)setPlaying(false);
    elapsed+=delta;frames++;
    if(!state.quality && elapsed>=2.5){
      if(frames/elapsed<22)automatic=reading?.quality==='high'?'medium':'low';
      elapsed=frames=0;
    }
  }
  last=now;
  const {sequence,seconds,view,reference}=state;
  const {instant}=positionAt(sequence,seconds);
  const clock=localTime(instant);
  $('seek').value=seconds;
  $('seek').setAttribute('aria-valuetext',clock+' Ecuador');
  $('clock').value=clock;
  if(viewer&&!failed){
    try{
      const quality=state.quality??(playing?(automatic??'medium'):undefined);
      reading=viewer.draw({...state,quality});
      if(reading){
        set(place,views[view]+' · '+(reference?'Original sky':'Simulation'));
        set($('elevation'),reading.altitude.toLocaleString('en-US')+' m · '+reading.heading+'°');
        preview.hidden=true;
        $('play').disabled=$('seek').disabled=$('compare').disabled=false;
        canvas.dataset.frame=sequence.name+'-'+view;
        if(!pending && !notice.hasAttribute('data-hold'))message('');
      }
    }catch(error){fallback(error);}
  }
  updateMap();
  if(playing)queue();
}
function reset(){Object.assign(state,{yaw:0,tilt:0,zoom:1});move(0,0)}
function move(dx,dy,factor=1){
  state.yaw=Math.atan2(Math.sin(state.yaw+dx),Math.cos(state.yaw+dx));
  state.tilt=limit(state.tilt+dy,-1.55,1.55);
  state.zoom=limit(state.zoom*factor,1,4);
  $('reset').textContent=Number(state.zoom.toFixed(1))+'×';
  queue();
}
let drag;
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag=[e.clientX,e.clientY];
};
canvas.onpointermove=e=>{
  if(!drag || !canvas.hasPointerCapture(e.pointerId))return;
  const k=.0026/state.zoom;
  move((drag[0]-e.clientX)*k,(e.clientY-drag[1])*k);
  drag=[e.clientX,e.clientY];
};
canvas.onlostpointercapture=()=>{drag=null;if(state.sequence)sync()};
canvas.onkeydown=e=>{
  if(e.key==='Home')reset();
  else if(['+','=','-'].includes(e.key))move(0,0,e.key==='-'?.8:1.25);
  else if(e.key.startsWith('Arrow'))move(.08*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),.08*((e.key==='ArrowUp')-(e.key==='ArrowDown')));
  else return;
  e.preventDefault();if(state.sequence)sync();
};
$('plus').onclick=()=>{move(0,0,1.25);if(state.sequence)sync()};
$('minus').onclick=()=>{move(0,0,.8);if(state.sequence)sync()};
$('reset').onclick=()=>{reset();if(state.sequence)sync()};
$('quality').onchange=e=>{state.quality=e.target.value==='auto'?undefined:e.target.value;automatic=undefined;queue()};
$('expand').onclick=()=>{
  const wide=document.body.classList.toggle('wide');
  $('expand').setAttribute('aria-pressed',String(wide));
  $('expand').title=wide?'Show satellite':'Expand landscape';
  $('expand').setAttribute('aria-label',$('expand').title);
  queue();
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('wide'))$('expand').click()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false)});
$('compare').onclick=()=>{
  state.reference=!state.reference;
  $('compare').setAttribute('aria-pressed',String(state.reference));
  if(state.sequence)sync();
  queue();
};
$('compare').setAttribute('aria-pressed',String(state.reference));
$('play').onclick=()=>{
  if(state.seconds>=DURATION)state.seconds=0;
  setPlaying(!playing);
};
$('seek').oninput=e=>{
  state.seconds=Number(e.target.value);
  setPlaying(false);queue();
};
$('share').onclick=async()=>{
  if(!state.sequence)return;
  sync();
  try{await navigator.clipboard.writeText(location.href);temporary('View link copied')}
  catch{prompt('Copy this view link',location.href)}
};
for(const button of $('stations').children)button.onclick=()=>{
  state.view=button.value;options('stations',state.view);showPreview(state.sequence?.name??defaultScene);reset();if(state.sequence)sync();
};
async function choose(name,initial=false) {
  const job=++request;
  pending?.abort();
  pending=new AbortController();
  setPlaying(false);
  options('scenes',name);
  if(!failed)message('Opening '+tabs[name].toLowerCase()+'…');
  showPreview(name);
  try{
    const seq=await loadSequence(name,name==='recent'?'./recent.bin':null,pending.signal);
    if(job!==request){seq.dispose();return;}
    state.sequence?.dispose();
    state.sequence=seq;
    pending=null;
    if(failed)state.seconds=30;
    else if(!initial || (name==='recent'&&!q.has('t')))state.seconds=name==='recent'?DURATION:30;
    $('note').textContent=notes[name];
    $('times').replaceChildren(...seq.instants.map((t,i)=>{
      const span=document.createElement('span');span.textContent=localTime(t);return span;
    }));
    $('share').disabled=false;
    if(!viewer&&!failed)message('Loading Cajas terrain…');
    if(failed)message(info);
    setPlaying(false);
    updateMap();queue();
  }catch(error){
    if(job!==request)return;
    pending=null;
    options('scenes',state.sequence?.name);
    if(state.sequence)showPreview(state.sequence.name);
    const errorText=name==='recent'?'No local scan yet. Choose an archived scene.':'Scan unavailable. Choose another scene or try again.';
    if(state.sequence)temporary(errorText);
    else message(errorText);
  }
}
for(const [name,label] of Object.entries(tabs)){
  const b=document.createElement('button');
  b.value=name;b.textContent=label;b.title=scenes[name].name;
  b.onclick=()=>choose(name);
  $('scenes').append(b);
}
if(Array.from($('band').options).some(o=>o.value===q.get('band')))$('band').value=q.get('band');
options('stations',state.view);
$('play').disabled=$('seek').disabled=$('compare').disabled=$('share').disabled=true;
move(0,0);
choose(defaultScene,true);
new ResizeObserver(queue).observe(canvas);
try{
  const {createViewer}=await import('./viewer.mjs');
  viewer=await createViewer(canvas,(n,stage)=>{if(!pending && state.sequence)message(stage+'…')});
  $('compare').disabled=!state.sequence;
  queue();
}catch(error){fallback(error)}
