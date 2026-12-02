import { growEstrellascochaPuyaDetailV1 } from '../../scripts/plant_lsystem3d_plants.mjs';
import { preset } from './preset.mjs';
import { renderComparison } from './render.mjs';

const width = 320;
const height = 325;
const gap = 12;
const border = 20;

function walkingCamera(camera, distance) {
  const aimY = 0.72;
  const pitch = Math.asin((1.55 - aimY) / distance) * 180 / Math.PI;
  return { ...camera, aimY, pitch, distance, fov: 48 };
}

export function renderDetailSheet(key = 'reference') {
  if (!Object.hasOwn(preset.cases, key)) throw new Error('Choose reference or variation.');
  const { seed, yaw } = preset.cases[key];
  const { full, middle } = growEstrellascochaPuyaDetailV1({ seed });
  const camera = { ...preset.camera, yaw };
  const sheet = document.createElement('canvas');
  sheet.width = border * 2 + width * 3 + gap * 2;
  sheet.height = 179 + height * 2 + 2 * gap;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#faf9f3';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.fillStyle = '#233b30';
  ctx.font = '34px Georgia, serif';
  ctx.fillText('Woolly Puya · same-individual detail', border, 46);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Seed ' + seed + ' · ' + yaw + '° azimuth', border, 72);

  const close = { label: 'Orthographic head crop', camera };
  const trials = [
    close,
    { label: '3 m perspective · 48° vertical', camera: walkingCamera(camera, 3) },
    { label: '8 m perspective · 48° vertical', camera: walkingCamera(camera, 8) }
  ];
  const rows = {
    baseline: { label: 'Full detail · ' + full.triangles.toLocaleString('en') + ' triangles', y: 123 },
    candidate: { label: 'Mid detail · ' + middle.triangles.toLocaleString('en') + ' triangles', y: 123 + height + 36 }
  };
  for (const [index, trial] of trials.entries()) {
    const x = border + index * (width + gap);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(trial.label, x, 101);
    const outputs = Object.fromEntries(Object.keys(rows).map(row => [row, document.createElement('canvas')]));
    renderComparison({ baseline: full, candidate: middle, camera: trial.camera }, outputs, width / height);
    for (const [row, { label, y }] of Object.entries(rows)) {
      ctx.drawImage(outputs[row], x, y, width, height);
      ctx.fillText(label, x, y + height + 20);
    }
  }
  return sheet;
}
