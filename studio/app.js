import { examples } from '../examples/catalog.js';
import { generateScene, isSceneSeed } from './scenes.js';
import { decodeImage, drawDifference, exportPng, fitSize, imageToPng, inspectSvg, previewSvg, svgBlob } from './svg.js';
import { showMesh, showModel } from './model-view.js';
import { growthMesh, selectGrowth, setupGrowth } from './plant-growth.js';

const byId = (id) => document.getElementById(id);
const viewport = byId('viewport');
const layout = byId('preview-layout');
const sourceField = byId('source');
const seedForm = byId('seed-form');
const seedField = byId('scene-seed');
const referenceFrame = byId('photo-frame');
const vectorFrame = byId('vector-frame');
const modelFrame = byId('model-frame');
const vectorImage = byId('vector-image');
const referenceImage = byId('reference-image');
const overlayImage = byId('overlay-image');
const differenceImage = byId('difference-image');
const assets = new Map(examples.map(asset => [asset.id, { ...asset }]));
const sceneTemplates = new Map();
const initialParams = new URLSearchParams(location.search);
const requestedExample = initialParams.get('example');
const requestedSeed = initialParams.get('seed');
const initialExample = assets.has(requestedExample) ? requestedExample : null;
const hiddenLayers = new Set();

let current;
let audit;
let vectorUrl;
let referenceUrl;
let referenceRatio = 1;
let mode = 'svg';
let sourceOpen = false;
let zoom = 100;
let selectionVersion = 0;
let referenceVersion = 0;
let renderVersion = 0;
let traceBusy = false;
let editTimer;
let saveTimer;

function status(message, error = false) {
  const element = byId('status');
  element.textContent = message;
  element.dataset.error = error;
}

const database = new Promise((resolve, reject) => {
  const opening = indexedDB.open('taller-del-paramo', 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore('workspace');
  opening.onsuccess = () => resolve(opening.result);
  opening.onerror = () => reject(opening.error);
});
database.catch(() => {});

async function restoreWorkspace() {
  const db = await database;
  const request = db.transaction('workspace').objectStore('workspace').get('current');
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveWorkspace, 130);
}

async function saveWorkspace() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  if (!current) return;
  const snapshots = [...assets.values()].filter(asset => asset.changed || !asset.url);
  const sceneSeeds = Object.fromEntries([...assets.values()]
    .filter(asset => asset.scene).map(asset => [asset.id, asset.seed]));
  try {
    const db = await database;
    const transaction = db.transaction('workspace', 'readwrite');
    transaction.objectStore('workspace').put({ snapshots, selected: current.id, sceneSeeds }, 'current');
    transaction.oncomplete = () => { byId('save-status').textContent = 'Saved in this browser'; };
    transaction.onerror = () => reportSaveError();
  } catch {
    reportSaveError();
  }
}

function reportSaveError() {
  byId('save-status').textContent = 'Local save unavailable';
  status('Browser storage is unavailable. Export the SVG to keep your changes.', true);
}

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '/studio/icons.svg#' + name);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

// Navigation ------------------------------------------------------------------------------------

const groups = [
  { id: 'drafts', label: 'Your drafts', test: asset => !asset.url },
  { id: 'landscapes', label: 'Seeded landscapes', test: asset => asset.scene && !asset.url.includes('/photo-scenes/') },
  { id: 'photos', label: 'Photo studies', test: asset => asset.url.includes('/photo-scenes/') },
  { id: 'insects', label: 'Insect motion', test: asset => asset.collection === 'insects' },
  { id: 'studies', label: 'Studies', test: asset => asset.collection !== 'plants' },
  { id: 'plants', label: 'Plants', test: asset => asset.collection === 'plants' },
];
const families = {
  polylepis: 'Polylepis', fern: 'Ferns', gynoxys: 'Gynoxys', puya: 'Puya', lupine: 'Lupines', macleania: 'Macleania',
  gentian: 'Gentians', gentianella: 'Gentianella', oreocallis: 'Oreocallis', clubmoss: 'Clubmoss', epidendrum: 'Orchids',
  hypochaeris: 'Hypochaeris', pedicularis: 'Pedicularis', cladonia: 'Lichens', valeriana: 'Valeriana',
  tillandsia: 'Tillandsia', eryngium: 'Eryngium', nothoscordum: 'Nothoscordum', gaultheria: 'Gaultheria',
  senecio: 'Senecio', nototriche: 'Nototriche',
};
const kinds = {
  all: () => true,
  scenes: asset => asset.collection !== 'plants',
  plants: asset => asset.collection === 'plants',
  animated: asset => asset.animated,
};
const recentKey = 'taller-del-paramo-recent';
const openKey = 'taller-del-paramo-open-groups';
const stored = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const openGroups = new Set(stored(openKey, ['drafts', 'recent', 'landscapes', 'photos', 'studies']));
let recent = stored(recentKey, []);
let navigationKey;
let ordered = [];

