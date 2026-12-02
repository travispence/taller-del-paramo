import { examples } from './examples/catalog.js';
import { showModel } from './studio/model-view.js';

const GROUPS = { plants: 'Plants', insects: 'Insects', landscapes: 'Landscapes', studies: 'Built environment' };

function groupOf(asset) {
  if (asset.collection) return asset.collection;
  if (asset.id === 'study') return 'plants';
  if (['dragonfly', 'lady-beetle'].includes(asset.id)) return 'insects';
  if (['cuenca-cathedral', 'cuenca-tram', 'blue-footbridge'].includes(asset.id)) return 'studies';
  return 'landscapes';
}

// Items that belong to an experiment thread on the workshop map.
function threadOf(asset) {
  if (asset.id.startsWith('puya-clava-herculis')) return ['puya', 'Woolly Puya', 'The field-photo comparison and woodland walk for this plant.'];
  if (asset.id.startsWith('polylepis')) return ['polylepis', 'Polylepis woodland', 'Stage studies, the forest walk and the grove in Cajas.'];
  if (/^gynoxys-(miniphylla|buxifolia)/.test(asset.id)) return ['tucshi', 'Tucshi shrubs', 'Compact shoot study against field photographs.'];
  if (asset.model) return ['plant-library', 'Plant library', 'How the regrowable plants reach the Botanical Walk in Cajas.'];
  return null;
}

const $ = id => document.getElementById(id);
const canvas = $('model');
const image = $('illustration');
const figure = $('figure');
const status = $('status');
const picker = $('item');
const download = $('download');
const edit = $('edit');
const replay = $('replay');
const compare = $('compare');
const reference = $('reference');
const tabs = [...document.querySelectorAll('nav a[href^="?group="]')];

let group = null;
let entries = [];
let asset = null;
let token = 0;
let blobUrl = null;

for (const tab of tabs) {
  const key = new URLSearchParams(tab.search).get('group');
  const count = document.createElement('small');
  count.textContent = examples.filter(item => groupOf(item) === key).length;
  tab.append(count);
  tab.addEventListener('click', event => {
    event.preventDefault();
    if (key !== group) show(defaultOf(key));
  });
}

function defaultOf(key) {
  const list = examples.filter(item => groupOf(item) === key);
  return list.find(item => item.id === 'puya-clava-herculis') ?? list[0];
}

