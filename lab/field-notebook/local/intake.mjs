import {comparisonDefaults, createRecord, fields, localAlignment, maxLandmarks, normalizePosition, readRecord,
  recordLandmarks, samePhoto, withoutArtworkPoints} from './observation.mjs';
import {contain, project} from '../comparison.mjs';

const byId = id => document.getElementById(id);
const controls = Object.fromEntries(fields.map(name => [name,byId(name)]));
const photoInput = byId('photo-file'), artworkInput = byId('artwork-file'), recordInput = byId('record-file');
const image = byId('image'), target = byId('photo-target');
const artworkImage = byId('artwork-image'), artworkTarget = byId('artwork-target');
const overlayLayer = byId('overlay-layer'), artworkOverlay = byId('artwork-overlay'), overlayMarks = byId('overlay-marks');
const opacity = byId('local-opacity');
const photoMarks = byId('photo-marks'), artworkMarks = byId('artwork-marks'), landmarkNote = byId('landmark-note');
const selection = byId('selected-landmark');
const photoReplacement = byId('photo-replace'), recordReplacement = byId('record-replace');
const photoStatus = byId('photo-status'), artworkStatus = byId('artwork-status'), recordStatus = byId('record-status');
const saveStatus = byId('save-status');
const arrowSteps = new Map([['ArrowLeft',[-1,0]],['ArrowRight',[1,0]],['ArrowUp',[0,-1]],['ArrowDown',[0,1]]]);

let preview = null, photo = null;
let landmarks = [], selected = 0;
let artworkPreview = null, comparison = null;
let pendingPhoto = null, pendingRecord = null;
let photoRequest = 0, artworkRequest = 0, recordRequest = 0;
const initial = createRecord();
let recordId = initial.id, saved = JSON.stringify(initial);

function report(element, message, error = false) {
  element.textContent = message;
  element.hidden = !message;
  element.toggleAttribute('data-error',error);
}

function currentRecord() {
  const notes = Object.fromEntries(fields.map(name => [name,controls[name].value]));
  return createRecord(notes,photo,landmarks,recordId,comparison);
}

function pointLabel(point, index) {
  return (index + 1) + (point.note ? ' · ' + point.note : ' · Landmark');
}

function marker(parent, point, index, kind) {
  const dot = document.createElement('span');
  dot.className = `point ${kind}`;
  if (index === selected) {
    dot.classList.add('selected');
    if (!kind) dot.id = 'landmark';
  }
  dot.textContent = index + 1;
  dot.style.left = point.x * 100 + '%';
  dot.style.top = point.y * 100 + '%';
  parent.append(dot);
}

function positionControls(prefix, point, reference) {
  for (const [axis, size] of [['x',reference.width],['y',reference.height]]) {
    const input = byId(prefix + '-' + axis);
    input.max = size;
    input.value = point ? (point[axis] * size).toFixed(2) : '';
  }
}

function renderLandmark() {
  const point = landmarks[selected];
  photoMarks.replaceChildren();
  artworkMarks.replaceChildren();
  selection.replaceChildren();
  byId('landmark-details').hidden = !preview || !landmarks.length;
  artworkTarget.disabled = !artworkPreview || !preview || !point;
  if (preview && landmarks.length) {
    landmarks.forEach((landmark, index) => {
      marker(photoMarks,landmark,index,'');
      if (artworkPreview && landmark.artwork) marker(artworkMarks,landmark.artwork,index,'artwork-point');
      selection.add(new Option(pointLabel(landmark,index),index));
    });
    if (!point) selection.add(new Option('New landmark', selected));
    selection.value = selected;
    byId('add-landmark').disabled = !point || landmarks.length >= maxLandmarks;
    byId('clear-landmark').hidden = !point;
    landmarkNote.parentElement.hidden = !point;
    landmarkNote.value = point?.note ?? '';
    byId('landmark-coordinates').hidden = !point;
    byId('correspondence-controls').hidden = !point || !artworkPreview;
    if (point) {
      positionControls('photo',point,photo);
      if (artworkPreview) positionControls('artwork',point.artwork,comparison);
      byId('landmark-role').value = point.role ?? 'fit';
    }
    byId('edit-artwork-point').hidden = !point || !artworkPreview || comparison.mode !== 'overlay';
    byId('clear-artwork-point').hidden = !point?.artwork;
  }
  byId('landmark-position').textContent = !point ? 'Place a landmark on the photo.' :
    `Landmark ${selected + 1} at ${(point.x*photo.width).toFixed(1)}, ${(point.y*photo.height).toFixed(1)} on the photo.` +
    (point.artwork && artworkPreview
      ? ` Reconstruction point ${(point.artwork.x*comparison.width).toFixed(1)}, ${(point.artwork.y*comparison.height).toFixed(1)}.` : '');
  renderAlignment();
}

