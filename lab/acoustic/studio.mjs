import { field, clamp, pathX, stations, descend, walk, rock, edge, createBird } from './land.mjs';
import { analyse, createMix, defaults, anchors, slots, prepareLayer, layerSources } from './sound.mjs';
import { createScene } from './scene.mjs';

const $ = id => document.getElementById(id);
const scene = $('scene');
const p = {...stations[0]}, settings = {...defaults};
const keys = new Set();
let updateBird=createBird();
let animal=updateBird(p,0,false), solo=null, bank={};
const descriptions={wind:'Ridge gust',grass:'Tussocks',shore:'Lake edge',birds:'Calls'};
const fallback={wind:'Low band',grass:'High band',shore:'Simulated',birds:'No clip'};
let render, changed = true, dragging;
let ctx, mix, analysis, spatial = true, playing = false, revision = 0;
const status = message => { $('status').textContent = message; };
const fmt = s => Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0');

function drawMap() {
  const m = $('plan').getContext('2d');
  m.clearRect(0,0,256,256);
  m.save();
  m.beginPath();
  m.arc(128,128,124,0,2*Math.PI);
  m.clip();
  m.fillStyle='#242d23ec';
  m.fillRect(0,0,256,256);
  m.translate(128,47);
  m.scale(5.7,5.7);
  m.fillStyle='#669399';
  m.beginPath();
  m.moveTo(-24,-12);
  for(let i=-24;i<=24;i++) m.lineTo(i,edge(i));
  m.lineTo(24,-12);
  m.fill();
  m.strokeStyle='#edbb8d';
  m.lineWidth=.45;
  m.beginPath();
  for(let i=0;i<36;i+=.2) m.lineTo(pathX(i),i);
  m.stroke();
  m.fillStyle='#a6b0a4';
  m.beginPath();
  m.arc(rock.x,rock.z,rock.radius,0,2*Math.PI);
  m.fill();
  if(bank.birds || bank.reply) {
    m.fillStyle='#edbb8d';
    m.beginPath();
    m.arc(animal.position[0],animal.position[2],1.05,0,2*Math.PI);
    m.fill();
  }
  m.translate(p.x,p.z);
  m.rotate(p.yaw);
  m.fillStyle='#c1db9a40';
  m.beginPath();
  m.moveTo(0,0);
  m.arc(0,0,12,-2.16,-.98);
  m.fill();
  m.fillStyle='#edf1e8';
  m.beginPath();
  m.moveTo(0,-2.5);
  m.lineTo(1.65,1.6);
  m.lineTo(0,.95);
  m.lineTo(-1.65,1.6);
  m.fill();
  m.restore();
  m.strokeStyle='#edf1e8';
  m.lineWidth=4;
  m.beginPath();
  m.arc(128,128,124,0,2*Math.PI);
  m.stroke();
  const f=field(p);
  $('location').textContent = (f.lee>.4?'Sheltered':f.distance<4?'Shore':f.distance>19?'Overlook':'Grassland')
    + ' · ' + f.distance.toFixed(1) + ' m to water';
  for (const [i,button] of Array.from($('stations').children).entries())
    button.setAttribute('aria-pressed',Math.hypot(stations[i].x-p.x,stations[i].z-p.z)<.4);
}

