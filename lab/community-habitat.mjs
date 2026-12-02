import { random } from '../scripts/seeded-random.mjs';

export const proposalLimit = 750;

const shoreRadius = 6;
const shoreOffsets = [];
for (let dy = -shoreRadius; dy <= shoreRadius; dy++) {
  for (let dx = -shoreRadius; dx <= shoreRadius; dx++) {
    const squared = dx * dx + dy * dy;
    if (squared <= shoreRadius ** 2) shoreOffsets.push({ dx, dy, squared });
  }
}

export function classifyHabitat(grid) {
  const { width, height, heights, lakes, cell } = grid;
  const distance = new Float32Array(heights.length).fill(Infinity);
  const wet = new Float32Array(heights.length);
  const upland = new Float32Array(heights.length);
  for (let i = 0; i < lakes.length; i++) {
    if (!lakes[i]) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    for (const { dx, dy, squared } of shoreOffsets) {
      const col = x + dx;
      const row = y + dy;
      if (col < 0 || row < 0 || col >= width || row >= height) continue;
      const next = row * width + col;
      distance[next] = Math.min(distance[next], squared);
    }
  }
  const get = (x, y) => heights[y * width + x];
  for (let i = 0; i < heights.length; i++) {
    distance[i] = Math.sqrt(distance[i]) * cell;
    if (lakes[i]) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    const west = Math.max(0, x - 1);
    const east = Math.min(width - 1, x + 1);
    const south = Math.max(0, y - 1);
    const north = Math.min(height - 1, y + 1);
    const dx = (get(east, y) - get(west, y)) / (cell * Math.max(1, east - west));
    const dy = (get(x, north) - get(x, south)) / (cell * Math.max(1, north - south));
    const grade = Math.hypot(dx, dy);
    const proximity = Math.max(0, 1 - distance[i] / (shoreRadius * cell));
    wet[i] = proximity * Math.max(0, 1 - grade / .6);
    upland[i] = (1 - .65 * proximity) * Math.max(.15, 1 - grade / .9);
  }
  return { ...grid, distance, wet, upland };
}

export function placeCommunity(habitat, { seed, spacing, attempts }) {
  if (!Number.isFinite(spacing) || spacing <= 0) throw new RangeError('Spacing must be positive.');
  const { width, height, cell, lakes, wet, upland } = habitat;
  const randomUnit = random(seed);
  const buckets = new Map();
  const columns = Math.ceil(width * cell / spacing);
  const rows = Math.ceil(height * cell / spacing);
  const spacingSquared = spacing ** 2;
  const plants = [];
  const rejected = [];
  const counts = { wet: 0, upland: 0, lake: 0, suitability: 0, spacing: 0 };

  for (let trial = 0; trial < attempts; trial++) {
    const x = randomUnit() * width * cell;
    const y = randomUnit() * height * cell;
    const suitabilityRoll = randomUnit();
    const formRoll = randomUnit();
    const index = Math.floor(y / cell) * width + Math.floor(x / cell);
    const col = Math.floor(x / spacing);
    const row = Math.floor(y / spacing);
    let reason;
    if (lakes[index]) {
      reason = 'lake';
    } else if (suitabilityRoll >= Math.max(wet[index], upland[index])) {
      reason = 'suitability';
    } else {
      for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1) && !reason; r++) {
        for (let c = Math.max(0, col - 1); c <= Math.min(columns - 1, col + 1) && !reason; c++) {
          const nearby = buckets.get(r * columns + c);
          if (nearby?.some(plant => (plant.x - x) ** 2 + (plant.y - y) ** 2 < spacingSquared)) reason = 'spacing';
        }
      }
    }
    if (reason) {
      counts[reason]++;
      rejected.push({ trial, x, y, reason });
      continue;
    }
    const kind = formRoll * (wet[index] + upland[index]) < wet[index] ? 'wet' : 'upland';
    const plant = { trial, x, y, kind };
    const key = row * columns + col;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(plant);
    counts[kind]++;
    plants.push(plant);
  }
  return { plants, rejected, counts };
}