function renderPhoto() {
  byId('photo-frame').hidden = !preview;
  byId('landmark-help').hidden = !preview;
  byId('detach-photo').hidden = !photo;
  byId('photo-label').textContent = preview ? 'Replace photo' : photo ? 'Reattach the original photo' : 'Choose a photo';
  if (preview) {
    image.src = preview.url;
    image.width = photo.width;
    image.height = photo.height;
  } else {
    image.removeAttribute('src');
  }
  renderComparison();
}

function renderOpacity() {
  const value = comparison?.opacity ?? comparisonDefaults.opacity;
  opacity.value = value;
  opacity.setAttribute('aria-valuetext',`${value}%`);
  byId('local-opacity-value').value = `${value}%`;
  artworkOverlay.style.opacity = value/100;
}

function renderComparison() {
  const pair = Boolean(preview && artworkPreview);
  const overlay = pair && comparison.mode === 'overlay';
  byId('comparison-controls').hidden = !pair;
  byId('local-opacity-control').hidden = !overlay;
  byId('local-plates').classList.toggle('local-pair',pair && !overlay);
  byId('local-photo-caption').hidden = !pair || overlay;
  byId('artwork-frame').hidden = !artworkPreview || overlay;
  overlayLayer.hidden = !overlay;
  byId('detach-artwork').hidden = !comparison;
  byId('attachment-actions').hidden = !photo && !comparison;
  byId('artwork-label').textContent = artworkPreview ? 'Replace reconstruction' : comparison ? 'Reattach the reconstruction' : 'Choose a reconstruction';
  byId('mode-pair').checked = comparison?.mode !== 'overlay';
  byId('mode-overlay').checked = comparison?.mode === 'overlay';

  if (artworkPreview) {
    if (artworkImage.getAttribute('src') !== artworkPreview.url) artworkImage.src = artworkPreview.url;
    if (artworkOverlay.getAttribute('src') !== artworkPreview.url) artworkOverlay.src = artworkPreview.url;
    artworkImage.width = comparison.width;
    artworkImage.height = comparison.height;
    artworkOverlay.width = comparison.width;
    artworkOverlay.height = comparison.height;
  } else {
    artworkImage.removeAttribute('src');
    artworkOverlay.removeAttribute('src');
  }

  const frameNote = byId('frame-note');
  const differentRatios = pair && Math.abs(photo.width*comparison.height/(photo.height*comparison.width)-1) > .005;
  frameNote.hidden = overlay || !differentRatios;
  frameNote.textContent = 'Each image keeps its original proportions.';
  renderOpacity();
  renderLandmark();
}

