import {imagePath,preset} from './preset.mjs';

const byId = id => document.getElementById(id);
const seed = byId('seed'), view = byId('view');
const baseline = byId('baseline'), candidate = byId('candidate');

for (const [value,specimen] of Object.entries(preset.seeds)) seed.add(new Option(specimen.label,value));
for (const [value,camera] of Object.entries(preset.views)) view.add(new Option(camera.label,value));

const params = new URLSearchParams(location.search);
seed.value = Object.hasOwn(preset.seeds,params.get('seed')) ? params.get('seed') : '8127';
view.value = Object.hasOwn(preset.views,params.get('view')) ? params.get('view') : 'shoots';

function show() {
  const close = view.value === 'shoots';
  baseline.src = imagePath(seed.value,view.value,'baseline');
  candidate.src = imagePath(seed.value,view.value,'candidate');
  baseline.alt = close ? 'Existing model with separated leaf pairs and loose yellow heads on terminal shoots.'
    : 'Existing seeded shrub with loosely spaced dark leaf pairs and yellow flower heads on fine shoots.';
  candidate.alt = close ? 'Compact study with close opposite leaf pairs, pale rolled edges and tighter yellow heads.'
    : 'The same seeded shrub with tighter silver-green foliage and close clusters of yellow heads.';
  const {height} = preset.views[view.value];
  byId('scale').textContent = `Seed ${seed.value} · same fixed camera and lighting · ${height} m frame height`;
}

for (const control of [seed,view]) control.addEventListener('change',() => {
  const url = new URL(location.href);
  url.searchParams.set('seed',seed.value);
  url.searchParams.set('view',view.value);
  history.replaceState(null,'',url);
  show();
});

show();
byId('controls').hidden = false;
