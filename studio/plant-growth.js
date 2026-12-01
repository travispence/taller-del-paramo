// Plant growth: the Inspector controls for the 3-D L-system plants (assets with a
// `growth` name in examples/catalog.js). Moving a control regrows the plant in the
// page with scripts/plant_lsystem3d_plants.mjs and shows it in the 3D view. Save
// sends the settings to the server, which rewrites the plant's params.json,
// master.svg and model.glb (scripts/build-lsystem-plants.mjs).
import { PLANT_PARAMS, growPlant, plantSettings } from '../scripts/plant_lsystem3d_plants.mjs';

const byId = id => document.getElementById(id);
const plants = new Map(); // asset id → { saved, settings, mesh, ready }
let asset = null;
let timer = 0;
let hooks = {
  preview() {},
  async saved() {},
  async loadSettings(target) {
    try {
      const response = await fetch(`/api/plants/${encodeURIComponent(target.id)}`);
      return response.ok ? (await response.json()).settings : {};
    } catch {
      return {};
    }
  },
  async saveSettings(target, settings) {
    const response = await fetch(`/api/plants/${encodeURIComponent(target.id)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ settings }),
    });
    if (!response.ok) throw new Error(await response.text());
    return (await response.json()).settings;
  },
};

const same = (a, b) => Object.keys(a).every(key => a[key] === b[key]);
const isDefault = (model, settings) => PLANT_PARAMS[model].every(({ key, value }) => settings[key] === value);

function entry(target) {
  if (!plants.has(target.id)) {
    const record = { saved: null, settings: null, mesh: null };
    record.ready = hooks.loadSettings(target).then(settings => {
      record.saved = plantSettings(target.growth, settings);
      record.settings ??= { ...record.saved };
    });
    plants.set(target.id, record);
  }
  return plants.get(target.id);
}

// The mesh for an asset with its current (possibly unsaved) settings.
export async function growthMesh(target) {
  const record = entry(target);
  await record.ready;
  record.mesh ??= growPlant(target.growth, record.settings);
  return record.mesh;
}

function describe(record, mesh) {
  const model = asset.growth;
  const unsaved = !same(record.settings, record.saved);
  byId('growth-save').disabled = !unsaved;
  byId('growth-reset').disabled = isDefault(model, record.settings);
  byId('growth-state').textContent = unsaved ? 'Unsaved changes' : isDefault(model, record.saved) ? 'Default settings' : 'Saved settings';
  if (!mesh) return;
  let height = 0;
  for (let i = 1; i < mesh.pos.length; i += 3) height = Math.max(height, mesh.pos[i]);
  const tall = height < 1 ? `${Math.round(height * 100)} cm` : `${height.toFixed(2)} m`;
  byId('growth-stats').textContent = `${tall} · ${(mesh.idx.length / 3).toLocaleString()} triangles`;
}

function renderForm(record) {
  const form = byId('growth-form');
  form.replaceChildren(...PLANT_PARAMS[asset.growth].map(({ key, label, min, max, step, choices }) => {
    const row = document.createElement('div');
    row.className = key === 'seed' ? 'growth-row growth-seed' : 'growth-row';
    const name = document.createElement('label');
    name.htmlFor = `growth-${key}`;
    name.textContent = label;
    if (choices) {
      const select = Object.assign(document.createElement('select'), { id: 'growth-' + key, name: key });
      choices.forEach((choice, i) => select.add(new Option(choice, String(i))));
      select.value = String(record.settings[key]);
      select.style.gridColumn = '1 / -1';
      row.append(name, select);
      return row;
    }
    const number = Object.assign(document.createElement('input'), { type: 'number', min, max, step, value: record.settings[key], id: `growth-${key}`, name: key });
    if (key === 'seed') {
      row.append(name, number);
      return row;
    }
    const range = Object.assign(document.createElement('input'), { type: 'range', min, max, step, value: record.settings[key], name: key });
    range.setAttribute('aria-label', label);
    number.id = `growth-${key}`;
    row.append(name, range, number);
    return row;
  }));
}

function regrow(record) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    record.mesh = growPlant(asset.growth, record.settings);
    describe(record, record.mesh);
    hooks.preview();
  }, 120);
}

function update(key, value, record) {
  const next = plantSettings(asset.growth, { ...record.settings, [key]: value });
  if (next[key] === record.settings[key]) return;
  record.settings = next;
  for (const input of byId('growth-form').querySelectorAll(`[name="${key}"]`)) {
    if (document.activeElement !== input || input.type === 'range') input.value = next[key];
  }
  describe(record);
  regrow(record);
}

function apply(settings, record) {
  record.settings = plantSettings(asset.growth, settings);
  renderForm(record);
  describe(record);
  regrow(record);
}

export function setupGrowth(callbacks) {
  hooks = { ...hooks, ...callbacks };
  const form = byId('growth-form');
  form.addEventListener('input', event => {
    if (!asset || !event.target.name || event.target.value === '') return;
    update(event.target.name, Number(event.target.value), plants.get(asset.id));
  });
  form.addEventListener('submit', event => event.preventDefault());
  byId('growth-shuffle').addEventListener('click', () => {
    if (!asset) return;
    const record = plants.get(asset.id);
    apply({ ...record.settings, seed: Math.floor(Math.random() * 100000) }, record);
  });
  byId('growth-reset').addEventListener('click', () => {
    if (!asset) return;
    apply({}, plants.get(asset.id));
  });
  byId('growth-save').addEventListener('click', async () => {
    if (!asset) return;
    const target = asset, record = plants.get(target.id), button = byId('growth-save');
    button.disabled = true;
    byId('growth-state').textContent = 'Saving…';
    try {
      const settings = await hooks.saveSettings(target, record.settings);
      record.saved = settings;
      record.settings = { ...settings };
      await hooks.saved(target);
    } catch (error) {
      hooks.error?.(`The plant could not be saved. ${error.message}`);
    }
    if (asset === target) describe(record, record.mesh);
  });
}

// Show the controls for this asset, or hide them for assets without growth settings.
export async function selectGrowth(target) {
  asset = target?.growth ? target : null;
  byId('growth-section').hidden = !asset;
  if (!asset) return;
  const record = entry(asset);
  await record.ready;
  if (asset !== target) return;
  renderForm(record);
  describe(record, await growthMesh(target));
}
