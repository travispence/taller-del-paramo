import { looks, sliders, hillKeys, lakeLimit, siteLakes, withLakeOffset, fitKeys, originalGround, mappedLevels, appliedLevels,
  style, sameSettings, sites, skies, title, readPreset, preset } from './model.mjs';
import { lakeEditor, signedLevel } from './lake-editor.mjs';

const $ = id => document.getElementById(id);
const launch = new URLSearchParams(location.search);
const site = launch.get('site');
const state = { site: Object.hasOwn(sites, site) ? site : 'toreadora', sky: 'daylight',
  edit: style('original'), reference: style('original'), split: 0, solo: 'both' };
state.lakeId = siteLakes[state.site];
if (state.lakeId && launch.has('lower')) {
  const drop = Number(launch.get('lower'));
  if (Number.isInteger(drop*10) && drop>=0 && drop<=lakeLimit) {
    state.edit.lakeOffsets = state.reference.lakeOffsets = withLakeOffset(state.edit.lakeOffsets, state.lakeId, -drop);
  }
}
const fitLabels = { trails: 'Graded trails', streams: 'Stream banks', lakes: 'Lake basins' };
let lab, levels, busy = true, pinned = null, position = .5, timer, referenceName = '', frame, lastTime = 0;
let library = [], storageError = '';
const storageKey = 'taller-terrain-presets-v1';
const thumbnails = new Map();
const active = () => {
  const entry = lab.pool.get(state.edit);
  entry.levels.set(state.preview ?? appliedLevels(state.edit));
  return entry.world;
};
const pressed = (el, value) => el.setAttribute('aria-pressed', String(value));
const button = (text, click, kind = 'quiet') => {
  const el = document.createElement('button');
  el.className = 'button ' + kind;
  el.textContent = text;
  el.onclick = click;
  return el;
};

function notify(text) {
  clearTimeout(timer);
  $('message').textContent = text;
  $('message').hidden = !text;
  if (text) timer = setTimeout(() => { $('message').hidden = true; }, 3200);
}
function lock(value) {
  busy = value;
  for (const id of ['station', 'transport', 'editor', 'comparison', 'scene']) $(id).inert = value;
  $('loading').hidden = !value;
  $('save').disabled = $('presets').disabled = value;
  if (value) lab?.motion.stop();
}
function progress(percent, text) {
  $('progress').value = percent;
  $('loadingText').textContent = text;
}
function fail(error) {
  console.error(error);
  lock(true);
  $('loadingTitle').textContent = 'Couldn’t open the landscape';
  $('loadingText').textContent = error.message;
  $('retry').hidden = false;
  $('progress').hidden = true;
}
$('retry').onclick = () => location.reload();
$('help').onclick = () => { stop(); $('guide').showModal(); };
$('scene').addEventListener('webglcontextlost', event => {
  event.preventDefault();
  fail(new Error('The graphics context was lost. Reload to rebuild the landscape.'));
});

function schedule() {
  if (!busy && !frame) frame = requestAnimationFrame(render);
}
function render(now) {
  frame = null;
  if (busy) return;
  try {
    const { motion } = lab;
    const dt = Math.max(0, Math.min(.1, (now - lastTime) / 1000));
    lastTime = now;
    if (motion.moving) {
      const steps = Math.ceil(dt / .05);
      for (let i = 0; i < steps; i++) motion.tick(dt / steps, active());
    }
    const { altitude, clearance } = lab.draw(state, dt);
    const p = motion.pilot;
    $('height').textContent = Math.round(altitude).toLocaleString('en-US') + ' m ASL';
    $('clearance').textContent = p.mode === 'walk' ? 'On foot' : Math.round(clearance) + ' m above surface';
    const label = motion.running ? 'Pause' : p.mode === 'walk' ? 'Play' : 'Glide';
    if ($('play').lastElementChild.textContent !== label) {
      $('play').lastElementChild.textContent = label;
      $('symbol').setAttribute('d', motion.running ? 'M6 4h4v16H6zm8 0h4v16h-4z' : 'M6 4v16l13-8z');
    }
    if ($('play').getAttribute('aria-pressed') !== String(motion.running)) pressed($('play'), motion.running);
    if (motion.moving) schedule();
  } catch (error) { fail(error); }
}
function stop() { lab?.motion.stop(); schedule(); }
function showView() {
  const walking = lab.motion.pilot.mode === 'walk';
  pressed($('walk'), walking);
  pressed($('flight'), !walking);
  $('site').value = state.site;
  $('sky').value = state.sky;
  $('hint').textContent = walking ? 'Drag to look · WASD to walk' : 'Drag to steer · Click a lake to edit';
  schedule();
  // The game streams its nearby flora on demand even with the camera stopped.
  for (const ms of [180, 650, 1800]) setTimeout(schedule, ms);
}
function jump(site, mode) {
  notify('');
  try {
    lab.motion.place(active(), site, mode);
    state.site = site;
    state.highlight = null;
    state.lakeId = siteLakes[site];
    levels.show(state.lakeId);
    updatePending();
    if (state.split) showReference(state.solo);
    showView();
  } catch (error) { $('site').value = state.site; notify(error.message); }
}
function togglePlay() {
  clearHighlight();
  lab.motion.toggle();
  lastTime = performance.now();
  if (lab.motion.guided) notify('Following Ruta 1. Drag to look around.');
  schedule();
}