const fold = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const groupOf = asset => groups.find(group => group.test(asset));
const familyOf = asset => families[asset.id.split('-')[0]] ?? 'Páramo and ravine basics';

function filterState() {
  return {
    terms: fold(byId('asset-filter').value).split(/\s+/).filter(Boolean),
    kind: document.querySelector('input[name="asset-kind"]:checked').value,
  };
}

function matches(asset, { terms, kind }) {
  if (!kinds[kind](asset)) return false;
  const haystack = fold([asset.name, asset.detail, groupOf(asset).label, asset.collection === 'plants' ? familyOf(asset) : '',
    asset.reference?.name ?? '', asset.animated ? 'animated' : '', asset.scene ? 'seeded seed' : ''].join(' '));
  return terms.every(term => haystack.includes(term));
}

// Sections in display order; plants are sub-grouped by genus in the order the catalog introduces them.
function sections(filter) {
  return groups.map(group => {
    const items = [...assets.values()].filter(asset => groupOf(asset) === group && matches(asset, filter));
    if (group.id !== 'plants') return { group, items };
    const byFamily = new Map();
    for (const asset of items) {
      const family = familyOf(asset);
      byFamily.set(family, [...(byFamily.get(family) ?? []), asset]);
    }
    return { group, items: [...byFamily.values()].flat(), families: byFamily };
  }).filter(section => section.items.length);
}

function assetButton(asset) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'asset-button';
  button.dataset.id = asset.id;
  button.addEventListener('click', () => selectAsset(asset.id));
  const thumbnail = document.createElement('span');
  thumbnail.className = 'asset-icon';
  if (asset.url) {
    const image = document.createElement('img');
    Object.assign(image, { alt: '', loading: 'lazy', decoding: 'async', width: 38, height: 38 });
    image.src = asset.url;
    if (asset.collection !== 'plants') image.dataset.fit = 'cover';
    thumbnail.append(image);
  } else {
    thumbnail.append(icon('layers'));
  }
  const label = document.createElement('span');
  label.className = 'asset-label';
  const name = document.createElement('strong');
  const description = document.createElement('small');
  name.textContent = asset.name;
  description.textContent = asset.detail;
  label.append(name, description);
  button.append(thumbnail, label);
  if (asset.animated) {
    const badge = document.createElement('span');
    badge.className = 'asset-badge';
    badge.title = asset.scene ? 'Seeded animation' : 'Animated';
    badge.append(icon('replay'));
    badge.setAttribute('aria-label', badge.title);
    badge.setAttribute('role', 'img');
    button.append(badge);
  }
  return button;
}

function listOf(items) {
  const list = document.createElement('ul');
  list.className = 'asset-list';
  for (const asset of items) {
    const li = document.createElement('li');
    li.append(assetButton(asset));
    list.append(li);
  }
  return list;
}

function groupElement(id, label, count, filtering, body) {
  const details = document.createElement('details');
  details.className = 'asset-group';
  details.dataset.group = id;
  details.open = filtering || openGroups.has(id);
  const summary = document.createElement('summary');
  const title = document.createElement('span');
  title.textContent = label;
  const number = document.createElement('span');
  number.className = 'asset-group-count';
  number.textContent = count;
  summary.append(title, number, icon('chevron'));
  details.append(summary, ...body);
  details.addEventListener('toggle', () => {
    if (filtering) return;
    details.open ? openGroups.add(id) : openGroups.delete(id);
    localStorage.setItem(openKey, JSON.stringify([...openGroups]));
  });
  return details;
}

