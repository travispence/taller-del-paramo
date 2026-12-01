// Parametric, stochastic L-systems with a three-dimensional turtle, after
// P. Prusinkiewicz and A. Lindenmayer, The Algorithmic Beauty of Plants (1990):
// rewriting (§1.1–1.2, §1.7, §1.10), turtle interpretation in 3D (§1.5),
// branching (§1.6), tropism (§2.2) and predefined surfaces (§5.1).
// The output is a flat-coloured triangle mesh in metres, Y up: each triangle
// takes the colour of its last vertex. toGLB writes it as a glTF binary.

// A module is a symbol with parameters, written m('F', 0.1) for F(0.1).
export const m = (s, ...p) => ({s, p});

// Seeded random numbers (mulberry32), so a model is the same on every build.
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Productions map a symbol to (params, rng) => successor modules, or null to
// leave the module unchanged. Conditions and stochastic choices live inside
// the production, as in the book's "p : a(t) : t>0 → …" notation.
export function derive(axiom, productions, steps, rng) {
  let word = axiom;
  for (let step = 0; step < steps; step++) {
    const next = [];
    let changed = false;
    for (const mod of word) {
      const rule = productions[mod.s];
      const out = rule ? rule(mod.p, rng) : null;
      if (out) { next.push(...out); changed = true; } else next.push(mod);
    }
    word = next;
    if (!changed) break;
  }
  return word;
}

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rad = d => d * Math.PI / 180;
// Rodrigues rotation of v about unit axis k by angle a.
function rotate(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), kv = cross(k, v), kd = dot(k, v) * (1 - c);
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
}

export function hex(colour) {
  const n = parseInt(colour.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const mix = (a, b, t) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * Math.min(1, Math.max(0, t))));

export class Mesh {
  constructor() { this.pos = []; this.col = []; this.idx = []; }
  vertex(p, c) { this.pos.push(p[0], p[1], p[2]); this.col.push(c[0], c[1], c[2]); return this.pos.length / 3 - 1; }
  tri(a, b, c) { this.idx.push(a, b, c); }
  get triangles() { return this.idx.length / 3; }
}

// A frame is the turtle's position and orientation: H heading, L left, U up.
export const local = (frame, l, h, u) => add(frame.pos, add(scale(frame.L, l), add(scale(frame.H, h), scale(frame.U, u))));

// A parametric patch in the turtle frame (§5.1): fn(u, v) returns
// {p: [left, heading, up] in metres, c: [r, g, b]}. Both triangles of a cell
// end on its far corner, so with flat interpolation each cell is one colour,
// the colour at that corner.
export function patch(mesh, frame, nu, nv, fn) {
  const ids = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const {p, c} = fn(i / nu, j / nv);
    ids.push(mesh.vertex(local(frame, p[0], p[1], p[2]), c));
  }
  const at = (i, j) => ids[j * (nu + 1) + i];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    mesh.tri(at(i, j), at(i + 1, j), at(i + 1, j + 1));
    mesh.tri(at(i, j + 1), at(i, j), at(i + 1, j + 1));
  }
}

// Turn, pitch, roll or move a turtle frame (§1.5): RU for + and -, RL for & and ^,
// RH for \ and /. Returns false for symbols that are not rotations or moves.
function steer(t, s, value) {
  const a = rad(value ?? 0);
  const about = (k, angle, keys) => { for (const key of keys) t[key] = norm(rotate(t[key], k, angle)); };
  switch (s) {
    case '+': about(t.U, a, ['H', 'L']); return true;
    case '-': about(t.U, -a, ['H', 'L']); return true;
    case '&': about(t.L, a, ['H', 'U']); return true;
    case '^': about(t.L, -a, ['H', 'U']); return true;
    case '\\': about(t.H, a, ['L', 'U']); return true;
    case '/': about(t.H, -a, ['L', 'U']); return true;
    case '|': about(t.U, Math.PI, ['H', 'L']); return true;
    case 'f': t.pos = add(t.pos, scale(t.H, value)); return true;
    case '$': {
      const L = cross([0, 1, 0], t.H);
      if (Math.hypot(...L) > 1e-6) { t.L = norm(L); t.U = cross(t.H, t.L); }
      return true;
    }
    default: return false;
  }
}

// A copy of a frame moved by turtle steps, e.g. orient(frame, [['/', 72], ['&', 30], ['f', 0.01]]).
export function orient(frame, steps) {
  const t = {...frame};
  for (const [s, value] of steps) steer(t, s, value);
  return t;
}

