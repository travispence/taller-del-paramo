import { examples } from './examples/catalog.js';
import { growthMesh, selectGrowth, setupGrowth } from './studio/plant-growth.js';
import { showMesh } from './studio/model-view.js';

const plants = examples.filter(asset => asset.growth);
const requested = new URL(location.href).searchParams.get('plant');
const plant = plants.find(asset => asset.id === requested)
  ?? plants.find(asset => asset.id === 'puya-clava-herculis');
const picker = document.querySelector('#plant');
for (const asset of plants) picker.add(new Option(asset.name, asset.id));
picker.value = plant.id;
picker.addEventListener('change', () => {
  const url = new URL(location.href);
  url.searchParams.set('plant', picker.value);
  location.href = url.href;
});
const canvas = document.querySelector('#model');
canvas.setAttribute('aria-label', plant.name + ' growth preview');
const key = 'taller-growth:' + plant.id;
const error = document.querySelector('#error');

async function preview() {
  try {
    await showMesh(canvas, await growthMesh(plant), plant.id);
  } catch {
    error.textContent = 'The 3D preview needs a browser with WebGL 2 enabled.';
  }
}

setupGrowth({
  async loadSettings() {
    try { return JSON.parse(localStorage.getItem(key)) ?? {}; }
    catch { return {}; }
  },
  async saveSettings(target, settings) {
    localStorage.setItem(key, JSON.stringify(settings));
    return settings;
  },
  preview,
  error(message) { error.textContent = message; },
});
await selectGrowth(plant);
await preview();