function buildNavigation() {
  const filter = filterState();
  const filtering = filter.terms.length > 0 || filter.kind !== 'all';
  const filterKey = JSON.stringify(filter);
  const key = JSON.stringify([filterKey, [...assets.keys()], filtering ? [] : recent]);
  if (key === navigationKey) return;
  // A new filter starts at the top of its results; other rebuilds keep the reader's place.
  const sameFilter = navigationKey?.startsWith(JSON.stringify([filterKey]).slice(0, -1));
  navigationKey = key;
  const nav = byId('asset-navigation');
  const select = byId('asset-select');
  const focusedId = nav.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  const scroll = nav.scrollTop;
  const found = sections(filter);
  ordered = found.flatMap(section => section.items);
  nav.replaceChildren();
  select.replaceChildren();

  const recentAssets = recent.map(id => assets.get(id)).filter(Boolean).slice(0, 5);
  if (!filtering && recentAssets.length > 1) {
    nav.append(groupElement('recent', 'Recent', recentAssets.length, false, [listOf(recentAssets)]));
  }
  for (const { group, items, families: byFamily } of found) {
    const body = byFamily
      ? [...byFamily].map(([family, members]) => {
        const block = document.createElement('div');
        block.className = 'asset-family';
        const heading = document.createElement('h3');
        heading.innerHTML = '<span></span><span class="asset-group-count"></span>';
        heading.firstChild.textContent = family;
        heading.lastChild.textContent = members.length;
        block.append(heading, listOf(members));
        return block;
      })
      : [listOf(items)];
    nav.append(groupElement(group.id, group.label, items.length, filtering, body));
    const choices = byFamily ? [...byFamily].map(([family, members]) => [`Plants · ${family}`, members]) : [[group.label, items]];
    for (const [label, members] of choices) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = label;
      for (const asset of members) optgroup.append(new Option(asset.name, asset.id));
      select.append(optgroup);
    }
  }
  if (!ordered.length) {
    const empty = document.createElement('p');
    empty.className = 'asset-empty';
    empty.textContent = 'No assets match. Clear the filter to see everything.';
    nav.append(empty);
  }
  const total = assets.size;
  byId('asset-count').textContent = filtering ? `${ordered.length} of ${total} assets` : `${total} assets`;
  byId('asset-filter').placeholder = `Filter ${total} assets`;
  nav.scrollTop = sameFilter ? scroll : 0;
  if (focusedId) nav.querySelector(`[data-id="${CSS.escape(focusedId)}"]`)?.focus();
}

function renderAssets({ reveal = true } = {}) {
  buildNavigation();
  const nav = byId('asset-navigation');
  for (const button of nav.querySelectorAll('.asset-button')) {
    button.setAttribute('aria-current', String(button.dataset.id === current?.id));
  }
  if (!current) return;
  byId('asset-select').value = current.id;
  // Open the current asset's section and keep its row in view.
  const row = nav.querySelector(`details:not([data-group="recent"]) [data-id="${CSS.escape(current.id)}"]`);
  const section = row?.closest('details');
  if (reveal && section && !section.open) section.open = true;
  if (reveal) row?.scrollIntoView({ block: 'nearest' });
  updateStepper();
}

function stepOrder() {
  // Step through the filtered list; if the current asset is filtered out, use everything.
  return ordered.includes(current) ? ordered : sections({ terms: [], kind: 'all' }).flatMap(section => section.items);
}

function updateStepper() {
  const order = stepOrder();
  const index = order.indexOf(current);
  const group = groupOf(current);
  const siblings = order.filter(asset => groupOf(asset) === group);
  const label = group.id === 'plants' ? familyOf(current) : group.label;
  const peers = group.id === 'plants' ? siblings.filter(asset => familyOf(asset) === label) : siblings;
  byId('asset-position').textContent = `${peers.indexOf(current) + 1} of ${peers.length} · ${label}`;
  byId('previous-asset').disabled = index <= 0;
  byId('next-asset').disabled = index === -1 || index >= order.length - 1;
}

function stepAsset(direction) {
  const order = stepOrder();
  const next = order[order.indexOf(current) + direction];
  if (next) selectAsset(next.id);
}

function recordRecent(id) {
  recent = [id, ...recent.filter(other => other !== id)].slice(0, 6);
  try { localStorage.setItem(recentKey, JSON.stringify(recent)); } catch {}
}

