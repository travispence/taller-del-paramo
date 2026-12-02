const byId = id => document.getElementById(id);
const field = byId('field');
const controls = Object.fromEntries(['seed', 'habit', 'age', 'exposure', 'yaw', 'leafProfile'].map(id => [id, byId(id)]));
const viewButtons = [...document.querySelectorAll('input[name="view"]')];
const leafComparators = {
  reticulata: 'Usually five or seven leaflets. The larger leaflets have a deep notch and smooth or shallowly scalloped tips.',
  simpsoniae: 'Five or seven broad leaflets with a notched tip and smooth or gently scalloped margins.',
  incana: 'Three narrow leaflets with rounded teeth. A thin whitish felt covers the underside.',
  lanuginosa: 'Usually five or seven elliptic leaflets with scalloped margins and notched tips. Yellowish wool covers the underside.'
};
const fieldPhotos = '../experiments/polylepis/references/';
const collection = '../examples/';
const photos = {
  arch: [fieldPhotos + 'field-01.webp', 'Reclining trunk', 'A Polylepis trunk growing low along the ground'],
  edge: [fieldPhotos + 'field-02.webp', 'Woodland edge', 'Polylepis woodland viewed from its outer edge'],
  bark: [fieldPhotos + 'field-03.webp', 'Limbs over a ravine', 'Moss-covered banks and angled trunks framing a wooded ravine'],
  field: [fieldPhotos + 'field-04.webp', 'Shaded woodland interior', 'Low crossing limbs and fine hanging material above a seated person in the shaded woodland'],
  reclining: [fieldPhotos + 'field-05.webp', 'Crowns over a clearing', 'Crooked supports and irregular leafy crowns around a woodland clearing'],
  moss: [fieldPhotos + 'field-06.webp', 'Moss on timber', 'Moss growing on wood in the woodland'],
  leaning: [collection + 'plants/polylepis-leaning-40/reference.webp', 'Leaning trunks', 'Leaning red-barked trunks beside a woodland path'],
  zigzag: [collection + 'plants/polylepis-zigzag-55/reference.webp', 'Crossing limbs', 'A horizontal limb crossing bent trunks at the edge of a path'],
  trunks: [collection + 'plants/polylepis-3d/reference.webp', 'Red-barked trunks', 'Closer crop of red-barked Polylepis trunks'],
  woodland: [collection + 'photo-scenes/woodland-tunnel/reference.webp', 'Woodland path', 'A hiker beneath twisted highland trees']
};
const photoSelect = byId('reference');
for (const [key, [, title]] of Object.entries(photos)) photoSelect.add(new Option(title, key));
function showPhoto(key) {
  const [src, , alt] = photos[key];
  photoSelect.value = key;
  if (byId('photo').getAttribute('src') !== src) {
    byId('photo').src = src;
    byId('photo-link').href = src;
  }
  byId('photo').alt = alt;
  byId('photo-credit').textContent = src.startsWith(fieldPhotos)
    ? 'Field photograph ' + Number(src.match(/(\d+)\.webp$/)[1]) + ' of 6'
    : 'Photograph by Travis Pence';
}
let lastReferenceContext;
const requestedPhoto = new URLSearchParams(location.search).get('ref');
let photoChoice = Object.hasOwn(photos, requestedPhoto) ? requestedPhoto : null;

function numberInRange(value, fallback, min, max, integral = false) {
  if (value == null || String(value).trim() === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (integral && !Number.isInteger(n))) return fallback;
  return n;
}

function applySettings(preset) {
  const params = new URLSearchParams(location.search);
  const value = key => params.get(key) ?? preset[key];
  const stage = numberInRange(value('stage'), preset.stage, 1, 999, true);
  controls.seed.value = numberInRange(value('seed'), 40, 0, 0xffffffff, true);
  const reclining = controls.habit.querySelector('[value="reclining"]');
  reclining.disabled = reclining.hidden = stage < 13;
  byId('view-edge').disabled = stage < 16;
  const habit = [...controls.habit.options].find(option => option.value === value('habit') && !option.disabled);
  controls.habit.value = habit?.value ?? 'leaning';
  const profile = value('leafProfile');
  controls.leafProfile.value = Object.hasOwn(leafComparators, profile) ? profile : 'reticulata';
  controls.age.value = numberInRange(value('age'), .72, 0, 1);
  controls.exposure.value = numberInRange(value('exposure'), .55, 0, 1);
  const degrees = numberInRange(value('yaw'), 0, -360, 360);
  controls.yaw.value = degrees > 180 ? degrees - 360 : degrees < -180 ? degrees + 360 : degrees;
  const selected = viewButtons.find(button => button.value === value('view') && !button.disabled) ?? byId('view-tree');
  selected.checked = true;
  return stage;
}

function options(stage) {
  return {
    stage,
    ...(stage >= 30 && {leafProfile: controls.leafProfile.value}),
    seed: controls.seed.valueAsNumber,
    habit: controls.habit.value,
    age: controls.age.valueAsNumber,
    exposure: controls.exposure.valueAsNumber,
    yaw: controls.yaw.valueAsNumber,
    view: viewButtons.find(button => button.checked).value
  };
}

