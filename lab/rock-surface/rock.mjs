/**
 * A welded, radial boulder mesh and an object-space surface study.
 * No renderer, browser, images, or external packages are required.
 */
export const ROCK_VERSION = '1.0.0';

export const ROCK_DEFAULTS = Object.freeze({
  seed: 4477,
  resolution: 64,
  rounding: 0.44,
  jointDepth: 0.64,
  dampness: 0.54,
  exposure: 0.56,
});
export const SHARED_ROCK_SUPPORT = Object.freeze({mode: 'shared-v1', coarse: 24, fine: 48});

const limit = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (x, y, z) => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};
const smooth = (a, b, value) => {
  const t = limit((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function parameter(value, key, min = 0, max = 1, integer = false) {
  const result = value ?? ROCK_DEFAULTS[key];
  if (!Number.isFinite(result) || result < min || result > max || (integer && !Number.isInteger(result))) {
    throw new RangeError(`${key} must be ${integer ? 'an integer' : 'a number'} between ${min} and ${max}`);
  }
  return result;
}

function lattice(x, y, z, seed) {
  let h = (Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801) ^ Math.imul(z, 2798796415) ^ seed) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y, z, seed) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k);
  const low = mix(
    mix(lattice(i, j, k, seed), lattice(i + 1, j, k, seed), u),
    mix(lattice(i, j + 1, k, seed), lattice(i + 1, j + 1, k, seed), u), v);
  const high = mix(
    mix(lattice(i, j, k + 1, seed), lattice(i + 1, j, k + 1, seed), u),
    mix(lattice(i, j + 1, k + 1, seed), lattice(i + 1, j + 1, k + 1, seed), u), v);
  return mix(low, high, w);
}

function sample(point, scale, seed) {
  return noise(point[0] * scale, point[1] * scale, point[2] * scale, seed);
}

function makeStructure(seed) {
  const vary = (i) => lattice(i, 0, 0, seed) - 0.5;
  const twist = vary(1) * 0.95;
  const c = Math.cos(twist), s = Math.sin(twist);
  const rotate = ([x, y, z]) => [c * x + s * z, y, -s * x + c * z];
  const support = [
    [[ 1, -0.14,  0.16], 1.24, 0.38],
    [[-1,  0.23, -0.12], 1.13, 0.34],
    [[ 0.19,  1,  0.14], 0.67, 0.23],
    [[-0.06, -1,  0.05], 0.62, 0.15],
    [[ 0.21, -0.18,  1], 0.89, 0.28],
    [[-0.34, -0.03, -1], 0.78, 0.25],
    [[ 0.61,  0.64,  0.45], 1.04, 0.39],
    [[-0.69,  0.48,  0.62], 0.94, 0.38],
    [[ 0.62,  0.42, -0.76], 0.94, 0.40],
    [[-0.52, -0.43, -0.76], 0.98, 0.38],
    [[ 0.08, -0.74,  0.65], 0.67, 0.27],
  ];
  return {
    planes: support.map(([axis, distance, spread], i) => ({
      normal: rotate(norm(...axis.map((part, j) => part + 0.23 * vary(2 + i * 4 + j)))),
      distance: distance + spread * vary(5 + i * 4),
    })),
    primaryJoint: rotate(norm(0.30 + 0.34 * vary(50), 0.91, 0.10 + 0.35 * vary(51))),
    crossJoint: rotate(norm(0.89, -0.32 + 0.41 * vary(52), 0.15 + 0.38 * vary(53))),
    jointOffset: 0.10 + 0.38 * vary(54),
    crossOffset: -0.27 + 0.6 * vary(55),
    shelter: rotate(norm(-0.8, 0.07, 0.7)),
  };
}

