import { random as randomFrom } from '../../scripts/seeded-random.mjs';
export { randomFrom };

export const CAMERA = Object.freeze({ width: 960, height: 540, x: 480, horizon: 101, focal: 690, eye: 3.2, near: 5 });
export const PRESET_VERSION = 1;
export const FITTED_SEED = 483;
export const FIRST_SCENE_SEED = 4477;
export const LAYERS = Object.freeze(['landmarks', 'habitat', 'flow', 'transect']);
export const DEFAULT_PRESET = Object.freeze({ version: PRESET_VERSION, mode: 'fitted', seed: FITTED_SEED, stage: 0, layers: [] });

const clamp = (value, lower, upper) => Math.max(lower, Math.min(upper, value));
export const mix = (from, to, t) => from + (to - from) * t;
export function project(x, z, elevation = 0) {
  const scale = CAMERA.focal / (z + CAMERA.near);
  return [CAMERA.x + scale * x, CAMERA.horizon + scale * (CAMERA.eye - elevation)];
}

export function onPlane(x, y, elevation = 0) {
  const scale = (y - CAMERA.horizon) / (CAMERA.eye - elevation);
  return { x: (x - CAMERA.x) / scale, z: CAMERA.focal / scale - CAMERA.near };
}

function smoothProfile(samples) {
  const slopes = samples.slice(1).map(([x, y], index) => (y - samples[index][1]) / (x - samples[index][0]));
  const tangents = samples.map((_, index) => {
    const before = slopes[index - 1], after = slopes[index];
    if (before === undefined || after === undefined) return 0;
    return before * after <= 0 ? 0 : 2 * before * after / (before + after);
  });
  return coordinate => {
    if (coordinate <= samples[0][0]) return samples[0][1];
    for (let index = 1; index < samples.length; index++) {
      const [next, value] = samples[index];
      if (coordinate <= next) {
        const [prior, base] = samples[index - 1];
        const span = next - prior;
        const t = (coordinate - prior) / span;
        const t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * base + (t3 - 2 * t2 + t) * span * tangents[index - 1]
          + (-2 * t3 + 3 * t2) * value + (t3 - t2) * span * tangents[index];
      }
    }
    return samples.at(-1)[1];
  };
}

// A sparse registration against the bundled 960 × 540 photograph. Coordinates
// beyond the frame close the scene; all world distances derive from the invented camera.
const leftPhoto = [[125, 624], [136, 627], [140, 501], [149, 498], [154, 424], [163, 175], [177, -15], [310, -210], [565, -240]];
const rightPhoto = [[125, 1035], [133, 811], [134, 746], [146, 697], [154, 692], [163, 737], [176, 748], [204, 827], [241, 899], [283, 943], [321, 956], [359, 947], [394, 919], [470, 898], [565, 875]];
const nearPhoto = [[-30, 310], [75, 355], [191, 365], [309, 402], [367, 466], [411, 525], [581, 539], [705, 530], [807, 525], [896, 492], [950, 391], [1000, 362]];
const ridgePhoto = [
  [[-40, -20], [304, -26], [423, -5], [482, 27], [526, 46], [583, 68], [631, 79], [672, 92], [731, 71], [784, 35], [801, 22], [820, 23], [847, 52], [867, 48], [920, 32], [975, 18]],
  [[475, 49], [537, 63], [589, 85], [643, 90], [676, 111], [721, 92], [755, 67], [798, 50], [845, 67], [869, 62], [900, 60], [937, 47], [975, 42]],
  [[-40, -18], [190, -18], [313, 21], [396, 29], [490, 53], [564, 82], [625, 91], [685, 102], [755, 129], [980, 134]],
];

export const FIELD_MARKS = Object.freeze([
  { name: 'Left bank point', photo: [500, 147], kind: 'bank' },
  { name: 'Far opening', photo: [747, 128], kind: 'opening' },
  { name: 'Right bank point', photo: [692, 152], kind: 'bank' },
  { name: 'Exposed rock', photo: [673, 163], kind: 'rock' },
  { name: 'Reed fringe', photo: [586, 380], kind: 'fringe' },
  { name: 'Backdrop summit', photo: [810, 23], kind: 'ridge' },
]);

