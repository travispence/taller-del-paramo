import {createRecord, fields, normalizePosition, readRecord, samePhoto} from './observation.mjs';

const byId = id => document.getElementById(id);
const controls = Object.fromEntries(fields.map(name => [name,byId(name)]));
const photoInput = byId('photo-file'), recordInput = byId('record-file');
const image = byId('image'), target = byId('photo-target');
const marker = byId('landmark'), landmarkNote = byId('landmark-note');
const photoReplacement = byId('photo-replace'), recordReplacement = byId('record-replace');
const photoStatus = byId('photo-status'), recordStatus = byId('record-status');
const saveStatus = byId('save-status');
const arrowSteps = new Map([['ArrowLeft',[-1,0]],['ArrowRight',[1,0]],['ArrowUp',[0,-1]],['ArrowDown',[0,1]]]);

let preview = null, photo = null, landmark = null;
let pendingPhoto = null, pendingRecord = null;
let photoRequest = 0, recordRequest = 0;
const initial = createRecord();
let recordId = initial.id, saved = JSON.stringify(initial);

function report(element, message, error = false) {
  element.textContent = message;
  element.hidden = !message;
  element.toggleAttribute('data-error',error);
}

function currentRecord() {
  const notes = Object.fromEntries(fields.map(name => [name,controls[name].value]));
  return createRecord(notes,photo,landmark && {...landmark,note:landmarkNote.value},recordId);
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
  byId('photo-label').textContent = preview ? 'Choose another photo' : photo ? 'Reattach the original photo' : 'Choose a photo';
  if (preview) {
    image.src = preview.url;
    image.width = photo.width;
    image.height = photo.height;
  } else {
    image.removeAttribute('src');
  }
  renderLandmark();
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
  const matches = samePhoto(photo,candidate.photo);
  if (!matches) {
    landmark = null;
    landmarkNote.value = '';
  }
  releasePreview();
  preview = candidate;
  photo = candidate.photo;
  renderPhoto();
  report(photoStatus,matches ? 'Original photo reattached.' : 'Photo ready.');
  if (matches && recordStatus.textContent.startsWith('Record opened')) report(recordStatus,'Record opened.');
}

async function openPhoto(file) {
  if (file.size === 0 || file.size > 40*1024*1024) throw new Error('Choose an image up to 40 MB.');
  if (file.type === 'image/svg+xml' || /\.svgz?$/i.test(file.name)) throw new Error('Choose a photo format such as JPEG, PNG or WebP.');
  if (!globalThis.crypto?.subtle) throw new Error('Open this page over HTTPS or localhost to attach a photo.');
  const url = URL.createObjectURL(file);
  try {
    const decoded = new Image();
    decoded.src = url;
    await decoded.decode();
    const hash = await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
    const sha256 = Array.from(new Uint8Array(hash),b => b.toString(16).padStart(2,'0')).join('');
    return {url,photo:{sha256,width:decoded.naturalWidth,height:decoded.naturalHeight}};
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('This photo could not be opened. Try a JPEG, PNG or WebP file.');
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
    const candidate = await openPhoto(file);
    if (request !== photoRequest) {
      URL.revokeObjectURL(candidate.url);
      return;
    }
    const matches = samePhoto(photo,candidate.photo);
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
  discardPendingPhoto();
  pendingRecord = null;
  recordReplacement.hidden = true;
  if (!samePhoto(preview?.photo,record.photo)) releasePreview();
  photo = record.photo;
  landmark = record.landmark;
  recordId = record.id;
  landmarkNote.value = landmark?.note ?? '';
  for (const name of fields) controls[name].value = record.notes[name];
  byId('details').open = Boolean(record.notes.date || record.notes.place || record.notes.precision || record.notes.credit);
  saved = JSON.stringify(record);
  renderPhoto();
  report(recordStatus,photo && !preview ? 'Record opened. Reattach its original photo.' : 'Record opened.');
  report(photoStatus,photo && !preview ? 'The record and its landmark are saved. Choose the original photo to display them.' : '');
  if (photo && !preview) photoInput.focus();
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
    report(saveStatus,photo ? 'JSON saved. Keep the original photo with the record.' : 'JSON saved.');
  } catch (error) {
    report(saveStatus,error.message,true);
  }
});

byId('editor').disabled = false;
