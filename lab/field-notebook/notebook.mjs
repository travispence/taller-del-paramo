import { records } from './records.mjs';
import {
  comparisonFromQuery, comparisonQuery, contain, defaults,
  landmarkPoint, overlayPlacement, ranges, readComparison
} from './comparison.mjs';

const get = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const record = records.find(item => item.id === params.get('case')) ?? records[0];
const storageKey = 'taller.field-notebook.v1.' + record.id;
const frame = record.reference.size;
const photoPlacement = contain(frame, record.reference.size);
const artPlacement = contain(frame, record.artwork.size);

function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {};
  } catch {
    return {};
  }
}

const sharedState = comparisonFromQuery(params);
let state = sharedState ?? readComparison(loadLocal());
if (params.has('case') && params.get('case') !== record.id) {
  setStatus('That record could not be found.');
}

function caseLink(id) {
  const url = new URL(location.pathname, location.href);
  url.searchParams.set('case', id);
  return url;
}

function shareUrl() {
  const url = caseLink(record.id);
  url.search = comparisonQuery(record.id, state);
  return url;
}

function setStatus(message) {
  const status = get('status');
  status.hidden = !message;
  status.textContent = message;
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    setStatus('Browser storage is unavailable. Copy the comparison link to keep these settings.');
  }
  // A shared URL stays self-contained after edits, including on reload.
  if (sharedState) history.replaceState(null, '', shareUrl());
  if (!get('share-link').hidden) get('share-link').value = shareUrl();
}

for (const item of records) {
  const link = document.createElement('a');
  link.textContent = item.shortTitle ?? item.title;
  link.href = caseLink(item.id);
  if (item.id === record.id) link.setAttribute('aria-current', 'page');
  get('cases').append(link);
}

document.title = record.title + ' · Field Notebook · Taller del Páramo';
get('record-title').textContent = record.title;
get('setting').textContent = record.setting;
for (const key of ['recorded', 'inferred', 'artistic', 'unknown']) {
  get(key).textContent = record[key] ?? '';
  get(key).parentElement.hidden = !record[key];
}
get('photo-link').textContent = record.reference.caption;
get('photo-link').href = record.reference.src;
get('art-link').textContent = record.artwork.caption;
get('art-link').href = record.artwork.src;
get('overlay-caption').textContent = record.artwork.mode === 'trace'
  ? 'Native crop alignment · photograph and trace share the same frame'
  : 'Two-landmark alignment · compares part of the flower head in image space';

get('credit').append('Photograph by ' + record.reference.credit + '. Reuse terms vary by asset. See the ');
const creditLink = document.createElement('a');
creditLink.href = 'https://github.com/travispence/taller-del-paramo/blob/main/CREDITS.md#photographs-and-artwork';
creditLink.textContent = 'collection credits and reuse terms';
get('credit').append(creditLink, '.');

const sources = [...record.pathways];
if (record.artwork.seed !== undefined) {
  sources.unshift({ label: 'Open motion study · seed ' + record.artwork.seed, href: record.artwork.studio });
}
for (const source of sources) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = source.href;
  link.textContent = source.label;
  item.append(link);
  get('source-links').append(item);
}

for (const landmark of record.landmarks) {
  const item = document.createElement('li');
  item.textContent = landmark.label;
  get('landmarks').append(item);
}

get('plates').style.setProperty('--frame-ratio', frame.join(' / '));
if (frame[0] < frame[1]) get('plates').classList.add('portrait');

function setupImage(id, image, onError) {
  const element = get(id);
  element.width = image.size[0];
  element.height = image.size[1];
  element.alt = image.alt;
  element.addEventListener('error', onError);
  element.src = image.src;
}

function showImageError(pane) {
  get(pane).querySelector('.image-error').hidden = false;
}

function photoError() {
  showImageError('photo-pane');
  showImageError('overlay-pane');
}

function artError() {
  showImageError('art-pane');
  showImageError('overlay-pane');
}

setupImage('photo', record.reference, photoError);
setupImage('overlay-photo', record.reference, photoError);
setupImage('artwork', record.artwork, artError);
setupImage('overlay-art', record.artwork, artError);

