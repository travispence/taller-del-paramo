import { growEstrellascochaPuyaV1, growPlant } from '../../scripts/plant_lsystem3d_plants.mjs';

export const preset = {
  id: 'estrellascocha-wool-v1',
  reference: {
    path: '../../examples/plants/puya-clava-herculis/reference.webp',
    size: [384, 480],
    crop: [36, 142, 312, 338]
  },
  camera: {
    height: 0.62,
    aimY: 1.16,
    pitch: 8,
    distance: 2,
    background: '#6d7363'
  },
  cases: {
    reference: { seed: 2611, yaw: 30, label: 'Field view · 2611' },
    variation: { seed: 7319, yaw: 65, label: 'Second seed · 7319' }
  }
};

export function growComparison(key) {
  const view = preset.cases[key];
  if (!view) throw new Error('Unknown Puya comparison: ' + key);
  const options = { seed: view.seed };
  return {
    baseline: growPlant('puya', options),
    candidate: growEstrellascochaPuyaV1(options),
    camera: { ...preset.camera, yaw: view.yaw }
  };
}
