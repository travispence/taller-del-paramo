import {growPlant} from '../scripts/plant_lsystem3d_plants.mjs';
import {experiments,draw,seeded} from './experiments.mjs';
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d');let active,brush=[],timer=null,mesh=null,meshKey='',queued=false;
function render(){queued=false;const v=Number($('parameter').value),p=Number($('progress').value),seed=Number($('seed').value)||0;$('parameter-value').textContent=v;$('progress-value').textContent=p+'%';try{if(active.id==='rendering'){const key=seed+':'+v;if(meshKey!==key){mesh=growPlant('gynoxys',{seed,order:v});meshKey=key}}$('stats').textContent=draw(ctx,active.id,v,p,seed,brush,mesh)}catch(e){$('stats').textContent='Preview error: '+e.message}}
function queue(){if(!queued){queued=true;requestAnimationFrame(render)}}
function stop(){if(timer!==null){clearInterval(timer);timer=null}$('play').textContent='Play'}
const fieldExamples = {
  colonization: ['polylepis-branching.html', 'Compare two branching methods on a Polylepis trunk'],
  community: ['inlet/', 'Explore reed placement around the Taitachugo shoreline'],
  environment: ['rock-surface/', 'Inspect exposed faces and sheltered crevices on a boulder'],
  pigment: ['rock-surface/', 'Compare surface masks on a single stone'],
  sketch: ['field-notebook/', 'Fit generated artwork to field landmarks'],
  development: ['../experiments/puya/', 'Compare a woolly Puya head with the field crop'],
  terrain: ['drainage/', 'Trace drainage on the Toreadora elevation grid'],
  interaction: ['../examples/wildlife/spectacled-bear-puya/', 'Scrub the bear and Puya encounter'],
};
function showFieldExample(id) {
  const container = $('field-application');
  const example = fieldExamples[id];
  container.replaceChildren();
  container.hidden = !example;
  if (example) {
    const link = document.createElement('a');
    [link.href, link.textContent] = example;
    container.append(link);
  }
}
function select(id){stop();active=experiments.find(x=>x.id===id)||experiments[0];$('experiment').value=active.id;$('title').textContent=active.title;$('explain').textContent=active.explain;$('limits').textContent=active.limits;$('application').textContent=active.application;$('lesson').href='learn.html#'+active.id;$('paper').href=active.paper;$('paper').textContent='Research reference · '+active.year;$('parameter-label').textContent=active.param;Object.assign($('parameter'),{min:active.min,max:active.max,step:active.initial%1?'.5':'1',value:active.initial});$('progress').value=70;brush=[];$('clear').disabled=active.id!=='sketch';for(const b of $('catalog').children)b.setAttribute('aria-current',String(b.dataset.id===active.id));history.replaceState(null,'','#'+active.id);showFieldExample(active.id);queue()}
for(const e of experiments){$('experiment').add(new Option(e.title,e.id));const b=document.createElement('button');b.dataset.id=e.id;b.textContent=e.title+' · '+e.year;b.onclick=()=>select(e.id);$('catalog').append(b)}$('experiment').onchange=()=>select($('experiment').value);for(const id of ['parameter','progress','seed'])$(id).oninput=queue;$('reset').onclick=()=>{select(active.id);$('seed').value=4477;queue()};$('shuffle').onclick=()=>{$('seed').value=Math.floor(Math.random()*100000);queue()};$('clear').onclick=()=>{brush=[];queue()};$('play').onclick=()=>{if(timer!==null){stop();return}if(Number($('progress').value)>=100)$('progress').value=0;$('play').textContent='Pause';timer=setInterval(()=>{const p=Number($('progress').value);if(p>=100){stop();return}$('progress').value=p+2;queue()},150)};function paint(e){if(active.id!=='sketch'||brush.length>=300)return;const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*800/b.width,y=(e.clientY-b.top)*480/b.height,r=seeded(Number($('seed').value)+brush.length);for(let i=0;i<5&&brush.length<300;i++){const a=r()*Math.PI*2,d=r()*Number($('parameter').value);brush.push([x+Math.cos(a)*d,y+Math.sin(a)*d])}queue()}canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);paint(e)};canvas.onpointermove=e=>{if(e.buttons)paint(e)};select(location.hash.slice(1));
