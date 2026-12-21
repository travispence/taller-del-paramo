// Experiment switcher shared by every workshop page.
// On pages with the .taller-bar it docks into the bar; on full-screen viewers it floats.
// Add `?pos=top-right` (or top-left, bottom-right) to the script URL to move the floating pill,
// and `&narrow=…` for a different corner on phones, where a viewer's own controls may sit elsewhere.

const root = new URL('./', import.meta.url);
const options = new URL(import.meta.url).searchParams;
const narrow = matchMedia('(max-width: 40rem)');
const position = () => (narrow.matches && options.get('narrow')) || options.get('pos') || 'bottom-left';

const STATUS_LABELS = { game: 'In the game', cand: 'Candidate', study: 'Study', tool: 'Method' };

// Readiness belongs to a workshop thread, which can have both shipped and candidate work.
const THREADS = {
  'field-notebook': { title: 'Observation records and photo alignment', statuses: ['tool'] },
  polylepis: { title: 'Polylepis woodland', statuses: ['game'] },
  boulders: { title: 'Boulders and foot contact', statuses: ['game'] },
  fungi: { title: 'Forest fungi and placement', statuses: ['game'] },
  puya: {
    title: 'Woolly Puya',
    statuses: ['game', 'cand'],
    qualifiers: { game: 'ordinary Puya', cand: 'woolly Puya' },
  },
  tucshi: { title: 'Tucshi shrubs', statuses: ['study'] },
  'plant-library': { title: 'Plant library and growth studio', statuses: ['game'] },
  communities: { title: 'Where plants grow', statuses: ['study'] },
  teal: { title: 'Andean teal', statuses: ['game'] },
  inlet: { title: 'Taitachugo inlet and reeds', statuses: ['study'] },
  streams: { title: 'Streams and cascades', statuses: ['game'] },
  'after-rain': { title: 'After the rain', statuses: ['cand'] },
  togllacocha: { title: 'Togllacocha cushion wetland', statuses: ['game'] },
  'puya-watch': { title: 'The next flower', statuses: ['game'] },
  'reed-patrol': { title: 'Reed patrol', statuses: ['game'] },
  bear: { title: 'Oso de anteojos and the flowering Puya', statuses: ['game'] },
};

// [path from the site root, title, thread id]. Order defines previous / next.
export const PLACES = [
  ['Start here', [
    ['index.html', 'Workshop map'],
    ...(['localhost', '127.0.0.1'].includes(location.hostname) ? [['lab/terrain/', 'Terrain Studio']] : []),
    ['lab/acoustic/', 'Acoustic Landscape Studio'],
    ['lab/learn.html', 'Learning guide'],
    ['lab/', 'Algorithm lab'],
    ['lab/research/', 'Research log'],
  ]],
  ['Field notebook', [
    ['lab/field-notebook/', 'Field Notebook comparisons', 'field-notebook'],
    ['lab/field-notebook/local/', 'Mark a field photo', 'field-notebook'],
  ]],
  ['Ruta 1 and the Polylepis grove', [
    ['lab/polylepis.html', 'Polylepis field study', 'polylepis'],
    ['lab/polylepis-forest.html', 'Polylepis forest walk', 'polylepis'],
    ['lab/polylepis-crossing.html', 'Ravine crossing', 'polylepis'],
    ['lab/rock-surface/', 'Boulder surfaces', 'boulders'],
    ['lab/fungi/', 'Forest Fungi Studio', 'fungi'],
  ]],
  ['Botanical walk and slopes', [
    ['experiments/puya/', 'Woolly Puya head', 'puya'],
    ['experiments/puya/woodland.html', 'Puya on a woodland walk', 'puya'],
    ['experiments/gynoxys/', 'Tucshi shoots', 'tucshi'],
    ['plant-studio.html', 'Plant growth studio', 'plant-library'],
    ['collection.html', 'Collection viewer', 'plant-library'],
    ['lab/index.html#community', 'Where plants grow', 'communities'],
  ]],
  ['Lake shores and streams', [
    ['lab/river-memory/', 'The river remembers', 'after-rain'],
    ['lab/after-rain/', 'After the rain', 'after-rain'],
    ['examples/wildlife/andean-teal/', 'Andean teal viewer', 'teal'],
    ['examples/wildlife/andean-teal/group.html', 'Teal in the shallows', 'teal'],
    ['lab/inlet/', 'Taitachugo inlet', 'inlet'],
    ['lab/drainage/', 'Streams near Toreadora', 'streams'],
    ['lab/togllacocha/', 'Togllacocha cushion wetland', 'togllacocha'],
  ]],
  ['Wildlife encounters', [
    ['lab/reed-patrol/', 'Reed patrol', 'reed-patrol'],
    ['lab/puya-watch/', 'The next flower', 'puya-watch'],
    ['examples/wildlife/spectacled-bear-puya/', 'Oso de anteojos and the Puya', 'bear'],
  ]],
];