async function selectAsset(id, openSource = false) {
  const asset = assets.get(id);
  if (!asset) return;
  const version = ++selectionVersion;
  status('');
  if (asset.text === undefined) {
    try {
      let template = sceneTemplates.get(asset.url);
      if (!template) {
        const response = await fetch(asset.url);
        if (!response.ok) throw new Error('Could not load this example.');
        template = await response.text();
      }
      if (asset.scene) {
        sceneTemplates.set(asset.url, template);
        asset.text = await renderScene(template, asset, asset.seed);
      } else {
        asset.text = template;
      }
    } catch (error) {
      if (version === selectionVersion) status(error.message, true);
      return;
    }
  }
  if (version !== selectionVersion) return;

  clearTimeout(editTimer);
  current = asset;
  hiddenLayers.clear();
  zoom = 100;
  sourceOpen = openSource;
  sourceField.value = asset.text;
  sourceField.readOnly = Boolean(asset.scene);
  seedForm.hidden = !asset.scene;
  byId('edit-scene-copy').hidden = !asset.scene;
  if (asset.scene) seedField.value = asset.seed;
  updateSceneLocation();
  recordRecent(asset.id);
  document.title = asset.name + ' · Taller del Páramo';
  byId('asset-title').textContent = asset.name;
  byId('asset-subtitle').textContent = asset.detail;
  byId('model-mode').hidden = !asset.model;
  if (mode !== 'svg' && !(mode === 'model' ? asset.model : asset.reference)) setMode('svg');
  selectGrowth(asset);
  renderAssets();
  refreshSvg(true);
  updateReference();
  scheduleSave();
  if (openSource) sourceField.focus();
}

function updateSceneLocation() {
  const url = new URL(location.href);
  if (current.url) url.searchParams.set('example', current.id);
  else url.searchParams.delete('example');
  if (current.scene) url.searchParams.set('seed', current.seed);
  else url.searchParams.delete('seed');
  history.replaceState(history.state, '', url);
}

// Some scenes render from a binary data file (the DEM grid); fetch each file once.
const sceneDataFiles = new Map();
function sceneData(asset) {
  if (!asset.data) return undefined;
  if (!sceneDataFiles.has(asset.data)) {
    sceneDataFiles.set(asset.data, fetch(asset.data).then(response => {
      if (!response.ok) throw new Error('Could not load the data for this scene.');
      return response.arrayBuffer();
    }).catch(error => { sceneDataFiles.delete(asset.data); throw error; }));
  }
  return sceneDataFiles.get(asset.data);
}

const insectSources = new Map();
function insectSource(url) {
  if (!insectSources.has(url)) {
    insectSources.set(url, fetch(url).then(response => {
      if (!response.ok) throw new Error('Could not load an insect for this scene.');
      return response.text();
    }).catch(error => { insectSources.delete(url); throw error; }));
  }
  return insectSources.get(url);
}

async function renderScene(template, asset, seed) {
  const [data, insects] = await Promise.all([
    sceneData(asset),
    Promise.all((asset.insects ?? []).map(async placement => ({ ...placement, source: await insectSource(placement.url) }))),
  ]);
  return generateScene(template, asset.scene, seed, data, { name: asset.name, insects });
}

async function applySceneSeed(seed) {
  const asset = current;
  if (!asset?.scene || !isSceneSeed(seed)) return;
  const version = ++selectionVersion;
  try {
    const text = await renderScene(sceneTemplates.get(asset.url), asset, seed);
    if (version !== selectionVersion) return;
    asset.text = text;
    asset.seed = seed;
    seedField.value = seed;
    sourceField.value = text;
    updateSceneLocation();
    refreshSvg();
    scheduleSave();
    status(`Generated seed ${seed}.`);
  } catch {
    if (version === selectionVersion) status('Could not generate this scene.', true);
  }
}

function refreshSvg(rebuildLayers = true) {
  const text = current.text;
  try {
    audit = inspectSvg(text);
    sourceField.removeAttribute('aria-invalid');
    status('');
  } catch (error) {
    audit = undefined;
    sourceField.setAttribute('aria-invalid', 'true');
    status(error.message, true);
  }

  const oldUrl = vectorUrl;
  vectorUrl = audit ? URL.createObjectURL(svgBlob(previewSvg(audit, hiddenLayers))) : undefined;
  if (vectorUrl) vectorImage.src = vectorUrl;
  else vectorImage.removeAttribute('src');
  if (oldUrl) URL.revokeObjectURL(oldUrl);

  if (rebuildLayers) renderAudit();
  renderView();
}