let following=false;
function follow(active) {
  following=active;
  $('follow').textContent=active?'Stop walk':'Follow trail';
}
$('follow').onclick=()=>{
  if(!following) {
    Object.assign(p,stations[0]);
    updateBird=createBird();
    animal=updateBird(p,0,false);
    changed=true;
  }
  follow(!following);
};
for(const place of stations) {
  const button=document.createElement('button');
  button.textContent=place.name;
  button.onclick=()=>{
    follow(false);
    Object.assign(p,place);
    changed=true;
  };
  $('stations').append(button);
}
const labels = {wind:'Wind',grass:'Grass',shore:'Water',birds:'Birds'};
function setSolo(key) {
  solo=key;
  mix?.setSolo(key);
  for (const id of Object.keys(labels))
    $(id+'Solo').setAttribute('aria-pressed',id===key);
}
for(const [id,name] of Object.entries(labels)) {
  const row=document.createElement('div');
  row.className='layer';
  row.innerHTML=`<div class="line"><label for="${id}">${name}</label><small id="${id}Source">${fallback[id]}</small>
      <button class="solo" id="${id}Solo" aria-label="Solo ${name}" aria-pressed="false">Solo</button></div>
    <div class="fader"><input type="range" id="${id}" min="0" max="100"><output for="${id}"></output></div>
    <div class="meter"><div id="${id}Meter"></div></div>`;
  $('layers').append(row);
  $(id+'Solo').onclick=()=>setSolo(solo===id ? null : id);
  $(id).oninput=()=>{
    settings[id]=Number($(id).value);
    row.querySelector('output').textContent=settings[id]+'%';
  };
}
$('reset').onclick=()=>{
  setSolo(null);
  for (const id of Object.keys(defaults)) {
    $(id).value=defaults[id];
    $(id).oninput();
  }
};
$('reset').click();
$('volume').oninput=()=>{
  $('level').textContent=$('volume').value+'%';
  mix?.setVolume(Number($('volume').value)/100);
};
function mode(value) {
  spatial=value;
  $('live').setAttribute('aria-pressed',value);
  $('dry').setAttribute('aria-pressed',!value);
  const sources=layerSources(bank);
  for(const id of Object.keys(labels)) {
    const active=sources[id].length>0;
    $(id+'Source').textContent=active?descriptions[id]:fallback[id];
    $(id).disabled=$(id+'Solo').disabled=!value || !mix || (id==='birds' && !active);
  }
  $('reset').disabled=!value || !mix;
  $('hint').textContent=sources.birds.length ? 'With headphones on, follow the trail. Listen for the bird crossing from the left rock.' :
    'Wear headphones. Face the lake, then turn away and listen for the water behind you.';
  mix?.setMode(value);
}
$('dry').onclick=()=>mode(false);
$('live').onclick=()=>mode(true);
function drawReference(name) {
  const {stats, peaks}=analysis;
  const canvas=$('wave'), g=canvas.getContext('2d');
  g.clearRect(0,0,canvas.width,canvas.height);
  g.fillStyle=getComputedStyle(document.body).getPropertyValue('--accent');
  const max=Math.max(...peaks);
  peaks.forEach((v,i)=>{
    const h=Math.max(1,51*Math.sqrt(v/max));
    g.fillRect(3*i,52-h,2,h*2);
  });
  $('source').textContent=name;
  const data=[
    ['Clip', fmt(Math.round(stats.duration))+' · '+(stats.channels===1?'Mono':'Stereo')],
    ['Decoded rate',stats.rate/1000+' kHz'],
    ['Average (RMS)',stats.average.toFixed(1)+' dBFS'],
    ['Peak',stats.peak.toFixed(1)+' dBFS'],
    ['Variation',stats.contrast.toFixed(1)+' dB'],
  ];
  $('stats').replaceChildren();
  for (const [label,value] of data) {
    const dt=document.createElement('dt'), dd=document.createElement('dd');
    dt.textContent=label;
    dd.textContent=value;
    $('stats').append(dt,dd);
  }
}
function reflectPlayback() {
  playing=!!mix && ctx.state==='running';
  $('play').querySelector('span').textContent=playing?'Pause':'Listen';
  $('play').querySelector('path').setAttribute('d',playing?'M5 4h3v12H5z M12 4h3v12h-3z':'M5 3 16 10 5 17Z');
}
async function decode(file) {
  if(file.size>64*1024*1024) throw Error('Choose a clip under 64 MB.');
  return new OfflineAudioContext(2,1,48000).decodeAudioData(await file.arrayBuffer());
}
async function localClip(id) {
  const response=await fetch('./'+id+'.wav',{headers:{'X-Taller-Audio':'local'}});
  if(response.status===204 || response.status===404) return null;
  if(!response.ok) throw Error('Could not read local audio. Open a recording to try again.');
  return response.blob();
}
async function load(files) {
  const token=++revision;
  $('play').disabled=true;
  status('Reading local audio…');
  try {
    const group=files && files.length>1;
    const byName=new Map(files?.map(file=>[file.name.split('.')[0].toLowerCase(),file]));
    const reference=group ? byName.get('field') : files?.[0];
    const file=files ? reference : await localClip('field');
    if(!file) throw Error(group?'Include field.wav as the reference in a set.':'Open a local field recording to listen. WAV or MP3, 2 seconds to 3 minutes.');
    const input=await decode(file);
    const next=analyse(input);
    const layers={};
    if(!files || group) {
      for(const id of slots) {
        const clip=files ? byName.get(id) : await localClip(id);
        if(token!==revision) return;
        if(clip) layers[id]=prepareLayer(await decode(clip));
      }
      if(group && Object.keys(layers).length!==files.length-1)
        throw Error('Use field.wav plus named layers. See How the mix works for filenames.');
    }
    if(token!==revision) return;
    if (!ctx) {
      ctx=new AudioContext({sampleRate:48000,latencyHint:'interactive'});
      ctx.onstatechange=reflectPlayback;
    }
    await ctx.suspend();
    if(token!==revision) return;
    const nextMix=createMix(ctx,input,next,layers);
    mix?.dispose();
    mix=nextMix;
    bank=layers;
    analysis=next;
    changed=true;
    setSolo(null);
    mode(spatial);
    $('volume').oninput();
    mix.update(p,0,settings,{...animal,call:null});
    drawReference(reference?.name ?? 'Cajas · Local camera excerpt');
    $('save').disabled=false;
    status('');
  } catch(error) {
    if(token===revision) status(error.name==='Error'?error.message:'Could not decode audio. Try a WAV or MP3 file.');
  } finally {
    if(token===revision) {
      $('play').disabled=!mix;
      reflectPlayback();
    }
  }
}
$('open').onclick=()=>$('file').click();
$('file').onchange=()=>{
  const files=Array.from($('file').files);
  if(files.length) load(files);
  $('file').value='';
};
$('play').onclick=async()=>{
  try {
    if (playing) await ctx.suspend();
    else await ctx.resume();
    reflectPlayback();
    status('');
  } catch { status('Playback unavailable. Check browser audio permissions.'); }
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && playing) ctx.suspend();
});
$('save').onclick=()=>{
  const profile={format:'taller-acoustic-v2',scene:'Chica Hunanchi study',units:'metres',listener:p,
    layers:settings, volume:Number($('volume').value),anchors, measured:analysis.stats,
    recordedSlots:layerSources(bank),referenceFiltersHz:{wind:[65,850],grass:bank.grass?null:[1800]},
    shore:bank.water || bank.lap?'recorded':'synthesized', envelopeDb100ms:Array.from(analysis.levels,n=>Number(n.toFixed(2)))};
  const url=URL.createObjectURL(new Blob([JSON.stringify(profile,null,2)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='acoustic-profile.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};

window.addEventListener('keydown',e=>{
  if(e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,select,textarea')) return;
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code)){
    e.preventDefault();
    keys.add(e.code);
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>keys.clear());
for (const button of document.querySelectorAll('[data-key]')) {
  button.onpointerdown=e=>{
    button.setPointerCapture(e.pointerId);
    keys.add(button.dataset.key);
  };
  button.onlostpointercapture=()=>keys.delete(button.dataset.key);
  button.onclick=e=>{if (e.detail===0) {walk(p,0,button.dataset.key==='ArrowUp'?1:-1,.2);changed=true;}};
}
scene.onpointerdown=e=>{
  scene.setPointerCapture(e.pointerId);
  dragging={x:e.clientX,y:e.clientY,id:e.pointerId};
};
scene.onpointermove=e=>{
  if(dragging?.id!==e.pointerId) return;
  p.yaw-=(e.clientX-dragging.x)*.006;
  p.pitch=clamp(p.pitch+(e.clientY-dragging.y)*.005,-1.12,.77);
  dragging.x=e.clientX;dragging.y=e.clientY;
  changed=true;
};
scene.onlostpointercapture=()=>{ dragging=null; };

let previous=performance.now(), lastMeter=0;
function frame(now) {
  const dt=Math.min(.1,(now-previous)/1000);
  previous=now;
  const pressed=(...codes)=>Number(codes.some(code=>keys.has(code)));
  const turn=pressed('ArrowRight')-pressed('ArrowLeft');
  p.yaw+=turn*dt*1.8;
  const right=pressed('KeyD')-pressed('KeyA'), forward=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown');
  if(following && (right || forward)) follow(false);
  const moved=following?descend(p,dt):walk(p,right,forward,dt);
  if(following && !moved) follow(false);
  animal=updateBird(p,animal.time+(playing ? dt : 0),moved>0 && playing);
  if(turn || moved || animal.changed) changed=true;
  if(changed) drawMap();
  if(mix && playing) mix.update(p,moved,settings,animal);
  if(mix && now-lastMeter>65) {
    const meters=playing && spatial?mix.meters():{};
    for(const id of Object.keys(settings)) $(id+'Meter').style.transform='scaleX('+(meters[id]??0)+')';
    $('cursor').style.left=(100*mix.elapsed()/analysis.stats.duration)+'%';
    $('time').textContent=fmt(mix.elapsed());
    lastMeter=now;
  }
  render?.(p,now/1000,changed,animal);
  changed=false;
  requestAnimationFrame(frame);
}
mode(true);
load();
try { render=createScene(scene); }
catch (error) { console.warn(error); $('fallback').hidden=false; }
requestAnimationFrame(frame);
