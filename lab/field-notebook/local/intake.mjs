import {comparisonDefaults, createRecord, fields, normalizePosition, readRecord, samePhoto} from './observation.mjs';

const byId = id => document.getElementById(id);
const controls = Object.fromEntries(fields.map(name => [name,byId(name)]));
const photoInput = byId('photo-file'), artworkInput = byId('artwork-file'), recordInput = byId('record-file');
const image = byId('image'), target = byId('photo-target');
const artworkImage = byId('artwork-image'), artworkPane = byId('artwork-pane');
const opacity = byId('local-opacity');
const marker = byId('landmark'), landmarkNote = byId('landmark-note');
const photoReplacement = byId('photo-replace'), recordReplacement = byId('record-replace');
const photoStatus = byId('photo-status'), artworkStatus = byId('artwork-status'), recordStatus = byId('record-status');
const saveStatus = byId('save-status');
const arrowSteps = new Map([['ArrowLeft',[-1,0]],['ArrowRight',[1,0]],['ArrowUp',[0,-1]],['ArrowDown',[0,1]]]);

let preview = null, photo = null, landmark = null;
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
  return createRecord(notes,photo,landmark && {...landmark,note:landmarkNote.value},recordId,comparison);
}

function renderLandmark() {
  const active = Boolean(preview && landmark);
  marker.hidden = !active;
  byId('landmark-details').hidden = !active;
  if (!active) return;
  marker.style.left = `${landmark.x*100}%`;
  marker.style.top = `${landmark.y*100}%`;
  byId('landmark-position').textContent = `Landmark at ${(landmark.x*100).toFixed(1)}% across, ${(landmark.y*100).toFixed(1)}% down.`;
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
  renderLandmark();
  renderComparison();
}

function renderOpacity() {
  const value = comparison?.opacity ?? comparisonDefaults.opacity;
  opacity.value = value;
  opacity.setAttribute('aria-valuetext',`${value}%`);
  byId('local-opacity-value').value = `${value}%`;
  artworkImage.style.setProperty('--artwork-opacity',value/100);
}

function renderComparison() {
  const pair = Boolean(preview && artworkPreview);
  const overlay = pair && comparison.mode === 'overlay';
  byId('comparison-controls').hidden = !pair;
  byId('local-opacity-control').hidden = !overlay;
  byId('local-plates').classList.toggle('local-pair',pair && !overlay);
  byId('local-photo-caption').hidden = !pair || overlay;
  byId('artwork-frame').hidden = !artworkPreview || overlay;
  byId('detach-artwork').hidden = !comparison;
  byId('attachment-actions').hidden = !photo && !comparison;
  byId('artwork-label').textContent = artworkPreview ? 'Replace reconstruction' : comparison ? 'Reattach the reconstruction' : 'Choose a reconstruction';
  byId('mode-pair').checked = comparison?.mode !== 'overlay';
  byId('mode-overlay').checked = comparison?.mode === 'overlay';

  const pane = overlay ? target : artworkPane;
  if (artworkImage.parentElement !== pane) {
    if (overlay) pane.insertBefore(artworkImage,marker);
    else pane.append(artworkImage);
  }
  artworkImage.alt = overlay ? '' : 'Local reconstruction';
  if (artworkPreview) {
    if (artworkImage.getAttribute('src') !== artworkPreview.url) artworkImage.src = artworkPreview.url;
    artworkImage.width = comparison.width;
    artworkImage.height = comparison.height;
  } else {
    artworkImage.removeAttribute('src');
  }

  const frameNote = byId('frame-note');
  const differentRatios = pair && Math.abs(photo.width*comparison.height/(photo.height*comparison.width)-1) > .005;
  frameNote.hidden = !overlay && !differentRatios;
  if (differentRatios) {
    frameNote.textContent = overlay ? 'Different proportions leave margins around the reconstruction.'
      : 'The images have different proportions. Each keeps its full frame.';
  } else {
    frameNote.textContent = overlay ? 'The overlay uses the photo’s frame. Viewpoints can differ.' : '';
  }
  renderOpacity();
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
    landmark = null;
    landmarkNote.value = '';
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
      report(photoStatus,'Choose the same original file to restore its landmark.',true);
      return;
    }
    if (preview && landmark && !matches) {
      pendingPhoto = candidate;
      photoReplacement.hidden = false;
      report(photoStatus,'Replacing the photo clears the current landmark.');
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
  photo = landmark = null;
  landmarkNote.value = '';
  renderPhoto();
  report(photoStatus,'Photo and landmark removed from this draft.');
  photoInput.focus();
});

target.addEventListener('click',event => {
  if (!preview) return;
  if (event.detail === 0) {
    landmark ??= {x:.5,y:.5};
  } else {
    const bounds = image.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    landmark = normalizePosition((event.clientX-bounds.left)/bounds.width,(event.clientY-bounds.top)/bounds.height);
  }
  renderLandmark();
});
target.addEventListener('keydown',event => {
  const delta = arrowSteps.get(event.key);
  if (!preview || !delta || event.isComposing) return;
  event.preventDefault();
  const {x,y} = landmark ?? {x:.5,y:.5};
  const step = event.shiftKey ? .05 : .01;
  landmark = normalizePosition(x+delta[0]*step,y+delta[1]*step);
  renderLandmark();
});
byId('clear-landmark').addEventListener('click',() => {
  landmark = null;
  landmarkNote.value = '';
  renderLandmark();
  target.focus();
});

function restore(record) {
  photoRequest++;
  artworkRequest++;
  discardPendingPhoto();
  pendingRecord = null;
  recordReplacement.hidden = true;
  if (!samePhoto(preview?.reference,record.photo)) releasePreview();
  if (!samePhoto(artworkPreview?.reference,record.comparison)) releaseArtwork();
  photo = record.photo;
  comparison = record.comparison ?? null;
  landmark = record.landmark;
  recordId = record.id;
  landmarkNote.value = landmark?.note ?? '';
  for (const name of fields) controls[name].value = record.notes[name];
  byId('details').open = Boolean(record.notes.date || record.notes.place || record.notes.precision || record.notes.credit);
  saved = JSON.stringify(record);
  renderPhoto();
  report(recordStatus,photo && !preview ? 'Record opened. Reattach its original photo.' : 'Record opened.');
  report(photoStatus,photo && !preview ? 'The record and its landmark are saved. Choose the original photo to display them.' : '');
  report(artworkStatus,comparison && !artworkPreview ? 'Choose the original reconstruction to restore the comparison.' : '');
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
