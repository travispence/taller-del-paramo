import { rangedRandom } from '../../../scripts/seeded-random.mjs';

export const seeds = [2611, 7319];
export const duration = 12;
const step = 1 / 60;
const prediction = 0.65;
export const shallowOffset = 0.24;
const pairNotice = 0.71;
const shoreNotice = 0.45;

export function shoreline(x) {
  return 0.17 * Math.sin(x * 1.45) + 0.10 * Math.sin(x * 3.2 - 0.55);
}

export function shoreSlope(x) {
  return 0.17 * 1.45 * Math.cos(x * 1.45) + 0.32 * Math.cos(x * 3.2 - 0.55);
}

function shoreGap(x, z, offset) {
  // Find the local perpendicular to the same curve drawn in the scene.
  // This is used for reporting; steering uses the cheaper local gradient.
  const distanceSquared = bankX => (bankX - x) ** 2 + (shoreline(bankX) + offset - z) ** 2;
  let closest = x;
  let best = distanceSquared(x);
  const extent = Math.abs(z - shoreline(x) - offset);
  for (let bankX = x - extent; bankX < x + extent; bankX += 0.05) {
    const distance = distanceSquared(bankX);
    if (distance < best) {
      best = distance;
      closest = bankX;
    }
  }
  let left = closest - 0.05;
  let right = closest + 0.05;
  for (let i = 0; i < 12; i++) {
    const a = left + (right - left) / 3;
    const b = right - (right - left) / 3;
    if (distanceSquared(a) < distanceSquared(b)) right = b;
    else left = a;
  }
  return Math.sign(z - shoreline(x) - offset) * Math.sqrt(distanceSquared((left + right) / 2));
}

export function spacing(birds) {
  let pair = { a: 0, b: 1, metres: Infinity };
  let bank = { bird: 0, metres: Infinity };
  let shallows = { bird: 0, metres: Infinity };
  for (const [a, bird] of birds.entries()) {
    const outline = shoreGap(bird.x, bird.z, 0);
    const shallow = shoreGap(bird.x, bird.z, shallowOffset);
    if (outline < bank.metres) bank = { bird: a, metres: outline };
    if (shallow < shallows.metres) shallows = { bird: a, metres: shallow };
    for (let b = a + 1; b < birds.length; b++) {
      const metres = Math.hypot(birds[b].x - bird.x, birds[b].z - bird.z);
      if (metres < pair.metres) pair = { a, b, metres };
    }
  }
  return { pair, bank, shallows };
}

function pressure(gap, range) {
  const t = Math.max(0, Math.min(1, 1 - gap / range));
  return t * t * (3 - 2 * t);
}

function advance(birds, time, avoid) {
  const forces = birds.map(bird => {
    const projectedX = bird.x + bird.vx * prediction;
    const projectedZ = bird.z + bird.vz * prediction;
    const slope = shoreSlope(projectedX);
    const gap = (projectedZ - shoreline(projectedX) - shallowOffset) / Math.hypot(1, slope);
    const shore = avoid ? pressure(gap, shoreNotice) : 0;
    const current = bird.speed + 0.037 * Math.sin(time * 1.1 + bird.phase);
    const preferredZ = bird.lane + 0.18 * Math.sin(time * 0.95 + bird.phase);
    return {
      x: (current - bird.vx) * 1.8 - shore * 0.65 * slope,
      z: (preferredZ - bird.z) * 0.61 - bird.vz * 2.1 + shore * 1.25,
      shore,
      pair: 0,
    };
  });
  for (let a = 0; avoid && a < birds.length; a++) {
    for (let b = a + 1; b < birds.length; b++) {
      const dx = birds[b].x + birds[b].vx * prediction - birds[a].x - birds[a].vx * prediction;
      const dz = birds[b].z + birds[b].vz * prediction - birds[a].z - birds[a].vz * prediction;
      const gap = Math.hypot(dx, dz);
      const response = pressure(gap, pairNotice);
      // A slight lateral preference keeps a trailing bird from only braking.
      const fx = dx / Math.max(0.01, gap) * response * 0.72;
      const fz = (dz / Math.max(0.01, gap) + (dz < 0 ? -0.24 : 0.24)) * response * 0.9;
      forces[a].x -= fx;
      forces[b].x += fx;
      forces[a].z -= fz;
      forces[b].z += fz;
      forces[a].pair = Math.max(forces[a].pair, response);
      forces[b].pair = Math.max(forces[b].pair, response);
    }
  }
  return birds.map((bird, index) => {
    const force = forces[index];
    const vx = Math.min(0.53, Math.max(0.12, bird.vx + force.x * step));
    const vz = bird.vz + force.z * step;
    const target = Math.atan2(vz, vx);
    const heading = bird.heading + (target - bird.heading) * Math.min(1, 7 * step);
    return {
      ...bird, x: bird.x + vx * step, z: bird.z + vz * step, vx, vz, heading,
      stroke: bird.stroke + step * Math.hypot(vx, vz) / 0.29,
      pairResponse: force.pair, shoreResponse: force.shore,
    };
  });
}