// Interpret a word with the turtle (§1.5–1.6). Symbols:
//   F(len, width?)  draw an internode, tapering to width
//   f(len)          move without drawing
//   + - & ^ \ /     turn, pitch and roll by the angle parameter (degrees)
//   |               turn around;  $ roll until L is horizontal
//   [ ]             push and pop the turtle state
//   !(w)            set the internode width;  '(colour) set the internode colour
//   E(e)            set the tropism strength (§2.2)
//   ~(name, …)      place a predefined surface from `surfaces`
export function interpret(word, {surfaces = {}, sides = 6, tropism = [0, -1, 0], rng = random(1), width = 0.01, colour = [90, 90, 60], e = 0} = {}) {
  const mesh = new Mesh();
  let t = {pos: [0, 0, 0], H: [0, 1, 0], L: [-1, 0, 0], U: [0, 0, 1], w: width, c: colour, e};
  const stack = [];
  const T = norm(tropism);
  const ring = (frame, r) => Array.from({length: sides}, (_, k) => {
    const a = 2 * Math.PI * k / sides;
    return mesh.vertex(local(frame, Math.cos(a) * r, 0, Math.sin(a) * r), frame.c);
  });
  for (const {s, p} of word) {
    switch (s) {
      case 'F': {
        const w1 = p[1] ?? t.w, start = ring(t, t.w / 2);
        t.pos = add(t.pos, scale(t.H, p[0]));
        const end = ring(t, w1 / 2);
        for (let k = 0; k < sides; k++) {
          const k2 = (k + 1) % sides;
          mesh.tri(start[k], start[k2], end[k2]);
          mesh.tri(start[k], end[k2], end[k]);
        }
        t.w = w1;
        if (t.e) {
          const axis = cross(t.H, T), len = Math.hypot(...axis);
          if (len > 1e-6) { const k = norm(axis), a = t.e * len; t.H = norm(rotate(t.H, k, a)); t.L = norm(rotate(t.L, k, a)); t.U = norm(rotate(t.U, k, a)); }
        }
        break;
      }
      case '[': stack.push({...t}); break;
      case ']': t = stack.pop(); break;
      case '!': t.w = p[0]; break;
      case "'": t.c = p[0]; break;
      case 'E': t.e = p[0]; break;
      case '~': {
        const surface = surfaces[p[0]];
        if (!surface) throw Error(`Unknown surface ${p[0]}`);
        surface(mesh, {...t}, p.slice(1), rng);
        break;
      }
      default: steer(t, s, p[0]); break;
    }
  }
  return mesh;
}

// A binary glTF 2.0 file (.glb) of one mesh: metres, Y up, the ground point at
// the origin. Vertex colours are converted from sRGB to linear, as glTF
// requires. There are no normals, so loaders draw flat faces (glTF 2.0 §3.7.2.1).
// The material is double-sided, matte and white, so the vertex colours show.
export function toGLB(mesh, {name = 'plant', extras = {}} = {}) {
  const n = mesh.pos.length / 3, count = mesh.idx.length, wide = n > 65535;
  const linear = c => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const positions = Float32Array.from(mesh.pos);
  const colours = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) colours[i * 4 + k] = Math.round(linear(mesh.col[i * 3 + k]) * 65535);
    colours[i * 4 + 3] = 65535;
  }
  const indices = wide ? Uint32Array.from(mesh.idx) : Uint16Array.from(mesh.idx);
  const pad = length => Math.ceil(length / 4) * 4;
  const views = [positions, colours, indices];
  const offsets = []; let total = 0;
  for (const view of views) { offsets.push(total); total += pad(view.byteLength); }
  const min = [0, 1, 2].map(k => { let v = Infinity; for (let i = k; i < positions.length; i += 3) v = Math.min(v, positions[i]); return v; });
  const max = [0, 1, 2].map(k => { let v = -Infinity; for (let i = k; i < positions.length; i += 3) v = Math.max(v, positions[i]); return v; });
  const json = {
    // The expedition compares full GLB bytes, including this exporter identifier.
    asset: {version: '2.0', generator: 'svg-builder scripts/plant_lsystem3d.mjs'},
    scene: 0, scenes: [{nodes: [0]}],
    nodes: [{name, mesh: 0}],
    meshes: [{name, primitives: [{attributes: {POSITION: 0, COLOR_0: 1}, indices: 2, material: 0}], extras}],
    materials: [{name: `${name}-vertex-colour`, doubleSided: true, pbrMetallicRoughness: {baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1}}],
    buffers: [{byteLength: total}],
    bufferViews: [
      {buffer: 0, byteOffset: offsets[0], byteLength: positions.byteLength, target: 34962},
      {buffer: 0, byteOffset: offsets[1], byteLength: colours.byteLength, target: 34962},
      {buffer: 0, byteOffset: offsets[2], byteLength: indices.byteLength, target: 34963},
    ],
    accessors: [
      {bufferView: 0, componentType: 5126, count: n, type: 'VEC3', min, max},
      {bufferView: 1, componentType: 5123, normalized: true, count: n, type: 'VEC4'},
      {bufferView: 2, componentType: wide ? 5125 : 5123, count, type: 'SCALAR'},
    ],
  };
  let text = new TextEncoder().encode(JSON.stringify(json));
  const jsonLength = pad(text.length);
  const bytes = new Uint8Array(12 + 8 + jsonLength + 8 + total);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, 0x46546C67, true); view.setUint32(4, 2, true); view.setUint32(8, bytes.length, true);
  view.setUint32(12, jsonLength, true); view.setUint32(16, 0x4E4F534A, true);
  bytes.set(text, 20); bytes.fill(0x20, 20 + text.length, 20 + jsonLength);
  const binStart = 20 + jsonLength;
  view.setUint32(binStart, total, true); view.setUint32(binStart + 4, 0x004E4942, true);
  views.forEach((v, i) => bytes.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), binStart + 8 + offsets[i]));
  return bytes;
}
