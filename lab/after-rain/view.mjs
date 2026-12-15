import { decodeTerrain } from '../../studio/dem-render.js';
import { catchment, event, minutes, reading, baseFlow } from './basin.mjs';
import { reach, unpack } from './fields.mjs';
import { clamp } from './bed.mjs';
import { river, planView } from './scene.mjs';
import { carry, release } from './tracer.mjs';

const $=id=>document.getElementById(id);
const canvas=$('water'), url=new URL(location.href);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const selected=(name,values)=>values.find(v=>v===url.searchParams.get(name))??values[0];
let storm=selected('storm',['downpour','shower']),soil=selected('soil',['wet','dry']);
let view=selected('view',['bank','close','above']);
let field,high,basin,run,scene,leaf,sound,reference;
let minute=url.searchParams.has('minute') && Number.isFinite(+url.searchParams.get('minute'))
  ?clamp(+url.searchParams.get('minute'),0,minutes):30;
let time=1.35, flowing=!motion.matches,playing=false,last=0,request, software=false;
let started=false;
const chartY=q=>94-q*24;
const current=()=>reading(run,minute);
function mark(name,value) {
  for(const b of document.querySelectorAll('[data-'+name+']')) b.setAttribute('aria-pressed',b.dataset[name]===value);
}

function drawBasin() {
  const {grid,station,sources,receiver}=basin;
  const {heights,lakes,width}=grid,ctx=$('basin').getContext('2d');
  const point=i=>[(i%width-8)*16+8,(52-Math.floor(i/width))*16+8];
  const cells=new Set(sources.map(s=>s.i));
  for(let i=0;i<heights.length;i++) {
    const [x,y]=point(i);
    const shade=clamp((heights[i]-3810)/8+35+((heights[i-width]||heights[i])-(heights[i+width]||heights[i]))*.43,20,83);
    ctx.fillStyle=lakes[i]?'#37686c':cells.has(i)?'hsl(39,65%,'+Math.min(shade+10,77)+'%)':'hsl(78,16%,'+shade+'%)';
    ctx.fillRect(x-8,y-8,16,16);
  }
  ctx.strokeStyle='#374633';
  ctx.lineWidth=1.6;ctx.beginPath();
  for(const {i} of sources) if(i!==station){ctx.moveTo(...point(i));ctx.lineTo(...point(receiver[i]));}
  ctx.stroke();
  ctx.fillStyle='white';ctx.beginPath();ctx.arc(...point(station),7,0,7);ctx.fill();ctx.stroke();
  ctx.fillRect(24,365,80,3);ctx.font='500 17px system-ui';ctx.fillText('200 m',24,355);
}
function plot() {
  run=event(basin,storm,soil);
  const peakButton=document.querySelector('[data-time="peak"]');
  peakButton.disabled=run.peak===baseFlow;
  peakButton.textContent=peakButton.disabled?'No peak':'Peak';
  mark('soil',soil);mark('storm',storm);
  const shape=run.series.map(({minute:t,q})=>[t*4,chartY(q)].join(',')).join('L');
  $('curve').setAttribute('d','M'+shape);
  $('fill').setAttribute('d','M'+shape+'V95H0Z');
  $('bars').setAttribute('d',run.series.filter(v=>v.mm>0).map(s=>'M'+s.minute*4+',0v'+s.mm*13).join(''));
  $('story').textContent='This storm drops '+run.total+' mm on 17.12 hectares of modeled catchment. '+
    (run.peak===baseFlow?'In this dry-soil trial the ground takes up all the rain. The stream holds its original flow.':
      'Rain ends at minute 13. Flow peaks '+(run.atPeak-13)+' minutes later at '+run.peak.toFixed(2)+' m³/s as water arrives from farther up the slope.');
  $('budget').replaceChildren();
  for(const [key,n] of [['Rain on the slope',run.rainVolume],['Taken up by soil',run.absorbed],
    ['Passed the gauge',run.discharged],['Still upstream',run.store+run.inTransit]]) {
    const a=document.createElement('dt'),b=document.createElement('dd');
    a.textContent=key;b.textContent=(Math.max(n,0)).toLocaleString('en',{maximumFractionDigits:1})+' m³';
    $('budget').append(a,b);
  }
}
function controls(){
  $('motion').textContent=flowing?'Pause water':'Play water';
  $('run').textContent=playing?'Pause storm':started && minute<minutes?'Resume storm':'Replay storm';
}
function stage(){
  const {q,mm}=current();
  const s=field.setFlow(q);
  high.q=minute>=run.atPeak?run.peak:q;
  high.setFlow(high.q);
  const wetness=Math.exp(-Math.max(0,minute-run.atPeak)/47);
  scene.update({minute,mm,q},high,wetness);
  sound?.mix(q,mm);
  $('minute').value=minute;
  const label=Math.floor(minute)+' min '+String(Math.floor(minute*60)%60).padStart(2,'0')+' s';
  $('clock').value=label;
  $('minute').setAttribute('aria-valuetext',label+', flow '+q.toFixed(2)+' cubic metres per second');
  $('phase').textContent=minute<1.01?'Before rain':minute<13?'Rain falling':
    run.peak===baseFlow?'Steady flow':minute<run.atPeak?'Still rising':minute<run.atPeak+.5?'Peak flow':minute>57?'After rain':'Receding';
  $('rain').textContent=mm.toFixed(1)+' mm/min';
  $('flow').textContent=(Math.round(q*100)/100).toFixed(2)+' m³/s';
  $('stones').textContent=s.exposed+' of 5';
  $('branch').textContent=s.branch<.005?'Dry':Math.round(s.branch*100)+' cm deep';
  $('dot').setAttribute('cx',minute*4);$('dot').setAttribute('cy',chartY(q));
  for(const attr of ['x1','x2'])$('cursor').setAttribute(attr,minute*4);
}
function reportLeaf(){
  if(!leaf)return;
  const state={drifting:'Drifting',stranded:'Caught at the edge',downstream:'Out of view downstream',held:'Trace ended'}[leaf.status];
  const split=leaf.side?(leaf.side==='left'?'Left':'Right')+' of the rock · ':'';
  const outcome=leaf.ford!==null?'Reached the ford in '+leaf.ford.toFixed(1)+' s':
    state+' · '+leaf.travel.toFixed(1)+' m in '+leaf.t.toFixed(1)+' s';
  $('track').textContent=split+outcome;
}
function paint(now){
  request=null;
  if(document.hidden)return;
  const dt=last?clamp((now-last)*.001,0,.16):0;
  last=now;
  if(playing) {
    minute=Math.min(minutes,minute+dt*2.8);
    if(minute===minutes) {playing=started=false;controls();}
    stage();
  }
  if(flowing){
    time+=dt;
    if(leaf && leaf.status==='drifting'){carry(field,leaf,dt);reportLeaf();}
  }
  scene.draw(time,leaf,!$('trace-option').hidden && $('overlay').checked ? reference:null);
  if(playing||flowing)queue();
}
function queue(){if(request==null) request=requestAnimationFrame(paint);}
function clearLeaf(){
  leaf=null;
  $('trace-option').hidden=true;
  $('track').textContent='Watch which way it goes around the big rock.';
}
function seek(value){
  playing=false;started=value>0&&value<minutes;
  minute=value;clearLeaf();controls();stage();queue();
}
function floatAt(point){
  const next=point&&release(field,...point);
  if(!next){$('track').textContent='Try a deeper patch of water.';return;}
  playing=false;flowing=true;leaf=next;
  $('trace-option').hidden=point.length!==0 || current().q<baseFlow+.005;
  reportLeaf();controls();queue();
}
function choose(name){view=name;scene.view(view);mark('view',name);queue();}
function installControls(){
  $('minute').oninput=()=>seek(Number($('minute').value));
  $('overlay').onchange=queue;
  for(const b of document.querySelectorAll('[data-time]')) b.onclick=()=>seek({
    before:0,rain:13,peak:run.atPeak,after:minutes
  }[b.dataset.time]);
  for(const b of document.querySelectorAll('[data-view]')) b.onclick=()=>choose(b.dataset.view);
  for(const b of document.querySelectorAll('[data-storm],[data-soil]')) b.onclick=()=>{
    soil=b.dataset.soil||soil;storm=b.dataset.storm||storm;
    plot();seek(minute);started=false;controls();
  };
  $('run').onclick=()=>{
    if(!playing){
      if(!started||minute>=minutes)minute=0;
      clearLeaf();flowing=playing=started=true;last=0;
    }else playing=false;
    controls();queue();
  };
  $('leaf').onclick=()=>{
    floatAt([]);
    if(canvas.getBoundingClientRect().top<0)canvas.scrollIntoView({block:'start'});
  };
  $('motion').onclick=()=>{
    flowing=!flowing;
    if(!flowing)playing=false;
    last=0;controls();queue();
  };
  $('sound').onclick=async()=>{
    if(sound){await sound.stop();sound=null;}
    else {sound=streamSound();sound.mix(current().q,current().mm);}
    $('sound').setAttribute('aria-pressed',!!sound);$('sound').textContent=sound?'Sound on':'Sound off';
  };
  if(!window.AudioContext)$('sound').hidden=true;
  document.addEventListener('visibilitychange',()=>{
    last=0;sound?.mute(document.hidden);if(!document.hidden)queue();
  });
  let drag;
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    drag={x:e.clientX,y:e.clientY,distance:0};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.distance+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY;
    if(drag.distance>4) {scene.orbit(dx,dy);queue();}
  });
  canvas.addEventListener('lostpointercapture',()=>drag=null);
  canvas.addEventListener('pointerup',e=>{
    if(!drag||!e.isPrimary)return;
    const box=canvas.getBoundingClientRect();
    if(drag.distance<=4)floatAt(scene.point((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height));
    drag=null;
  });
  canvas.addEventListener('keydown',e=>{
    const move={ArrowUp:[0,16],ArrowDown:[0,-16],ArrowLeft:[16,0],ArrowRight:[-16,0],'+':[0,0,.93],'-':[0,0,1.07]}[e.key];
    if(e.key==='Enter'){floatAt([]);e.preventDefault();}
    if(move){scene.orbit(...move);queue();e.preventDefault();}
  });
  new ResizeObserver(()=>{scene.resize();queue();}).observe(canvas);
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting && request!=null) {cancelAnimationFrame(request);request=null;}
    if(entry.isIntersecting){last=0;queue();}
  }).observe(canvas);
  $('run').disabled=$('leaf').disabled=false;
}