function updateLabel(key) {
  const range = $(key), n = range.valueAsNumber;
  const [, min, max, , unit = '%'] = sliders[key];
  range.style.setProperty('--progress', (n - min) / (max - min) * 100 + '%');
  $(key + 'Value').textContent = n + (unit === '%' ? '' : ' ') + unit;
  range.setAttribute('aria-valuetext', $(key + 'Value').textContent);
}
function draft() {
  return Object.fromEntries([['lakeOffsets', levels?.offsets ?? state.edit.lakeOffsets],
    ...hillKeys.map(key => [key, $(key).valueAsNumber]),
    ...fitKeys.map(key => [key, $(key).checked])]);
}
function pending() { return !sameSettings(draft(), state.edit); }
function editLevels() {
  if (state.edit.lakes && state.edit.lakeOffsets !== levels.offsets) {
    // Only the editable side follows input. The renderer picks up the last
    // value once per animation frame, including while a pointer is held.
    state.edit = { ...state.edit, lakeOffsets:levels.offsets };
    showReference(state.solo === 'left' ? 'both' : state.solo);
  }
  updatePending();
}
function updatePending() {
  const invalid = !!levels?.invalid;
  const changed = invalid || pending();
  // While turning lake fitting on, preview the offsets on the existing
  // ground until the user applies or discards the new fitting checkbox.
  const preview = !state.edit.lakes && $('lakes').checked ? levels?.offsets : undefined;
  if (state.preview !== preview) {
    state.preview = preview;
    showReference(state.solo === 'left' ? 'both' : state.solo);
  }
  $('lakeLevels').hidden = !$('lakes').checked && !state.highlight && !invalid;
  levels?.status(state.edit.lakes);
  $('apply').disabled = !changed || invalid;
  $('undo').disabled = !changed;
  $('pending').textContent = invalid ? 'Correct the lake elevation or discard changes.'
    : changed ? 'Rebuild to apply hill and fitting changes.' : '';
  document.querySelector('[data-panel="landforms"]').classList.toggle('pending', changed);
  $('save').disabled = busy || changed;
  $('save').title = changed ? 'Rebuild or discard your pending relief before saving' : 'Save the edited terrain and viewpoint';
  $('pin').disabled = changed;
  $('baseline').disabled = changed || fitKeys.every(key => !state.edit[key]);
}
function showReference(solo = 'both') {
  state.solo = solo;
  $('comparison').dataset.solo = solo;
  for (const side of ['left', 'right']) {
    const label = $(side + 'Label');
    label.title = solo === side ? 'Return to split view' : 'Show only the ' + (side === 'left' ? 'reference' : 'edit');
    pressed(label, solo === side);
  }
  $('comparison').hidden = $('referenceBox').hidden = !state.split;
  $('styleHeading').textContent = state.split ? 'Right style' : 'Style';
  const sameLook = referenceName === 'Original ground' && sameSettings(originalGround(state.edit), state.reference);
  const sameLevelStudy = referenceName === 'Mapped levels' && sameSettings(mappedLevels(state.edit),state.reference);
  const fitted = fitKeys.filter(k => state.edit[k]);
  const fitTitle = fitted.length === 1 ? fitLabels[fitted[0]] : 'Fitted ground';
  $('leftLabel').textContent = referenceName === 'Original ground' && !sameLook
    ? title(state.reference) : referenceName || title(state.reference);
  $('rightLabel').textContent = sameLook && fitted.length ? fitTitle : title(state.edit);
  if (sameLevelStudy || sameLook) {
    const lake = levels?.catalog.get(state.lakeId);
    const offset = lake && (state.preview ?? appliedLevels(state.edit))[lake.id];
    if (offset) $('rightLabel').textContent = lake.short + ' ' + signedLevel(offset);
    else if (sameLevelStudy) $('rightLabel').textContent = 'Preview levels';
  }
  const checking = !!state.split && sameLook && fitted.length>0;
  $('baseline').textContent = checking ? 'End comparison' : 'Compare original ground';
  pressed($('baseline'), checking);
  $('comparison').style.setProperty('--divide', position * 100 + '%');
  $('handle').setAttribute('aria-valuenow', Math.round(position * 100));
  pressed($('compare'), !!state.split);
  schedule();
}
function showSettings(keepDraft = false) {
  for (const [id, target] of thumbnails) pressed(target.parentElement, state.edit.style === id);
  for (const key of Object.keys(sliders)) {
    if (!keepDraft || !hillKeys.includes(key)) $(key).value = state.edit[key];
    updateLabel(key);
  }
  if (!keepDraft) {
    for (const key of fitKeys) $(key).checked = state.edit[key];
    levels?.show(state.lakeId, state.edit.lakeOffsets);
  }
  const source = state.edit.source;
  $('source').value = source;
  $('mix').parentElement.hidden = source === 'illustrated';
  $('sourceNote').textContent = {
    aerial: 'Cuenca aerial imagery fades near the camera to reveal grass and stone.',
    satellite: 'Modified Sentinel-2 composite. Cuenca imagery fills gaps.',
    illustrated: 'Color follows elevation, slope, moisture and land cover.',
  }[source];
  updatePending();
  showReference();
}
function referenceOptions() {
  const menu = $('reference');
  menu.replaceChildren();
  if (pinned) menu.add(new Option('Pinned · ' + title(pinned), 'pinned'));
  menu.add(new Option('Original ground', 'baseline'));
  menu.add(new Option('Mapped levels', 'levels'));
  for (const [id, look] of Object.entries(looks)) {
    const option = new Option(look.name, id);
    option.disabled = !available(look.source);
    menu.add(option);
  }
  library.forEach((record, index) => menu.add(new Option('Saved · ' + record.name, String(index))));
  const selected = [...menu.options].find(option => {
    const candidate = referenceFor(option.value);
    return sameSettings(candidate.settings, state.reference) && (!referenceName || candidate.name === referenceName);
  });
  if (!selected) menu.add(new Option(referenceName === 'Original ground' ? title(state.reference)
    : referenceName || 'Previous reference', 'previous'));
  menu.value = selected?.value ?? 'previous';
}
function referenceFor(id) {
  if (id === 'pinned') return { name: 'Pinned · ' + title(pinned), settings: pinned };
  if (id === 'baseline') return { name: 'Original ground', settings: originalGround(state.edit) };
  if (id === 'levels') return { name: 'Mapped levels', settings: mappedLevels(state.edit) };
  if (id === 'previous') return { name: referenceName, settings: state.reference };
  if (Object.hasOwn(looks, id)) return { name: looks[id].name, settings: style(id) };
  return library[Number(id)];
}