export function replay(seed, { avoid = true } = {}) {
  const between = rangedRandom(seed);
  const starts = [
    { x: -0.63, z: 0.89, speed: 0.39, lane: 0.73 },
    { x: 0.06, z: 0.92, speed: 0.23, lane: 0.55 },
    { x: 0.46, z: 1.43, speed: 0.24, lane: 1.40 },
  ];
  const first = starts.map(start => {
    const speed = start.speed + between(-0.035, 0.035);
    return {
      ...start, speed, x: start.x + between(-0.05, 0.05), z: start.z + between(-0.06, 0.06),
      lane: start.lane + between(-0.06, 0.06), phase: between(0, 2 * Math.PI),
      heading: 0, vx: speed, vz: 0, stroke: between(0, 2.16), pairResponse: 0, shoreResponse: 0,
    };
  });
  const frames = [first];
  for (let i = 1; i <= Math.round(duration / step); i++) {
    frames.push(advance(frames[i - 1], (i - 1) * step, avoid));
  }
  return frames;
}

export function frameAt(frames, time) {
  const tick = Math.max(0, Math.min(frames.length - 1, time / step));
  const before = frames[Math.floor(tick)];
  const after = frames[Math.ceil(tick)];
  const blend = tick - Math.floor(tick);
  if (!blend) return before;
  return before.map((bird, i) => {
    const next = after[i];
    const lerp = key => bird[key] + (next[key] - bird[key]) * blend;
    return {
      ...bird, x: lerp('x'), z: lerp('z'), heading: lerp('heading'), stroke: lerp('stroke'),
      pairResponse: lerp('pairResponse'), shoreResponse: lerp('shoreResponse'),
    };
  });
}

export function measure(frames) {
  let pair = { metres: Infinity }, bank = { metres: Infinity }, shallows = { metres: Infinity };
  const pairTurn = { strength: 0, time: 0 };
  const shoreTurn = { strength: 0, time: 0 };
  for (const [i, birds] of frames.entries()) {
    const spot = spacing(birds);
    const time = i * step;
    if (spot.pair.metres < pair.metres) pair = { ...spot.pair, time };
    if (spot.bank.metres < bank.metres) bank = { ...spot.bank, time };
    if (spot.shallows.metres < shallows.metres) shallows = { ...spot.shallows, time };
    for (const bird of birds) {
      if (bird.pairResponse > pairTurn.strength) Object.assign(pairTurn, { strength: bird.pairResponse, time });
      if (bird.shoreResponse > shoreTurn.strength) Object.assign(shoreTurn, { strength: bird.shoreResponse, time });
    }
  }
  return { pair, bank, shallows, pairTurn, shoreTurn };
}
