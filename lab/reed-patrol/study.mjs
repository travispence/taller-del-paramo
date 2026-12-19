import { courses, cue, moment, resolve, returnTime, strike } from './flight.mjs';
import { createPlate } from './plate.mjs';

const el = id => document.getElementById(id);
const canvas=el('pond'), paint=createPlate(canvas), time=el('time');
const wind=el('wind'), launch=el('launch'), paths=el('paths');
const query=new URLSearchParams(location.search);
for(const slider of [wind,launch]) {
  if(query.has(slider.id) && Number.isFinite(Number(query.get(slider.id)))) slider.value=query.get(slider.id);
}
const pace=el('course');
if(['0','1','2'].includes(query.get('course')))pace.value=query.get('course');
const here = new URL(location.href);
if(['127.0.0.1','localhost'].includes(here.hostname)){
  el('game').href='http://'+here.hostname+':8794/experiments/flight/?watch=dragonfly';
}
let course, start, request, previous, playhead;

function draw() {
  const seconds=time.valueAsNumber;
  el('clock').value=seconds.toFixed(2)+' s';
  paint(moment(seconds,start,course),course,{ paths:paths.checked, launch:start });
}
function resize() {
  const width=Math.max(600,Math.min(2000,Math.round(canvas.clientWidth*devicePixelRatio)));
  if(canvas.width!==width) {
    canvas.width=width;
    canvas.height=Math.round(width*.6);
  }
  draw();
}
function pause() {
  cancelAnimationFrame(request);
  request=null;
  el('play').textContent=time.valueAsNumber>=Number(time.max)?'Replay':'Play';
}
function frame(now) {
  const end=Number(time.max);
  playhead=Math.min(end,playhead+Math.max(0,(now-previous)/1000));
  time.value=playhead;
  previous=now;
  draw();
  if(time.valueAsNumber>=end) pause();
  else request=requestAnimationFrame(frame);
}
function showStrike() {
  time.value=start+strike;
  pause();
  draw();
}
function update() {
  course={...courses[+pace.value],wind:wind.valueAsNumber};
  launch.max=(850/course.speed).toFixed(2);
  start=launch.valueAsNumber;
  time.max=(start+returnTime).toFixed(2);
  el('delay').value=start.toFixed(2)+' s';
  el('drift').value=course.wind===0?'Still':Math.abs(course.wind)+(course.wind<0?' left':' right');
  for(const b of document.querySelectorAll('[data-wind]'))b.setAttribute('aria-pressed', String(+b.dataset.wind===course.wind));
  const shot=resolve(start,course);
  el('status').textContent=shot.caught?'Within reach':shot.offset>0?'Too early':'Too late';
  const hint=shot.caught?'Change the wind and try again.':shot.offset>0?'Wait a little longer.':'Leave the reed sooner.';
  el('gap').textContent=shot.gap.toFixed(1)+' units apart at the strike. The legs reach '+course.reach+' units. '+hint;
  here.searchParams.set('course',pace.value);
  here.searchParams.set('wind',wind.value);
  here.searchParams.set('launch',launch.value);
  el('share').href=here.href;
  const game=new URL(el('game').href);
  game.search=new URLSearchParams({watch:'dragonfly',course:pace.value,wind:wind.value,launch:launch.value});
  el('game').href=game.href;
  showStrike();
}
for(const b of document.querySelectorAll('[data-wind]'))b.onclick=()=>{wind.value=b.dataset.wind;update();};
el('solve').onclick=()=>{launch.value=(932-cue(course))/course.speed;update();};
for(const input of [wind,launch,pace])input.oninput=update;
time.oninput=()=>{pause();draw();};
paths.onchange=draw;
el('impact').onclick=showStrike;
el('play').onclick=()=>{
  if(request!=null){pause();return;}
  if(time.valueAsNumber>=Number(time.max)-.01 || Math.abs(time.valueAsNumber-start-strike)<.005) time.value=0;
  playhead=time.valueAsNumber;
  previous=performance.now();
  request=requestAnimationFrame(frame);
  el('play').textContent='Pause';
};
el('export').onclick=()=>{pause();el('export').href=canvas.toDataURL('image/png');};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
update();
resize();
new ResizeObserver(resize).observe(canvas);
