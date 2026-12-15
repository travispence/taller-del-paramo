import { routeDrainage, terrainWindow, toreadora } from '../drainage/routing.mjs';

// Event clock in minutes. We keep the original D8 endpoints and no filling.
// Only cells whose actual receiver chain visits the gauge can send water here.
export const minutes = 75;
export const baseFlow = .105;
export const gauge = [315, 315];
export const storms = { shower: 9, downpour: 23 };
const stormShape = [0, 0, .15, .5, .76, .82, .78, 1, .78, .54, .31, .25, .11, 0];
const weight = stormShape.reduce((a,b) => a+b, 0);

export function catchment(terrain) {
  const grid = terrainWindow(terrain, toreadora);
  const { width, cell, heights } = grid;
  const { receiver, accumulation } = routeDrainage(grid);
  const station = gauge[0] - grid.x + width * (gauge[1] - grid.y);
  const sources = [];
  for (let i = 0; i < heights.length; i++) {
    let j = i, delay = 0;
    while (j !== station && receiver[j] >= 0) {
      const n = receiver[j];
      const length = Math.hypot(n % width - j % width, Math.floor(n / width) - Math.floor(j / width)) * cell;
      const slope = (heights[j] - heights[n]) / length;
      // An authored travel speed, faster on steep and collected paths.
      const speed = Math.min(1.2, .19 + .68 * Math.sqrt(slope) + .095 * Math.log(accumulation[j]));
      delay += length / (60 * speed);
      j = n;
    }
    if (j === station) sources.push({ i, delay });
  }
  if (sources.length !== accumulation[station]) throw new Error('Incomplete catchment');
  return { sources, area: sources.length * cell ** 2, cell, grid, station, receiver };
}

export function event(basin, storm = 'downpour', soil = 'wet') {
  const total = storms[storm];
  if (!total || !['wet', 'dry'].includes(soil)) throw new RangeError('Unknown storm or soil');
  // Interception and infiltration share a finite bucket. There is also a
  // small continuing loss. Both leave this surface-water experiment.
  let capacity = soil === 'wet' ? 1 : 10;
  const inflow = new Float64Array(minutes + 2);
  const rain = new Float64Array(minutes + 1);
  let rainVolume = 0, absorbed = 0;
  for (let t = 0; t < stormShape.length; t++) {
    rain[t] = total * stormShape[t] / weight;
    const soak = Math.min(capacity + .11, rain[t]);
    capacity = Math.max(0, capacity - Math.max(0, soak - .11));
    rainVolume += rain[t] * basin.area * .001;
    absorbed += soak * basin.area * .001;
    const share = (rain[t] - soak) * .001 * basin.cell ** 2;
    for (const { delay } of basin.sources) {
      const a = t + Math.floor(delay), f = delay % 1;
      if (a < inflow.length) inflow[a] += share * (1 - f);
      if (a + 1 < inflow.length) inflow[a+1] += share * f;
    }
  }
  let store = 0, discharged = 0, peak = 0;
  const series = Array.from(rain, (mm, minute) => {
    store += inflow[minute];
    const out = store * (1 - Math.exp(-1 / 9));
    store -= out;
    discharged += out;
    const q = baseFlow + out / 60;
    if (q > peak) peak = q;
    return { minute, mm, q };
  });
  const atPeak = series.findIndex(s => s.q === peak);
  const inTransit = rainVolume - absorbed - inflow.slice(0, minutes+1).reduce((a,b)=>a+b,0);
  return { series, atPeak, peak, rainVolume, absorbed, discharged, store, inTransit, total };
}

export function reading(run, minute) {
  const t = Math.max(0, Math.min(minutes, minute));
  const a = run.series[Math.floor(t)], b = run.series[Math.ceil(t)];
  return { q: a.q + (b.q - a.q) * (t % 1), mm: a.mm + (b.mm - a.mm) * (t % 1) };
}
