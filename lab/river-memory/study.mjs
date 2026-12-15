import {at,curves,trend,visits,confluence,exposed,WEST,NORTH,end} from './memory.mjs';
import {makePlate} from './plate.mjs';

const $=id=>document.getElementById(id);
if(location.hostname==='127.0.0.1' || location.hostname==='localhost')
  $('game').href='http://127.0.0.1:8795/experiments/flight/?watch=osohuaycu&walkView=first';
const query=new URLSearchParams(location.search);
const game=$('game').href;
const scene=makePlate($('water'));
let minute=Math.max(0,Math.min(end,Number(query.get('minute')??21)));
if(!Number.isFinite(minute))minute=21;
let west,north=curves[NORTH],out,paired,clock=0,selected;
let running=false,paused=false,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const kinds=document.querySelectorAll('[data-kind]');
const y=level=>103-level*96;
const path=c=>c.map(({level},i)=>(i?'L':'M')+i*4+' '+y(level)).join(' ');
function choose(type){
  selected=type;
  west=curves[type];
  $('game').textContent=type===WEST?'Walk in Cajas ↗':'Walk the steep slope in Cajas ↗';
  out=confluence(west,north);
  paired=visits(west);
  for(const b of kinds)b.setAttribute('aria-pressed',String(+b.dataset.kind===type));
  $('west').setAttribute('d',path(west));
  $('north').setAttribute('d',path(north));
  document.querySelector('[data-time="21"]').textContent=type===WEST?'Bar opens':'21 min';
  $('note').textContent=type===NORTH?'Both branches now drain wetlands. Their curves overlap. Compare the banks on both visits.':
    'The west branch reaches the same height twice. Compare the wet gravel and stranded leaves.';
}
function read(){
  const m=minute;
  const w=at(west,m),n=at(north,m);
  $('game').href=game+(selected===WEST?'&riverMinute='+Number(m.toFixed(2)):'');
  const label=m<2?'Before rain':m<13?'Rain falling':m<35?'After the rain':'Drying banks';
  $('phase').textContent=label;
  const seconds=Math.round(m*60);
  $('clock').textContent=Math.floor(seconds/60)+' min '+String(seconds%60).padStart(2,'0')+' s';
  $('minute').value=m;
  $('minute').setAttribute('aria-valuetext',$('clock').textContent+', '+label);
  $('w-trend').textContent=trend(west,m);
  $('n-trend').textContent=trend(north,m);
  $('bar').textContent=exposed(m,west)?'Exposed gravel':'Submerged bar';
  $('cursor').setAttribute('x1',4*m);
  $('cursor').setAttribute('x2',4*m);
  for(const [id,stage] of [['dot-w',w],['dot-n',n]]){
    $(id).setAttribute('cx',4*m);
    $(id).setAttribute('cy',y(stage.level));
  }
  $('play').textContent=running?'Pause storm':paused?'Resume storm':'Replay storm';
  $('motion').textContent=still?'Animate water':'Pause water';
  $('motion').setAttribute('aria-pressed',String(still));
  for(const [i,id] of ['rise','fall'].entries())$(id).setAttribute('aria-pressed',String(Math.abs(paired[i]-m)<.001));
  scene.set([w,n,at(out,m)],m);
  scene.paint(clock);
}
function seek(t){
  running=paused=false;minute=t;read();
}
for(const b of kinds)b.onclick=()=>{choose(+b.dataset.kind);seek(minute);};
for(const b of document.querySelectorAll('[data-time]'))b.onclick=()=>seek(+b.dataset.time);
$('minute').oninput=e=>seek(+e.target.value);
$('rise').onclick=()=>seek(paired[0]);
$('fall').onclick=()=>seek(paired[1]);
$('motion').onclick=()=>{still=!still;read();};
$('play').onclick=()=>{
  if(running){running=false;paused=true;}
  else{if(!paused)minute=0;running=true;paused=false;}
  read();
};
choose(WEST);
read();
let then=performance.now();
function tick(time){
  requestAnimationFrame(tick);
  if(time-then<32)return;
  const dt=Math.min(.12,(time-then)/1000);
  then=time;
  if(!still)clock+=dt;
  if(running){
    minute=Math.min(end,minute+dt*(minute<26?1.32:3.7));
    if(minute>=end)running=false;
    read();
  }else if(!still)scene.paint(clock);
}
requestAnimationFrame(tick);