// Only shape changes build a new world. Commit the settings after the new
// surface can support the camera. Keep the other side of a split resident.
async function changeWorld(settings, asReference, view, name) {
  if (busy) return;
  if (Object.keys(settings.lakeOffsets).some(id => !levels.catalog.has(+id))) {
    referenceOptions();
    notify('A lake in this preset is missing from the local Cajas data.');
    return false;
  }
  if (!available(settings.source)) {
    referenceOptions();
    notify('This preset needs missing ground imagery.');
    return false;
  }
  const build = !lab.pool.get(settings);
  if (build) {
    notify('');
    lock(true);
    $('loadingTitle').textContent = asReference ? 'Building the reference' : 'Rebuilding terrain';
    progress(2, 'Keeping the current viewpoint');
    await new Promise(requestAnimationFrame);
  }
  try {
    const keep = asReference || !state.split ? state.edit : state.reference;
    const entry = await lab.pool.prepare(settings, keep);
    const { world } = entry;
    if (asReference) {
      if (!state.split) $('editor').scrollTop = 0;
      state.reference = { ...settings };
      referenceName = name;
      state.split = position;
    } else {
      entry.levels.set(appliedLevels(settings));
      const current = lab.motion.pilot;
      lab.motion.place(world, view?.site ?? state.site, view?.mode ?? current.mode, view ?? current);
      if (view) {
        state.site = view.site;
        state.sky = view.sky;
        state.lakeId = levels.catalog.has(view.lakeId) ? view.lakeId : siteLakes[view.site];
      }
      state.highlight = null;
      state.edit = { ...settings };
    }
  } catch (error) {
    if (!lab.pool.get(state.reference)) state.split = 0;
    if (!lab.pool.get(state.edit)) {
      $('loadingTitle').textContent = 'Restoring the previous terrain';
      try { await lab.pool.prepare(state.edit, state.reference); }
      catch (recovery) { fail(recovery); return false; }
    }
    lock(false);
    referenceOptions();
    showSettings(true);
    showView();
    notify(error.message);
    return false;
  }
  lock(false);
  if (build) lab.resize();
  referenceOptions();
  showSettings(asReference);
  showView();
  return true;
}
function compare() {
  if (state.split) {
    state.split = 0;
    showReference();
  } else if (sameSettings(state.edit, state.reference) && !pinned) {
    if (fitKeys.some(k => state.edit[k])) return compareGround();
    const id = state.edit.style !== 'painted' ? 'painted' : available('aerial') ? 'original' : 'illustrated';
    changeWorld(style(id), true, null, looks[id].name);
  } else changeWorld(state.reference, true, null, referenceName);
}