function renderAudit() {
  byId('layer-count').textContent = audit?.layers.length ?? '0';
  byId('path-count').textContent = audit?.paths.toLocaleString() ?? '—';
  byId('raster-count').textContent = audit?.rasters.toLocaleString() ?? '—';
  const size = svgBlob(current.text).size;
  byId('byte-count').textContent = size >= 1024 ? (size / 1024).toFixed(1) + ' KB' : size + ' B';
  byId('canvas-dimensions').textContent = audit?.dimensions.map(value => Number(value.toPrecision(6))).join(' × ') ?? '—';
  for (const control of document.querySelectorAll('[data-export]')) control.disabled = !audit;

  const layerList = byId('layers');
  layerList.replaceChildren();
  byId('no-layers').hidden = Boolean(audit?.layers.length);
  for (const layer of audit?.layers ?? []) {
    const label = document.createElement('label');
    label.className = 'layer-row';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = !hiddenLayers.has(layer.index);
    box.addEventListener('change', () => {
      if (box.checked) hiddenLayers.delete(layer.index);
      else hiddenLayers.add(layer.index);
      refreshSvg(false);
    });
    const name = document.createElement('span');
    name.textContent = layer.name;
    label.append(box, name);
    layerList.append(label);
  }

  const warnings = byId('audit-messages');
  warnings.replaceChildren();
  for (const warning of audit?.warnings ?? []) {
    const li = document.createElement('li');
    li.textContent = warning;
    warnings.append(li);
  }

  const palette = byId('palette');
  palette.replaceChildren();
  for (const color of audit?.palette ?? []) {
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.setProperty('--swatch', color);
    swatch.title = color;
    swatch.setAttribute('aria-label', color);
    swatch.setAttribute('role', 'img');
    palette.append(swatch);
  }
}

async function updateReference() {
  const version = ++referenceVersion;
  const reference = current.reference;
  if (referenceUrl?.startsWith('blob:')) URL.revokeObjectURL(referenceUrl);
  referenceUrl = reference?.blob ? URL.createObjectURL(reference.blob) : reference?.url;
  const thumbnail = byId('reference-thumb');
  byId('show-reference').hidden = !reference;
  byId('reference-name').textContent = [reference?.name, reference?.credit].filter(Boolean).join(' · ') || 'Attach an image to compare or trace.';
  const sourceLink = byId('reference-source');
  const provenance = reference?.source;
  sourceLink.hidden = !provenance;
  if (provenance) sourceLink.href = provenance;
  byId('reference-source-label').textContent = reference?.sourceLabel ?? 'Photo source';
  byId('trace-controls').hidden = !reference;
  byId('trace').disabled = traceBusy || !reference;
  for (const input of document.querySelectorAll('input[name="view"]')) {
    input.disabled = !['svg', 'model'].includes(input.value) && !reference;
  }
  if (referenceUrl) {
    thumbnail.src = referenceUrl;
    referenceImage.src = referenceUrl;
    overlayImage.src = referenceUrl;
    try {
      const image = await decodeImage(referenceUrl);
      if (version !== referenceVersion) return;
      referenceRatio = image.naturalWidth / image.naturalHeight;
    } catch {
      if (version !== referenceVersion) return;
      status('The reference image could not be displayed.', true);
    }
  } else {
    for (const image of [thumbnail, referenceImage, overlayImage]) image.removeAttribute('src');
    referenceRatio = 1;
  }
  renderView();
}

function setMode(value) {
  mode = value;
  const input = document.querySelector(`input[name="view"][value="${value}"]`);
  input.checked = true;
  sourceOpen = false;
  zoom = 100;
  renderView();
}

function sizeBoards() {
  if (sourceOpen || !viewport.clientWidth) return;
  const compare = mode === 'compare';
  const ratio = mode === 'model' ? 1 : mode === 'reference' ? referenceRatio : (audit?.ratio || referenceRatio);
  viewport.dataset.aspect = ratio >= 1.7 ? 'wide' : 'standard';
  const availableWidth = Math.max(1, (viewport.clientWidth - (compare ? 52 : 36)) / (compare ? 2 : 1));
  const availableHeight = Math.max(1, viewport.clientHeight - (compare || ['overlay', 'difference', 'model'].includes(mode) ? 61 : 36));
  const [width, height] = fitSize(ratio, availableWidth, availableHeight);
  layout.style.setProperty('--board-width', Math.max(1, width * zoom / 100) + 'px');
  layout.style.setProperty('--board-height', Math.max(1, height * zoom / 100) + 'px');
  byId('zoom-fit').textContent = zoom === 100 ? 'Fit' : zoom + '%';
  byId('zoom-in').disabled = zoom >= 300;
  byId('zoom-out').disabled = zoom <= 50;
}

