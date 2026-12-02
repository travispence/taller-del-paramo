import { decodeTerrain } from '../studio/dem-render.js';
import { terrainWindow, toreadora } from './drainage/routing.mjs';
import { classifyHabitat, placeCommunity, proposalLimit } from './community-habitat.mjs';

const rasterRoot = new URL('../examples/dem-scenes/cajas/', import.meta.url);

async function load(file) {
  const response = await fetch(new URL(file, rasterRoot));
  if (!response.ok) throw new Error('Could not read the Cajas terrain.');
  return response;
}

export async function loadCommunityView() {
  const [meta, raw] = await Promise.all([
    load('terrain.json').then(result => result.json()),
    load('terrain.bin').then(result => result.arrayBuffer()),
  ]);
  if (raw.byteLength !== meta.nx * meta.ny * 2) throw new Error('Cajas terrain size does not match its metadata.');
  const habitat = classifyHabitat(terrainWindow(decodeTerrain(raw, meta), toreadora));
  const lake = meta.lakes.find(entry => entry.name === toreadora.lakeName);
  if (!lake) throw new Error('Laguna Toreadora is missing from the terrain metadata.');
  return {
    habitat,
    base: habitatRaster(habitat),
    lake: [
      (lake.x - habitat.x + .5) / habitat.width,
      1 - (lake.y - habitat.y + .5) / habitat.height,
    ],
  };
}

function habitatRaster({ width, height, heights, lakes, wet }) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const raster = ctx.createImageData(width, height);
  const low = Math.min(...heights);
  const range = Math.max(...heights) - low;
  for (let i = 0; i < heights.length; i++) {
    const x = i % width;
    const y = Math.floor(i / width);
    const at = ((height - y - 1) * width + x) * 4;
    if (lakes[i]) {
      raster.data.set([104, 148, 158, 255], at);
      continue;
    }
    const elevation = range ? (heights[i] - low) / range : 0;
    // Tint cells with stronger wet-form suitability without erasing elevation variation.
    const tint = wet[i];
    raster.data.set([218 + 26 * elevation - 48 * tint, 211 + 22 * elevation - 17 * tint, 173 + 18 * elevation - 14 * tint, 255], at);
  }
  ctx.putImageData(raster, 0, 0);
  return canvas;
}

export function drawCommunityHabitat(ctx, view, { seed, spacing, progress, showRejected }) {
  const { habitat, base } = view;
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const trials = Math.floor(progress / 100 * proposalLimit);
  const { plants, rejected, counts } = placeCommunity(habitat, { seed, spacing, attempts: trials });
  const mapX = x => x / (habitat.width * habitat.cell) * width;
  const mapY = y => height - y / (habitat.height * habitat.cell) * height;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, 0, 0, width, height);

  if (showRejected) {
    ctx.strokeStyle = '#81493c';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    for (const rejectedSite of rejected) {
      if (rejectedSite.trial < trials - 60) continue;
      const x = mapX(rejectedSite.x);
      const y = mapY(rejectedSite.y);
      ctx.moveTo(x - 3.5, y - 3.5);
      ctx.lineTo(x + 3.5, y + 3.5);
      ctx.moveTo(x + 3.5, y - 3.5);
      ctx.lineTo(x - 3.5, y + 3.5);
    }
    ctx.stroke();
  }

  for (const plant of plants) {
    const x = mapX(plant.x);
    const y = mapY(plant.y);
    ctx.beginPath();
    if (plant.kind === 'wet') {
      ctx.arc(x, y, 4.7, 0, 2 * Math.PI);
      ctx.fillStyle = '#275e49';
    } else {
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x + 4.5, y + 3.7);
      ctx.lineTo(x - 4.5, y + 3.7);
      ctx.closePath();
      ctx.fillStyle = '#73511f';
    }
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#fdf7df';
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();
  return { trials, counts };
}