function worldSide(samples, shift) {
  return samples.map(([y, x]) => {
    const point = onPlane(x + shift(y), y);
    return [point.z, point.x];
  }).reverse();
}

const SHORE_SLOPE_X = 0.36;
const nearSlope = x => 0.12 + 0.17 * (1 - Math.exp(-((x - 1) ** 2) / 5.5));
export function cleanPreset(data) {
  if (!data || data.version !== PRESET_VERSION || !['fitted', 'seeded'].includes(data.mode)
    || !Number.isInteger(data.seed) || data.seed < 0 || data.seed > 999999
    || typeof data.stage !== 'number' || !Number.isFinite(data.stage) || Math.abs(data.stage) > 0.28
    || !Array.isArray(data.layers) || data.layers.some(layer => !LAYERS.includes(layer))
    || (data.placement !== undefined && !['clustered', 'independent'].includes(data.placement))) {
    throw new Error('Choose a valid Taitachugo version 1 preset.');
  }
  const preset = { version: PRESET_VERSION, mode: data.mode, seed: data.seed, stage: data.stage, layers: LAYERS.filter(layer => data.layers.includes(layer)) };
  if (data.placement === 'independent') preset.placement = data.placement;
  return preset;
}

export function createInlet(input = DEFAULT_PRESET) {
  const preset = cleanPreset(input);
  const { mode, stage } = preset;
  const seed = mode === 'fitted' ? FITTED_SEED : preset.seed;
  const random = randomFrom(seed ^ 9955);
  const variant = mode === 'seeded';
  const range = (from, to) => mix(from, to, random());
  const phase = range(0, 6.28);
  const pinch = range(-16, 105);
  const reach = range(-45, 55);
  const yaw = range(-41, 75);
  const shifted = (y, side) => {
    if (!variant) return 0;
    const wavelength = Math.sin((y - 125) / 78 + phase);
    const distance = Math.exp(-((y - 161) ** 2) / 2300);
    return reach * distance + side * pinch * distance + wavelength * (side === 1 ? 37 : 23);
  };
  const sides = [smoothProfile(worldSide(leftPhoto, y => shifted(y, 1))), smoothProfile(worldSide(rightPhoto, y => shifted(y, -1)))];
  const near = smoothProfile(nearPhoto.map(([x, y]) => {
    const shift = variant ? 28 * Math.sin(x / 93 + phase) + reach * 0.3 : 0;
    const point = onPlane(x, y + shift);
    return [point.x, point.z];
  }).sort((a, b) => a[0] - b[0]));
  const minZ = -2.9;
  const maxZ = onPlane(480, 125).z;
  function bank(side, z, level = stage) {
    const sign = side === 0 ? -1 : 1;
    const a = sides[0](z);
    const b = sides[1](z);
    const center = (a + b) / 2;
    const halfWidth = Math.max((b - a) / 2, (z + CAMERA.near) * .077);
    const ripple = 0.02 * Math.sin(1.5 * z + phase) + 0.08 * Math.sin(0.55 * z + phase);
    return center + sign * (halfWidth + level / SHORE_SLOPE_X + ripple);
  }
  function nearEdge(x, level = stage) {
    const hummocks = .14 * Math.sin(5.2 * x + phase) + .08 * Math.sin(11.6 * x + phase * .7);
    const pockets = .16 * Math.sin(2.9 * x + phase * 2);
    return near(x) - level / nearSlope(x) + hummocks + pockets;
  }
  function bed(x, z) {
    const distance = Math.min(
      (x - bank(0, z, 0)) * SHORE_SLOPE_X,
      (bank(1, z, 0) - x) * SHORE_SLOPE_X,
      (z - nearEdge(x, 0)) * nearSlope(x),
    );
    return distance > 0.55 ? -0.55 - 0.90 * (1 - Math.exp((0.55 - distance) / 0.90)) : -distance;
  }
  function waterAt(x, z) {
    return z >= minZ && z <= maxZ && z >= nearEdge(x) && x >= bank(0, z) && x <= bank(1, z);
  }

  function habitat(x, z) {
    const relative = bed(x, z) - stage;
    if (waterAt(x, z)) return relative > -0.36 ? 'reeds' : 'open water';
    return relative < 0.42 ? 'wet margin' : 'tussocks';
  }

  const rockPoint = onPlane(variant ? 673 + yaw + reach * .64 : 673, variant ? 163 + Math.abs(yaw) * .24 : 163);
  const rockNearLeft = bank(0, rockPoint.z, 0) + 1.8;
  const rockNearRight = bank(1, rockPoint.z, 0) - 1.8;
  const rock = {
    x: clamp(rockPoint.x, rockNearLeft, rockNearRight), z: rockPoint.z,
    halfWidth: variant ? range(0.62, 1.22) : 0.82,
    height: variant ? range(0.30, 0.64) : 0.47,
  };
  const ridges = ridgePhoto.map((profile, index) => {
    const z = 140 - index * 21;
    return profile.map(([x, y]) => {
      const skyShift = variant ? 25 * Math.sin(x / 134 + phase + index) : 0;
      const scale = CAMERA.focal / (z + CAMERA.near);
      return [(x + skyShift + (variant ? yaw * .35 : 0) - CAMERA.x) / scale,
        CAMERA.eye - (y + skyShift * .46 - CAMERA.horizon) / scale];
    }).map(([x, height]) => ({ x, z, height }));
  });

  return { preset, seed, stage, minZ, maxZ, bank, nearEdge, bed, waterAt, habitat, rock, ridges };
}