async function renderView() {
  const version = ++renderVersion;
  byId('source-view').setAttribute('aria-pressed', String(sourceOpen));
  byId('source-panel').hidden = !sourceOpen;
  byId('replay-motion').hidden = !audit?.animated || sourceOpen || ['reference', 'difference', 'model'].includes(mode);
  byId('zoom-controls').hidden = sourceOpen;
  viewport.hidden = sourceOpen;
  byId('opacity-control').hidden = sourceOpen || mode !== 'overlay';
  if (sourceOpen) return;

  layout.dataset.mode = mode;
  modelFrame.hidden = mode !== 'model';
  if (mode === 'model') {
    vectorFrame.hidden = referenceFrame.hidden = true;
    byId('canvas-message').hidden = true;
    sizeBoards();
    const asset = current;
    try {
      // Plants with growth settings show the plant as currently set; others show their GLB.
      const extras = asset.growth
        ? await showMesh(byId('model-canvas'), await growthMesh(asset), asset.id)
        : await showModel(byId('model-canvas'), asset.model);
      if (version !== renderVersion) return;
      const height = extras.heightMetres ? ` · ${extras.heightMetres < 1 ? Math.round(extras.heightMetres * 100) + ' cm' : extras.heightMetres.toFixed(2) + ' m'} tall` : '';
      byId('model-caption').textContent = `3D model${height} · drag or use the arrow keys to turn it, + and − to zoom, 0 to reset`;
      byId('model-canvas').setAttribute('aria-label', `3D model of ${asset.name}`);
    } catch (error) {
      if (version === renderVersion) status(error.message, true);
    }
    return;
  }
  const showVector = Boolean(audit && mode !== 'reference');
  const showReference = Boolean(referenceUrl && (mode === 'compare' || mode === 'reference'));
  vectorFrame.hidden = !showVector;
  referenceFrame.hidden = !showReference;
  overlayImage.hidden = mode !== 'overlay';
  vectorImage.hidden = mode === 'difference';
  differenceImage.hidden = mode !== 'difference';
  const canvasMessage = byId('canvas-message');
  canvasMessage.hidden = showVector || showReference;
  canvasMessage.textContent = audit ? 'Attach a reference image to compare.' : 'Fix the SVG markup to restore the preview.';
  const caption = byId('vector-caption');
  caption.textContent = { overlay: 'Overlay', difference: 'Pixel difference' }[mode] ?? 'SVG';

  sizeBoards();
  if (mode !== 'difference' || !showVector || !referenceUrl) return;

  const still = audit.animated ? URL.createObjectURL(svgBlob(previewSvg(audit, hiddenLayers, { still: true }))) : null;
  try {
    const [vector, reference] = await Promise.all([decodeImage(still ?? vectorUrl), decodeImage(referenceUrl)]);
    if (version !== renderVersion) return;
    const difference = drawDifference(differenceImage, vector, reference, audit.ratio);
    caption.textContent = `Pixel difference · ${difference.toFixed(1)}% mean RGB difference`;
  } catch {
    if (version === renderVersion) status('Could not calculate the image difference.', true);
  } finally {
    if (still) URL.revokeObjectURL(still);
  }
}

function createAsset(name, detail, text, reference, { showSource = false, select = true } = {}) {
  const id = crypto.randomUUID();
  const file = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'artwork';
  assets.set(id, { id, name, detail, file, text, reference, changed: true });
  if (select) selectAsset(id, showSource);
  else {
    renderAssets();
    scheduleSave();
  }
}

