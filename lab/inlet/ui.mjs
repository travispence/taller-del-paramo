import { CAMERA, DEFAULT_PRESET, FIRST_SCENE_SEED, FITTED_SEED, PRESET_VERSION, cleanPreset, createInlet } from './model.mjs';
import { markReference, renderInlet } from './scene.mjs';
import { FIELD_PROFILE, TRANSECT, measureTransect, showProfile, transectStats } from './transect.mjs';

const field = id => document.getElementById(id);
const form = field('settings');
const stage = field('stage');
const seed = field('seed');
const scene = field('scene');
const photo = field('photo');
const photoMarks = field('photo-marks');
const frameCaption = field('frame-caption');
const statuses = field('preset-status');
const photoCaption = 'Reedy inlet of Laguna Taitachugo–Mamamag. Field photograph by Travis Pence.';
const fittedCaption = 'Six landmarks register the baseline fit to the field photo. Distances and elevations use synthetic units.';
const seededCaption = 'A synthetic inlet from the same viewpoint. The seed varies the banks, ridge, rock and vegetation.';
let model = createInlet();
let request = 0;
let comparisonMode = 'fitted';

const fieldStats = transectStats(FIELD_PROFILE);
showProfile(field('field-profile'), FIELD_PROFILE);

function updateTransect(result) {
  const report = field('transect-report');
  report.hidden = !result;
  if (!result) return;
  showProfile(field('model-profile'), result.profile);
  const source = comparisonMode === 'seeded' ? 'Seed ' + model.seed : 'Fitted seed ' + model.seed;
  const placement = model.preset.placement === 'independent' ? 'independent' : 'clustered';
  const runs = count => count + ' reed ' + (count === 1 ? 'run' : 'runs');
  field('transect-stats').textContent = source + ' · ' + placement + ' · ' + result.agreements + ' of ' + result.legible +
    ' clear photo bins agree. Model has ' + runs(result.clumps) + ' and a longest open gap of ' + (result.longestGap * TRANSECT.binWidth) +
    ' px. Photo has ' + runs(fieldStats.clumps) + ' and a longest open gap of ' + (fieldStats.longestGap * TRANSECT.binWidth) + ' px.';
}

function render() {
  cancelAnimationFrame(request);
  request = 0;
  const data = new FormData(form);
  const view = data.get('view');
  const isPhoto = view === 'photo';
  if (!isPhoto) comparisonMode = view === 'seeded' ? 'seeded' : 'fitted';
  const mode = comparisonMode;
  const nextSeed = seed.validity.valid ? seed.valueAsNumber : model.preset.seed;
  const layers = Array.from(form.querySelectorAll('[name=layer]:checked'), input => input.value);
  model = createInlet({ version: PRESET_VERSION, mode, seed: nextSeed, stage: stage.valueAsNumber, layers, placement: data.get('placement') });
  const landmarks = layers.includes('landmarks');
  const transect = layers.includes('transect');

  // The native values remain in place when hidden by the photograph.
  stage.disabled = isPhoto;
  seed.disabled = isPhoto || mode !== 'seeded';
  field('image-download').disabled = isPhoto;
  field('preset-download').disabled = isPhoto;
  for (const input of form.querySelectorAll('[name=layer]')) {
    input.disabled = isPhoto && !['landmarks', 'transect'].includes(input.value);
  }
  field('stage-value').value = model.stage === 0 ? '0.00' : model.stage.toFixed(2);
  scene.hidden = isPhoto;
  photo.hidden = !isPhoto;
  photoMarks.hidden = !isPhoto || (!landmarks && !transect);
  frameCaption.textContent = isPhoto ? photoCaption : mode === 'fitted' ? fittedCaption : seededCaption;
  field('stats').textContent = isPhoto ? '' : `Scene seed ${model.seed} · fixed field camera`;
  field('habitat-key').hidden = isPhoto || !model.preset.layers.includes('habitat');
  if (isPhoto) {
    if (!photoMarks.hidden) markReference(photoMarks, { landmarks, transect });
    updateTransect(transect ? measureTransect(model) : null);
  } else {
    scene.setAttribute('aria-label', mode === 'seeded' ? 'Seeded interpretation of a páramo inlet' : 'Reference-fitted reconstruction of the Taitachugo inlet');
    updateTransect(renderInlet(scene, model));
  }
}

function scheduleRender() {
  cancelAnimationFrame(request);
  request = requestAnimationFrame(render);
}
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', scheduleRender);
field('new-seed').addEventListener('click', () => {
  form.elements.view.value = 'seeded';
  seed.value = (Math.floor(Math.random() * 999999) + 1 + model.seed) % 1000000;
  render();
});

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

field('image-download').addEventListener('click', () => {
  if (request) render();
  const image = document.createElement('canvas');
  image.width = CAMERA.width;
  image.height = CAMERA.height;
  renderInlet(image, model);
  const name = `taitachugo-${model.preset.mode}-${model.seed}.png`;
  image.toBlob(blob => { if (blob) download(blob, name); });
});
field('preset-download').addEventListener('click', () => {
  if (request) render();
  const preset = { ...model.preset, seed: model.preset.mode === 'fitted' ? FITTED_SEED : model.seed };
  const data = new Blob([JSON.stringify(preset, null, 2) + '\n'], { type: 'application/json' });
  download(data, `taitachugo-${model.preset.mode}-${model.seed}.json`);
});
field('preset-upload').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 4096) throw new Error('Large preset');
    const preset = cleanPreset(JSON.parse(await file.text()));
    form.elements.view.value = preset.mode;
    form.elements.placement.value = preset.placement ?? 'clustered';
    seed.value = preset.seed;
    stage.value = preset.stage;
    for (const input of form.querySelectorAll('[name=layer]')) input.checked = preset.layers.includes(input.value);
    render();
    statuses.textContent = `Restored seed ${model.seed}.`;
  } catch {
    statuses.textContent = 'Choose a valid Taitachugo version 1 preset.';
  } finally {
    event.target.value = '';
  }
});

stage.value = DEFAULT_PRESET.stage;
seed.value = FIRST_SCENE_SEED;
if (new URLSearchParams(location.search).get('view') === 'transect') {
  form.querySelector('[name=layer][value=transect]').checked = true;
}
render();