function compareGround() {
  const { settings, name } = referenceFor('baseline');
  return changeWorld(settings, true, null, name);
}

function available(source) {
  return !lab || source === 'illustrated' || !!lab.textures[source];
}
function controls() {
  for (const [id, label] of Object.entries(sites)) $('site').add(new Option(label, id));
  for (const [id, label] of Object.entries(skies)) $('sky').add(new Option(label, id));
  for (const [id, look] of Object.entries(looks)) {
    const pick = button(look.name, () => {
      notify('');
      state.edit = style(id, state.edit);
      showSettings(true);
    });
    pick.className = '';
    const tile = document.createElement('canvas');
    tile.setAttribute('aria-hidden', 'true');
    tile.width = 192;
    tile.height = 96;
    thumbnails.set(id, tile);
    pick.prepend(tile);
    $('looks').append(pick);
  }
  for (const panel of document.querySelectorAll('[data-controls]')) {
    for (const key of panel.dataset.controls.split(' ')) {
      const [label, min, max] = sliders[key];
      const row = document.createElement('label');
      row.htmlFor = key;
      row.innerHTML = `<span class="row">${label}<output id="${key}Value" for="${key}"></output></span>
        <input type="range" id="${key}" min="${min}" max="${max}" aria-label="${label}">`;
      panel.append(row);
      $(key).oninput = event => {
        updateLabel(key);
        if (hillKeys.includes(key)) return updatePending();
        state.edit[key] = event.target.valueAsNumber;
        showReference();
      };
    }
  }
  const tabs = [...document.querySelectorAll('[data-panel]')];
  for (const tab of tabs) tab.onclick = () => {
    if (tab.dataset.panel !== 'landforms') clearHighlight();
    for (const item of tabs) {
      pressed(item, item === tab);
      $(item.dataset.panel).hidden = item !== tab;
    }
    if ($('editor').clientHeight < 580) $('editor').scrollTop = $('sectionList').offsetTop - $('editor').offsetTop - 4;
  };
  for (const key of fitKeys) $(key).onchange = updatePending;
  $('baseline').onclick = () => $('baseline').getAttribute('aria-pressed') === 'true' ? compare() : compareGround();
  $('apply').onclick = () => changeWorld({ ...state.edit, ...draft() }, false);
  $('undo').onclick = () => showSettings();
  $('reset').onclick = () => {
    state.edit = style(state.edit.style, state.edit);
    if (!available(state.edit.source)) state.edit.source = 'illustrated';
    showSettings(true);
  };
  for (const action of ['plain', 'defaults']) $(action).onclick = () => {
    for (const key of hillKeys) {
      $(key).value = action === 'plain' ? 0 : sliders[key][3];
      updateLabel(key);
    }
    updatePending();
  };
  $('source').onchange = () => { state.edit.source = $('source').value; showSettings(true); };
  $('reference').onchange = () => {
    const { settings, name } = referenceFor($('reference').value);
    changeWorld(settings, true, null, name);
  };
  $('pin').onclick = () => {
    pinned = { ...state.edit };
    changeWorld(pinned, true, null, 'Pinned · ' + title(pinned));
    notify('Left side pinned. Choose a new right style.');
  };
  $('compare').onclick = compare;
  for (const side of ['left', 'right']) {
    $(side + 'Label').onclick = () => showReference(state.solo === side ? 'both' : side);
  }
  $('walk').onclick = () => jump(state.site, 'walk');
  $('flight').onclick = () => jump(state.site, 'flight');
  $('site').onchange = () => jump($('site').value, lab.motion.pilot.mode);
  $('home').onclick = () => jump(state.site, lab.motion.pilot.mode);
  $('play').onclick = togglePlay;
  $('sky').onchange = () => { state.sky = $('sky').value; schedule(); };
  $('focus').onclick = () => {
    const hidden = document.body.classList.toggle('focus');
    const text = hidden ? 'Show inspector' : 'Hide inspector';
    $('focus').title = text;
    $('focus').setAttribute('aria-label', text);
  };
  referenceOptions();
  showSettings();
}

