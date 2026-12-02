import {growPlant} from '../scripts/plant_lsystem3d_plants.mjs';
import {experiments,draw,seeded} from './experiments.mjs';
import { drawCommunityHabitat, loadCommunityView } from './community-view.mjs';
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d');let active,brush=[],timer=null,mesh=null,meshKey='',queued=false;
const stats = $('stats');
const parameter = $('parameter');
const progress = $('progress');
const communityOptions = $('community-options');
const communityFrame = $('community-frame');
const defaultHelp = $('lab-help').textContent;
const communitySynthetic = $('community-synthetic');
const communityToreadora = $('community-toreadora');
const communityTrials = $('community-trials');
let communityView;
let communityLoad;
let communityError = false;
let communitySpacing = { synthetic: 13, toreadora: 100 };

function usingToreadora() {
  return active.id === 'community' && communityToreadora.checked;
}

function showCommunityMode() {
  const activeCommunity = active.id === 'community';
  const measured = usingToreadora();
  communityOptions.hidden = !activeCommunity;
  communityFrame.classList.toggle('is-community', activeCommunity);
  $('clear').hidden = activeCommunity;
  $('lab-help').textContent = activeCommunity ? 'Play steps through the same seeded proposal sequence.' : defaultHelp;
  $('community-proposals').hidden = !measured;
  $('progress').labels[0].textContent = activeCommunity ? 'Proposals tried' : 'Progress / view angle';
  canvas.setAttribute('aria-label', measured ? 'Heuristic plant placement at Laguna Toreadora' : 'Algorithm visualization');
  if (activeCommunity) {
    const settings = measured ? { min: 25, max: 240, step: 5, value: communitySpacing.toreadora } :
      { min: active.min, max: active.max, step: 1, value: communitySpacing.synthetic };
    Object.assign(parameter, settings);
    $('parameter-label').textContent = measured ? 'Minimum spacing' : active.param;
  }
  queue();
}

function requestCommunityView() {
  if (communityView || communityLoad) return;
  communityError = false;
  communityLoad = loadCommunityView().then(view => {
    communityView = view;
  }).catch(() => {
    communityError = true;
    if (usingToreadora()) {
      communitySynthetic.checked = true;
      showCommunityMode();
    }
  }).finally(() => {
    communityLoad = undefined;
    queue();
  });
}

function render() {
  queued = false;
  const v = Number(parameter.value);
  const p = Number(progress.value);
  const seed = Number($('seed').value) || 0;
  const measured = usingToreadora();
  const terrainVisible = Boolean(measured && communityView);
  communityFrame.classList.toggle('is-terrain', terrainVisible);
  const viewHeight = terrainVisible ? Math.round(canvas.width * communityView.habitat.height / communityView.habitat.width) : 480;
  if (canvas.height !== viewHeight) canvas.height = viewHeight;
  $('parameter-value').textContent = measured ? v + ' m' : v;
  if (measured) parameter.setAttribute('aria-valuetext', v + ' metres');
  else parameter.removeAttribute('aria-valuetext');
  $('progress-value').textContent = p + '%';

  const message = $('community-message');
  message.hidden = active.id !== 'community' || (!communityError && (!measured || terrainVisible));
  if (!message.hidden) {
    message.textContent = communityError ? 'Toreadora terrain could not load. Showing the synthetic patch. Select Laguna Toreadora to retry.' : 'Loading the Cajas terrain…';
  }

  const rejections = $('community-rejections');
  rejections.hidden = !terrainVisible;
  $('community-legend').hidden = !terrainVisible;
  $('community-name').hidden = !terrainVisible;
  $('community-north').hidden = !terrainVisible;
  $('community-scale').hidden = !terrainVisible;
  $('community-trials-key').hidden = !communityTrials.checked;

  try {
    if (terrainVisible) {
      const [x, y] = communityView.lake;
      $('community-name').style.left = x * 100 + '%';
      $('community-name').style.top = y * 100 + '%';
      const { trials, counts } = drawCommunityHabitat(ctx, communityView, { seed, spacing: v, progress: p, showRejected: communityTrials.checked });
      stats.textContent = trials + ' proposals · ' + counts.wet + ' wet-margin · ' + counts.upland + ' upland';
      rejections.textContent = 'Rejected · ' + counts.lake + ' in water · ' + counts.suitability + ' by suitability · ' + counts.spacing + ' by spacing';
      return;
    }
    if (measured) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      stats.textContent = '';
      return;
    }
    if (active.id === 'rendering') {
      const key = seed + ':' + v;
      if (meshKey !== key) {
        mesh = growPlant('gynoxys', { seed, order: v });
        meshKey = key;
      }
    }
    stats.textContent = draw(ctx, active.id, v, p, seed, brush, mesh);
  } catch (error) {
    stats.textContent = 'Preview error: ' + error.message;
  }
}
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
function select(id){stop();active=experiments.find(x=>x.id===id)||experiments[0];$('experiment').value=active.id;$('title').textContent=active.title;$('explain').textContent=active.explain;$('limits').textContent=active.limits;$('application').textContent=active.application;$('lesson').href='learn.html#'+active.id;$('paper').href=active.paper;$('paper').textContent='Research reference · '+active.year;$('parameter-label').textContent=active.param;Object.assign($('parameter'),{min:active.min,max:active.max,step:active.initial%1?'.5':'1',value:active.initial});$('progress').value=70;brush=[];$('clear').disabled=active.id!=='sketch';for(const b of $('catalog').children)b.setAttribute('aria-current',String(b.dataset.id===active.id));history.replaceState(null,'','#'+active.id);showFieldExample(active.id);
communitySynthetic.checked = true;
communityTrials.checked = false;
communityError = false;
communitySpacing = { synthetic: 13, toreadora: 100 };
showCommunityMode()
}
communityOptions.addEventListener('change', () => {
  communityError = false;
  if (usingToreadora()) requestCommunityView();
  showCommunityMode();
});
communityTrials.addEventListener('change', queue);
parameter.addEventListener('input', () => {
  if (active.id === 'community') {
    communitySpacing[usingToreadora() ? 'toreadora' : 'synthetic'] = parameter.valueAsNumber;
  }
});

for(const e of experiments){$('experiment').add(new Option(e.title,e.id));const b=document.createElement('button');b.dataset.id=e.id;b.textContent=e.title+' · '+e.year;b.onclick=()=>select(e.id);$('catalog').append(b)}$('experiment').onchange=()=>select($('experiment').value);for(const id of ['parameter','progress','seed'])$(id).oninput=queue;$('reset').onclick=()=>{select(active.id);$('seed').value=4477;queue()};$('shuffle').onclick=()=>{$('seed').value=Math.floor(Math.random()*100000);queue()};$('clear').onclick=()=>{brush=[];queue()};$('play').onclick=()=>{if(timer!==null){stop();return}if(Number($('progress').value)>=100)$('progress').value=0;$('play').textContent='Pause';timer=setInterval(()=>{const p=Number($('progress').value);if(p>=100){stop();return}$('progress').value=p+2;queue()},150)};function paint(e){if(active.id!=='sketch'||brush.length>=300)return;const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*800/b.width,y=(e.clientY-b.top)*480/b.height,r=seeded(Number($('seed').value)+brush.length);for(let i=0;i<5&&brush.length<300;i++){const a=r()*Math.PI*2,d=r()*Number($('parameter').value);brush.push([x+Math.cos(a)*d,y+Math.sin(a)*d])}queue()}canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);paint(e)};canvas.onpointermove=e=>{if(e.buttons)paint(e)};select(location.hash.slice(1));