function renderAlignment() {
  overlayMarks.replaceChildren();
  const errors = byId('alignment-errors');
  errors.replaceChildren();
  const paired = Boolean(preview && artworkPreview);
  const result = paired ? localAlignment(photo,comparison,landmarks) : null;
  byId('alignment').hidden = !paired;
  if (!result) return;

  if (comparison.mode === 'overlay') {
    const fit = result.transform ?? contain([photo.width,photo.height],[comparison.width,comparison.height]);
    artworkOverlay.style.width = (comparison.width / photo.width * 100) + '%';
    artworkOverlay.style.left = (fit.x / photo.width * 100) + '%';
    artworkOverlay.style.top = (fit.y / photo.height * 100) + '%';
    artworkOverlay.style.transform = `rotate(${fit.angle}rad) scale(${fit.scale})`;
    for (const [i, point] of landmarks.entries()) {
      if (!point.artwork) continue;
      const [x,y] = project([point.artwork.x*comparison.width,point.artwork.y*comparison.height],fit);
      if (result.transform && point.role === 'check') {
        const startX = point.x*photo.width, startY = point.y*photo.height;
        const line = document.createElement('span');
        line.className = 'residual-line';
        line.style.left = point.x*100 + '%';
        line.style.top = point.y*100 + '%';
        line.style.width = Math.hypot(x-startX,y-startY)/photo.width*100 + '%';
        line.style.transform = `rotate(${Math.atan2(y-startY,x-startX)}rad)`;
        overlayMarks.append(line);
      }
      marker(overlayMarks,{x:x/photo.width,y:y/photo.height},i,'artwork-point');
    }
  }
  const summary = byId('alignment-summary');
  if (result.status === 'waiting') {
    summary.textContent = 'Mark the same two distinct features on both images to fit the overlay.';
    return;
  }
  if (result.status === 'degenerate') {
    summary.textContent = 'These fit points cannot determine a rotation and scale. Mark distinct locations on both images.';
    return;
  }
  summary.textContent = `${result.fitCount} fit pairs · ${result.fitRms.toFixed(2)} px RMS · ${result.checkCount} check ${result.checkCount === 1 ? 'pair' : 'pairs'}`;
  for (const residual of result.residuals.filter(pair => pair.role === 'check')) {
    const item = document.createElement('li');
    item.textContent = `${pointLabel(landmarks[residual.index],residual.index)} · ${residual.error.toFixed(2)} photo px`;
    errors.append(item);
  }
}

function releasePreview() {
  if (preview) URL.revokeObjectURL(preview.url);
  preview = null;
}

function discardPendingPhoto() {
  if (pendingPhoto) URL.revokeObjectURL(pendingPhoto.url);
  pendingPhoto = null;
  photoReplacement.hidden = true;
}

function attach(candidate) {
  const matches = samePhoto(photo,candidate.reference);
  if (!matches) {
    landmarks = [];
    selected = 0;
  }
  releasePreview();
  preview = candidate;
  photo = candidate.reference;
  renderPhoto();
  report(photoStatus,matches ? 'Original photo reattached.' : 'Photo ready.');
  if (matches && recordStatus.textContent.startsWith('Record opened')) report(recordStatus,'Record opened.');
}

async function openRaster(file, label) {
  if (file.size === 0 || file.size > 40*1024*1024) throw new Error('Choose an image up to 40 MB.');
  if (file.type === 'image/svg+xml' || /\.svgz?$/i.test(file.name)) throw new Error('Choose an image format such as JPEG, PNG or WebP.');
  if (!globalThis.crypto?.subtle) throw new Error('Open this page over HTTPS or localhost to attach an image.');
  const url = URL.createObjectURL(file);
  try {
    const decoded = new Image();
    decoded.src = url;
    await decoded.decode();
    const hash = await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
    const sha256 = Array.from(new Uint8Array(hash),b => b.toString(16).padStart(2,'0')).join('');
    return {url,reference:{sha256,width:decoded.naturalWidth,height:decoded.naturalHeight}};
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(`This ${label} could not be opened. Try a JPEG, PNG or WebP file.`);
  }
}