const flat = PLACES.flatMap(([, items]) => items);
const normalise = path => path.replace(/index\.html(?=#|$)/, '');
const here = normalise(decodeURI(location.pathname).slice(decodeURI(root.pathname).length));
const linkedStudy = flat.findIndex(([path]) => normalise(path) === here + location.hash);
const index = linkedStudy < 0 ? flat.findIndex(([path]) => normalise(path) === here) : linkedStudy;
const current = flat[index];
const href = path => new URL(path, root).href;

const css = `
:host { all: initial; font: 14px/1.4 system-ui, sans-serif; color: #263b30 }
* { box-sizing: border-box }
a { color: #305940; text-underline-offset: .2em }
button { font: inherit; color: inherit; cursor: pointer }
.wrap { position: relative; display: inline-flex }
:host(.floating) { position: fixed; z-index: 2147483000 }
:host(.bottom-left) { left: max(.75rem, env(safe-area-inset-left)); bottom: max(.75rem, env(safe-area-inset-bottom)) }
:host(.bottom-right) { right: max(.75rem, env(safe-area-inset-right)); bottom: max(.75rem, env(safe-area-inset-bottom)) }
:host(.top-left) { left: .75rem; top: .75rem }
:host(.top-right) { right: .75rem; top: .75rem }
.pill { display: inline-flex; align-items: stretch; border-radius: 999px; background: #263b30f0; color: white; box-shadow: 0 2px 10px #0004; overflow: hidden }
.pill button, .pill a { display: inline-flex; align-items: center; min-height: 40px; padding: 0 .7rem; border: 0; background: none; color: white; text-decoration: none; font-weight: 600 }
.pill .step { padding: 0 .65rem; font-size: 1.15rem }
.pill .step:hover, .pill .open:hover { background: #ffffff22 }
.pill .open { border-inline: 1px solid #ffffff33 }
.pill small { margin-inline-start: .45rem; font-weight: 400; opacity: .8 }
.docked { display: inline-flex; align-items: center; min-height: 44px; padding: 0; border: 0; background: none; color: #305940; text-decoration: underline; text-underline-offset: .2em; font-size: inherit }
.panel { position: absolute; width: min(23rem, calc(100vw - 1.5rem)); max-height: min(34rem, calc(100vh - 5rem)); overflow: auto; padding: .9rem 1rem 1rem; background: #faf9f3; border: 1px solid #c3cdbd; border-radius: .7rem; box-shadow: 0 8px 28px #0003 }
.panel[hidden] { display: none }
:host(.bottom-left) .panel, :host(.bottom-right) .panel { bottom: calc(100% + .5rem) }
:host(.top-left) .panel, :host(.top-right) .panel, :host(.docked-host) .panel { top: calc(100% + .4rem) }
:host(.bottom-right) .panel, :host(.top-right) .panel { right: 0 }
:host(.bottom-left) .panel, :host(.top-left) .panel, :host(.docked-host) .panel { left: 0 }
.now { padding-bottom: .7rem; margin-bottom: .4rem; border-bottom: 1px solid #d0d9ca }
.now small { display: block; color: #52634e; font-size: .75rem; letter-spacing: .06em; text-transform: uppercase; font-weight: 700 }
.now strong { display: block; font: 500 1.2rem/1.25 Georgia, serif; margin: .1rem 0 .3rem }
.badges { display: flex; flex-wrap: wrap; gap: .25rem }
.now .badges { margin-bottom: .3rem }
.status { padding: 0 .5rem; border-radius: 1rem; font-size: .75rem; font-weight: 700 }
.status.game { color: #2f6a4a; background: #dcebdf } .status.cand { color: #8a5a12; background: #f4e6c8 }
.status.study { color: #4d5f7a; background: #e2e8f1 } .status.tool { color: #6b4d73; background: #ece2ee }
.steps { display: flex; justify-content: space-between; gap: .5rem; margin-top: .6rem }
.steps a { display: inline-flex; align-items: center; min-height: 36px; max-width: 48%; font-size: .85rem }
.steps a:last-child { text-align: right; margin-inline-start: auto }
h3 { margin: .8rem 0 .15rem; font-size: .75rem; letter-spacing: .06em; text-transform: uppercase; color: #52634e }
ul { margin: 0; padding: 0; list-style: none }
li a { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem .6rem; min-height: 36px; padding: .3rem .5rem; border-radius: .35rem; text-decoration: none }
li a:hover { background: #e8ede2 }
li a[aria-current] { background: #305940; color: white; font-weight: 600 }
li a .badges { margin-inline-start: auto }
.foot { margin-top: .8rem; padding-top: .6rem; border-top: 1px solid #d0d9ca; font-size: .85rem }
@media print { :host { display: none } }
`;

function readinessBadges(thread) {
  return thread.statuses.map(status => {
    const qualifier = thread.qualifiers?.[status];
    const label = STATUS_LABELS[status] + (qualifier ? ' · ' + qualifier : '');
    return `<span class="status ${status}">${label}</span>`;
  }).join(' ');
}

function renderWorkshopMap() {
  const glance = document.querySelector('.glance');
  if (!glance) return;
  // Preserve links to the old collection viewer on the local server too,
  // where the workshop map cannot run an inline script.
  if (/[?&](group|item|plant)=/.test(location.search)) {
    location.replace(href('collection.html') + location.search + location.hash);
    return;
  }
  const cards = [...document.querySelectorAll('#threads .thread')];
  const threads = cards.map(card => {
    const thread = THREADS[card.id];
    if (thread) {
      const meta = card.querySelector('.meta');
      meta.querySelectorAll('.status').forEach(badge => badge.remove());
      meta.insertAdjacentHTML('afterbegin', readinessBadges(thread));
    }
    return thread;
  });
  const countStatus = status => threads.filter(thread => thread?.statuses.includes(status)).length;
  const candidates = countStatus('cand');
  const lessons = document.querySelectorAll('#learn .path a[href^="lab/#"]').length;
  const waves = document.querySelectorAll('#log .log > li').length;
  glance.innerHTML = `
    <li><strong>${cards.length}</strong> experiment threads</li>
    <li><strong>${countStatus('game')}</strong> threads with work in Cajas</li>
    <li><strong>${candidates}</strong> ${candidates === 1 ? 'thread' : 'threads'} awaiting a game trial</li>
    <li><strong>${lessons}</strong> interactive algorithm lessons</li>
    <li><strong>${waves}</strong> research waves</li>`;
  glance.hidden = false;
}

function panelHtml() {
  const prev = flat[(index - 1 + flat.length) % flat.length];
  const next = flat[(index + 1) % flat.length];
  const thread = current?.[2] && THREADS[current[2]];
  const now = current ? `<div class="now"><small>You are here</small><strong>${current[1]}</strong>
      ${thread ? `<span class="badges">${readinessBadges(thread)}</span><a href="${href('index.html#' + current[2])}">${thread.title} on the workshop map</a>` : ''}
      <div class="steps"><a href="${href(prev[0])}" rel="prev">‹ ${prev[1]}</a><a href="${href(next[0])}" rel="next">${next[1]} ›</a></div></div>` : '';
  const groups = PLACES.map(([title, items]) => `<h3>${title}</h3><ul>${items.map(([path, name, id]) =>
    `<li><a href="${href(path)}"${path === current?.[0] ? ' aria-current="page"' : ''}>${name}${id && THREADS[id] ? ` <span class="badges">${readinessBadges(THREADS[id])}</span>` : ''}</a></li>`).join('')}</ul>`).join('');
  return `${now}${groups}<p class="foot">Each experiment's lesson, evidence and game status are on the <a href="${href('index.html#threads')}">workshop map</a>.</p>`;
}

function mount() {
  renderWorkshopMap();
  const bar = document.querySelector('.taller-bar');
  const host = document.createElement('div');
  host.className = bar ? 'docked-host' : `floating ${position()}`;
  const shadow = host.attachShadow({ mode: 'open' });
  const label = current ? `${index + 1}/${flat.length}` : '';
  const prev = flat[(index - 1 + flat.length) % flat.length];
  const next = flat[(index + 1) % flat.length];
  shadow.innerHTML = `<style>${css}</style><div class="wrap">${bar
    ? '<button class="docked open" aria-expanded="false" aria-controls="panel">Experiments ▾</button>'
    : `<span class="pill">${current ? `<a class="step" href="${href(prev[0])}" aria-label="Previous: ${prev[1]}" title="Previous: ${prev[1]}">‹</a>` : ''}<button class="open" aria-expanded="false" aria-controls="panel">Experiments<small>${label}</small></button>${current ? `<a class="step" href="${href(next[0])}" aria-label="Next: ${next[1]}" title="Next: ${next[1]}">›</a>` : ''}</span>`}
    <div class="panel" id="panel" role="dialog" aria-label="Workshop experiments" hidden>${panelHtml()}</div></div>`;

  const open = shadow.querySelector('.open');
  const panel = shadow.querySelector('.panel');
  const toggle = show => {
    panel.hidden = !show;
    open.setAttribute('aria-expanded', String(show));
    panel.style.translate = '';
    if (show) {
      // Keep the panel on screen wherever the button sits.
      const box = panel.getBoundingClientRect();
      const shift = Math.max(0, box.right - (innerWidth - 8)) - Math.max(0, 8 - box.left);
      if (shift) panel.style.translate = `${-shift}px 0`;
    }
    if (show) { (panel.querySelector('[aria-current]') ?? panel.querySelector('a'))?.focus({ preventScroll: true }); panel.scrollTop = 0; }
  };
  open.addEventListener('click', event => { event.stopPropagation(); toggle(panel.hidden); });
  panel.addEventListener('click', event => {
    event.stopPropagation();
    const link = event.target.closest('a');
    if (link?.pathname === location.pathname && link.hash && !event.metaKey && !event.ctrlKey) toggle(false);
  });
  document.addEventListener('click', () => toggle(false));
  host.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) { toggle(false); open.focus(); event.stopPropagation(); }
  });
  // Keep viewer shortcuts (WASD, arrows) from firing while using the switcher.
  for (const type of ['keydown', 'keyup']) host.addEventListener(type, event => event.stopPropagation());

  if (bar) {
    const old = bar.querySelector('a[href$="#threads"]');
    if (old) old.replaceWith(host); else bar.querySelector('.taller-bar-brand')?.after(host);
  } else {
    document.body.append(host);
    narrow.addEventListener('change', () => { host.className = `floating ${position()}`; });
    // On pages that scroll, leave room so the last controls can scroll clear of the pill.
    const room = () => {
      if (document.documentElement.scrollHeight > innerHeight + 40 && parseFloat(getComputedStyle(document.body).paddingBottom) < 64) {
        document.body.style.paddingBottom = '4.5rem';
      }
    };
    addEventListener('load', room);
    setTimeout(room, 1500);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