function boulderPoint(direction, structure, options) {
  const {seed, rounding, jointDepth} = options;
  let face = 0, runnerUp = 0;
  for (const plane of structure.planes) {
    const support = dot(plane.normal, direction) / plane.distance;
    if (support > face) {
      runnerUp = face;
      face = support;
    } else if (support > runnerUp) {
      runnerUp = support;
    }
  }
  // The plane intersection is exact away from the soft edge band. The same
  // support envelope gives the planar centers and rounded joint-block edges.
  const width = 0.09 + rounding * 0.72;
  const band = Math.max(width - (face - runnerUp), 0) / width;
  const radius = 1 / (face + width * band * band * 0.25);
  const point = direction.map(value => value * radius);
  const warp = sample(point, 1.7, seed + 41) - 0.5;
  const dip = dot(point, structure.primaryJoint) - structure.jointOffset
    + 0.14 * warp + 0.043 * (sample(point, 6.4, seed + 43) - 0.5);
  const cross = dot(point, structure.crossJoint) - structure.crossOffset
    + 0.16 * warp + 0.034 * (sample(point, 7.3, seed + 45) - 0.5);
  const mainJoint = 1 - smooth(0.012, 0.072, Math.abs(dip));
  const mainStrength = mix(0.28, 1, smooth(0.20, 0.69, sample(point, 2.2, seed + 45)));
  const crossStrength = smooth(0.21, 0.57, dip + 0.41 + warp * 0.34);
  const smallJoint = (1 - smooth(0.005, 0.045, Math.abs(cross))) * crossStrength;
  const joint = Math.max(mainJoint * mainStrength, smallJoint * 0.75) * jointDepth;
  const shoulder = (1 - smooth(0.05, 0.26, Math.abs(dip))) * (0.3 + mainStrength * 0.7);
  const rockWaves = 0.086 * warp + 0.052 * (sample(point, 4.5, seed + 49) - 0.5)
    + 0.017 * (sample(point, 10.8, seed + 51) - 0.5)
    + 0.005 * (sample(point, 26, seed + 52) - 0.5);
  const flake = smooth(0.39, 0.7, sample(point, 3.7, seed + 61)) * shoulder
    * smooth(-0.16, 0.02, dip) * (1 - smooth(0.025, 0.20, dip));
  const relief = rockWaves - joint * 0.17 + flake * jointDepth * 0.112;
  return {
    point: direction.map((value, axis) => point[axis] + value * relief),
    joint,
    shoulder: shoulder * jointDepth,
    edge: band,
  };
}

// Cubemap face frames are right handed. Integer cube coordinates weld each
// edge and corner before projection so normals and surface masks are continuous.
const frames = [
  [[ 1, 0, 0], [0,  0, -1], [0, 1,  0]],
  [[-1, 0, 0], [0,  0,  1], [0, 1,  0]],
  [[ 0, 1, 0], [1,  0,  0], [0, 0, -1]],
  [[ 0,-1, 0], [1,  0,  0], [0, 0,  1]],
  [[ 0, 0, 1], [1,  0,  0], [0, 1,  0]],
  [[ 0, 0,-1], [-1, 0,  0], [0, 1,  0]],
];

function surfaceVectors(positions, indices) {
  const normals = new Float32Array(positions.length);
  const laplacian = new Float32Array(positions.length);
  const edgeEnergy = new Float32Array(positions.length / 3);
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t] * 3, b = indices[t + 1] * 3, c = indices[t + 2] * 3;
    const abX = positions[b] - positions[a], abY = positions[b + 1] - positions[a + 1], abZ = positions[b + 2] - positions[a + 2];
    const acX = positions[c] - positions[a], acY = positions[c + 1] - positions[a + 1], acZ = positions[c + 2] - positions[a + 2];
    const nx = abY * acZ - abZ * acY, ny = abZ * acX - abX * acZ, nz = abX * acY - abY * acX;
    for (let corner = 0; corner < 3; corner++) {
      const here = indices[t + corner];
      const next = indices[t + (corner + 1) % 3];
      const i = here * 3, j = next * 3;
      const dx = positions[j] - positions[i], dy = positions[j + 1] - positions[i + 1], dz = positions[j + 2] - positions[i + 2];
      const energy = dx * dx + dy * dy + dz * dz;
      edgeEnergy[here] += energy;
      edgeEnergy[next] += energy;
      laplacian[i] += dx;
      laplacian[i + 1] += dy;
      laplacian[i + 2] += dz;
      laplacian[j] -= dx;
      laplacian[j + 1] -= dy;
      laplacian[j + 2] -= dz;
      normals[i] += nx;
      normals[i + 1] += ny;
      normals[i + 2] += nz;
    }
  }
  const curvature = new Float32Array(positions.length / 3);
  for (let i = 0; i < positions.length; i += 3) {
    const n = norm(normals[i], normals[i + 1], normals[i + 2]);
    normals.set(n, i);
    // Sign is positive on convex edges and negative in hollows. Normalize the
    // projected neighbor displacement by squared edge length, then compress.
    const bend = -(n[0] * laplacian[i] + n[1] * laplacian[i + 1] + n[2] * laplacian[i + 2]) / edgeEnergy[i / 3];
    curvature[i / 3] = limit(bend * 0.55, -1, 1);
  }
  return {normals, curvature};
}