photoInput.addEventListener('change',async () => {
  const file = photoInput.files[0];
  if (!file) return;
  photoInput.value = '';
  const request = ++photoRequest;
  discardPendingPhoto();
  report(photoStatus,'Opening photo…');
  try {
    const candidate = await openRaster(file,'photo');
    if (request !== photoRequest) {
      URL.revokeObjectURL(candidate.url);
      return;
    }
    const matches = samePhoto(photo,candidate.reference);
    if (photo && !preview && !matches) {
      URL.revokeObjectURL(candidate.url);
      report(photoStatus,'Choose the same original file to restore its landmarks.',true);
      return;
    }
    if (preview && landmarks.length && !matches) {
      pendingPhoto = candidate;
      photoReplacement.hidden = false;
      report(photoStatus,'Replacing the photo clears its landmarks.');
      return;
    }
    attach(candidate);
  } catch (error) {
    if (request === photoRequest) report(photoStatus,error.message,true);
  }
});

function releaseArtwork() {
  if (artworkPreview) URL.revokeObjectURL(artworkPreview.url);
  artworkPreview = null;
}

artworkInput.addEventListener('change',async () => {
  const file = artworkInput.files[0];
  if (!file) return;
  artworkInput.value = '';
  const request = ++artworkRequest;
  report(artworkStatus,'Opening reconstruction…');
  try {
    const candidate = await openRaster(file,'reconstruction');
    if (request !== artworkRequest) {
      URL.revokeObjectURL(candidate.url);
      return;
    }
    const matches = samePhoto(comparison,candidate.reference);
    if (comparison && !artworkPreview && !matches) {
      URL.revokeObjectURL(candidate.url);
      report(artworkStatus,'Choose the same reconstruction file used in this record.',true);
      return;
    }
    const {mode,opacity:amount} = comparison ?? comparisonDefaults;
    releaseArtwork();
    artworkPreview = candidate;
    comparison = {...candidate.reference,mode,opacity:amount};
    if (!matches) landmarks = withoutArtworkPoints(landmarks);
    renderComparison();
    report(artworkStatus,matches ? 'Reconstruction reattached.' : 'Reconstruction ready.');
  } catch (error) {
    if (request === artworkRequest) report(artworkStatus,error.message,true);
  }
});

byId('detach-artwork').addEventListener('click',() => {
  artworkRequest++;
  releaseArtwork();
  comparison = null;
  landmarks = withoutArtworkPoints(landmarks);
  renderComparison();
  report(artworkStatus,'Reconstruction removed from this draft.');
  artworkInput.focus();
});

for (const mode of ['pair','overlay']) {
  byId('mode-'+mode).addEventListener('change',() => {
    comparison.mode = mode;
    renderComparison();
  });
}
opacity.addEventListener('input',() => {
  comparison.opacity = opacity.valueAsNumber;
  renderOpacity();
});

byId('use-photo').addEventListener('click',() => {
  if (!pendingPhoto) return;
  const candidate = pendingPhoto;
  pendingPhoto = null;
  photoReplacement.hidden = true;
  attach(candidate);
  target.focus();
});
byId('keep-photo').addEventListener('click',() => {
  discardPendingPhoto();
  report(photoStatus,'Current photo kept.');
  photoInput.focus();
});
byId('detach-photo').addEventListener('click',() => {
  photoRequest++;
  discardPendingPhoto();
  releasePreview();
  photo = null;
  landmarks = [];
  selected = 0;
  renderPhoto();
  report(photoStatus,'Photo and landmarks removed from this draft.');
  photoInput.focus();
});

function moveLandmark(position, layer = 'photo') {
  const point = landmarks[selected];
  if (layer === 'artwork') {
    if (!point) return;
    point.artwork = position;
  } else {
    landmarks[selected] = {...point,...position,note:point?.note ?? ''};
  }
  renderLandmark();
}