function setGroup(key) {
  group = key;
  entries = examples.filter(item => groupOf(item) === key);
  for (const tab of tabs) {
    if (tab.search === '?group=' + key) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  $('group-name').textContent = GROUPS[key];
  $('browse-heading').textContent = `All ${GROUPS[key].toLowerCase()} (${entries.length})`;
  picker.replaceChildren(...entries.map(item => new Option(item.name, item.id)));
  const thumbs = entries.map(item => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.id = item.id;
    if (item.scene) {
      const tile = document.createElement('span');
      tile.className = 'scene';
      tile.textContent = item.name[0];
      tile.setAttribute('aria-hidden', 'true');
      button.append(tile);
    } else {
      const thumb = new Image();
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.alt = '';
      thumb.src = '.' + item.url;
      button.append(thumb);
    }
    const label = document.createElement('span');
    label.textContent = item.name;
    button.append(label);
    if (item.model || item.animated) {
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = [item.model && '3D', item.animated && 'Animated'].filter(Boolean).join(' · ');
      button.append(badge);
    }
    button.addEventListener('click', () => {
      show(item);
      $('name').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    li.append(button);
    return li;
  });
  $('thumbs').replaceChildren(...thumbs);
}

async function read(path, binary = false) {
  const response = await fetch('.' + path);
  if (!response.ok) throw new Error('Could not load ' + path);
  return binary ? response.arrayBuffer() : response.text();
}

async function artwork(item, fresh = false) {
  if (!item.scene) return '.' + item.url + (fresh ? '?replay=' + Date.now() : '');
  const [{ generateScene }, template, data, insects] = await Promise.all([
    import('./studio/scenes.js'),
    read(item.url),
    item.data && read(item.data, true),
    Promise.all((item.insects ?? []).map(async placement => ({
      ...placement, source: await read(placement.url),
    }))),
  ]);
  const svg = generateScene(template, item.scene, item.seed, data, { name: item.name, insects });
  return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
}

function step(offset) {
  const at = entries.indexOf(asset);
  return entries[(at + offset + entries.length) % entries.length];
}

function describe() {
  const at = entries.indexOf(asset);
  const prev = step(-1), next = step(1);
  $('name').textContent = asset.name;
  document.title = asset.name + ' · Taller del Páramo';
  $('detail').textContent = asset.detail ?? '';
  picker.value = asset.id;
  $('position').textContent = `${at + 1} of ${entries.length}`;
  for (const [link, item] of [[$('prev'), prev], [$('next'), next]]) {
    link.href = '?item=' + encodeURIComponent(item.id);
    link.querySelector('span').textContent = item.name;
    link.setAttribute('aria-label', (link.id === 'prev' ? 'Previous: ' : 'Next: ') + item.name);
  }
  for (const button of $('thumbs').querySelectorAll('button')) {
    button.setAttribute('aria-current', String(button.dataset.id === asset.id));
  }
  const thread = threadOf(asset);
  $('thread').hidden = !thread;
  if (thread) {
    $('thread').replaceChildren();
    const link = document.createElement('a');
    link.href = './#' + thread[0];
    link.textContent = thread[1] + ' on the workshop map';
    $('thread').append(link, document.createElement('br'), thread[2]);
  }
  edit.hidden = !asset.model;
  if (asset.model) edit.href = './plant-studio.html?plant=' + encodeURIComponent(asset.id);
  replay.hidden = !asset.animated;
  compare.hidden = !asset.reference;
  if (!asset.reference) setCompare(false);
  else if (compare.getAttribute('aria-pressed') === 'true') setCompare(true);
  history.replaceState(null, '', '?item=' + encodeURIComponent(asset.id));
}

function setCompare(on) {
  compare.setAttribute('aria-pressed', String(on));
  compare.textContent = on ? 'Hide field photo' : 'Compare with field photo';
  reference.hidden = !on;
  figure.classList.toggle('compare', on);
  if (on && asset.reference) {
    $('reference-image').src = '.' + asset.reference.url;
    $('reference-image').alt = asset.reference.name;
    $('reference-caption').textContent = asset.reference.name + (asset.reference.credit ? ' · ' + asset.reference.credit : '');
  }
}

async function show(item, { fresh = false } = {}) {
  const mine = ++token;
  asset = item;
  if (groupOf(item) !== group) setGroup(groupOf(item));
  describe();
  figure.setAttribute('aria-busy', 'true');
  status.textContent = 'Loading ' + item.name + '…';
  try {
    if (item.model) {
      download.href = '.' + item.model;
      download.download = item.file + '.glb';
      download.textContent = 'Download GLB';
      try {
        await showModel(canvas, '.' + item.model);
        if (mine !== token) return;
        image.hidden = true;
        canvas.hidden = false;
        canvas.setAttribute('aria-label', item.name + ' in 3D');
        status.textContent = 'Drag or use the arrow keys to rotate. Use + and − to zoom.';
      } catch {
        if (mine !== token) return;
        canvas.hidden = true;
        image.src = '.' + item.url;
        image.alt = item.name;
        image.hidden = false;
        status.textContent = 'The 3D view could not open. Showing the botanical illustration.';
      }
    } else {
      const src = await artwork(item, fresh);
      const next = new Image();
      next.src = src;
      await next.decode().catch(() => {});
      if (mine !== token) { if (src.startsWith('blob:')) URL.revokeObjectURL(src); return; }
      image.src = src;
      image.alt = item.name;
      canvas.hidden = true;
      image.hidden = false;
      if (blobUrl && blobUrl !== src) URL.revokeObjectURL(blobUrl);
      blobUrl = src.startsWith('blob:') ? src : null;
      download.href = src;
      download.download = item.file + '.svg';
      download.textContent = 'Download SVG';
      status.textContent = item.detail ?? item.name;
    }
    download.hidden = false;
  } catch {
    if (mine === token) status.textContent = 'This artwork could not load. Choose it again to retry.';
  } finally {
    if (mine === token) figure.removeAttribute('aria-busy');
  }
}

picker.addEventListener('change', () => show(entries.find(item => item.id === picker.value)));
for (const [id, offset] of [['prev', -1], ['next', 1]]) {
  $(id).addEventListener('click', event => { event.preventDefault(); show(step(offset)); });
}
replay.addEventListener('click', () => show(asset, { fresh: true }));
compare.addEventListener('click', () => setCompare(compare.getAttribute('aria-pressed') !== 'true'));
addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('input, select, textarea')) return;
  if (event.key === '[' || event.code === 'BracketLeft') show(step(-1));
  else if (event.key === ']' || event.code === 'BracketRight') show(step(1));
});

const params = new URLSearchParams(location.search);
const requested = examples.find(item => item.id === (params.get('item') ?? params.get('plant')));
const startGroup = requested ? groupOf(requested) : (GROUPS[params.get('group')] ? params.get('group') : 'plants');
show(requested ?? defaultOf(startGroup));