function sampledRockGeometry(options) {
  const params = {
    seed: parameter(options.seed, 'seed', 0, 4294967295, true),
    resolution: parameter(options.resolution, 'resolution', 8, 96, true),
    rounding: parameter(options.rounding, 'rounding'),
    jointDepth: parameter(options.jointDepth, 'jointDepth'),
  };
  const n = params.resolution;
  const vertexCount = 6 * n * n + 2;
  const positions = new Float32Array(vertexCount * 3);
  const indices = new Uint16Array(36 * n * n);
  const joint = new Float32Array(vertexCount);
  const shoulder = new Float32Array(vertexCount);
  const edge = new Float32Array(vertexCount);
  const welded = new Map();
  const structure = makeStructure(params.seed);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let vertex = 0, triangle = 0;
  const stride = 2 * n + 1;
  for (const [normal, u, v] of frames) {
    const grid = new Uint16Array((n + 1) * (n + 1));
    for (let row = 0; row <= n; row++) {
      for (let col = 0; col <= n; col++) {
        const cube = normal.map((part, axis) => part * n + u[axis] * (2 * col - n) + v[axis] * (2 * row - n));
        const key = (cube[0] + n) * stride * stride + (cube[1] + n) * stride + cube[2] + n;
        if (!welded.has(key)) {
          welded.set(key, vertex);
          const form = boulderPoint(norm(...cube), structure, params);
          positions.set(form.point, vertex * 3);
          for (let axis = 0; axis < 3; axis++) {
            const actual = positions[vertex * 3 + axis];
            min[axis] = Math.min(min[axis], actual);
            max[axis] = Math.max(max[axis], actual);
          }
          joint[vertex] = form.joint;
          shoulder[vertex] = form.shoulder;
          edge[vertex] = form.edge;
          vertex++;
        }
        grid[row * (n + 1) + col] = welded.get(key);
      }
    }
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        const k = row * (n + 1) + col;
        const a = grid[k], b = grid[k + 1], c = grid[k + n + 1], d = grid[k + n + 2];
        indices.set((col + row) % 2 ? [a, b, c, b, d, c] : [a, b, d, a, d, c], triangle);
        triangle += 6;
      }
    }
  }
  const ground = mix(min[1], max[1], 0.105);
  const contact = {min: [Infinity, Infinity], max: [-Infinity, -Infinity]};
  for (let i = 0; i < positions.length; i += 3) {
    positions[i + 1] = Math.max(0, positions[i + 1] - ground);
    if (positions[i + 1] !== 0) continue;
    for (const [axis, value] of [positions[i], positions[i + 2]].entries()) {
      contact.min[axis] = Math.min(contact.min[axis], value);
      contact.max[axis] = Math.max(contact.max[axis], value);
    }
  }
  min[1] = 0;
  max[1] = Math.fround(max[1] - ground);
  const {normals, curvature} = surfaceVectors(positions, indices);
  return {
    version: ROCK_VERSION, params, positions, normals, indices,
    fields: {joint, shoulder, edge, curvature}, bounds: {min, max}, contact,
  };
}

function subdivideSupport(base) {
  const baseCount = base.positions.length / 3;
  // Each edge is shared by two triangles on the closed base mesh.
  const count = baseCount + base.indices.length / 2;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const indices = new Uint16Array(base.indices.length * 4);
  const fields = Object.fromEntries(Object.keys(base.fields).map(key => [key, new Float32Array(count)]));
  const samples = Object.entries(base.fields).map(([key, source]) => [source, fields[key]]);
  positions.set(base.positions);
  normals.set(base.normals);
  for (const [source, target] of samples) target.set(source);
  const edges = new Map();
  let next = baseCount;
  function midpoint(a, b) {
    const key = Math.min(a, b) * baseCount + Math.max(a, b);
    if (edges.has(key)) return edges.get(key);
    const vertex = next++;
    edges.set(key, vertex);
    for (let j = 0; j < 3; j++) positions[vertex * 3 + j] = (positions[a * 3 + j] + positions[b * 3 + j]) / 2;
    normals.set(norm(normals[a * 3] + normals[b * 3], normals[a * 3 + 1] + normals[b * 3 + 1],
      normals[a * 3 + 2] + normals[b * 3 + 2]), vertex * 3);
    for (const [source, target] of samples) target[vertex] = (source[a] + source[b]) / 2;
    return vertex;
  }
  for (let t = 0; t < base.indices.length; t += 3) {
    const a = base.indices[t], b = base.indices[t + 1], c = base.indices[t + 2];
    const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
    indices.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], t * 4);
  }
  return {...base, positions, normals, indices, fields,
    params: {...base.params, resolution: SHARED_ROCK_SUPPORT.fine}};
}