export function community(model) {
  const groups = [
    [62, 477, 103, 115], [159, 529, 86, 54], [300, 455, 88, 46],
    [365, 416, 63, 34], [440, 436, 36, 19], [557, 405, 62, 22],
    [650, 417, 49, 30], [703, 408, 31, 22], [829, 483, 64, 48], [943, 450, 39, 87],
  ];
  const scatter = randomFrom(model.seed ^ 299);
  const roots = [];
  const occupied = new Set();
  const independent = model.preset.placement === 'independent';
  // Both proposal streams use the same draw count and share the full cluster bounds.
  const bounds = groups.reduce(([minX, minY, maxX, maxY], [x, y, dx, dy]) => [
    Math.min(minX, x - dx), Math.min(minY, y - dy), Math.max(maxX, x + dx), Math.max(maxY, y + dy),
  ], [Infinity, Infinity, -Infinity, -Infinity]);
  for (let index = 0; index < 2200; index++) {
    const group = groups[index % groups.length];
    const xDraw = scatter();
    const xJitter = scatter();
    const yDraw = scatter();
    const yJitter = scatter();
    const x = independent ? mix(bounds[0], bounds[2], xDraw) : group[0] + group[2] * (xDraw + xJitter - 1);
    const y = independent ? mix(bounds[1], bounds[3], yDraw) : group[1] + group[3] * (yDraw + yJitter - 1);
    const point = onPlane(x, y);
    const elevation = model.bed(point.x, point.z);
    const light = scatter();
    if (elevation < -.49 || elevation > .85) continue;
    if (elevation < -.035 && light < .45 && Math.sin(point.x * 4.1 + point.z * .6) > .12) continue;
    const bin = `${Math.floor(point.x * 13)},${Math.floor(point.z * 13)}`;
    if (occupied.has(bin)) continue;
    occupied.add(bin);
    const species = elevation < -.035 ? 'reed' : elevation < .21 ? 'sedge' : 'tussock';
    const ground = project(point.x, point.z, elevation);
    roots.push({ ...point, elevation, ground, species, light, token: index + 1 });
  }
  return roots.sort((left, right) => right.z - left.z);
}

