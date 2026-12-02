import { records } from './records.mjs';
import {
  artworkStorageKey, comparisonFromQuery, comparisonQuery, contain, defaults,
  landmarkPoint, overlayPlacement, ranges, readComparison, selectArtwork
} from './comparison.mjs';

const get = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const record = records.find(item => item.id === params.get('case')) ?? records[0];
const selectionKey = 'taller.field-notebook.selection.' + record.id;
const frame = record.reference.size;
const photoPlacement = contain(frame, record.reference.size);

function loadLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

const sharedState = comparisonFromQuery(params);
const drafts = new Map();
let artwork = selectArtwork(record, params, loadLocal(selectionKey));
let state = sharedState ?? readComparison(loadLocal(artworkStorageKey(record, artwork)) ?? {});
let geometry;
let overlayArt;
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
  url.search = comparisonQuery(record.id, state, artwork.id);
  return url;
}

function setStatus(message) {
  const status = get('status');
  status.hidden = !message;
  status.textContent = message;
}

function save() {
  try {
    localStorage.setItem(artworkStorageKey(record, artwork), JSON.stringify(state));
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
get('credit').append('Photograph by ' + record.reference.credit + '. Reuse terms vary by asset. See the ');
const creditLink = document.createElement('a');
creditLink.href = 'https://github.com/travispence/taller-del-paramo/blob/main/CREDITS.md#photographs-and-artwork';
creditLink.textContent = 'collection credits and reuse terms';
get('credit').append(creditLink, '.');

for (const source of record.pathways) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = source.href;
  link.textContent = source.label;
  item.append(link);
  get('source-links').append(item);
}

const picker = document.createElement('select');
if (record.artworks.length > 1) {
  picker.id = 'artwork-choice';
  const label = document.createElement('label');
  label.htmlFor = picker.id;
  label.className = 'visually-hidden';
  label.textContent = 'Generated view';
  const group = document.createElement('div');
  group.className = 'artwork-controls';
  const mode = document.querySelector('.view-choice');
  mode.before(group);
  group.append(label, picker, mode);
  for (const output of record.artworks) picker.add(new Option(output.label, output.id));
  picker.addEventListener('change', () => {
    drafts.set(artwork.id, state);
    artwork = record.artworks.find(output => output.id === picker.value);
    state = drafts.get(artwork.id) ?? readComparison(loadLocal(artworkStorageKey(record, artwork)) ?? {});
    updateArtwork();
    try {
      localStorage.setItem(selectionKey, JSON.stringify(artwork.id));
    } catch {
      // The selected output is also retained in the URL.
    }
    if (!sharedState) {
      const url = caseLink(record.id);
      url.searchParams.set('art', artwork.id);
      history.replaceState(null, '', url);
    }
    save();
  });
}

if (frame[0] < frame[1]) get('plates').classList.add('portrait');

function setupImage(id, image) {
  const element = get(id);
  element.width = image.size[0];
  element.height = image.size[1];
  element.alt = image.alt;
  element.src = image.src;
}

function watchImages(pane) {
  const images = [...get(pane).querySelectorAll('img')];
  const status = get(pane).querySelector('.image-error');
  const check = () => {
    status.hidden = !images.some(image => image.complete && !image.naturalWidth);
  };
  for (const image of images) {
    image.addEventListener('error', check);
    image.addEventListener('load', check);
  }
}

for (const pane of ['photo-pane', 'art-pane', 'overlay-pane']) watchImages(pane);
setupImage('photo', record.reference);
setupImage('overlay-photo', record.reference);

function placeImage(id, image, placement, [width, height] = frame) {
  const element = get(id);
  element.style.left = placement.x / width * 100 + '%';
  element.style.top = placement.y / height * 100 + '%';
  element.style.width = image.size[0] * placement.scale / width * 100 + '%';
  element.style.height = image.size[1] * placement.scale / height * 100 + '%';
  element.style.transform = 'rotate(' + placement.angle + 'rad)';
}

function markerLayer(id, key) {
  const element = get(id);
  element.replaceChildren();
  const points = artwork.landmarks.map((landmark, index) => {
    const point = document.createElement('span');
    point.className = 'point';
    point.textContent = index + 1;
    element.append(point);
    return { point, landmark };
  });
  return { key, points };
}

function placeMarkers(layer, placement, [width, height] = frame) {
  for (const { point, landmark } of layer.points) {
    const [x, y] = landmarkPoint(landmark, layer.key, geometry, placement);
    point.style.left = x / width * 100 + '%';
    point.style.top = y / height * 100 + '%';
    point.hidden = x < 0 || y < 0 || x > width || y > height;
  }
}

placeImage('overlay-photo', record.reference, photoPlacement);

function captionLink(container) {
  if (!artwork.live) return;
  const link = document.createElement('a');
  link.className = 'live-study';
  link.href = artwork.live;
  link.textContent = artwork.liveLabel;
  container.append(link);
}

function updateArtwork() {
  geometry = { reference: record.reference, artwork, landmarks: artwork.landmarks };
  picker.value = artwork.id;
  setupImage('artwork', artwork);
  setupImage('overlay-art', artwork);

  const artLink = get('art-link');
  artLink.textContent = artwork.caption;
  artLink.href = artwork.src;
  artLink.parentElement.querySelector('.live-study')?.remove();
  captionLink(artLink.parentElement);
  const overlayCaption = get('overlay-caption');
  overlayCaption.textContent = artwork.overlay ?? (artwork.mode === 'trace'
    ? 'Native crop alignment · photograph and trace share the same frame'
    : 'Two-landmark analogue · compares part of the flower head in image space');
  captionLink(overlayCaption);

  const list = get('landmarks');
  list.replaceChildren();
  for (const landmark of artwork.landmarks) {
    const item = document.createElement('li');
    item.textContent = landmark.label;
    list.append(item);
  }
  const [x, y, width, height] = artwork.crop ?? [0, 0, ...frame];
  const sideFrame = [width, height];
  const sidePhoto = { x: -x, y: -y, scale: 1, angle: 0 };
  const sideArtwork = contain(sideFrame, artwork.size);
  placeImage('photo', record.reference, sidePhoto, sideFrame);
  placeImage('artwork', artwork, sideArtwork, sideFrame);
  placeMarkers(markerLayer('photo-marks', 'photo'), sidePhoto, sideFrame);
  placeMarkers(markerLayer('art-marks', 'artwork'), sideArtwork, sideFrame);
  placeMarkers(markerLayer('overlay-photo-marks', 'photo'), photoPlacement);
  overlayArt = markerLayer('overlay-art-marks', 'artwork');
  updateControls();
}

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
  const shownFrame = !overlay && artwork.crop ? artwork.crop.slice(2) : frame;
  get('plates').style.setProperty('--frame-ratio', shownFrame.join(' / '));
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

  const placement = overlayPlacement(geometry, state);
  placeImage('overlay-art', artwork, placement);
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

updateArtwork();
get('record').hidden = false;