function clearHighlight() {
  if (!state.highlight) return;
  state.highlight = null;
  updatePending();
  schedule();
}

function selectLake(id) {
  stop();
  notify('');
  state.lakeId = state.highlight = id;
  if (document.body.classList.contains('focus')) $('focus').click();
  if ($('landforms').hidden) document.querySelector('[data-panel="landforms"]').click();
  levels.show(id);
  updatePending();
  if (state.split) showReference(state.solo === 'left' ? 'both' : state.solo);
  // Keep the selector, elevation and slider between the sticky tabs and
  // rebuild action, including when the inspector sits below the landscape.
  const rail = $('editor'), rect = rail.getBoundingClientRect();
  const top = rect.top + $('sectionList').offsetHeight + 8;
  const target = rail.clientHeight < 314 ? $('lakeChoice') : $('lakeLevels');
  if (target.getBoundingClientRect().top < top || $('lakeEdit').getBoundingClientRect().bottom > rect.bottom - 76) {
    rail.scrollTop += target.getBoundingClientRect().top - top;
  }
}
function locateLake(id) {
  selectLake(id);
  lab.motion.place(active(), state.site, 'flight', lab.locateLake(active(), id));
  showView();
}

function navigation() {
  function drag(el, move, tap) {
    let last, moved;
    el.onpointerdown = e => {
      if (busy || !e.isPrimary || e.button) return;
      el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      last = e;
      moved = !tap || lab.motion.pilot.mode !== 'flight';
    };
    const withinTap = e => Math.hypot(e.clientX-last.clientX, e.clientY-last.clientY) <= (e.pointerType === 'touch' ? 8 : 5);
    el.onpointermove = e => {
      if (!last || e.pointerId !== last.pointerId || busy) return;
      if (!moved && withinTap(e)) return;
      moved = true;
      move(e, last);
      last = e;
      schedule();
    };
    el.onpointerup = e => {
      if (!last || e.pointerId !== last.pointerId) return;
      if (!busy && !moved && withinTap(e) && lab.motion.pilot.mode === 'flight') tap(e);
      last = null;
    };
    el.onpointercancel = el.onlostpointercapture = e => { if (last?.pointerId === e.pointerId) last = null; };
  }
  drag($('scene'), (e, last) => {
    const scale = Math.PI / Math.min(960, $('scene').clientWidth);
    lab.motion.look((e.clientX - last.clientX) * scale, (e.clientY - last.clientY) * scale);
  }, e => {
    const id = lab.pickLake(e.clientX, e.clientY);
    if (id) selectLake(id);
    else clearHighlight();
  });
  function divide(value) {
    state.split = position = Math.max(.05, Math.min(.95, value));
    showReference();
  }
  drag($('handle'), e => {
    const rect = $('view').getBoundingClientRect();
    divide((e.clientX - rect.left) / rect.width);
  });
  $('handle').onkeydown = event => {
    const step = { ArrowLeft: -.025, ArrowRight: .025, ArrowUp: .025, ArrowDown: -.025, Home: -1, End: 1 }[event.key];
    if (step) {
      event.stopPropagation();
      event.preventDefault();
      divide(position + step);
    }
  };
  const movement = ['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'];
  window.addEventListener('keydown', e => {
    if (busy || e.altKey || e.metaKey || e.ctrlKey || document.querySelector('dialog[open]')) return;
    if (e.code === 'Escape') {
      stop();
      clearHighlight();
      if (state.solo !== 'both') showReference();
      if (document.body.classList.contains('focus')) $('focus').click();
      return;
    }
    if (e.target.matches('input:not([type=range]), select, textarea')) return;
    if (e.target.matches('input[type=range]') && !e.code.startsWith('Key')) return;
    if (e.code === 'Space' && !e.target.closest('button')) {
      e.preventDefault();
      if (!e.repeat) togglePlay();
    } else if (movement.includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) {
        clearHighlight();
        lastTime = performance.now();
        lab.motion.keys.add(e.code);
        schedule();
      }
    }
  });
  window.addEventListener('keyup', e => { lab?.motion.keys.delete(e.code); });
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  new ResizeObserver(() => {
    if (!lab || busy) return;
    lab.resize();
    schedule();
  }).observe($('view'));
}