export function visitPlantStems(model, roots, visit) {
  for (const root of roots) {
    const { x, z, ground, species, token, light } = root;
    const random = randomFrom(model.seed ^ (token * 39989));
    const flooded = model.waterAt(x, z);
    const waterline = project(x, z, model.stage);
    const [baseX, baseY] = ground;
    const scale = CAMERA.focal / (z + CAMERA.near);
    const tall = (.15 + random() * (species === 'reed' ? .67 : .47)) * scale;
    const lean = (random() - .44) * (species === 'reed' ? .24 : .85) * scale;
    if (flooded && waterline[1] < baseY - tall) continue;
    const stems = species === 'tussock' ? 11 : 4;
    const base = flooded ? waterline : ground;
    for (let stem = 0; stem < stems; stem++) {
      const tip = [baseX + lean + (random() - .5) * (species === 'reed' ? .3 : 1.5) * tall,
        baseY - tall * (.37 + random() * .93)];
      const color = Math.floor(random() * 5);
      if (tip[1] >= base[1]) continue;
      const reflectionWidth = flooded ? .53 + .47 * random() : 0;
      const width = .45 + random() * (species === 'reed' ? .75 : 1);
      const opacity = .49 + random() * .5;
      const seedHead = species === 'reed' && stem === 0 && tall > 42 && random() > .67;
      const control = [baseX + (tip[0] - baseX) * (species === 'reed' ? .23 : .38), mix(base[1], tip[1], .95)];
      visit({ species, token, light, base, control, tip, color, flooded, reflectionWidth, width, opacity, seedHead });
    }
  }
}

export function flowTracks(model) {
  const obstacle = model.rock;
  const clearance = obstacle.halfWidth + .25;
  const targetLeft = model.bank(0, obstacle.z);
  const targetRight = model.bank(1, obstacle.z);
  const rightFree = targetRight - obstacle.x > clearance + .28;
  return [.31, .54, .77, .90].map((fraction, index) => {
    const points = [];
    const rockSide = rightFree && (index === 3 || mix(targetLeft, targetRight, fraction) > obstacle.x) ? 1 : -1;
    for (let i = 0; i <= 132; i++) {
      const z = .6 * ((model.maxZ * .76) / .6) ** (i / 132);
      const left = model.bank(0, z);
      const right = model.bank(1, z);
      const width = right - left;
      let x = mix(left, right, fraction);
      // A kinematic sketch of possible paths. Blend toward a bypass and keep
      // every sample outside the inflated ellipse around the modeled rock.
      const distance = Math.abs(z - obstacle.z);
      const weight = clamp(1 - distance / (clearance * 8), 0, 1);
      if (weight > 0 && Math.abs(x - obstacle.x) < clearance * 4.2) {
        const blend = weight * weight * (3 - 2 * weight);
        x = mix(x, obstacle.x + rockSide * clearance * (index === 3 ? 1.3 : 1.64), blend);
      }
      if (distance < clearance * 1.5) {
        const gap = clearance * Math.sqrt(1 - (distance / (clearance * 1.5)) ** 2);
        x = rockSide === 1 ? Math.max(x, obstacle.x + gap) : Math.min(x, obstacle.x - gap);
      }
      x = clamp(x, left + .12, right - .12);
      if (Math.hypot(x - obstacle.x, distance / 1.5) < clearance - 1e-8) continue;
      if (!model.waterAt(x, z) || model.bed(x, z) > model.stage - .07) continue;
      points.push({ x, z, width, index: i });
    }
    return points;
  });
}

export function modelMarks(model, roots = community(model)) {
  const pointAtY = (pixelY, ratio) => {
    const { z } = onPlane(480, pixelY);
    return project(mix(model.bank(0, z), model.bank(1, z), ratio), z, model.stage);
  };
  const [ridge] = model.ridges;
  const peak = ridge[10];
  const otherSide = ridge[11];
  const [targetX, targetY] = FIELD_MARKS[4].photo;
  let fringe = null;
  let error = Infinity;
  for (const root of roots) {
    if (root.species !== 'reed') continue;
    const point = project(root.x, root.z, root.elevation + .4);
    const distance = Math.hypot(point[0] - targetX, point[1] - targetY);
    if (distance >= error) continue;
    fringe = point;
    error = distance;
  }
  return [
    pointAtY(146, 0),
    pointAtY(128, .303),
    pointAtY(152, 1),
    project(model.rock.x, model.rock.z, model.stage),
    fringe ?? pointAtY(382, .67),
    project(mix(peak.x, otherSide.x, .5), peak.z, mix(peak.height, otherSide.height, .5)),
  ];
}
