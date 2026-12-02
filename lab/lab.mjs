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
// Studies grouped as in the workshop map's learning path, with the experiment each group feeds.
const STUDY_GROUPS = [
  ['Branches and crowns', 'polylepis', 'Polylepis woodland', ['colonization', 'selforg', 'environment', 'variation', 'sketch']],
  ['Leaves, flowers and surfaces', 'plant-library', 'Plant library', ['phyllotaxis', 'flowers', 'hair', 'leaf', 'venation', 'pigment', 'development', 'illustration']],
  ['Many plants on screen', 'puya', 'Puya detail switching', ['rendering', 'ecosystems']],
  ['Land and water', 'streams', 'Streams near Toreadora', ['terrain', 'community']],
  ['Motion and contact', 'teal', 'Andean teal', ['physics', 'interaction']],
];
const STUDY_THREADS = { hair: ['puya', 'Woolly Puya'], community: ['communities', 'Where plants grow'], physics: ['bear', 'Bear and Puya encounter'] };
const studyOrder = STUDY_GROUPS.flatMap(group => group[3]).filter(id => experiments.some(e => e.id === id));
for (const e of experiments) if (!studyOrder.includes(e.id)) studyOrder.push(e.id);
const studyById = id => experiments.find(e => e.id === id);

function buildCatalog() {
  const picker = $('experiment');
  const catalog = $('catalog');
  for (const [title, , feeds, ids] of STUDY_GROUPS) {
    const group = document.createElement('optgroup');
    group.label = title;
    const section = document.createElement('section');
    section.className = 'catalog-group';
    const heading = document.createElement('h3');
    heading.textContent = title;
    const note = document.createElement('small');
    note.textContent = ' · feeds ' + feeds;
    heading.append(note);
    const grid = document.createElement('div');
    grid.className = 'catalog';
    for (const id of ids) {
      const e = studyById(id);
      if (!e) continue;
      group.append(new Option(e.title, e.id));
      const button = document.createElement('button');
      button.dataset.id = e.id;
      button.textContent = e.title + ' · ' + e.year;
      button.onclick = () => { select(e.id); $('title').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      grid.append(button);
    }
    picker.append(group);
    section.append(heading, grid);
    catalog.append(section);
  }
}

function neighbour(step) {
  const at = studyOrder.indexOf(active.id);
  return studyById(studyOrder[(at + step + studyOrder.length) % studyOrder.length]);
}

function showPosition() {
  const prev = neighbour(-1), next = neighbour(1);
  $('prev-study').querySelector('span').textContent = prev.title;
  $('next-study').querySelector('span').textContent = next.title;
  $('study-position').textContent = `${studyOrder.indexOf(active.id) + 1} of ${studyOrder.length}`;
  const group = STUDY_GROUPS.find(g => g[3].includes(active.id));
  const [thread, name] = STUDY_THREADS[active.id] ?? (group ? [group[1], group[2]] : ['threads', 'the workshop map']);
  const link = $('thread-link');
  link.href = '../#' + thread;
  link.textContent = 'Used in Cajas: ' + name;
}

function select(id){stop();active=experiments.find(x=>x.id===id)||experiments[0];$('experiment').value=active.id;$('title').textContent=active.title;$('explain').textContent=active.explain;$('limits').textContent=active.limits;$('application').textContent=active.application;$('lesson').href='learn.html#'+active.id;$('paper').href=active.paper;$('paper').textContent='Research reference · '+active.year;$('parameter-label').textContent=active.param;Object.assign($('parameter'),{min:active.min,max:active.max,step:active.initial%1?'.5':'1',value:active.initial});$('progress').value=70;brush=[];$('clear').disabled=active.id!=='sketch';for(const b of $('catalog').querySelectorAll('button'))b.setAttribute('aria-current',String(b.dataset.id===active.id));history.replaceState(null,'','#'+active.id);showPosition();showFieldExample(active.id);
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

buildCatalog();$('experiment').onchange=()=>select($('experiment').value);for(const id of ['parameter','progress','seed'])$(id).oninput=queue;$('reset').onclick=()=>{select(active.id);$('seed').value=4477;queue()};$('shuffle').onclick=()=>{$('seed').value=Math.floor(Math.random()*100000);queue()};$('clear').onclick=()=>{brush=[];queue()};$('play').onclick=()=>{if(timer!==null){stop();return}if(Number($('progress').value)>=100)$('progress').value=0;$('play').textContent='Pause';timer=setInterval(()=>{const p=Number($('progress').value);if(p>=100){stop();return}$('progress').value=p+2;queue()},150)};function paint(e){if(active.id!=='sketch'||brush.length>=300)return;const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*800/b.width,y=(e.clientY-b.top)*480/b.height,r=seeded(Number($('seed').value)+brush.length);for(let i=0;i<5&&brush.length<300;i++){const a=r()*Math.PI*2,d=r()*Number($('parameter').value);brush.push([x+Math.cos(a)*d,y+Math.sin(a)*d])}queue()}canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);paint(e)};canvas.onpointermove=e=>{if(e.buttons)paint(e)};select(location.hash.slice(1));
$('prev-study').onclick = () => select(neighbour(-1).id);
$('next-study').onclick = () => select(neighbour(1).id);
addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  if (id !== active.id && studyById(id)) select(id);
});
addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('input, select, textarea')) return;
  if (event.key === '[' || event.code === 'BracketLeft') select(neighbour(-1).id);
  else if (event.key === ']' || event.code === 'BracketRight') select(neighbour(1).id);
});