function blankSvg() {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">\n  <title>Untitled artwork</title>\n  <g id="artwork" aria-label="Artwork">\n    \n  </g>\n</svg>\n';
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function requestSvg(url, blob) {
  const response = await fetch(url, { method: 'POST', body: blob });
  if (!response.ok) throw new Error(await response.text());
  return response.text();
}

byId('asset-select').addEventListener('change', (event) => selectAsset(event.target.value));
byId('new-svg').addEventListener('click', () => createAsset('Untitled artwork', 'SVG draft', blankSvg(), null, { showSource: true }));
byId('import-svg').addEventListener('click', () => byId('svg-file').click());
byId('attach-reference').addEventListener('click', () => byId('image-file').click());
byId('show-reference').addEventListener('click', () => {
  setMode('reference');
  viewport.focus();
});

byId('svg-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 3 * 1024 * 1024) throw new Error('Choose an SVG up to 3 MB.');
    const text = await file.text();
    inspectSvg(text);
    createAsset(file.name.replace(/\.svg$/i, ''), 'Imported SVG', text, null);
  } catch (error) {
    status(error.message, true);
  }
});

byId('image-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  const asset = current;
  event.target.value = '';
  if (!file || !asset) return;
  let url;
  try {
    if (!/^(image\/(png|jpeg|webp|avif|gif|bmp))$/i.test(file.type)) {
      throw new Error('Choose a PNG, JPEG, WebP, AVIF, GIF or BMP reference.');
    }
    if (file.size > 24 * 1024 * 1024) throw new Error('Choose an image up to 24 MB.');
    url = URL.createObjectURL(file);
    await decodeImage(url);
    asset.reference = { name: file.name, blob: file };
    asset.changed = true;
    if (asset === current) {
      updateReference();
      status('Reference attached.');
    }
    scheduleSave();
  } catch (error) {
    status(error.message, true);
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
});

document.querySelectorAll('input[name="view"]').forEach(input =>
  input.addEventListener('change', () => setMode(input.value)));
setupGrowth({
  // A changed setting shows the regrown plant in the 3D view.
  preview() { if (mode === 'model' && !sourceOpen) renderView(); else setMode('model'); },
  // After a save the server has rewritten master.svg; reload it.
  async saved(target) { target.text = undefined; if (current === target) await selectAsset(target.id); },
  error(message) { status(message, true); },
});
document.querySelectorAll('input[name="theme"]').forEach(input =>
  input.addEventListener('change', () => { viewport.dataset.theme = input.value; }));

byId('replay-motion').addEventListener('click', () => refreshSvg(false));
byId('previous-asset').addEventListener('click', () => stepAsset(-1));
byId('next-asset').addEventListener('click', () => stepAsset(1));
byId('asset-filter').addEventListener('input', () => renderAssets({ reveal: false }));
byId('asset-filter').addEventListener('keydown', event => {
  if (event.key === 'Escape' && event.target.value) {
    event.target.value = '';
    renderAssets();
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    byId('asset-navigation').querySelector('details[open] .asset-button')?.focus();
  } else if (event.key === 'Enter' && ordered[0]) {
    selectAsset(ordered[0].id);
  }
});
document.querySelectorAll('input[name="asset-kind"]').forEach(input => input.addEventListener('change', () => renderAssets({ reveal: false })));
// Arrow keys move through the visible rows; Home and End jump to the ends.
byId('asset-navigation').addEventListener('keydown', event => {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) || !event.target.matches('.asset-button')) return;
  const rows = [...event.currentTarget.querySelectorAll('details[open] > ul .asset-button, details[open] .asset-family .asset-button')];
  const index = rows.indexOf(event.target);
  const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: rows.length - 1 }[event.key];
  if (event.key === 'ArrowUp' && index === 0) byId('asset-filter').focus();
  else rows[Math.max(0, Math.min(rows.length - 1, target))]?.focus();
  event.preventDefault();
});
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
  if (event.key === '[' || event.key === ']') {
    stepAsset(event.key === ']' ? 1 : -1);
    event.preventDefault();
  } else if (event.key === '/') {
    byId('asset-filter').focus();
    event.preventDefault();
  }
});
seedForm.addEventListener('submit', event => {
  event.preventDefault();
  applySceneSeed(seedField.valueAsNumber);
});
byId('shuffle-seed').addEventListener('click', () => {
  const [seed] = crypto.getRandomValues(new Uint32Array(1));
  applySceneSeed(seed === current.seed ? (seed + 1) >>> 0 : seed);
});
byId('edit-scene-copy').addEventListener('click', () => {
  if (!current?.scene) return;
  createAsset(`${current.name} · seed ${current.seed}`, 'Scene draft', current.text, current.reference, { showSource: true });
});
byId('source-view').addEventListener('click', () => {
  if (!current) return;
  sourceOpen = !sourceOpen;
  renderView();
  if (sourceOpen) sourceField.focus();
});
sourceField.addEventListener('input', () => {
  if (!current || current.scene) return;
  current.text = sourceField.value;
  current.changed = true;
  clearTimeout(editTimer);
  editTimer = setTimeout(() => {
    hiddenLayers.clear();
    refreshSvg();
  }, 180);
  scheduleSave();
});
byId('copy-source').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(sourceField.value);
    status('SVG source copied.');
  } catch {
    sourceField.select();
    status('Source selected. Copy it with your keyboard.');
  }
});