/** Build a closed Y-up mesh in nominal metres, with its lowest point at y=0. */
export function generateRockGeometry(options = {}) {
  if (!options.support) return sampledRockGeometry(options);
  const {mode, coarse, fine} = SHARED_ROCK_SUPPORT;
  if (options.support !== mode) throw new RangeError('Unknown rock support recipe');
  const resolution = options.resolution ?? fine;
  if (resolution !== coarse && resolution !== fine) {
    throw new RangeError(`Shared rock support resolution must be ${coarse} or ${fine}`);
  }
  const base = sampledRockGeometry({...options, resolution: coarse});
  // Snap only the shared version to a sub-millimetre binary grid. In this
  // specimen scale every midpoint is then exactly representable in Float32.
  const snap = value => Math.round(value * 2 ** 18) / 2 ** 18;
  for (let i = 0; i < base.positions.length; i++) base.positions[i] = snap(base.positions[i]);
  for (const limits of [base.bounds, base.contact]) {
    limits.min = limits.min.map(snap);
    limits.max = limits.max.map(snap);
  }
  base.params.support = mode;
  return resolution === fine ? subdivideSupport(base) : base;
}

/** Compare the shape recipe used by the interactive preview and its worker. */
export function rockGeometryMatches(geometry, options) {
  return Boolean(geometry) && (geometry.params.support ?? '') === (options.support ?? '')
    && Object.entries(geometry.params).every(([key, value]) => value === options[key]);
}