// Opt-in synthesis. Filtered bands share a looping bed of noise and
// respond independently to rainfall, pool wash and fast water.
function streamSound(){
  const ctx=new AudioContext();
  const data=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate);
  for(let c=0;c<2;c++){
    const p=data.getChannelData(c);
    for(let i=0;i<p.length;i++)p[i]=Math.random()*2-1;
  }
  const src=ctx.createBufferSource();src.buffer=data;src.loop=true;
  const master=ctx.createGain();master.gain.value=.28;master.connect(ctx.destination);
  function band(freq,Q) {
    const filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=Q;gain.gain.value=0;
    src.connect(filter).connect(gain).connect(master);
    return v=>gain.gain.setTargetAtTime(v,ctx.currentTime,.27);
  }
  const low=band(138,.7),high=band(1500,.78),rain=band(6300,.68);
  src.start();ctx.resume();
  return {stop:()=>ctx.close(),mute:yes=>yes?ctx.suspend():ctx.resume(),mix(q,r){
    low(.32+.53*Math.sqrt(q));high(.095+.28*Math.sqrt(q));rain(.006+.163*r);
  }};
}
async function load(file,format='arrayBuffer') {
  const response=await fetch(new URL(file,import.meta.url));
  if(!response.ok)throw Error('Missing '+file);
  return response[format]();
}
async function start(){
  const root='../../examples/dem-scenes/cajas/terrain.';
  const [meta,bytes,fields]=await Promise.all([load(root+'json','json'),load(root+'bin'),load('flow.bin').then(unpack)]);
  basin=catchment(decodeTerrain(bytes,meta));drawBasin();
  field=reach(fields);high=reach(fields);
  field.setFlow(baseFlow);reference=release(field);carry(field,reference,37);
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
  software=!gl;
  scene=gl?await river(canvas,gl,field):planView(canvas,field);
  if(software){
    $('fallback').hidden=false;$('views').hidden=true;
    $('pointer').textContent='Tap the current to release a leaf.';
    canvas.setAttribute('aria-label','Plan of the stream. Tap water to release a leaf, or press Enter.');
  }
  scene.resize();plot();choose(view);stage();controls();installControls();
  $('status').hidden=true;
}
start().catch(err=>{
  console.error(err);
  $('status').textContent='The stream could not load. Check the local terrain and flow files, then reload.';
});