function bindPositionEditor(layer, button, raster, reference, selectedPoint) {
  button.addEventListener('click',event => {
    if (!raster.hasAttribute('src')) return;
    if (event.detail === 0) {
      if (!selectedPoint()) moveLandmark({x:.5,y:.5},layer);
      return;
    }
    const bounds = raster.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    moveLandmark(normalizePosition((event.clientX-bounds.left)/bounds.width,(event.clientY-bounds.top)/bounds.height),layer);
  });
  button.addEventListener('keydown',event => {
    const delta = arrowSteps.get(event.key), ref = reference();
    if (!ref || !delta || event.isComposing || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const {x,y} = selectedPoint() ?? {x:.5,y:.5};
    const step = event.shiftKey ? 10 : 1;
    moveLandmark(normalizePosition(x+delta[0]*step/ref.width,y+delta[1]*step/ref.height),layer);
  });
  for (const [axis, dimension] of [['x','width'],['y','height']]) {
    byId(layer + '-' + axis).addEventListener('change',event => {
      const ref = reference();
      if (!ref) return;
      const point = selectedPoint() ?? {x:.5,y:.5};
      const pixels = event.target.valueAsNumber;
      if (!Number.isFinite(pixels)) {
        renderLandmark();
        return;
      }
      const value = pixels / ref[dimension];
      moveLandmark(normalizePosition(axis === 'x' ? value : point.x,axis === 'y' ? value : point.y),layer);
    });
  }
}

bindPositionEditor('photo',target,image,() => preview && photo,() => landmarks[selected]);
bindPositionEditor('artwork',artworkTarget,artworkImage,() => artworkPreview && comparison,() => landmarks[selected]?.artwork);
byId('landmark-role').addEventListener('change',event => {
  if (!landmarks[selected]) return;
  landmarks[selected].role = event.target.value;
  renderLandmark();
});
byId('edit-artwork-point').addEventListener('click',() => {
  comparison.mode = 'pair';
  renderComparison();
  artworkTarget.focus();
});
byId('clear-artwork-point').addEventListener('click',() => {
  if (!landmarks[selected]) return;
  delete landmarks[selected].artwork;
  renderLandmark();
  byId('artwork-x').focus();
});
selection.addEventListener('change',() => {
  selected = Number(selection.value);
  renderLandmark();
});
landmarkNote.addEventListener('input',() => {
  if (!landmarks[selected]) return;
  landmarks[selected].note = landmarkNote.value;
  selection.selectedOptions[0].textContent = pointLabel(landmarks[selected],selected);
});
byId('add-landmark').addEventListener('click',() => {
  selected = landmarks.length;
  renderLandmark();
  target.focus();
});
byId('clear-landmark').addEventListener('click',() => {
  landmarks.splice(selected,1);
  selected = Math.max(0, Math.min(selected,landmarks.length - 1));
  renderLandmark();
  target.focus();
});

function restore(record, moveFocus = true) {
  photoRequest++;
  artworkRequest++;
  discardPendingPhoto();
  pendingRecord = null;
  recordReplacement.hidden = true;
  if (!samePhoto(preview?.reference,record.photo)) releasePreview();
  if (!samePhoto(artworkPreview?.reference,record.comparison)) releaseArtwork();
  photo = record.photo;
  comparison = record.comparison ?? null;
  landmarks = recordLandmarks(record);
  selected = 0;
  recordId = record.id;
  for (const name of fields) controls[name].value = record.notes[name];
  byId('details').open = Boolean(record.notes.date || record.notes.place || record.notes.precision || record.notes.credit);
  saved = JSON.stringify(record);
  renderPhoto();
  report(recordStatus,photo && !preview ? 'Record opened. Reattach its original photo.' : 'Record opened.');
  report(photoStatus,photo && !preview ? 'Choose the original photo to display its landmarks.' : '');
  report(artworkStatus,comparison && !artworkPreview ? 'Choose the original reconstruction to restore the comparison.' : '');
  if (!moveFocus) return;
  if (photo && !preview) photoInput.focus();
  else if (comparison && !artworkPreview) artworkInput.focus();
  else controls.title.focus();
}

recordInput.addEventListener('change',async () => {
  const file = recordInput.files[0];
  if (!file) return;
  recordInput.value = '';
  const request = ++recordRequest;
  pendingRecord = null;
  recordReplacement.hidden = true;
  try {
    if (file.size > 256*1024) throw new Error('Choose a field observation JSON file up to 256 KB.');
    const record = readRecord(await file.text());
    if (request !== recordRequest) return;
    if (JSON.stringify(currentRecord()) !== saved) {
      pendingRecord = record;
      recordReplacement.hidden = false;
      report(recordStatus,'Opening this record replaces the current unsaved draft.');
      return;
    }
    restore(record);
  } catch (error) {
    if (request === recordRequest) report(recordStatus,error.message,true);
  }
});

byId('use-record').addEventListener('click',() => {
  if (pendingRecord) restore(pendingRecord);
});
byId('keep-record').addEventListener('click',() => {
  pendingRecord = null;
  recordReplacement.hidden = true;
  report(recordStatus,'Current draft kept.');
  recordInput.focus();
});

byId('save-record').addEventListener('click',() => {
  try {
    const record = currentRecord();
    const file = new Blob([JSON.stringify(record,null,2)+'\n'],{type:'application/json'});
    const link = document.createElement('a');
    const url = URL.createObjectURL(file);
    link.href = url;
    link.download = 'field-observation.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url),1000);
    saved = JSON.stringify(record);
    const imageReminder = comparison && photo ? ' Keep both image files with the record.'
      : photo ? ' Keep the original photo with the record.'
      : comparison ? ' Keep the reconstruction with the record.' : '';
    report(saveStatus,'JSON saved.'+imageReminder);
  } catch (error) {
    report(saveStatus,error.message,true);
  }
});

byId('editor').disabled = false;

async function loadInletExample() {
  const status = byId('example-status');
  report(status,'Opening the public Taitachugo example…');
  const fresh = saved;
  const requests = [photoRequest,artworkRequest,recordRequest];
  const previews = [];
  try {
    const source = new URL('../records.mjs',import.meta.url);
    const {records} = await import(source.href);
    const example = records.find(record => record.id === 'taitachugo-inlet');
    const art = example.artworks.find(item => item.id === 'fitted-v1-483');
    // These URLs come only from the published catalog. Local file previews
    // use object URLs and are never passed to fetch.
    const loaded = await Promise.allSettled([[example.reference,'photo'],[art,'reconstruction']].map(async ([entry,label]) => {
      const response = await fetch(new URL(entry.src,source),{credentials:'same-origin'});
      if (!response.ok) throw new Error(`The example ${label} is unavailable.`);
      const candidate = await openRaster(await response.blob(),label);
      previews.push(candidate);
      if (candidate.reference.width !== entry.size[0] || candidate.reference.height !== entry.size[1]) {
        throw new Error(`The example ${label} dimensions have changed.`);
      }
      return candidate;
    }));
    const failure = loaded.find(item => item.status === 'rejected');
    if (failure) throw failure.reason;
    if (requests.some((value,index) => value !== [photoRequest,artworkRequest,recordRequest][index]) ||
        JSON.stringify(currentRecord()) !== fresh) {
      report(status,'Current draft kept. Open the example link in a fresh tab to use the scratch record.');
      return;
    }
    const [nextPhoto,nextArtwork] = loaded.map(item => item.value);
    const points = art.landmarks.map(({label,photo,artwork},index) => ({
      x:photo[0], y:photo[1], note:label, artwork:{x:artwork[0],y:artwork[1]}, role:index < 2 ? 'fit' : 'check',
    }));
    const record = createRecord({title:`${example.title} · scratch example`,credit:example.reference.credit,
      recorded:example.recorded,inferred:example.inferred,artistic:example.artistic},nextPhoto.reference,points,
    recordId,{...nextArtwork.reference,mode:'overlay',opacity:55});
    preview = nextPhoto;
    artworkPreview = nextArtwork;
    previews.length = 0;
    restore(record,false);
    byId('example-link').hidden = true;
    report(status,'Public scratch example.');
  } catch (error) {
    report(status,error.message,true);
  } finally {
    for (const pending of previews) URL.revokeObjectURL(pending.url);
  }
}

if (new URLSearchParams(location.search).get('example') === 'inlet') void loadInletExample();
