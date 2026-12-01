import { examples } from './examples/catalog.js';
import { showModel } from './studio/model-view.js';

function groupOf(asset) {
  if (asset.collection) return asset.collection;
  if (asset.id === 'study') return 'plants';
  if (['dragonfly', 'lady-beetle'].includes(asset.id)) return 'insects';
  if (['cuenca-cathedral', 'cuenca-tram', 'blue-footbridge'].includes(asset.id)) return 'studies';
  return 'landscapes';
}

const params = new URLSearchParams(location.search);
const requested = examples.find(asset => asset.id === (params.get('item') ?? params.get('plant')));
const group = requested ? groupOf(requested) : params.get('group');
const links = [...document.querySelectorAll('nav a[href^="?group="]')];
const current = links.find(link => link.search === '?group=' + group) ?? links[0];
current.setAttribute('aria-current', 'page');
document.querySelector('h1').textContent = current.textContent;
const entries = examples.filter(asset => current.search === '?group=' + groupOf(asset));
const asset = requested ?? entries.find(item => item.id === 'puya-clava-herculis') ?? entries[0];
const picker = document.querySelector('#item');
for (const entry of entries) picker.add(new Option(entry.name, entry.id));
picker.value = asset.id;
document.title = asset.name + ' · Taller del Páramo';

const canvas = document.querySelector('#model');
const image = document.querySelector('#illustration');
const status = document.querySelector('#status');
const download = document.querySelector('#download');
const replay = document.querySelector('#replay');

async function read(path, binary = false) {
  const response = await fetch('.' + path);
  if (!response.ok) throw new Error('Could not load ' + path);
  return binary ? response.arrayBuffer() : response.text();
}

async function artwork() {
  if (!asset.scene) return '.' + asset.url;
  const [{ generateScene }, template, data, insects] = await Promise.all([
    import('./studio/scenes.js'),
    read(asset.url),
    asset.data && read(asset.data, true),
    Promise.all((asset.insects ?? []).map(async placement => ({
      ...placement, source: await read(placement.url),
    }))),
  ]);
  const svg = generateScene(template, asset.scene, asset.seed, data, { name: asset.name, insects });
  return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
}

try {
  if (asset.model) {
    const edit = document.querySelector('#edit');
    edit.href = './plant-studio.html?plant=' + encodeURIComponent(asset.id);
    edit.hidden = false;
    canvas.hidden = false;
    canvas.setAttribute('aria-label', asset.name + ' in 3D');
    download.href = '.' + asset.model;
    download.textContent = 'Download GLB';
    try {
      await showModel(canvas, download.href);
      status.textContent = 'Drag or use the arrow keys to rotate. Use + and − to zoom.';
    } catch {
      canvas.hidden = true;
      image.src = '.' + asset.url;
      image.alt = asset.name;
      image.hidden = false;
      status.textContent = 'The 3D view could not open. Showing the botanical illustration.';
    }
  } else {
    image.src = await artwork();
    await image.decode();
    image.alt = asset.name;
    image.hidden = false;
    download.href = image.src;
    download.download = asset.file + '.svg';
    status.textContent = asset.detail;
    replay.hidden = !asset.animated;
    replay.addEventListener('click', () => location.reload());
  }
  download.hidden = false;
} catch {
  status.textContent = 'This artwork could not load. Reload the page to try again.';
}