function download(record) {
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = record.name.replace(/[^\p{L}\d_-]+/gu, '-') + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function saveLibrary(records) {
  if (storageError) throw new Error(storageError);
  localStorage.setItem(storageKey, JSON.stringify(records));
  library = records;
  referenceOptions();
}
function presetPlace({ site, lakeId }) {
  return levels?.catalog.get(lakeId)?.short ?? sites[site];
}
function listRecords() {
  const list = $('records');
  list.replaceChildren();
  if (!library.length) {
    const p = document.createElement('p');
    p.textContent = storageError || 'No presets yet. Save your current view or open a Terrain Studio JSON file.';
    list.append(p);
  }
  for (const record of library) {
    const article = document.createElement('article');
    const h = document.createElement('h3');
    h.textContent = record.name;
    const info = document.createElement('p');
    info.className = 'note';
    info.textContent = [presetPlace(record.view), record.view.mode === 'flight' ? 'Flight' : 'Walk', title(record.settings)].join(' · ');
    const row = document.createElement('div');
    row.className = 'row';
    const remove = button('Delete', () => {
      if (remove.textContent !== 'Confirm delete') {
        remove.textContent = 'Confirm delete';
        remove.onblur = () => { remove.textContent = 'Delete'; };
        return;
      }
      try {
        saveLibrary(library.filter(r => r !== record));
        listRecords();
      } catch { $('importError').textContent = 'Couldn’t update browser storage.'; }
    }, 'remove');
    row.append(button('Open', () => {
      $('library').close();
      changeWorld(record.settings, false, record.view);
    }, 'secondary'), button('Compare', () => {
      $('library').close();
      changeWorld(record.settings, true, null, record.name);
    }), button('JSON', () => download(record)), remove);
    article.append(h, info, row);
    list.append(article);
  }
}
function readLibrary() {
  try {
    library = JSON.parse(localStorage.getItem(storageKey) || '[]').map(readPreset);
    storageError = '';
  } catch {
    storageError = 'Saved presets unavailable. Download JSON to keep your changes.';
  }
}
function presets() {
  readLibrary();
  window.addEventListener('storage', event => {
    if (event.key !== null && event.key !== storageKey) return;
    readLibrary();
    referenceOptions();
    if ($('library').open) listRecords();
    $('store').disabled = !!storageError;
    if ($('saveDialog').open) $('saveError').textContent = storageError;
  });
  $('save').onclick = () => {
    stop();
    $('saveError').textContent = storageError;
    $('store').disabled = !!storageError;
    $('name').value = (looks[state.edit.style].name + ' · ' + presetPlace(state)).slice(0, $('name').maxLength);
    $('saveDialog').showModal();
    $('name').select();
  };
  $('saveForm').onsubmit = e => { e.preventDefault(); save(false); };
  function save(exportFile) {
    const name = $('name').value.trim();
    if (!name) { $('saveError').textContent = 'Enter a preset name.'; return; }
    try {
      const record = preset(name, state.edit, { ...lab.motion.view(active()), site: state.site, sky: state.sky, lakeId: state.lakeId });
      if (exportFile) {
        download(record);
        $('saveDialog').close();
        return;
      }
      if (library.some(r => r.name === name)) {
        $('saveError').textContent = 'That name is already saved. Choose another to keep both.';
        return;
      }
      saveLibrary([record, ...library]);
      $('saveDialog').close();
      notify('Preset saved in this browser.');
    } catch (error) {
      $('saveError').textContent = storageError || 'Couldn’t save this preset. Download JSON to keep it.';
    }
  }
  $('export').onclick = () => { if ($('saveForm').reportValidity()) save(true); };
  $('presets').onclick = () => {
    stop();
    listRecords();
    $('importError').textContent = '';
    $('library').showModal();
  };
  $('open').onclick = () => $('file').click();
  $('file').onchange = async () => {
    const file = $('file').files[0];
    $('file').value = '';
    if (!file) return;
    try {
      if (file.size > 16384) throw Error();
      const record = readPreset(JSON.parse(await file.text()));
      $('library').close();
      if (await changeWorld(record.settings, false, record.view)) notify('Preset opened. Save to keep it in this browser.');
    } catch {
      $('importError').textContent = 'Choose a valid Terrain Studio JSON preset (version 1, up to 16 KB).';
    }
  };
}

// A section every 120 m through Taller's copy of the same 40 m Cajas grid.
// Give the landscape a visible starting point while WebGL builds the mesh.
async function drawSections() {
  const [{ decodeTerrain }, response] = await Promise.all([
    import('../../studio/dem-render.js'), fetch('../../examples/dem-scenes/cajas/terrain.bin'),
  ]);
  const bytes = await response.arrayBuffer();
  if (!response.ok || bytes.byteLength !== 501 * 498 * 2) return;
  const { height, water } = decodeTerrain(bytes, {});
  const ctx = $('profile')?.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#151a17';
  ctx.lineWidth = 1.25;
  for (let row = 497; row > 0; row -= 3) {
    const at = x => 390 + (497 - row) * .94 - (height[row * 501 + x] - 3500) * .26;
    ctx.beginPath();
    ctx.moveTo(0, 1050);
    for (let x = 0; x < 501; x++) ctx.lineTo(x * 2.88, at(x));
    ctx.lineTo(1440, 1050);
    ctx.fill();
    ctx.strokeStyle = 'rgba(193,219,154,' + (.14 + .55 * (1 - row / 497)) + ')';
    ctx.stroke();
    ctx.fillStyle = '#b6dedf';
    for (let x = 0; x < 501; x++) if (water[row * 501 + x]) ctx.fillRect(x * 2.88, at(x), 3, 1.7);
    ctx.fillStyle = '#151a17';
  }
}

async function start() {
  drawSections().catch(() => $('profile')?.remove());
  presets();
  controls();
  navigation();
  lock(true);
  let engine;
  try { engine = await import('./landscape.mjs'); }
  catch {
    throw new Error('Run npm start in Taller del Páramo with cajas-expedition beside it. Open /lab/terrain/ on the local Taller server.');
  }
  lab = await engine.landscape($('scene'), progress, notify);
  const entry = await lab.pool.prepare(state.edit);
  const { world } = entry;
  entry.levels.set(appliedLevels(state.edit));
  levels = lakeEditor(world.lakes, { select:selectLake, locate:locateLake, changed:editLevels });
  for (const option of $('source').options) option.disabled = !available(option.value);
  for (const [id, tile] of thumbnails) {
    if (available(looks[id].source)) continue;
    tile.parentElement.disabled = true;
    tile.parentElement.title = 'Ground imagery unavailable';
  }
  if (!available('aerial')) {
    state.edit = style('illustrated',state.edit);
    state.reference = style('illustrated',state.reference);
  }
  referenceOptions();
  showSettings();
  lab.motion.place(world, state.site, launch.get('mode') === 'walk' ? 'walk' : 'flight');
  progress(96, 'Rendering the six terrain styles');
  await new Promise(requestAnimationFrame);
  lab.resize();
  lab.thumbnails(state.edit, thumbnails);
  lab.draw(state, .1);
  $('profile')?.remove();
  lock(false);
  if (!available('aerial') || !available('satellite')) notify('Missing imagery. Unavailable styles are disabled.');
  showView();
  window.addEventListener('pagehide', event => { if (!event.persisted) lab.dispose(); });
  if (['charco','zharos'].includes(site) || launch.has('lower') || ['ground','levels'].includes(launch.get('compare'))) {
    if (launch.get('compare') === 'ground') await compareGround();
    if (launch.get('compare') === 'levels') {
      const { settings, name } = referenceFor('levels');
      await changeWorld(settings,true,null,name);
    }
    document.querySelector('[data-panel="landforms"]').click();
  }
}
start().catch(fail);