function placeImage(id, image, placement) {
  const element = get(id);
  const [width, height] = frame;
  element.style.left = placement.x / width * 100 + '%';
  element.style.top = placement.y / height * 100 + '%';
  element.style.width = image.size[0] * placement.scale / width * 100 + '%';
  element.style.height = image.size[1] * placement.scale / height * 100 + '%';
  element.style.transform = 'rotate(' + placement.angle + 'rad)';
}

function markerLayer(id, key) {
  const element = get(id);
  const points = record.landmarks.map((landmark, index) => {
    const point = document.createElement('span');
    point.className = 'point';
    point.textContent = index + 1;
    element.append(point);
    return { point, landmark };
  });
  return { key, points };
}

function placeMarkers(layer, placement) {
  const [width, height] = frame;
  for (const { point, landmark } of layer.points) {
    const [x, y] = landmarkPoint(landmark, layer.key, record, placement);
    point.style.left = x / width * 100 + '%';
    point.style.top = y / height * 100 + '%';
    point.hidden = x < 0 || y < 0 || x > width || y > height;
  }
}

const fieldMarkers = markerLayer('photo-marks', 'photo');
const artMarkers = markerLayer('art-marks', 'artwork');
const overlayField = markerLayer('overlay-photo-marks', 'photo');
const overlayArt = markerLayer('overlay-art-marks', 'artwork');

placeImage('photo', record.reference, photoPlacement);
placeImage('overlay-photo', record.reference, photoPlacement);
placeImage('artwork', record.artwork, artPlacement);
placeMarkers(fieldMarkers, photoPlacement);
placeMarkers(artMarkers, artPlacement);
placeMarkers(overlayField, photoPlacement);

for (const [key, [min, max]] of Object.entries(ranges)) {
  const range = get(key);
  range.min = min;
  range.max = max;
  range.addEventListener('input', () => {
    state[key] = Number(range.value);
    updateControls();
  });
  range.addEventListener('change', save);
}

function updateControls() {
  const overlay = state.view === 'overlay';
  get('photo-plate').hidden = overlay;
  get('art-plate').hidden = overlay;
  get('overlay-plate').hidden = !overlay;
  get('opacity-control').hidden = !overlay;
  get('alignment').hidden = !overlay;
  get('marks').checked = state.marks;
  get('landmarks').hidden = !state.marks;
  get('plates').classList.toggle('show-markers', state.marks);
  get('plates').parentElement.classList.toggle('overlay-active', overlay);
  document.querySelector('input[name="view"][value="' + state.view + '"]').checked = true;

  for (const key of Object.keys(ranges)) {
    get(key).value = state[key];
    const sign = (key === 'x' || key === 'y') && state[key] > 0 ? '+' : '';
    const text = sign + state[key] + '%';
    get(key + '-value').textContent = text;
    get(key).setAttribute('aria-valuetext', text);
  }
  get('reset').disabled = state.x === defaults.x && state.y === defaults.y && state.zoom === defaults.zoom;

  const placement = overlayPlacement(record, state);
  placeImage('overlay-art', record.artwork, placement);
  placeMarkers(overlayArt, placement);
  get('overlay-art').style.opacity = state.opacity / 100;
}

for (const mode of document.querySelectorAll('input[name="view"]')) {
  mode.addEventListener('change', () => {
    state.view = mode.value;
    updateControls();
    save();
  });
}

get('marks').addEventListener('change', event => {
  state.marks = event.target.checked;
  updateControls();
  save();
});

get('reset').addEventListener('click', () => {
  Object.assign(state, { x: defaults.x, y: defaults.y, zoom: defaults.zoom });
  updateControls();
  get('x').focus();
  save();
  setStatus('Artwork alignment reset.');
});

get('copy').addEventListener('click', async () => {
  const link = get('share-link');
  link.value = shareUrl();
  try {
    await navigator.clipboard.writeText(link.value);
    link.hidden = true;
    setStatus('Comparison link copied.');
  } catch {
    link.hidden = false;
    link.select();
    setStatus('Select and copy the comparison link.');
  }
});

updateControls();
get('record').hidden = false;