const linear = (value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const pigment = (r, g, b) => [r, g, b].map(value => linear(value / 255));
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const stoneDark = pigment(69, 75, 74);
const stoneLight = pigment(153, 154, 143);
const seam = pigment(64, 55, 47);
const rind = pigment(153, 124, 93);
const lichenPale = pigment(185, 189, 159);
const lichenOchre = pigment(177, 151, 98);
const lichenMargin = pigment(91, 100, 84);
const mossDark = pigment(45, 59, 29);
const mossTip = pigment(128, 140, 64);
const mossDry = pigment(134, 116, 62);

/** Paint a new surface on an existing mesh. Changing ecology preserves geometry. */
export function growRockSurface(geometry, options = {}) {
  const params = {
    dampness: parameter(options.dampness, 'dampness'),
    exposure: parameter(options.exposure, 'exposure'),
  };
  const {positions, normals, params: {seed}, bounds, fields} = geometry;
  const shelterDirection = makeStructure(seed).shelter;
  const bare = new Float32Array(positions.length);
  const surface = new Float32Array(positions.length);
  const count = positions.length / 3;
  const moisture = new Float32Array(count), exposure = new Float32Array(count);
  const lichen = new Float32Array(count), moss = new Float32Array(count);
  let lichenWeight = 0, mossWeight = 0, area = 0;
  for (let v = 0; v < count; v++) {
    const i = v * 3;
    const height = positions[i + 1] / bounds.max[1];
    const p = [positions[i], positions[i + 1] - bounds.max[1] * 0.5, positions[i + 2]];
    const n = normals.subarray(i, i + 3);
    const joint = fields.joint[v], shoulder = fields.shoulder[v], bend = fields.curvature[v];
    const crevice = limit(0.98 * joint + 0.49 * smooth(0.08, 0.64, -bend));
    const up = Math.max(0, n[1]);
    const lee = (dot(n, shelterDirection) + 1) * 0.5;
    const runoff = sample([p[0], p[1] * 0.34, p[2]], 3.3, seed + 103);
    exposure[v] = limit(0.17 + params.exposure * 0.44 + up * 0.31 + height * 0.21 - lee * 0.29 - crevice * 0.21);
    moisture[v] = limit(0.05 + params.dampness * 0.46 + (1 - height) * 0.29 + lee * 0.15
      + crevice * 0.51 + runoff * 0.16 - exposure[v] * 0.26);
    const mineral = sample(p, 3.2, seed + 107), grain = sample(p, 29.8, seed + 109);
    const plume = sample([p[0] * 0.6 - p[1] * 0.37, p[1] * 2.9, p[2] * 0.7], 5.6, seed + 111);
    let rock = blend(stoneDark, stoneLight, limit(0.32 + 0.33 * mineral + 0.25 * plume + 0.32 * grain - 0.16 * moisture[v]));
    rock = blend(rock, rind, shoulder * (0.34 + 0.35 * plume));
    rock = blend(rock, seam, crevice * (0.35 + 0.46 * mineral));
    bare.set(rock, i);

    const colonyWarp = sample(p, 4.2, seed + 115) - 0.5;
    const habitat = [p[0] + colonyWarp * 0.28, p[1] + colonyWarp * 0.17, p[2] - colonyWarp * 0.2];
    const lichenLarge = sample(habitat, 4.0, seed + 117);
    const lichenIslands = sample(habitat, 11.4, seed + 119);
    const lichPotential = lichenLarge * 0.57 + lichenIslands * 0.33 + grain * 0.10
      + exposure[v] * 0.18 + Math.max(0, bend) * 0.09
      - Math.abs(0.51 - moisture[v]) * 0.29 - crevice * 0.28;
    const crust = smooth(0.61, 0.75, lichPotential) * (0.70 + 0.30 * grain);
    lichen[v] = crust;

    const cushions = sample(habitat, 5.0, seed + 123);
    const hairs = sample(p, 40, seed + 125);
    const shelf = smooth(0.12, 0.46, up) * (1 - smooth(0.73, 0.95, height));
    const mossPotential = moisture[v] * 0.64 + cushions * 0.33 + hairs * 0.10
      + 0.17 * shelf + 0.10 * crevice - 0.11 * exposure[v];
    const mat = smooth(0.49, 0.72, mossPotential) * smooth(0.07, 0.20, height);
    moss[v] = mat;

    const ochre = smooth(0.61, 0.83, sample(habitat, 6.4, seed + 121) + 0.14 * exposure[v]);
    const crustBody = mix(0.58, 0.99, smooth(0.3, 0.72, lichenIslands * 0.53 + grain * 0.47));
    const skin = blend(lichenMargin, blend(lichenPale, lichenOchre, ochre), crustBody);
    const mossHigh = blend(mossTip, mossDry, smooth(0.25, 0.78, exposure[v]));
    const tuft = blend(mossDark, mossHigh, limit(cushions * 0.34 + hairs * 0.57 + up * 0.25));
    surface.set(blend(blend(rock, skin, crust), tuft, mat * 0.98), i);
  }
  // Area-weighted mask strength, sampled by centroid interpolation. This
  // avoids overstating the contribution of densely tessellated corners.
  const {indices} = geometry;
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t], b = indices[t + 1], c = indices[t + 2];
    const abX = positions[b * 3] - positions[a * 3], abY = positions[b * 3 + 1] - positions[a * 3 + 1], abZ = positions[b * 3 + 2] - positions[a * 3 + 2];
    const acX = positions[c * 3] - positions[a * 3], acY = positions[c * 3 + 1] - positions[a * 3 + 1], acZ = positions[c * 3 + 2] - positions[a * 3 + 2];
    const weight = Math.hypot(abY * acZ - abZ * acY, abZ * acX - abX * acZ, abX * acY - abY * acX) / 2;
    lichenWeight += weight * ((lichen[a] * (1 - moss[a]) + lichen[b] * (1 - moss[b]) + lichen[c] * (1 - moss[c])) / 3);
    mossWeight += weight * ((moss[a] + moss[b] + moss[c]) / 3);
    area += weight;
  }
  return {
    params, bare, surface, fields: {moisture, exposure, lichen, moss},
    metrics: {area, lichenMean: lichenWeight / area, mossMean: mossWeight / area},
  };
}

/** Generate both stages, or invoke the two functions above independently. */
export function generateRock(options = {}) {
  const geometry = generateRockGeometry(options);
  return {geometry, ecology: growRockSurface(geometry, options)};
}

const clay = pigment(140, 142, 131);
const maskDark = pigment(35, 47, 45);
const maskBright = pigment(235, 224, 156);
const hollow = pigment(53, 151, 164);
const convex = pigment(228, 151, 88);

/** RGB linear-sRGB attribute for the supplied stage or diagnostic. */
export function rockColors(rock, mode) {
  if (mode === 'bare' || mode === 'surface') return rock.ecology[mode];
  const {geometry, ecology} = rock;
  const field = Object.hasOwn(geometry.fields, mode) ? geometry.fields[mode]
    : Object.hasOwn(ecology.fields, mode) ? ecology.fields[mode] : undefined;
  if (mode !== 'shape' && !field) throw new RangeError(`Unknown rock view: ${mode}`);
  const colors = new Float32Array(geometry.positions.length);
  for (let i = 0; i < colors.length / 3; i++) {
    let color = clay;
    if (mode === 'curvature') color = blend(maskDark, field[i] < 0 ? hollow : convex, Math.abs(field[i]));
    else if (field) color = blend(maskDark, maskBright, field[i]);
    colors.set(color, i * 3);
  }
  return colors;
}