function updateReadouts(state) {
  for (const key of ['age', 'exposure', 'yaw']) {
    const value = key === 'yaw' ? state.yaw + '°' : Math.round(state[key] * 100) + '%';
    byId(key + '-value').value = value;
    controls[key].setAttribute('aria-valuetext', value);
  }
}

function describe(state) {
  const viewName = viewButtons.find(button => button.value === state.view).labels[0].textContent;
  field.setAttribute('aria-label', viewName + ' view of generated Polylepis, seed ' + state.seed + ', rotated ' + state.yaw + ' degrees');
  const leafPanel = byId('leaf-controls');
  leafPanel.hidden = !(state.view === 'foliage' && state.stage >= 30);
  if (!leafPanel.hidden) {
    byId('leaf-traits').textContent = leafComparators[state.leafProfile];
    field.setAttribute('aria-label', field.getAttribute('aria-label') + ', leaf comparator Polylepis ' + state.leafProfile);
  }
  updateReadouts(state);
  const referenceContext = state.view + '/' + state.habit;
  if (referenceContext !== lastReferenceContext) {
    const viewPhoto = {bark: 'bark', foliage: 'reclining', woodland: 'field', edge: 'edge'};
    const habitPhoto = state.habit === 'reclining' ? 'arch' : state.habit;
    if (lastReferenceContext !== undefined) photoChoice = null;
    showPhoto(photoChoice ?? viewPhoto[state.view] ?? habitPhoto);
    lastReferenceContext = referenceContext;
  }
  byId('edition').textContent = 'Model iteration ' + state.stage;
}

async function start() {
  const [{drawField}, bark, response] = await Promise.all([
    import('./polylepis-field.mjs'), import('./polylepis-bark.mjs'), fetch('../experiments/polylepis/best.json')
  ]);
  if (!response.ok) throw new Error('The selected model preset is unavailable.');
  const preset = await response.json();
  if (!Number.isInteger(preset.stage) || preset.stage < 1) throw new Error('The selected model preset is invalid.');
  const stage = applySettings(preset);
  await bark.prepareBark(stage);
  let pending = false;
  let rangeTimer;
  let lastRender = '';
  let interacted = false;

  function render() {
    pending = false;
    const state = options(stage);
    if (!controls.seed.validity.valid) return;
    const bounds = field.getBoundingClientRect();
    const key = [JSON.stringify(state), bounds.width, bounds.height, devicePixelRatio].join('/');
    if (key !== lastRender) {
      drawField(field, {...state, fitView: true});
      lastRender = key;
    }
    describe(state);
    if (interacted || location.search) {
      const url = new URL(location.href);
      for (const [key, value] of Object.entries(state)) url.searchParams.set(key, value);
      if (stage < 30) url.searchParams.delete('leafProfile');
      if (photoChoice) url.searchParams.set('ref', photoChoice);
      else url.searchParams.delete('ref');
      if (url.href !== location.href) history.replaceState(null, '', url);
    }
    byId('render-state').hidden = true;
    byId('render-state').classList.remove('updating');
    window.fieldReady = true;
  }

  function schedule() {
    if (pending || !controls.seed.validity.valid) return;
    pending = true;
    window.fieldReady = false;
    requestAnimationFrame(() => {
      try { render(); } catch (error) { showFailure(error); }
    });
  }

  photoSelect.addEventListener('change', () => {
    photoChoice = photoSelect.value;
    showPhoto(photoChoice);
    interacted = true;
    schedule();
  });
  for (const input of [...Object.values(controls), ...viewButtons]) {
    input.addEventListener(input === controls.seed ? 'change' : 'input', () => {
      interacted = true;
      clearTimeout(rangeTimer);
      const state = options(stage);
      if (input.type === 'range' && ['woodland', 'edge'].includes(state.view)) {
        // Whole stands take appreciably longer than a single tree. Preserve the
        // last drawing and update the readouts while the thumb is moving.
        updateReadouts(state);
        const status = byId('render-state');
        if (status.hidden) {
          status.classList.add('updating');
          status.textContent = 'Updating the woodland…';
          status.hidden = false;
        }
        window.fieldReady = false;
        rangeTimer = setTimeout(schedule, 180);
      } else {
        schedule();
      }
    });
  }
  controls.seed.addEventListener('change', () => {
    if (!controls.seed.validity.valid) controls.seed.reportValidity();
  });
  byId('new-seed').addEventListener('click', () => {
    controls.seed.value = crypto.getRandomValues(new Uint32Array(1))[0];
    interacted = true;
    schedule();
  });
  render();
  new ResizeObserver(schedule).observe(field);
}

function showFailure(error) {
  const status = byId('render-state');
  status.hidden = false;
  status.textContent = 'Could not render the specimen. ' + error.message;
  window.fieldReady = false;
}

window.fieldReady = false;
start().catch(showFailure);