byId('opacity').addEventListener('input', (event) => {
  byId('opacity-value').textContent = event.target.value + '%';
  layout.style.setProperty('--opacity', event.target.valueAsNumber / 100);
});
for (const [name, update] of [['zoom-out', value => value - 25], ['zoom-in', value => value + 25], ['zoom-fit', () => 100]]) {
  byId(name).addEventListener('click', () => {
    zoom = Math.max(50, Math.min(300, update(zoom)));
    sizeBoards();
  });
}
new ResizeObserver(sizeBoards).observe(viewport);

byId('trace').addEventListener('click', async () => {
  if (!current?.reference || traceBusy) return;
  const origin = current;
  const reference = current.reference;
  const preset = byId('trace-preset').value;
  // Keep this operation independent of later asset selections and URL revocation.
  const url = reference.blob ? URL.createObjectURL(reference.blob) : reference.url;
  traceBusy = true;
  byId('trace').disabled = true;
  byId('trace').lastChild.textContent = ' Tracing…';
  try {
    const png = await imageToPng(await decodeImage(url), preset === 'detailed' ? 720 : 480);
    const text = await requestSvg('/api/trace?preset=' + preset, png);
    inspectSvg(text);
    const name = origin.name + ' · ' + preset + ' trace';
    const select = current === origin;
    if (select) setMode('svg');
    createAsset(name, 'VTracer draft', text, reference, { select });
    status('Trace saved as a separate asset.');
  } catch (error) {
    status(error.message, true);
  } finally {
    if (reference.blob) URL.revokeObjectURL(url);
    traceBusy = false;
    byId('trace').disabled = !current.reference;
    byId('trace').lastChild.textContent = ' Trace';
  }
});

document.querySelectorAll('[data-export]').forEach(button => button.addEventListener('click', async () => {
  if (!current) return;
  const { text, scene, seed } = current;
  const file = scene ? `${current.file}-seed-${seed}` : current.file;
  byId('exports').open = false;
  byId('exports').querySelector('summary').focus();
  try {
    const parsed = inspectSvg(text);
    const exportSource = parsed.addedNamespace ? previewSvg(parsed, []) : text;
    if (button.dataset.export === 'master') download(svgBlob(exportSource), file + '.svg');
    if (button.dataset.export === 'optimized') {
      const optimized = await requestSvg('/api/optimize', svgBlob(exportSource));
      download(svgBlob(optimized), file + '.optimized.svg');
    }
    if (button.dataset.export === 'png') download(await exportPng(text, parsed.ratio), file + '.png');
    status('Export ready.');
  } catch (error) {
    status(error.message, true);
  }
}));

byId('exports').addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !event.currentTarget.open) return;
  event.currentTarget.open = false;
  event.currentTarget.querySelector('summary').focus();
});
document.addEventListener('click', event => {
  const exports = byId('exports');
  if (!exports.contains(event.target)) exports.open = false;
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && saveTimer) saveWorkspace();
});

let previous;
let restoreFailed = false;
try {
  previous = await restoreWorkspace();
  for (const asset of previous?.snapshots ?? []) assets.set(asset.id, asset);
} catch {
  restoreFailed = true;
}
const linkedSeed = /^\d{1,10}$/.test(requestedSeed ?? '') ? Number(requestedSeed) : NaN;
for (const asset of assets.values()) {
  if (!asset.scene) continue;
  const savedSeed = previous?.sceneSeeds?.[asset.id];
  if (isSceneSeed(savedSeed)) asset.seed = savedSeed;
  if (asset.id === initialExample && isSceneSeed(linkedSeed)) asset.seed = linkedSeed;
  asset.text = undefined;
}
await selectAsset(initialExample ?? (assets.has(previous?.selected) ? previous.selected : 'puya-clava-herculis'));
if (restoreFailed) reportSaveError();
