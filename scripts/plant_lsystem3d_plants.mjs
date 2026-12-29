// Four páramo plants of Cajas, grown in 3-D as L-systems after Prusinkiewicz and
// Lindenmayer, The Algorithmic Beauty of Plants (1990). Each plant states its
// architecture as productions; leaves, bracts and flowers are predefined
// surfaces (§5.1) placed by the turtle. scripts/build-lsystem-plants.mjs projects
// each mesh into the plant frame and paints it back to front as SVG.
//
// Sizes follow the field guides cited on the page (Minga et al. 2016, Flora del
// páramo del Cajas; Plantas nativas de los ecosistemas del Azuay, 2021). Colours
// are medians of hue-filtered pixels from GeoData photographs of each plant
// (the references listed in scripts/build-lsystem-plants.mjs).
import {m, derive, interpret, patch, orient, local, hex, mix, random, Mesh} from './plant_lsystem3d.mjs';

// The settings each plant exposes to the Workbench's Plant growth controls. The
// values are the defaults the bundled masters and models are grown from.
const param = (key, label, value, min, max, step) => ({key, label, value, min, max, step});
const gynoxysFieldParams = small => [
  param('seed', 'Seed', small ? 4478 : 4479, 0, 99999, 1),
  {...param('form', 'Growth form', small ? 0 : 1, 0, 2, 1), choices: ['Compact páramo shrub', 'Mature irregular shrub', 'Sparse exposed shrub']},
  param('height', 'Mature height (m)', small ? 1.15 : 2.4, 0.3, small ? 2 : 5, 0.05),
  param('stems', 'Basal stems', small ? 6 : 5, 2, 8, 1),
  param('order', 'Branching orders', 2, 1, 3, 1),
  param('twigPairs', 'Leaf pairs per twig', small ? 7 : 5, 2, 9, 1),
  param('leafLength', 'Leaf length (m)', small ? 0.011 : 0.038, small ? 0.005 : 0.02, small ? 0.015 : 0.06, 0.001),
  param('foliage', 'Foliage density', 0.9, 0, 1, 0.05),
  param('heads', 'Heads per cluster', small ? 6 : 8, 3, 10, 1),
  param('flowering', 'Flowering intensity', 0.85, 0, 1, 0.05),
  param('maturity', 'Growth stage', 1, 0, 1, 0.05),
  param('wind', 'Wind exposure', 0.1, 0, 1, 0.05),
];
export const PLANT_PARAMS = {
  gynoxysMiniphylla: gynoxysFieldParams(true),
  gynoxysBuxifolia: gynoxysFieldParams(false),
  puya: [
    param('seed', 'Seed', 2611, 0, 99999, 1),
    param('leaves', 'Rosette leaves', 72, 12, 160, 1),
    param('leafLength', 'Leaf length (m)', 0.5, 0.2, 0.9, 0.01),
    param('bracts', 'Spike bracts', 212, 60, 320, 1),
    param('rise', 'Bract spacing (m)', 0.0058, 0.003, 0.009, 0.0001),
    param('headStart', 'Woolly head starts at (m)', 0.82, 0.2, 1.6, 0.01),
    param('flowering', 'Flowering', 0.85, 0, 1, 0.05),
  ],
  chuquiraga: [
    param('seed', 'Seed', 431, 0, 99999, 1),
    param('stems', 'Stems', 11, 1, 30, 1),
    param('stemMin', 'Shortest stem (leaves)', 52, 5, 200, 1),
    param('stemMax', 'Longest stem (leaves)', 82, 5, 200, 1),
    param('node', 'Leaf spacing (m)', 0.0034, 0.0015, 0.008, 0.0001),
    param('forkChance', 'Fork chance', 0.45, 0, 1, 0.05),
    param('steps', 'Growth steps', 120, 10, 300, 1),
  ],
  lupinus: [
    param('seed', 'Seed', 77, 0, 99999, 1),
    param('shoots', 'Shoots', 6, 1, 16, 1),
    param('internodesMin', 'Shortest shoot (nodes)', 9, 2, 30, 1),
    param('internodesMax', 'Longest shoot (nodes)', 14, 2, 30, 1),
    param('branchChance', 'Side-shoot chance', 0.3, 0, 1, 0.05),
    param('racemeMin', 'Fewest flower whorls', 8, 2, 30, 1),
    param('racemeMax', 'Most flower whorls', 12, 2, 30, 1),
    param('steps', 'Growth steps', 34, 5, 80, 1),
  ],
  gentianella: [
    param('seed', 'Seed', 1907, 0, 99999, 1),
    param('shoots', 'Shoots', 46, 3, 140, 1),
    param('spread', 'Outer shoot tilt (°)', 74, 10, 90, 1),
    param('stemMin', 'Shortest shoot (leaf pairs)', 5, 1, 20, 1),
    param('stemMax', 'Longest shoot (leaf pairs)', 9, 1, 20, 1),
    param('sideFlowers', 'Extra flower chance', 0.35, 0, 1, 0.05),
    param('steps', 'Growth steps', 12, 3, 40, 1),
  ],
  pinguicula: [
    param('seed', 'Seed', 3301, 0, 99999, 1),
    param('rosettes', 'Rosettes', 5, 1, 14, 1),
    param('leaves', 'Leaves per rosette', 7, 4, 12, 1),
    param('leafLength', 'Leaf length (m)', 0.03, 0.015, 0.045, 0.001),
    param('curl', 'Margin roll', 0.6, 0, 1.2, 0.05),
    param('flowering', 'Flowering chance', 0.5, 0, 1, 0.05),
    param('scape', 'Flower stalk (m)', 0.04, 0.02, 0.1, 0.005),
  ],
  orthrosanthus: [
    param('seed', 'Seed', 5150, 0, 99999, 1),
    param('leaves', 'Basal leaves', 16, 4, 40, 1),
    param('leafLength', 'Leaf length (m)', 0.3, 0.1, 0.45, 0.01),
    param('stems', 'Flowering stems', 3, 1, 8, 1),
    param('height', 'Stem height (m)', 0.5, 0.2, 0.6, 0.01),
    param('clusters', 'Flower clusters per stem', 4, 1, 8, 1),
    param('openChance', 'Open flowers', 0.55, 0, 1, 0.05),
  ],
  berberis: [
    param('seed', 'Seed', 6029, 0, 99999, 1),
    param('stems', 'Stems', 5, 1, 12, 1),
    param('nodes', 'Nodes per stem', 16, 4, 30, 1),
    param('node', 'Node spacing (m)', 0.035, 0.015, 0.06, 0.001),
    param('branchChance', 'Branch chance', 0.3, 0, 1, 0.05),
    param('fruitChance', 'Berry chance', 0.45, 0, 1, 0.05),
    param('flowerChance', 'Flower chance', 0.25, 0, 1, 0.05),
  ],
  epidendrum: [
    param('seed', 'Seed', 7411, 0, 99999, 1),
    param('canes', 'Canes', 4, 1, 10, 1),
    param('height', 'Cane height (m)', 0.4, 0.15, 0.8, 0.01),
    param('leaves', 'Leaves per cane', 9, 3, 20, 1),
    param('flowers', 'Flowers per head', 14, 3, 30, 1),
    param('openChance', 'Open flowers', 0.75, 0, 1, 0.05),
  ],
  gaultheria: [
    param('seed', 'Seed', 8803, 0, 99999, 1),
    param('shoots', 'Shoots', 6, 1, 14, 1),
    param('nodes', 'Leaves per shoot', 14, 4, 30, 1),
    param('node', 'Leaf spacing (m)', 0.012, 0.005, 0.025, 0.001),
    param('racemes', 'Raceme chance', 0.35, 0, 1, 0.05),
    param('fruiting', 'Fruiting', 0.4, 0, 1, 0.05),
  ],
  brachyotum: [
    param('seed', 'Seed', 9157, 0, 99999, 1),
    param('stems', 'Stems', 5, 1, 12, 1),
    param('nodes', 'Leaf pairs per stem', 12, 4, 24, 1),
    param('node', 'Node spacing (m)', 0.03, 0.012, 0.05, 0.001),
    param('branchChance', 'Branch chance', 0.35, 0, 1, 0.05),
    param('bells', 'Bell chance (upper nodes)', 0.6, 0, 1, 0.05),
  ],
  pedicularis: [
    param('seed', 'Seed', 1213, 0, 99999, 1),
    param('stems', 'Stems', 3, 1, 8, 1),
    param('height', 'Stem height (m)', 0.18, 0.06, 0.3, 0.01),
    param('leaves', 'Stem leaves', 10, 3, 24, 1),
    param('flowers', 'Flowers per spike', 16, 4, 32, 1),
    param('curve', 'Flower curve', 0.9, 0, 1.6, 0.05),
  ],
  eryngium: [
    param('seed', 'Seed', 2828, 0, 99999, 1),
    param('leaves', 'Rosette leaves', 14, 5, 30, 1),
    param('leafLength', 'Leaf length (m)', 0.06, 0.02, 0.1, 0.002),
    param('heads', 'Flower heads', 3, 0, 8, 1),
    param('height', 'Stalk height (m)', 0.12, 0.03, 0.2, 0.005),
    param('bracts', 'Star bracts', 9, 5, 16, 1),
  ],
  gynoxys: [
    param('seed', 'Seed', 4477, 0, 99999, 1),
    param('trunks', 'Trunks', 3, 1, 6, 1),
    param('order', 'Branching orders', 3, 1, 4, 1),
    param('segment', 'Segment length (m)', 0.22, 0.1, 0.4, 0.01),
    param('leafPairs', 'Leaf pairs per segment', 3, 1, 6, 1),
    param('heads', 'Heads per corymb', 9, 3, 18, 1),
  ],
  gynoxysTucshiStudy: [
    param('seed', 'Seed', 8127, 0, 99999, 1),
    param('trunks', 'Basal stems', 6, 2, 9, 1),
    param('order', 'Branching orders', 3, 1, 3, 1),
    param('segment', 'Shoot length (m)', 0.30, 0.15, 0.65, 0.01),
    param('spread', 'Branch spread (degrees)', 30, 12, 48, 1),
    param('leafPairs', 'Leaf pairs per terminal shoot', 10, 3, 15, 1),
    param('leafLength', 'Leaf length (m)', 0.012, 0.005, 0.015, 0.001),
    param('heads', 'Heads per cluster', 6, 2, 9, 1),
    param('flowering', 'Flowering coverage', 0.75, 0, 1, 0.05),
  ],
  cerastioides: [
    param('seed', 'Seed', 1515, 0, 99999, 1),
    param('plants', 'Plants in the cushion', 7, 1, 20, 1),
    param('leafPairs', 'Leaf pairs', 4, 2, 8, 1),
    param('stalk', 'Flower stalk (m)', 0.02, 0.005, 0.05, 0.001),
    param('open', 'Flower opening (°)', 62, 20, 90, 1),
    param('flowering', 'Flowering chance', 0.85, 0, 1, 0.05),
  ],
  polylepis: [
    param('seed', 'Seed', 3907, 0, 99999, 1),
    param('trunks', 'Trunks', 2, 1, 5, 1),
    param('depth', 'Branching depth', 4, 2, 6, 1),
    param('segment', 'Segment length (m)', 0.45, 0.2, 0.8, 0.01),
    param('twist', 'Twist', 25, 0, 60, 1),
    param('lean', 'Lean', 0.25, 0, 0.8, 0.01),
    param('leaves', 'Leaves per tip', 6, 2, 12, 1),
  ],
  oreocallis: [
    param('seed', 'Seed', 5507, 0, 99999, 1),
    param('trunks', 'Stems', 2, 1, 5, 1),
    param('depth', 'Branching depth', 3, 1, 5, 1),
    param('segment', 'Segment length (m)', 0.4, 0.2, 0.7, 0.01),
    param('leaves', 'Leaves per shoot', 6, 2, 12, 1),
    param('flowers', 'Flowers per raceme', 14, 4, 30, 1),
    param('racemeChance', 'Raceme chance', 0.7, 0, 1, 0.05),
  ],
  valeriana: [
    param('seed', 'Seed', 6613, 0, 99999, 1),
    param('stems', 'Stems', 9, 2, 20, 1),
    param('depth', 'Branching depth', 2, 1, 4, 1),
    param('nodes', 'Leaf pairs per shoot', 8, 3, 16, 1),
    param('node', 'Leaf spacing (m)', 0.008, 0.004, 0.015, 0.0005),
    param('flowers', 'Flowers per cluster', 12, 4, 30, 1),
  ],
  hyssopifolia: [
    param('seed', 'Seed', 7720, 0, 99999, 1),
    param('stems', 'Stems', 4, 1, 10, 1),
    param('nodes', 'Leaf pairs', 9, 3, 16, 1),
    param('node', 'Node spacing (m)', 0.022, 0.01, 0.04, 0.001),
    param('flowerNodes', 'Flowering nodes', 5, 1, 12, 1),
    param('perNode', 'Flowers per axil', 2, 1, 4, 1),
  ],
};

// Defaults filled in, values clamped to their ranges and rounded to their steps.
export function plantSettings(model, options = {}) {
  const settings = {};
  for (const {key, value, min, max, step} of PLANT_PARAMS[model]) {
    const given = Number(options[key] ?? value);
    settings[key] = Number.isFinite(given) ? +Math.min(max, Math.max(min, Math.round(given / step) * step)).toFixed(6) : value;
  }
  return settings;
}

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

// A curved, optionally keeled blade along the frame's heading (H), spanning L,
// bending in the H–U plane by `bend` radians in total (negative droops toward −U).
function blade(mesh, frame, {length, width, bend = 0, keel = 0, nu = 2, nv = 6, colour}) {
  const pts = [[0, 0, 0]];
  let h = 0, u = 0;
  for (let i = 1; i <= nv; i++) {
    const t = (i - 0.5) / nv, a = bend * Math.pow(t, 1.5), ds = length / nv;
    h += Math.cos(a) * ds; u += Math.sin(a) * ds;
    pts.push([h, u, a]);
  }
  patch(mesh, frame, nu, nv, (s, v) => {
    const [ph, pu, a] = pts[Math.round(v * nv)];
    const half = width(v), across = (s * 2 - 1) * half, lift = keel * half * (1 - Math.abs(s * 2 - 1));
    return {p: [across, ph - Math.sin(a) * lift, pu + Math.cos(a) * lift], c: colour(s, v)};
  });
}

// One thin triangle, for wool, spines and styles.
function sliver(mesh, frame, length, width, c) {
  const a = mesh.vertex(local(frame, -width / 2, 0, 0), c);
  const b = mesh.vertex(local(frame, width / 2, 0, 0), c);
  const tip = mesh.vertex(local(frame, 0, length, 0), c);
  mesh.tri(a, b, tip);
}

// Puya clava-herculis. Rosette up to 1 m across of narrow leaves up to 50 cm;
// a single white-woolly peduncle over 1 m tall, covered in brown, woolly,
// long-pointed bracts up to 10 cm; blue-green flowers 2.5 cm with yellow-orange
// stamens in the club-shaped head (Minga et al. 2016).
function puya(options, fieldHead = false, woolGroups, flowers, observation) {
  const o = plantSettings('puya', options);
  const c = {wool: hex('#cfd1cc'), bract: hex('#685b4b'), flower: hex('#56899e'), stamen: hex('#df8c2a'), leaf: hex('#54553e'), dry: hex('#82735a')};
  const fieldCrown = fieldHead ? puyaWoollyHead(o.seed, o.flowering, woolGroups, flowers, observation) : null;
  const leaves = o.leaves, nodes = o.bracts, rise = o.rise, base = 0.14, top = nodes * rise, headStart = Math.min(o.headStart, top * 0.9);
  // Position in the woolly head, 0 at its base and 1 at the tip; negative on the peduncle.
  const inHead = z => (z - headStart) / (top - headStart);
  // Club profile: the peduncle widens slightly, bulges into the head, then closes.
  const radius = z => {
    const t = inHead(z);
    if (t < 0) return lerp(0.042, 0.056, z / headStart);
    return 0.056 * (1 - 0.7 * smooth(Math.max(0, (t - 0.7) / 0.3))) + 0.062 * Math.sin(Math.PI * t) ** 0.7;
  };
  const productions = {
    // Rosette, planar phyllotaxis (§4.1): leaf n at n·137.5°, oldest outermost and lowest.
    R: ([n]) => n < leaves
      ? [m('['), m('/', n * 137.5), m('&', lerp(84, 22, n / leaves)), m('$'), m('~', 'leaf', n / leaves), m(']'), m('f', base / leaves), m('R', n + 1)]
      : [m('!', 0.07), m('P', 0)],
    // Peduncle and head, cylindrical phyllotaxis (§4.2, Fig. 4.11): φ = n·137.5°, H = h·n.
    P: ([n]) => {
      if (n >= nodes) return [m('~', 'tip')];
      const z = n * rise, r = Math.max(0.012, radius(z));
      if (fieldCrown && inHead(z) > -0.28) {
        const t = inHead(z), phi = n * 137.5;
        const {reach, azimuth, core} = fieldCrown.position(t, phi);
        return [m('F', rise, r * core), m('['), m('/', azimuth), m('&', 90), m('f', r * reach), m('^', 90), m('$'), m('~', 'fieldBract', t, phi, n), m(']'), m('P', n + 1)];
      }
      return [m('F', rise, r * 1.5), m('['), m('/', n * 137.5), m('&', 90), m('f', r * 0.8), m('^', 90), m('$'), m('~', 'bract', inHead(z), n), m(']'), m('P', n + 1)];
    }
  };
  const surfaces = {
    leaf(mesh, frame, [age], rng) {
      const dry = age < 0.24, length = (dry ? 0.84 : 1) * o.leafLength * lerp(0.8, 1, rng());
      const bend = dry ? -2.1 : lerp(-1.6, -0.35, age) * lerp(0.8, 1.2, rng());
      if (observation) return observation.leaf(mesh, frame, {age, length, bend, dry});
      blade(mesh, frame, {length, width: v => 0.028 * (1 - v) ** 0.9 + 0.001, bend, keel: 0.6, nv: 8,
        colour: (s, v) => dry ? mix(c.dry, c.leaf, 0.2 + 0.3 * v) : mix(c.leaf, c.wool, s === 0.5 ? 0.12 : 0)});
    },
    bract(mesh, frame, [t, n], rng) {
      const head = Math.max(0, t), size = lerp(0.06, 0.09, Math.min(1, head * 1.6)) * lerp(0.85, 1.1, rng());
      const tilt = orient(frame, [['&', lerp(24, 40, head) + lerp(-6, 6, rng())]]), wool = lerp(0.25, 0.5, rng());
      // In the older rosette model, colour and sliver placement consume
      // the same stream that determines where the next flower will open.
      const old = observation ? new Mesh() : mesh;
      observation?.bract(mesh, frame, {n, t, tilt, size, density: wool});
      blade(old, tilt, {length: size, width: v => size * 0.38 * Math.sin(Math.PI * Math.min(1, v * 1.25)) ** 0.7 + 0.001, bend: -0.9, keel: 0.4, nu: 2, nv: 4,
        colour: (s, v) => (v > 0.8 || (s === 1 && rng() < wool)) ? c.wool : c.bract});
      // Wool hanging from the bract edges.
      for (let k = 0; k < 2; k++) sliver(old, orient(tilt, [['f', size * lerp(0.4, 0.9, rng())], ['/', lerp(-80, 80, rng())], ['&', lerp(50, 120, rng())]]), size * lerp(0.3, 0.6, rng()), 0.007, c.wool);
      // Flowers between the head bracts, oldest lowest (acropetal, §3.3).
      if (t > 0.12 && t < 0.97 && rng() < o.flowering) {
        const f = orient(frame, [['&', lerp(55, 75, rng())], ['/', lerp(-30, 30, rng())], ['f', size * 0.25]]);
        const lip = puyaFlower(mesh, f, (t - 0.12) / 0.85, c, observation, n);
        if (lip) flowers?.push({ bract: n, mouth: lip.pos, outward: lip.H });
      }
    },
    fieldBract: fieldCrown?.bract,
    tip(mesh, frame) { blade(mesh, frame, {length: 0.03, width: v => 0.02 * (1 - v), colour: () => c.wool}); }
  };
  const rng = random(o.seed);
  const word = derive([m('R', 0)], productions, leaves + nodes + 4, rng);
  return interpret(word, {surfaces, rng, width: 0.07, colour: mix(c.bract, c.wool, 0.4), sides: 7});
}

function puyaFlower(mesh, frame, stage, c, observation, n) {
  if (observation) {
    const lip = stage < .2 || stage > .85 ? undefined : orient(frame, [['f', .02]]);
    observation.flower(mesh, frame, {n, stage, lip});
    return lip;
  }
  if (stage < 0.2) {
    blade(mesh, frame, {length: 0.014, width: v => 0.004 * (1 - v), bend: -0.8, colour: () => mix(c.flower, c.bract, 0.65)});
  } else if (stage > 0.85) {
    blade(mesh, frame, {length: 0.016, width: v => 0.005 * Math.sin(Math.PI * v) + 0.001, colour: () => mix(c.flower, c.wool, 0.15)});
  } else {
    blade(mesh, frame, {length: 0.02, width: v => 0.005, nu: 1, nv: 2, colour: () => c.flower});
    const mouth = orient(frame, [['f', 0.02]]);
    for (let k = 0; k < 3; k++) blade(mesh, orient(mouth, [['/', k * 120], ['&', 55]]), {length: 0.016, width: v => 0.008 * Math.sin(Math.PI * Math.min(1, v * 1.1)) + 0.001, bend: -0.6, nu: 2, nv: 3, colour: () => c.flower});
    for (let k = 0; k < 3; k++) sliver(mesh, orient(mouth, [['/', k * 120 + 60], ['&', 15]]), 0.012, 0.002, c.stamen);
    return mouth;
  }
}

// The Estrellascocha candidate varies the silhouette and wool together. A
// smooth field around the spiral groups neighbouring bracts into patches.
function puyaWoollyHead(seed, flowering, woolGroups, flowers, observation) {
  const phase = random(seed ^ 0x70ae)() * 2 * Math.PI;
  const c = {
    wool: hex('#e8e7dc'), shadow: hex('#97968a'), bract: hex('#514637'),
    flower: hex('#67aab9'), stamen: hex('#d5ad61')
  };
  const coverage = (t, phi) => {
    const a = phi * Math.PI / 180;
    return 0.52 + 0.23 * Math.sin(a + phase + t * 5) + 0.18 * Math.cos(a * 2 - t * 9 + phase);
  };
  return {
    position(t, phi) {
      const blend = smooth(Math.min(1, (t + 0.28) / 0.32));
      const drift = coverage(t, phi) - 0.52;
      return {
        reach: 0.77 + blend * (0.065 + drift * 0.48),
        azimuth: phi + blend * drift * 18,
        core: lerp(1.5, 1.03, blend)
      };
    },
    bract(mesh, frame, [t, phi, n]) {
      // Give each bract its own stream so added fibers cannot displace flowers.
      const rng = random(seed ^ Math.imul(n + 1, 0x9e3779b1));
      const density = coverage(t, phi);
      const blend = smooth(Math.min(1, (t + 0.28) / 0.32));
      const size = lerp(0.058, 0.095, Math.min(1, Math.max(0, t) * 1.4)) * lerp(0.82, 1.16, rng());
      const tilt = orient(frame, [['&', lerp(33, 60, density) + lerp(-9, 9, rng())]]);
      // Vary the keel and lean enough to break up repeated flat shoulders.
      const angled = orient(tilt, [['/', (density - 0.52) * 92]]);
      if (observation) {
        observation.bract(mesh, frame, {n, t, size, tilt: angled, density});
        return bloomAt(mesh, frame, n, t, size, density);
      }
      blade(mesh, angled, {
        length: size, width: v => size * 0.5 * Math.sin(Math.PI * Math.min(1, v * 1.15)) ** 0.62 + 0.001,
        bend: -0.72, keel: lerp(0.32, 0.72, density), nu: 5, nv: 6,
        colour: (s, v) => mix(c.bract, c.wool, (0.16 + v * 0.39 + Math.abs(s - 0.5) * 0.22 + density * 0.28) * (0.72 + blend * 0.28))
      });
      // Dense, shorter fibers bridge the visible faces of the bracts. Their
      // common downward curve leaves irregular pockets of bract between patches.
      const felt = woolGroups && [];
      const feltCount = Math.round(4 + 25 * (density * 0.7 + blend * 0.3));
      for (let k = 0; k < feltCount; k++) {
        const length = size * lerp(0.29, 0.88, rng());
        const width = lerp(0.0012, 0.0037, rng());
        const sideways = size * lerp(-0.32, 0.32, rng());
        const up = size * lerp(0.18, 0.69, rng());
        const out = size * lerp(-0.76, -0.29, rng());
        const bias = lerp(-0.64, 0.64, rng());
        const twist = lerp(0, Math.PI * 2, rng());
        const color = mix(c.shadow, c.wool, lerp(0.44, 1, rng()));
        const first = mesh.idx.length;
        patch(mesh, frame, 1, 5, (s, v) => ({
          p: [sideways + length * (bias * v + 0.12 * v * Math.sin(5 * v + twist)) + (s * 2 - 1) * width * (1 - 0.92 * v),
            up - length * (0.52 * v + 0.23 * v * v),
            out - length * (0.21 * Math.sin(v * Math.PI) + 0.19 * v)],
          c: mix(color, c.wool, v * 0.68)
        }));
        felt?.push({ first, end: mesh.idx.length, area: length * width });
      }
      // A sparser longer layer breaks the silhouette around the dense felt.
      const fringe = woolGroups && [];
      const count = Math.round(3 + 12 * (density * 0.6 + blend * 0.4));
      for (let k = 0; k < count; k++) {
        const origin = orient(tilt, [
          ['f', size * lerp(0.26, 0.85, rng())], ['/', lerp(-105, 105, rng())], ['&', lerp(48, 130, rng())]
        ]);
        const length = size * lerp(0.26, 0.78 + blend * 0.34, rng());
        const width = lerp(0.0008, 0.0023, rng());
        const curl = lerp(-0.56, 0.56, rng());
        const lift = lerp(-0.3, 0.36, rng());
        const color = mix(c.shadow, c.wool, lerp(0.55, 1, rng()));
        const first = mesh.idx.length;
        patch(mesh, origin, 1, 5, (s, v) => ({
          p: [(s * 2 - 1) * width * (1 - 0.96 * v) + length * curl * v * v,
            length * v * (1 - 0.29 * v), length * lift * Math.sin(v * Math.PI * 0.78)],
          c: mix(color, c.wool, v * 0.6)
        }));
        fringe?.push({ first, end: mesh.idx.length, area: length * width });
      }
      woolGroups?.push({ felt, fringe });
      bloomAt(mesh, frame, n, t, size, density);
    }
  };
  function bloomAt(mesh, frame, n, t, size, density) {
      const bloom = random(seed ^ Math.imul(n + 1, 0x8da6b343));
      const exposure = 1 - density;
      const ring = Math.exp(-((t - 0.48) ** 2) / 0.055) + 0.4 * Math.exp(-((t - 0.88) ** 2) / 0.02);
      if (t > 0.12 && t < 0.98 && bloom() < flowering * ring * (0.18 + exposure * 0.82)) {
        const f = orient(frame, [['&', lerp(52, 78, bloom())], ['/', lerp(-40, 40, bloom())], ['f', size * 0.59]]);
        const lip = puyaFlower(mesh, f, (t - 0.12) / 0.85, c, observation, n);
        // The lip is shared by all three petals. Record it before thinning
        // the wool, so a visit belongs to the bract across both mesh tiers.
        if (lip) flowers?.push({ bract: n, mouth: lip.pos, outward: lip.H });
      }
  }
}

// Keep the original two kinds of rosette and the Estrellascocha visits
// under a single set of productions, including when building a new surface.
export function growPuyaSurfaces(options, fieldHead, observation) {
  const flowers = [];
  const mesh = puya(options, fieldHead, undefined, flowers, observation);
  return {mesh, flowers};
}

// Opt-in, versioned field experiment. The studio and game keep growPlant('puya').
export const growEstrellascochaPuyaV1 = options => puya(options, true);

// Filter the already-grown individual. Keep the larger strands on each bract;
// a higher fringe quota preserves more of the irregular outline at a distance.
export function growEstrellascochaPuyaDetailV1(options) {
  const groups = [], flowers = [];
  const full = puya(options, true, groups, flowers);
  const omit = new Uint8Array(full.idx.length);
  for (const { felt, fringe } of groups) {
    for (const [strands, proportion] of [[felt, 0.31], [fringe, 0.55]]) {
      strands.sort((a, b) => b.area - a.area);
      for (const { first, end } of strands.slice(Math.ceil(strands.length * proportion))) {
        omit.fill(1, first, end);
      }
    }
  }
  const middle = new Mesh();
  const compacted = new Int32Array(full.pos.length / 3).fill(-1);
  for (let i = 0; i < full.idx.length; i++) {
    if (omit[i]) continue;
    const original = full.idx[i];
    if (compacted[original] < 0) {
      const start = original * 3;
      compacted[original] = middle.vertex(full.pos.slice(start, start + 3), full.col.slice(start, start + 3));
    }
    middle.idx.push(compacted[original]);
  }
  return { full, middle, flowers };
}

// Chuquiraga jussieui. A shrub of 0.5–2 m with short, sturdy stems from the
// base; hard, spine-tipped leaves to 1.2 cm held out horizontally; compact heads
// to 5 cm of spiny orange bracts with 20–45 yellow-orange florets and long
// orange styles (Plantas nativas de los ecosistemas del Azuay, 2021).
function chuquiraga(options, detail) {
  const o = plantSettings('chuquiraga', options);
  const c = {leaf: hex('#405d2b'), head: hex('#d47133'), floret: hex('#e89721'), style: hex('#c9593a'), bud: hex('#8b603d'), stem: hex('#5c5a55')};
  const rng = random(o.seed);
  const stems = o.stems, node = o.node;
  const productions = {
    // Stems from the base, spread by the divergence angle.
    B: () => Array.from({length: stems}, (_, k) => {
      const t = Math.round(lerp(o.stemMin, o.stemMax, rng()));
      return [m('['), m('/', k * 137.5 + lerp(-15, 15, rng())), m('&', lerp(8, 30, rng())), m('S', t, t, 0, k), m(']')];
    }).flat(),
    // S(t, total, order, id): an internode with one leaf at 137.5°; some stems
    // fork once near the top (§1.6), and every axis ends in a head.
    S: ([t, total, order, id]) => {
      if (t <= 0) return [m('~', 'head', (id * 7 + order * 3) % 5)];
      const out = [m('F', node, lerp(0.006, 0.0045, 1 - t / total)), m('['), m('&', lerp(72, 88, rng())), m('$'), m('~', 'leaf', 1 - t / total), m(']'), m('/', 137.5)];
      if (order === 0 && t === Math.round(total * 0.3) && rng() < o.forkChance) out.push(m('['), m('&', 24), m('S', Math.round(t * 0.85), Math.round(t * 0.85), 1, id + 11), m(']'), m('-', 14));
      out.push(m('S', t - 1, total, order, id));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, [height], rng) {
      const old = height < 0.2, l = lerp(0.011, 0.014, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.36 * Math.sin(Math.PI * Math.min(1, v * 1.15)) ** 0.8 + 0.0003, bend: -0.15, keel: 0.5, nu: 2, nv: 2,
        colour: (s, v) => old ? mix(c.stem, c.bud, 0.3) : (v > 0.85 ? mix(c.leaf, c.bud, 0.5) : s === 0.5 ? mix(c.leaf, c.floret, 0.18) : c.leaf)});
    },
    // A head by cylindrical phyllotaxis of bracts (§4.2) on an ovoid; stage 0–1
    // are buds, 2 opening, 3–4 open with florets and styles.
    head(mesh, frame, [stage], rng) {
      const open = stage >= 2, len = open ? 0.048 : 0.036, count = 36, R = open ? 0.015 : 0.012;
      for (let n = 0; n < count; n++) {
        const t = n / count, r = R * Math.sin(Math.PI * lerp(0.1, 0.82, t)) ** 0.8;
        const f = orient(frame, [['f', t * len * 0.8], ['/', n * 137.5], ['&', 90], ['f', r], ['^', 90], ['$'], ['^', 4]]);
        const l = lerp(0.012, 0.017, t);
        blade(mesh, f, {length: l, width: v => l * 0.42 * Math.sin(Math.PI * lerp(0.35, 1, v)) ** 0.6 + 0.0004, bend: 0.12, keel: 0.5, nu: 2, nv: 2,
          colour: (s, v) => open ? mix(c.head, c.floret, v * 0.5) : mix(c.bud, c.head, v * 0.8)});
      }
      if (!open) return;
      const top = orient(frame, [['f', len * 0.75]]), florets = stage === 2 ? 22 : 36;
      for (let n = 0; n < florets; n++) {
        const spread = (stage === 2 ? 10 : 24) * Math.sqrt(n / florets);
        const f = orient(top, [['/', n * 137.5], ['&', spread]]);
        blade(mesh, f, {length: 0.014, width: v => 0.0016, nu: 1, nv: 2, colour: (s, v) => mix(c.floret, c.head, v)});
        sliver(mesh, orient(f, [['f', 0.013], ['&', 6]]), 0.011, 0.0014, c.style);
      }
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.steps, rng);
  return interpret(word, {surfaces, rng, width: 0.006, colour: mix(c.stem, c.leaf, 0.5), e: 0.02, tropism: [0, 1, 0], sides: 4});
}

// Lupinus. An upright shrub (tauri, L. tauris, grows to 2 m) with digitate
// leaves of 5–7 leaflets and terminal racemes of papilionaceous blue-purple
// flowers to 10 mm, magenta, violet and white (Minga et al. 2016). Racemes are
// open and acropetal (§3.3, eq. 3.3 with indexed flower stages Kᵢ → Kᵢ₊₁).
function lupinus(options, detail) {
  const o = plantSettings('lupinus', options);
  const c = {leaf: hex('#6c7f56'), stem: hex('#746350'), flower: hex('#745a96'), pale: hex('#c8c0dd')};
  c.bud = mix(c.flower, c.leaf, 0.35);
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.shoots}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-20, 20, rng())), m('&', lerp(6, 22, rng())), m('A', Math.round(lerp(o.internodesMin, o.internodesMax, rng())), 0), m(']')]).flat(),
    // Vegetative apex: internodes with alternate leaves; occasional lateral shoots.
    A: ([t, order]) => {
      if (t <= 0) return [m('!', 0.0035), m('R', 0, Math.round(lerp(o.racemeMin, o.racemeMax, rng())))];
      const out = [m('F', 0.03, lerp(0.007, 0.004, order)), m('['), m('&', 52), m('$'), m('~', 'leaf'), m(']'), m('/', 137.5)];
      if (order < 1 && t > 3 && rng() < o.branchChance) out.push(m('['), m('&', 32), m('A', t - 2, order + 1), m(']'));
      out.push(m('A', t - 1, order));
      return out;
    },
    // Raceme apex: each step adds an internode and a new flower K(0) (p3′).
    R: ([n, total]) => n < total ? [m('F', 0.012), ...[0, 120, 240].flatMap(a => [m('['), m('/', a), m('&', 52), m('$'), m('K', 0), m(']')]), m('/', 40), m('R', n + 1, total)] : [m('~', 'tip')],
    // Flowers age one stage per step (p4: Kᵢ → Kᵢ₊₁).
    K: ([i]) => [m('K', i + 1)]
  };
  const surfaces = {
    leaf(mesh, frame, _, rng) {
      blade(mesh, frame, {length: 0.03, width: () => 0.0012, bend: -0.2, nu: 1, nv: 2, colour: () => c.stem});
      const tip = orient(frame, [['f', 0.03], ['^', 40], ['$']]), count = rng() < 0.5 ? 7 : 6;
      for (let k = 0; k < count; k++) blade(mesh, orient(tip, [['+', (k - (count - 1) / 2) * 300 / count]]), {length: 0.02, width: v => 0.0045 * Math.sin(Math.PI * Math.min(1, v * 1.1)) ** 0.8 + 0.0003, bend: -0.5, keel: 0.5, nu: 2, nv: 2,
        colour: (s, v) => s === 0.5 ? mix(c.leaf, c.pale, 0.25) : c.leaf});
    },
    tip(mesh, frame) { blade(mesh, frame, {length: 0.018, width: v => 0.004 * (1 - v), colour: () => c.bud}); }
  };
  // Flower stage from age: buds near the apex, open flowers below.
  surfaces.flower = (mesh, frame, [age]) => {
    const f = orient(frame, [['f', 0.008]]);
    if (age < 4) { blade(mesh, f, {length: lerp(0.006, 0.01, age / 4), width: v => 0.0028 * Math.sin(Math.PI * v) + 0.0003, keel: 0.8, colour: () => c.bud}); return; }
    const size = age < 7 ? 1 : 1.2;
    // Keel and wings: a boat pointing out and slightly down.
    blade(mesh, orient(f, [['&', 10]]), {length: 0.01 * size, width: v => 0.0032 * Math.sin(Math.PI * Math.min(1, v * 1.2)) + 0.0004, bend: 0.4, keel: 1, nu: 2, nv: 2, colour: (s, v) => mix(c.flower, c.pale, v > 0.9 ? 0.4 : 0)});
    // Banner (standard): upright, rounded, with a pale centre.
    const banner = orient(f, [['f', 0.001], ['^', 78], ['$']]);
    patch(mesh, banner, 2, 2, (s, v) => {
      const half = 0.0048 * size * Math.sin(Math.PI * lerp(0.15, 1, v)) ** 0.6, x = (s * 2 - 1) * half;
      return {p: [x, v * 0.009 * size, -0.002 * (1 - (s * 2 - 1) ** 2) - 0.002 * v], c: s === 0.5 && v <= 0.5 ? c.pale : c.flower};
    });
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.steps, rng).map(mod => mod.s === 'K' ? m('~', 'flower', mod.p[0]) : mod);
  return interpret(word, {surfaces, rng, width: 0.008, colour: c.stem, e: 0.05, tropism: [0, 1, 0], sides: 4});
}

// Gentianella hirculus, globito. Low herbs to 10 cm, alone or in groups; opposite,
// crowded leaves to 1.5 cm; cymes of 1–3 flowers on pedicels to 15 mm; flowers to
// 20 mm, the corolla globose-urceolate with overlapping, barely open petals,
// bright yellow-orange with the exposed edge reddish to salmon-pink (Minga et al. 2016).
function gentianella(options, detail) {
  const o = plantSettings('gentianella', options);
  const c = {leaf: hex('#2d3f1b'), yellow: hex('#dcb318'), orange: hex('#df8c2a'), red: hex('#d54f4b')};
  c.calyx = mix(c.leaf, c.yellow, 0.35);
  const rng = random(o.seed), shoots = o.shoots;
  const productions = {
    // Shoots of one cushion: tilt grows from the centre outward.
    B: () => Array.from({length: shoots}, (_, k) => {
      const out = Math.sqrt(k / shoots);
      return [m('['), m('/', k * 137.5), m('&', lerp(6, o.spread, out) + lerp(-6, 6, rng())), m('S', Math.round(lerp(o.stemMin, o.stemMax, rng())), k), m(']')];
    }).flat(),
    // Decussate leaf pairs (/(90) between pairs) on very short internodes.
    S: ([t, id]) => t > 0
      ? [m('F', 0.007, 0.0022), m('['), m('&', 48), m('$'), m('~', 'leaf'), m(']'), m('['), m('/', 180), m('&', 48), m('$'), m('~', 'leaf'), m(']'), m('/', 90), m('S', t - 1, id)]
      : [m('C', id)],
    // Cyme: a terminal flower and sometimes one or two lateral ones.
    C: ([id]) => {
      const out = [m('F', 0.012, 0.0016), m('~', 'flower', rng())];
      const sides = rng() < o.sideFlowers ? (rng() < 0.4 ? 2 : 1) : 0;
      for (let k = 0; k < sides; k++) out.unshift(m('['), m('/', k * 180 + 30), m('&', 34), m('F', 0.01, 0.0014), m('~', 'flower', rng()), m(']'));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, _, rng) {
      const l = lerp(0.01, 0.015, rng());
      blade(mesh, frame, {length: l, width: v => 0.0022 * Math.sin(Math.PI * lerp(0.2, 1, v)) ** 0.5 + 0.0004, bend: 0.5, keel: 0.4, nu: 2, nv: 3, colour: () => c.leaf});
    },
    // Calyx of five lobes, then five contorted petals forming a closed globe;
    // the overlapping (exposed) edge of each petal is red, the tip orange.
    flower(mesh, frame, [state], rng) {
      for (let k = 0; k < 5; k++) blade(mesh, orient(frame, [['/', k * 72], ['&', 12]]), {length: 0.006, width: v => 0.0016 * (1 - v), nu: 1, nv: 2, colour: () => c.calyx});
      const open = false, len = lerp(0.016, 0.02, rng()), R = 0.0062, twist = 0.7;
      for (let k = 0; k < 5; k++) {
        patch(mesh, frame, 4, 5, (u, v) => {
          const profile = open ? Math.sin(Math.PI * lerp(0.1, 0.62, v)) ** 0.7 * (1 + 0.25 * smooth(Math.max(0, (v - 0.6) / 0.4)))
            : Math.sin(Math.PI * lerp(0.1, 0.93, v)) ** 0.75;
          const r = R * profile * (1 + 0.05 * u), phi = k * 2 * Math.PI / 5 + (u - 0.5) * 1.75 + twist * v;
                    return {p: [Math.cos(phi) * r, 0.002 + v * len, Math.sin(phi) * r], c: u > 0.8 && v > 0.2 ? c.red : v > 0.8 ? c.orange : c.yellow};
        });
      }
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.steps, rng);
  return interpret(word, {surfaces, rng, width: 0.0025, colour: mix(c.leaf, c.calyx, 0.4), e: 0.12, tropism: [0, 1, 0], sides: 5});
}

// Pinguicula calyptrata, butterwort. Carnivorous herbs to 10 cm. Basal rosettes of
// ovate-oblong leaves to 3.5 × 2 cm, margins rolled upward, pale green with
// reddish-brown edges and sticky glands; solitary flowers to 15 mm on an erect
// scape to 10 cm, the corolla two-lipped (upper lip 2-lobed, lower 3-lobed),
// blue-violet or violet and white (Minga et al. 2016). The plants photographed
// grow as small colonies of star-shaped, mauve rosettes on damp banks.
function pinguicula(options, detail) {
  const o = plantSettings('pinguicula', options);
  const c = {leaf: hex('#8e5a5f'), centre: hex('#808850'), flower: hex('#997cdb'), throat: hex('#d0cde4'), scape: hex('#755c4a')};
  const rng = random(o.seed);
  const productions = {
    // A colony: rosettes spread along the ground at the divergence angle.
    B: () => Array.from({length: o.rosettes}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-20, 20, rng())), m('&', 90),
      m('f', k ? 0.035 * Math.sqrt(k) * lerp(0.8, 1.2, rng()) : 0), m('^', 90), m('R', lerp(0.7, 1.1, rng())), m(']')]).flat(),
    // Rosette (planar phyllotaxis, §4.1): leaf i at i·137.5°, inner leaves smaller and more upright.
    R: ([size]) => {
      const out = [];
      for (let i = 0; i < o.leaves; i++) out.push(m('['), m('/', i * 137.5), m('&', lerp(88, 72, i / o.leaves)), m('$'), m('~', 'leaf', size * lerp(1, 0.55, i / o.leaves)), m(']'));
      if (rng() < o.flowering) {
        out.push(m('['), m('!', 0.0013), m('E', 0.08));
        for (let k = 0; k < 5; k++) out.push(m('/', lerp(-40, 40, rng())), m('&', lerp(-6, 6, rng())), m('F', o.scape * size / 5, 0.0011));
        out.push(m('~', rng() < 0.8 ? 'flower' : 'bud'), m(']'));
      }
      return out;
    }
  };
  const surfaces = {
    // Ovate, pointed, margins rolled up (a negative keel lifts the edges).
    leaf(mesh, frame, [size], rng) {
      const l = o.leafLength * size * lerp(0.9, 1.05, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.3 * Math.sin(Math.PI * Math.min(1, v * 1.08)) ** 0.75 + 0.0002, bend: 0.25, keel: -o.curl, nu: 4, nv: 4,
        colour: (s, v) => s > 0.25 && s < 1 && v <= 0.5 ? mix(c.centre, c.leaf, 0.35) : s === 1 ? mix(c.leaf, c.scape, 0.4) : c.leaf});
    },
    // A two-lipped flower facing out: two upper lobes, three larger lower lobes,
    // a pale throat and a short spur behind.
    flower(mesh, frame) {
      const face = orient(frame, [['&', 75], ['$']]);
      sliver(mesh, orient(face, [['|'], ['&', 20]]), 0.006, 0.0018, c.flower);
      const lobes = [[-30, 0.007], [30, 0.007], [-115, 0.0085], [180, 0.009], [115, 0.0085]];
      for (const [angle, length] of lobes) {
        blade(mesh, orient(face, [['f', 0.002], ['\\', angle], ['&', 80]]), {length, width: v => length * 0.5 * Math.sin(Math.PI * lerp(0.2, 1, v)) ** 0.6 + 0.0002, bend: -0.3, nu: 2, nv: 3,
          colour: (s, v) => v <= 0.34 ? c.throat : c.flower});
      }
    },
    bud(mesh, frame) { blade(mesh, frame, {length: 0.007, width: v => 0.0022 * Math.sin(Math.PI * v) + 0.0002, keel: 0.8, colour: () => mix(c.flower, c.scape, 0.4)}); }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, 2, rng);
  return interpret(word, {surfaces, rng, width: 0.0013, colour: c.scape, tropism: [0, 1, 0], sides: 4});
}

// Orthrosanthus chimboracensis (Iridaceae). A herb 20–60 cm tall with numerous
// narrow leaves 10–45 cm long and 0.5–1.2 cm wide; flowering stems taller than the
// leaves carry clusters of 2–3 blue flowers (Plantas nativas de los ecosistemas del
// Azuay, 2021). The photographs show six pale lavender tepals, yellow stamens,
// deep blue buds and green-brown sheathing bracts at each cluster.
function orthrosanthus(options, detail) {
  const o = plantSettings('orthrosanthus', options);
  const c = {flower: hex('#8b96de'), bud: hex('#3c4173'), leaf: hex('#4c5937'), spathe: hex('#615e3a'), stamen: hex('#b8a54c')};
  const rng = random(o.seed);
  const productions = {
    // A fan of leaves (alternating sides, as in irises) and the flowering stems.
    B: () => [
      ...Array.from({length: o.leaves}, (_, i) => [m('['), m('/', (i % 2) * 180 + lerp(-25, 25, rng())), m('&', lerp(4, 34, rng())), m('$'), m('~', 'leaf'), m(']')]).flat(),
      ...Array.from({length: o.stems}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-20, 20, rng())), m('&', lerp(2, 12, rng())), m('!', 0.0035), m('S', o.clusters, lerp(0.8, 1.05, rng())), m(']')]).flat(),
    ],
    // S(n, size): an internode, a sheathing bract, and a cluster of 2–3 flowers.
    S: ([n, size]) => {
      if (n <= 0) return [m('~', 'bud', 1)];
      const out = [m('F', o.height * size / o.clusters, 0.003), m('['), m('&', 12), m('$'), m('~', 'spathe'), m(']')];
      const flowers = rng() < 0.5 ? 2 : 3;
      for (let j = 0; j < flowers; j++) out.push(m('['), m('/', j * 120 + lerp(-20, 20, rng())), m('&', lerp(25, 45, rng())), m('F', 0.018, 0.0012),
        m('~', rng() < o.openChance * (n / o.clusters + 0.4) ? 'flower' : 'bud', j), m(']'));
      out.push(m('/', 90), m('S', n - 1, size));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, _, rng) {
      const l = o.leafLength * lerp(0.4, 1, rng());
      blade(mesh, frame, {length: l, width: v => 0.0045 * (1 - v ** 3) + 0.0003, bend: lerp(-0.2, -1.1, rng()), keel: 0.4, nu: 2, nv: 5,
        colour: (s, v) => v > 0.85 ? mix(c.leaf, c.spathe, 0.6) : c.leaf});
    },
    spathe(mesh, frame) { blade(mesh, frame, {length: 0.035, width: v => 0.004 * (1 - v) + 0.0004, bend: -0.15, keel: 0.7, nu: 2, nv: 2, colour: (s, v) => mix(c.leaf, c.spathe, v)}); },
    // Six spreading tepals with three yellow stamens at the centre.
    flower(mesh, frame) {
      for (let k = 0; k < 6; k++) blade(mesh, orient(frame, [['/', k * 60 + (k % 2) * 6], ['&', 72]]), {length: 0.016, width: v => 0.0058 * Math.sin(Math.PI * lerp(0.12, 1, v)) ** 0.6 + 0.0003, bend: 0.25, nu: 2, nv: 3,
        colour: (s, v) => v <= 0.34 ? mix(c.flower, c.bud, 0.3) : c.flower});
      for (let k = 0; k < 3; k++) sliver(mesh, orient(frame, [['/', k * 120 + 30], ['&', 18]]), 0.006, 0.0014, c.stamen);
    },
    bud(mesh, frame, [j]) { blade(mesh, orient(frame, [['&', 8]]), {length: 0.016, width: v => 0.0026 * Math.sin(Math.PI * v) ** 0.8 + 0.0002, keel: 0.9, colour: () => c.bud}); }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.clusters + 2, rng);
  return interpret(word, {surfaces, rng, width: 0.003, colour: mix(c.leaf, c.spathe, 0.5), e: 0.06, tropism: [0, 1, 0], sides: 4});
}

// Berberis rigida. A spiny shrub of the páramo and Polylepis woods (Minga et al.
// 2016, p. 145). Shaped from the photographs: arching woody stems; at each node a
// three-pronged spine and a fascicle of small, rigid, spine-toothed leaves; short
// pendant clusters of red buds opening to orange bells, and blue globose berries.
function berberis(options, detail) {
  const o = plantSettings('berberis', options);
  const c = {leaf: hex('#47623b'), berry: hex('#415877'), flower: hex('#d89322'), stem: hex('#664d35')};
  c.bud = mix(c.flower, hex('#b03a2e'), 0.6);
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.stems}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-20, 20, rng())), m('&', lerp(8, 35, rng())), m('!', 0.008), m('A', Math.round(o.nodes * lerp(0.7, 1, rng())), 0), m(']')]).flat(),
    // A(t, order): internode, spine, leaf fascicle, maybe a hanging cluster; some side shoots (§1.6).
    A: ([t, order]) => {
      if (t <= 0) return [m('~', 'fascicle', 0.7)];
      const out = [m('F', o.node, lerp(0.007, 0.003, 1 - t / o.nodes) * (order ? 0.7 : 1)), m('['), m('&', 90), m('$'), m('~', 'spine'), m(']'), m('~', 'fascicle', 1)];
      const r = rng();
      if (r < o.fruitChance) out.push(m('['), m('&', 110), m('~', 'cluster', 1), m(']'));
      else if (r < o.fruitChance + o.flowerChance) out.push(m('['), m('&', 110), m('~', 'cluster', 0), m(']'));
      if (order < 2 && t > 3 && rng() < o.branchChance) out.push(m('['), m('&', lerp(30, 50, rng())), m('A', Math.round(t * 0.6), order + 1), m(']'));
      out.push(m('/', 137.5), m('A', t - 1, order));
      return out;
    }
  };
  const surfaces = {
    spine(mesh, frame) { for (const a of [-35, 0, 35]) sliver(mesh, orient(frame, [['+', a]]), 0.009, 0.0012, mix(c.stem, c.flower, 0.35)); },
    // Five to seven small rigid leaves radiating from a short shoot.
    fascicle(mesh, frame, [size], rng) {
      const n = 5 + Math.floor(rng() * 3);
      for (let k = 0; k < n; k++) {
        const l = 0.014 * size * lerp(0.7, 1.1, rng());
        blade(mesh, orient(frame, [['/', k * 360 / n], ['&', lerp(40, 70, rng())], ['$']]), {length: l, width: v => l * 0.3 * Math.sin(Math.PI * Math.min(1, v * 1.1)) ** 0.7 + 0.0002, bend: -0.2, keel: 0.5, nu: 2, nv: 2,
          colour: (s, v) => s === 1 ? mix(c.leaf, c.flower, 0.15) : c.leaf});
      }
    },
    // Two to four hanging stalks with berries (stage 1) or buds and bells (stage 0).
    cluster(mesh, frame, [stage], rng) {
      const n = 2 + Math.floor(rng() * 3);
      for (let k = 0; k < n; k++) {
        const stalk = orient(frame, [['/', k * 360 / n], ['&', lerp(15, 35, rng())]]);
        blade(mesh, stalk, {length: 0.012, width: () => 0.0006, nu: 1, nv: 1, colour: () => c.stem});
        const tip = orient(stalk, [['f', 0.012]]);
        if (stage === 1) {
          // A berry: a small sphere of patches.
          patch(mesh, tip, 6, 4, (u, v) => {
            const a = u * 2 * Math.PI, b = v * Math.PI, r = 0.0038;
            return {p: [Math.cos(a) * Math.sin(b) * r, (1 - Math.cos(b)) * r, Math.sin(a) * Math.sin(b) * r], c: v > 0.85 ? mix(c.berry, c.stem, 0.4) : c.berry};
          });
        } else {
          const open = rng() < 0.5;
          for (let p = 0; p < 6; p++) blade(mesh, orient(tip, [['/', p * 60], ['&', open ? 30 : 12]]), {length: open ? 0.007 : 0.005, width: v => 0.0028 * Math.sin(Math.PI * lerp(0.2, 1, v)) + 0.0002, bend: open ? -0.6 : 0.3, nu: 1, nv: 2,
            colour: () => open ? c.flower : c.bud});
        }
      }
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.nodes + 2, rng);
  return interpret(word, {surfaces, rng, width: 0.008, colour: c.stem, e: 0.04, tropism: [0, 1, 0], sides: 4});
}

// Epidendrum (genus; the Cajas guide lists E. tenuicaule, p. 217). Shaped from the
// photographs: reed-like canes with two ranks of narrow leaves, each ending in a
// dense head of small pink flowers on long ovaries; three sepals and two petals
// spread like a star around a fringed, three-lobed lip.
function epidendrum(options, detail) {
  const o = plantSettings('epidendrum', options);
  const c = {flower: hex('#c66192'), leaf: hex('#435428'), lip: hex('#d2d4e0'), stem: hex('#776946')};
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.canes}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-25, 25, rng())), m('&', lerp(3, 20, rng())), m('C', o.leaves, lerp(0.75, 1.05, rng())), m(']')]).flat(),
    // C(n, size): distichous leaves (alternating 180°) up the cane, then the flower head.
    C: ([n, size]) => {
      const out = [];
      for (let i = 0; i < n; i++) out.push(m('F', o.height * size / (n + 2), 0.005), m('['), m('&', lerp(35, 55, rng())), m('$'), m('~', 'leaf', 1 - i / n * 0.4), m(']'), m('/', 180));
      out.push(m('F', o.height * size * 2 / (n + 2), 0.003));
      for (let j = 0; j < o.flowers; j++) out.push(m('['), m('/', j * 137.5), m('&', lerp(25, 70, j / o.flowers)), m('F', 0.02, 0.0012), m('~', rng() < o.openChance ? 'flower' : 'bud'), m(']'));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, [size], rng) {
      const l = 0.06 * size * lerp(0.8, 1.1, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.16 * Math.sin(Math.PI * Math.min(1, v * 1.05)) ** 0.6 + 0.0003, bend: -0.5, keel: 0.5, nu: 2, nv: 3, colour: () => c.leaf});
    },
    flower(mesh, frame) {
      const face = orient(frame, [['&', 60], ['$']]);
      for (let k = 0; k < 5; k++) blade(mesh, orient(face, [['\\', k * 72 + 36], ['&', 85]]), {length: 0.009, width: v => 0.002 * Math.sin(Math.PI * lerp(0.1, 1, v)) + 0.0002, bend: -0.2, nu: 1, nv: 2, colour: () => c.flower});
      // The fringed lip: three lobes hanging below the column, paler at the centre.
      for (const a of [-35, 0, 35]) blade(mesh, orient(face, [['\\', 180 + a], ['&', 70]]), {length: a ? 0.006 : 0.008, width: v => 0.0026 * Math.sin(Math.PI * lerp(0.2, 1, v)) + 0.0003, bend: -0.4, nu: 2, nv: 2,
        colour: (s, v) => v <= 0.5 && s === 0.5 ? mix(c.flower, c.lip, 0.6) : c.flower});
    },
    bud(mesh, frame) { blade(mesh, frame, {length: 0.007, width: v => 0.002 * Math.sin(Math.PI * v) + 0.0002, keel: 0.8, colour: () => mix(c.flower, c.stem, 0.3)}); }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, 2, rng);
  return interpret(word, {surfaces, rng, width: 0.005, colour: c.stem, e: 0.05, tropism: [0, 1, 0], sides: 4});
}

// Gaultheria (genus; the Cajas guide lists G. amoena, p. 182). Shaped from the
// photographs: low arching shoots on reddish stems with leathery elliptic leaves
// in a 2/5 spiral; nodding axillary racemes of urn-shaped pink or white flowers,
// which give way to pale pink fleshy fruits.
function gaultheria(options, detail) {
  const o = plantSettings('gaultheria', options);
  const c = {leaf: hex('#4e6331'), flower: hex('#e37e97'), fruit: hex('#db9fa9'), stem: hex('#7a4738')};
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.shoots}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-20, 20, rng())), m('&', lerp(25, 65, rng())), m('A', Math.round(o.nodes * lerp(0.7, 1, rng()))), m(']')]).flat(),
    // A(t): internode, a leaf at 144° (2/5 phyllotaxis), sometimes a nodding raceme in its axil.
    A: ([t]) => {
      if (t <= 0) return [m('~', 'leaf', 0.6)];
      const out = [m('F', o.node, 0.0025), m('['), m('&', 55), m('$'), m('~', 'leaf', 1), m(']')];
      if (t < o.nodes * 0.7 && rng() < o.racemes) out.push(m('['), m('&', 75), m('$'), m('R', 3 + Math.floor(rng() * 4), rng() < o.fruiting ? 1 : 0), m(']'));
      out.push(m('/', 144), m('A', t - 1));
      return out;
    },
    // R(n, fruit): a sagging raceme axis with one pendant flower or fruit per node (§3.3).
    R: ([n, fruit]) => n <= 0 ? null : [m('F', 0.006, 0.0008), m('&', 10), m('['), m('&', 70), m('~', fruit ? 'fruit' : 'urn'), m(']'), m('/', 137.5), m('R', n - 1, fruit)]
  };
  const surfaces = {
    leaf(mesh, frame, [size], rng) {
      const l = 0.022 * size * lerp(0.8, 1.1, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.3 * Math.sin(Math.PI * Math.min(1, v * 1.05)) ** 0.7 + 0.0002, bend: -0.3, keel: 0.35, nu: 2, nv: 3,
        colour: (s, v) => s === 1 ? mix(c.leaf, c.stem, 0.3) : c.leaf});
    },
    // Urn flower: a closed lantern of five patches, narrowing to a small mouth.
    urn(mesh, frame) {
      patch(mesh, frame, 5, 3, (u, v) => {
        const a = u * 2 * Math.PI, r = 0.0032 * Math.sin(Math.PI * lerp(0.15, 0.85, v)) ** 0.6;
        return {p: [Math.cos(a) * r, v * 0.007, Math.sin(a) * r], c: v > 0.8 ? mix(c.flower, c.fruit, 0.6) : c.flower};
      });
    },
    fruit(mesh, frame) {
      patch(mesh, frame, 5, 3, (u, v) => {
        const a = u * 2 * Math.PI, b = v * Math.PI, r = 0.004;
        return {p: [Math.cos(a) * Math.sin(b) * r, (1 - Math.cos(b)) * r, Math.sin(a) * Math.sin(b) * r], c: v > 0.8 ? mix(c.fruit, c.stem, 0.3) : c.fruit};
      });
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.nodes + 8, rng);
  return interpret(word, {surfaces, rng, width: 0.003, colour: c.stem, e: 0.03, tropism: [0, 1, 0], sides: 4});
}

// Brachyotum jamesonii (Melastomataceae). Shrubs to 1.5 m with thick white hairs
// over the whole plant (Minga et al. 2016, p. 80). Shaped from the photographs:
// opposite leaf pairs crossing at each node, and nodding bell flowers of crimson
// petals in dark purple sepals hanging from the upper nodes.
function brachyotum(options, detail) {
  const o = plantSettings('brachyotum', options);
  const c = {flower: hex('#883a3f'), sepal: hex('#402e44'), leaf: hex('#576335'), stem: hex('#694e38')};
  c.hair = mix(c.leaf, hex('#d8d6cc'), 0.35);
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.stems}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-20, 20, rng())), m('&', lerp(5, 30, rng())), m('A', Math.round(o.nodes * lerp(0.7, 1, rng())), 0), m(']')]).flat(),
    // Decussate: a leaf pair at each node, the next pair turned 90°.
    A: ([t, order]) => {
      if (t <= 0) return [m('~', 'bell')];
      const upper = t < o.nodes * 0.4;
      const out = [m('F', o.node, 0.004 * (order ? 0.7 : 1))];
      for (const side of [0, 180]) {
        out.push(m('['), m('/', side), m('&', 55), m('$'), m('~', 'leaf', upper ? 0.8 : 1), m(']'));
        if (upper && rng() < o.bells) out.push(m('['), m('/', side + 30), m('&', 100), m('F', 0.012, 0.0012), m('~', 'bell'), m(']'));
      }
      if (order < 1 && t > 3 && rng() < o.branchChance) out.push(m('['), m('&', 35), m('A', t - 2, order + 1), m(']'));
      out.push(m('/', 90), m('A', t - 1, order));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, [size], rng) {
      const l = 0.022 * size * lerp(0.85, 1.1, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.28 * Math.sin(Math.PI * Math.min(1, v * 1.05)) ** 0.7 + 0.0002, bend: -0.35, keel: 0.4, nu: 2, nv: 3,
        colour: (s, v) => s === 1 || s === 0 ? c.hair : c.leaf});
    },
    // A nodding bell: five crimson petals barely open, in a cup of dark sepals.
    bell(mesh, frame) {
      const hang = orient(frame, [['&', 30]]);
      for (let k = 0; k < 5; k++) {
        blade(mesh, orient(hang, [['/', k * 72], ['&', 14]]), {length: 0.006, width: v => 0.003 * (1 - v * 0.5), bend: 0.2, nu: 1, nv: 1, colour: () => c.sepal});
        blade(mesh, orient(hang, [['/', k * 72 + 36], ['&', 18], ['f', 0.002]]), {length: 0.016, width: v => 0.0045 * Math.sin(Math.PI * lerp(0.25, 1, v)) ** 0.5 + 0.0003, bend: 0.35, keel: -0.3, nu: 2, nv: 2, colour: () => c.flower});
      }
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.nodes + 3, rng);
  return interpret(word, {surfaces, rng, width: 0.004, colour: c.stem, e: 0.04, tropism: [0, 1, 0], sides: 4});
}

// Pedicularis incurva (Orobanchaceae). Herbs to 30 cm, the foliage often tinged
// purple; alternate leaves to 3 cm, linear, the basal ones entire and the upper
// ones divided into narrow lobes; racemes to 5 cm, each flower held by a bright red,
// petal-like bract; flowers irregular, more or less tubular and curved (Minga et
// al. 2016). The spike is a cylindrical-phyllotaxis raceme (§4.2, §3.3).
function pedicularis(options, detail) {
  const o = plantSettings('pedicularis', options);
  const c = {flower: hex('#7f3e51'), bract: hex('#b25884'), leaf: hex('#526034'), stem: hex('#5f344f')};
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.stems}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-20, 20, rng())), m('&', lerp(4, 22, rng())), m('S', lerp(0.75, 1.05, rng())), m(']')]).flat(),
    S: ([size]) => {
      const out = [];
      const stemPart = o.height * size * 0.65, spikePart = o.height * size * 0.35;
      for (let i = 0; i < o.leaves; i++) out.push(m('F', stemPart / o.leaves, 0.0025), m('['), m('&', lerp(60, 35, i / o.leaves)), m('$'), m('~', 'leaf', i / o.leaves), m(']'), m('/', 137.5));
      for (let j = 0; j < o.flowers; j++) out.push(m('F', spikePart / o.flowers, 0.0022), m('['), m('&', 55), m('$'), m('~', 'flower', j / o.flowers), m(']'), m('/', 137.5));
      return out;
    }
  };
  const surfaces = {
    // Lower leaves entire; upper leaves a midrib with narrow lobes on each side.
    leaf(mesh, frame, [height], rng) {
      const l = 0.03 * lerp(1, 0.6, height) * lerp(0.85, 1.1, rng()), colour = height > 0.5 ? mix(c.leaf, c.stem, 0.45) : c.leaf;
      blade(mesh, frame, {length: l, width: v => 0.0015 * (1 - v) + 0.0003, bend: -0.4, nu: 1, nv: 3, colour: () => colour});
      if (height < 0.3) return;
      for (let k = 1; k < 5; k++) for (const side of [-1, 1]) sliver(mesh, orient(frame, [['f', l * k / 5], ['+', side * 55]]), l * 0.3 * (1 - k / 6), 0.0012, colour);
    },
    // A red petal-like bract and a curved tubular flower; buds near the top.
    flower(mesh, frame, [t], rng) {
      blade(mesh, frame, {length: 0.009, width: v => 0.0035 * Math.sin(Math.PI * lerp(0.15, 1, v)) + 0.0003, bend: 0.4, keel: -0.3, nu: 2, nv: 2, colour: () => c.bract});
      const size = t > 0.8 ? 0.5 : 1;
      blade(mesh, orient(frame, [['^', 25]]), {length: 0.014 * size, width: v => 0.0022 * (1 - v * 0.4), bend: o.curve, keel: 0.9, nu: 2, nv: 3, colour: (s, v) => v > 0.6 ? c.bract : c.flower});
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, 2, rng);
  return interpret(word, {surfaces, rng, width: 0.0025, colour: c.stem, e: 0.06, tropism: [0, 1, 0], sides: 4});
}

// Eryngium humile (Apiaceae), cardón santo. Herbs to 20 cm with a basal rosette of
// ovate-oblong, bright green leaves (Minga et al. 2016, p. 28). From the photographs:
// spiny-toothed leaves, and short stalks with domed blue-grey flower heads ringed
// by a star of stiff silvery bracts. Rosette by planar phyllotaxis (§4.1).
function eryngium(options, detail) {
  const o = plantSettings('eryngium', options);
  const c = {bract: hex('#c7ccc4'), head: hex('#444359'), leaf: hex('#626b34')};
  const rng = random(o.seed);
  const productions = {
    B: () => {
      const out = [];
      for (let i = 0; i < o.leaves; i++) out.push(m('['), m('/', i * 137.5), m('&', lerp(85, 55, i / o.leaves)), m('$'), m('~', 'leaf', lerp(1, 0.6, i / o.leaves)), m(']'));
      for (let k = 0; k < o.heads; k++) out.push(m('['), m('/', k * 137.5 + 40), m('&', lerp(8, 30, rng())), m('F', o.height * lerp(0.6, 1, rng()), 0.002), m('~', 'head'), m(']'));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, [size], rng) {
      const l = o.leafLength * size * lerp(0.85, 1.1, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.22 * Math.sin(Math.PI * Math.min(1, v * 1.08)) ** 0.6 + 0.0003, bend: -0.25, keel: 0.3, nu: 2, nv: 4, colour: () => c.leaf});
      for (let k = 1; k < 5; k++) for (const side of [-1, 1]) sliver(mesh, orient(frame, [['f', l * k / 5], ['+', side * 70], ['f', l * 0.18 * Math.sin(Math.PI * k / 5)]]), 0.003, 0.0008, mix(c.leaf, c.bract, 0.5));
    },
    // The star of bracts below a domed head of tiny flowers (a hemisphere of patches).
    head(mesh, frame, _, rng) {
      for (let k = 0; k < o.bracts; k++) blade(mesh, orient(frame, [['/', k * 360 / o.bracts], ['&', 80]]), {length: 0.012 * lerp(0.85, 1.1, rng()), width: v => 0.0022 * (1 - v) + 0.0002, bend: 0.15, keel: 0.4, nu: 2, nv: 2, colour: () => c.bract});
      patch(mesh, orient(frame, [['f', -0.001]]), 6, 3, (u, v) => {
        const a = u * 2 * Math.PI, b = v * Math.PI / 2, r = 0.0055;
        return {p: [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r * 1.1, Math.sin(a) * Math.cos(b) * r], c: v > 0.6 ? mix(c.head, c.bract, 0.25) : c.head};
      });
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, 1, rng);
  return interpret(word, {surfaces, rng, width: 0.002, colour: mix(c.leaf, c.bract, 0.3), e: 0.05, tropism: [0, 1, 0], sides: 4});
}

// Gynoxys (genus; the Cajas guide describes G. buxifolia, p. 142). Shrubs to 5 m with
// opposite branching and whitish foliage; opposite leaves, glossy dark green above
// and whitish beneath; paniculate corymbs 5–7.5 cm across of intense yellow heads,
// each of about 18 florets, 8 of them rays (Minga et al. 2016). Modelled as a young
// 1.2 m shrub: opposite (decussate) branching that ends in flat corymbs (§1.6).
function gynoxys(options, detail) {
  const o = plantSettings('gynoxys', options);
  const c = {flower: hex('#c8a31c'), leaf: hex('#4b5729'), under: hex('#929182'), stem: hex('#645640')};
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.trunks}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-25, 25, rng())), m('&', lerp(5, 25, rng())), m('!', 0.02), m('X', o.order), m(']')]).flat(),
    // X(n): a segment with decussate leaf pairs, then two opposite branches, or a corymb.
    X: ([n]) => {
      const out = [];
      for (let i = 0; i < o.leafPairs; i++) {
        out.push(m('F', o.segment * lerp(0.8, 1.1, rng()) / o.leafPairs, 0.004 + 0.004 * n));
        for (const side of [0, 180]) out.push(m('['), m('/', side), m('&', 50), m('$'), m('~', 'leaf'), m(']'));
        out.push(m('/', 90));
      }
      if (n <= 0) return [...out, m('~', 'corymb')];
      out.push(m('['), m('&', lerp(22, 40, rng())), m('X', n - 1), m(']'), m('['), m('/', 180), m('&', lerp(22, 40, rng())), m('X', n - 1), m(']'));
      if (rng() < 0.5) out.push(m('X', n - 1));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, _, rng) {
      const l = 0.04 * lerp(0.8, 1.1, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.28 * Math.sin(Math.PI * Math.min(1, v * 1.05)) ** 0.7 + 0.0003, bend: -0.4, keel: 0.4, nu: 2, nv: 2,
        colour: (s, v) => s === 1 ? c.under : c.leaf});
    },
    // A flat-topped corymb: pedicels lengthen outward so the heads meet in one plane.
    corymb(mesh, frame, _, rng) {
      for (let k = 0; k < o.heads; k++) {
        const out = Math.sqrt(k / o.heads), stalk = orient(frame, [['/', k * 137.5], ['&', 55 * out]]);
        const length = 0.012 + 0.025 * out;
        blade(mesh, stalk, {length, width: () => 0.0006, nu: 1, nv: 1, colour: () => c.stem});
        const head = orient(stalk, [['f', length], ['^', 55 * out]]);
        for (let p = 0; p < 8; p++) blade(mesh, orient(head, [['/', p * 45], ['&', 80]]), {length: 0.006, width: v => 0.0016 * Math.sin(Math.PI * lerp(0.2, 1, v)) + 0.0002, nu: 1, nv: 1, colour: () => c.flower});
        patch(mesh, head, 4, 1, (u, v) => ({p: [Math.cos(u * 2 * Math.PI) * 0.003 * (1 - v), 0.001 + v * 0.0015, Math.sin(u * 2 * Math.PI) * 0.003 * (1 - v)], c: mix(c.flower, c.stem, 0.25)}));
      }
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.order + 2, rng);
  return interpret(word, {surfaces, rng, width: 0.02, colour: c.stem, e: 0.05, tropism: [0, 1, 0], sides: 5});
}


// Field-inspired Gynoxys shrubs: Flora del páramo del Cajas (2016), pp. 35, 142.
// G. miniphylla: opposite ovate leaves <=15 mm, woolly pale foliage, small
// yellow heads with about five rays when present. G. buxifolia: larger elliptic
// leaves, dark above and white below, about eight yellow rays. Photos are not
// identified with certainty. Crown forms are illustrative, not diagnostic.
function gynoxysField(model, options) {
  const o = plantSettings(model, options), small = model === 'gynoxysMiniphylla';
  const compact = o.form === 0, sparse = o.form === 2;
  const rng = random(o.seed), foliage = random(o.seed ^ 0x9123), bloom = random(o.seed ^ 0x711b), detail = random(o.seed ^ 0x5bd1);
  const c = {bark: hex('#403930'), young: hex(small ? '#85877c' : '#696951'),
    leaf: hex(small ? '#626d51' : '#45522e'), under: hex(small ? '#bfc2b5' : '#b3b6a1'),
    ray: hex('#e8bb22'), disk: hex('#bd8618'), bud: hex('#a49b60')};
  const depth = Math.max(1, Math.round(lerp(1, o.order, o.maturity)));
  const height = o.height * lerp(0.18, 1, o.maturity);
  const count = Math.max(2, Math.round(o.stems * lerp(0.45, 1, o.maturity)));
  const segment = height / (depth + 1), width = height * (compact ? 0.018 : 0.024);
  const wind = Math.min(1, o.wind + (sparse ? 0.25 : 0));
  const twigLength = o.leafLength * (small ? 1.1 : 0.8);
  const leafPair = (out, chance) => {
    for (const side of [0, 180]) if (foliage() < chance * o.foliage && o.maturity > 0.05)
      out.push(m('['), m('/', side), m('&', 42 + foliage() * 23), m('~', 'leaf', foliage()), m(']'));
    out.push(m('/', 90));
  };
  const productions = {
    B: () => Array.from({length: count}, (_, k) => [
      m('['), m('/', k * 137.508 + lerp(-18, 18, rng())),
      m('&', lerp(compact ? 16 : 5, compact ? 45 : 23, rng())),
      m('!', width * lerp(0.75, 1.3, rng())), m('X', depth), m(']')
    ]).flat(),
    X: ([n]) => {
      const out = [], len = segment * lerp(0.72, 1.25, rng()) * (n === depth ? (compact ? 0.8 : 1.35) : 0.9);
      const nodes = n === depth ? 4 : 3;
      for (let i = 0; i < nodes; i++) {
        out.push(m('+', lerp(-10, 10, rng())), m('&', lerp(-7, 7, rng())),
          m('F', len / nodes, Math.max(0.001, width * (n + 0.35) / (depth + 1) * (1 - 0.12 * i))));
        if (n < depth) leafPair(out, compact ? 0.55 : sparse ? 0.04 : 0.16);
        else out.push(m('/', 90));
      }
      if (n === 0) {
        const tips = compact ? 4 : sparse ? 2 : 3;
        for (let k = 0; k < tips; k++)
          out.push(m('['), m('/', k * 137.5 + lerp(-20, 20, rng())), m('&', k === 0 ? 8 : lerp(24, 52, rng())), m('!', o.leafLength * 0.22), m('T'), m(']'));
      } else {
        const angle = compact ? 43 : sparse ? 24 : 32;
        for (const side of [0, 180])
          out.push(m('['), m('/', side), m('&', angle + lerp(-14, 14, rng())), m('!', width * n / (depth + 1) * 0.65), m('X', n - 1), m(']'));
        if (rng() < (compact ? 0.6 : sparse ? 0.2 : 0.4)) out.push(m('X', n - 1));
      }
      return out;
    },
    T: () => {
      const out = [m("'", c.young)];
      const nodes = Math.max(2, Math.round(o.twigPairs * lerp(0.5, 1, o.maturity)));
      for (let i = 0; i < nodes; i++) {
        out.push(m('F', twigLength * lerp(0.7, 1.2, rng()), o.leafLength * (0.22 - 0.13 * i / nodes)));
        leafPair(out, sparse ? 0.6 : 1);
      }
      const chance = bloom(), variation = bloom();
      if (chance < o.flowering * Math.max(0, (o.maturity - 0.3) / 0.7))
        out.push(m('~', 'cluster', Math.min(1, Math.max(0, (o.maturity - 0.45) / 0.4)), variation));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, [variation]) {
      const l = o.leafLength * lerp(0.72, 1.05, variation);
      const colour = mix(c.leaf, c.under, small ? 0.15 + variation * 0.28 : 0.05 + variation * 0.1);
      // Two low-poly faces separated by physical thickness, for pale undersides.
      for (const underside of [false, true]) patch(mesh, frame, 2, 2, (u, v) => {
        const profile = Math.sin(Math.PI * v) ** (small ? 0.8 : 0.48) * (small ? 1.15 - 0.3 * v : 1);
        return {p: [(u * 2 - 1) * l * (small ? 0.42 : 0.24) * profile, l * v,
          l * (0.10 * (1 - Math.abs(u * 2 - 1)) * profile - 0.16 * v * v) + (underside ? -0.00012 : 0.00012)], c: underside ? c.under : colour};
      });
    },
    cluster(mesh, frame, [opening, variation]) {
      const n = Math.max(3, Math.round(o.heads * lerp(0.7, 1, variation)));
      const radius = small ? 0.0022 : 0.0032, rayLength = small ? 0.004 : 0.006, span = small ? 0.015 : 0.035;
      for (let k = 0; k < n; k++) {
        const r = Math.sqrt(k / n), angle = 54 * r;
        const stalk = orient(frame, [['/', k * 137.5 + variation * 30], ['&', angle]]);
        const len = (0.005 + span * r) * lerp(0.85, 1.15, detail());
        blade(mesh, stalk, {length: len, width: () => radius * 0.15, nu: 1, nv: 1, colour: () => c.young});
        const head = orient(stalk, [['f', len], ['^', angle * 0.8]]);
        const open = opening * lerp(0.65, 1.18, detail());
        patch(mesh, head, 6, 1, (u, v) => {
          const a = u * Math.PI * 2, rr = radius * (1 - v);
          return {p: [rr * Math.cos(a), radius * v, rr * Math.sin(a)], c: open > 0.3 ? c.disk : c.bud};
        });
        if (open > 0.25) {
          const rays = small ? 5 : 8, colour = mix(c.ray, hex('#ffd54b'), detail() * 0.5);
          for (let j = 0; j < rays; j++) {
            const ray = orient(head, [['/', j * 360 / rays + variation * 40], ['&', lerp(30, 83, Math.min(1, open))], ['f', radius * 0.5]]);
            blade(mesh, ray, {length: rayLength * lerp(0.8, 1.05, detail()), width: v => rayLength * 0.18 * (1 - 0.6 * v), nu: 1, nv: 1, colour: () => colour});
          }
        }
      }
    }
  };
  const mesh = interpret(derive([m('B')], productions, depth + 3, rng), {surfaces, rng, width, colour: c.bark, e: 0.045, tropism: [wind * 0.85, 1, 0], sides: 4});
  let top = 0;
  for (let i = 1; i < mesh.pos.length; i += 3) top = Math.max(top, mesh.pos[i]);
  const ratio = Math.min(1, height / Math.max(top, 0.001));
  for (let i = 0; i < mesh.pos.length; i += 3) {
    const t = Math.max(0, mesh.pos[i + 1] / Math.max(top, 0.001));
    mesh.pos[i] += wind * height * 0.18 * t * t;
    mesh.pos[i + 1] *= ratio;
  }
  return mesh;
}
const gynoxysMiniphylla = options => gynoxysField('gynoxysMiniphylla', options);
const gynoxysBuxifolia = options => gynoxysField('gynoxysBuxifolia', options);

// Gynoxys cf. miniphylla (tucshi hembra): provisional photo-based ID.
// Long exposed woody axes with short, tightly leafy terminal shoots.
function gynoxysTucshiStudy(options, compactTerminals = false) {
  const o = plantSettings('gynoxysTucshiStudy', options);
  const c = {leaf: hex('#414d3c'), pale: hex('#a3aaa0'), stem: hex('#493f36'),
    ray: hex('#e9b918'), disc: hex('#d18e0b'), bud: hex('#bdb16a')};
  const rng = random(o.seed);
  const renewal = random(o.seed ^ 0x38ba5d6b);
  const terminalScale = compactTerminals ? .22 : .35;
  const renewalPair = out => {
    for (const side of [0,180]) {
      const length = lerp(.018,.033,renewal());
      out.push(m('['),m('/',side + lerp(-16,16,renewal())),m('&',lerp(39,65,renewal())),m('!',.0012));
      for (let node=0; node<3; node++) {
        out.push(m('F',length/3,.0010-node*.00018));
        for (const leafSide of [0,180]) out.push(m('['),m('/',leafSide),m('&',lerp(42,69,renewal())),
          m('$'),m('~','woollyLeaf',.79),m(']'));
        out.push(m('/',90));
      }
      if (renewal() < o.flowering*.29) out.push(m('~','corymb',3));
      out.push(m(']'));
    }
  };
  const productions = {
    B: () => Array.from({length: o.trunks}, (_, k) => [
      m('['), m('/', k * 137.5 + lerp(-25, 25, rng())),
      m('&', lerp(4, o.spread, rng())), m('!', 0.013),
      m('X', o.order), m(']')]).flat(),
    X: ([n]) => {
      const terminal = n === 0;
      const count = terminal ? o.leafPairs : 3;
      const length = o.segment * (terminal ? terminalScale : n === o.order ? 1.65 : 0.85) * lerp(0.72, 1.28, rng());
      const out = [];
      const renewalNode = compactTerminals && terminal && renewal() < .62 ?
        Math.floor(count*lerp(.22,.48,renewal())) : -1;
      for (let i = 0; i < count; i++) {
        out.push(m('F', length / count, terminal ? 0.0015 : 0.0025 + n * 0.002));
        if (terminal || (n < o.order && rng() < 0.35)) {
          const compact = compactTerminals && terminal;
          for (const side of [0, 180]) out.push(m('['), m('/', side), m('&', lerp(compact ? 33 : 28, compact ? 66 : 62, rng())),
            m('$'), m('~', compact ? 'woollyLeaf' : 'leaf'), m(']'));
        }
        if (i === renewalNode) renewalPair(out);
        out.push(m('/', 90 + lerp(-12, 12, rng())));
      }
      if (terminal) {
        if (rng() < o.flowering) out.push(m('~', 'corymb'));
        return out;
      }
      for (const side of [0, 180]) out.push(m('['), m('/', side + lerp(-24, 24, rng())),
        m('&', o.spread * lerp(0.65, 1.35, rng())), m('X', n - 1), m(']'));
      if (rng() < 0.68) out.push(m('X', n - 1));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, _, rng) {
      const l = o.leafLength * lerp(0.72, 1, rng());
      const green = mix(c.leaf, c.pale, lerp(0.02, 0.45, rng()));
      blade(mesh, frame, {length: l, width: v => l * 0.32 * Math.sin(Math.PI * v) ** 0.8 + 0.0002,
        bend: -0.25, keel: 0.6, nu: 2, nv: 2,
        colour: s => s === 1 ? mix(green, c.pale, 0.65) : green});
    },
    woollyLeaf(mesh, frame, [size=1], rng) {
      const length = o.leafLength * size * lerp(.72, 1, rng());
      const silver = hex('#c1c7bc');
      const top = mix(hex('#566450'),silver,lerp(.12,.37,rng()));
      // The two faces meet near a rolled margin. Pale backs show on turned
      // leaves, with a gray fringe around the darker upper surface.
      for (const back of [false,true]) patch(mesh,frame,2,size < 1 ? 2 : 3,(u,v) => {
        const across = (back ? 1-u : u)*2-1;
        const profile = Math.sin(Math.PI*v)**.78 * lerp(1.17,.74,v);
        const width = length*.355*profile;
        const roll = length * (.105*across*across*profile + .17*v*v);
        const thickness = .00011*profile + .00004;
        return {p:[width*across,length*v,-roll + (back ? -thickness : thickness)],
          c:back ? silver : mix(top,silver,Math.abs(across)*.33)};
      });
    },
    corymb(mesh, frame, [heads=o.heads], rng) {
      for (let k = 0; k < heads; k++) {
        const out = Math.sqrt(k / heads), angle = (compactTerminals ? 48 : 58) * out;
        const stalk = orient(frame, [['/', k * 137.5 + lerp(-12, 12, rng())], ['&', angle]]);
        const length = (0.006 + (compactTerminals ? 0.010 : 0.016) * out) * lerp(0.8, 1.2, rng());
        blade(mesh, stalk, {length, width: () => 0.00045, nu: 1, nv: 1, colour: () => c.stem});
        const head = orient(stalk, [['f', length], ['^', angle * 0.72]]);
        const bud = rng() < (compactTerminals ? 0.18 : 0.13);
        const radiate = !bud && rng() < (compactTerminals ? 0.74 : 0.86);
        const ray = mix(c.ray, c.disc, rng() * 0.25);
        if (radiate) for (let j = 0; j < 5; j++) {
          blade(mesh, orient(head, [['/', j * 72], ['&', lerp(70, 88, rng())]]),
            {length: lerp(0.003, 0.0045, rng()), width: v => 0.0009 * Math.sin(Math.PI * v) + 0.00015,
              bend: 0.12, nu: 1, nv: 2, colour: () => ray});
        }
        patch(mesh, head, 5, 2, (u, v) => ({
          p: [Math.cos(u * 2 * Math.PI) * 0.0025 * Math.sin(Math.PI * v), v * 0.0035,
            Math.sin(u * 2 * Math.PI) * 0.0025 * Math.sin(Math.PI * v)],
          c: bud ? c.bud : mix(c.disc, c.ray, v * 0.5)
        }));
      }
    }
  };
  return interpret(derive([m('B')], productions, o.order + 2, rng),
    {surfaces, rng, width: 0.013, colour: c.stem, e: 0.035, tropism: [0, 1, 0], sides: 5});
}

export const growTucshiCompactTerminalV1 = (options = {}) => gynoxysTucshiStudy(options,true);

// Gentianella cerastioides. Small herbs to 5 cm, alone or in small cushions;
// opposite lanceolate leaves to 15 mm crowded at the base; calyx a short tube with
// five long triangular lobes; corolla to 20 mm with five lobes (Minga et al. 2016,
// p. 115). The photographs show open lavender flowers with pale throats. Each plant
// is a decussate rosette under one flower; the cushion spreads them at 137.5°.
function cerastioides(options, detail) {
  const o = plantSettings('cerastioides', options);
  const c = {flower: hex('#ac8ad3'), throat: hex('#d3cdcf'), leaf: hex('#4d5c28')};
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.plants}, (_, k) => [m('['), m('/', k * 137.5), m('&', 90), m('f', k ? 0.014 * Math.sqrt(k) : 0), m('^', 90), m('/', rng() * 90), m('P'), m(']')]).flat(),
    P: () => {
      const out = [];
      for (let i = 0; i < o.leafPairs; i++) {
        for (const side of [0, 180]) out.push(m('['), m('/', side), m('&', lerp(80, 50, i / o.leafPairs)), m('$'), m('~', 'leaf', lerp(1, 0.6, i / o.leafPairs)), m(']'));
        out.push(m('f', 0.0015), m('/', 90));
      }
      if (rng() < o.flowering) out.push(m('F', o.stalk * lerp(0.7, 1.2, rng()), 0.0012), m('~', 'flower'));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, [size], rng) {
      const l = 0.014 * size * lerp(0.85, 1.1, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.2 * Math.sin(Math.PI * Math.min(1, v * 1.05)) ** 0.7 + 0.0002, bend: 0.2, keel: 0.4, nu: 2, nv: 2, colour: () => c.leaf});
    },
    // Calyx lobes, then five spreading corolla lobes from a short pale tube.
    flower(mesh, frame) {
      for (let k = 0; k < 5; k++) sliver(mesh, orient(frame, [['/', k * 72], ['&', 25]]), 0.007, 0.0016, mix(c.leaf, c.flower, 0.3));
      patch(mesh, frame, 5, 1, (u, v) => ({p: [Math.cos(u * 2 * Math.PI) * 0.0022, v * 0.006, Math.sin(u * 2 * Math.PI) * 0.0022], c: c.throat}));
      const mouth = orient(frame, [['f', 0.006]]);
      for (let k = 0; k < 5; k++) blade(mesh, orient(mouth, [['/', k * 72 + 36], ['&', o.open]]), {length: 0.011, width: v => 0.0042 * Math.sin(Math.PI * lerp(0.15, 1, v)) ** 0.7 + 0.0003, bend: 0.2, nu: 2, nv: 3,
        colour: (s, v) => v <= 0.34 ? mix(c.flower, c.throat, 0.6) : c.flower});
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, 2, rng);
  return interpret(word, {surfaces, rng, width: 0.0015, colour: c.leaf, tropism: [0, 1, 0], sides: 4});
}

// Polylepis (genus). Shaped from Travis Pence's woodland photographs: low, twisted,
// leaning trunks with peeling red bark, branching sympodially, and small compound
// leaves of three leaflets (dull green above, silvery beneath) crowded at the
// branch tips. A young 3 m tree; segments kink and twist at each step (§1.6–1.7),
// and a sideways tropism gives the lean.
export function polylepisWord(o, rng) {
  const productions = {
    B: () => Array.from({length: o.trunks}, (_, k) => [m('['), m('/', k * 160 + lerp(-30, 30, rng())), m('&', lerp(10, 30, rng())), m('!', 0.12), m('T', o.depth), m(']')]).flat(),
    // T(n): a kinked, twisting segment, then two or three branches; tips carry leaf clusters.
    T: ([n]) => {
      const width = 0.025 + 0.022 * n, out = [];
      for (let i = 0; i < 3; i++) out.push(m('/', lerp(-o.twist, o.twist, rng())), m('&', lerp(-12, 12, rng())), m('F', o.segment * lerp(0.6, 0.85, n / o.depth + 0.2) / 3, width));
      if (n <= 0) return [...out, m('~', 'tuft')];
      const forks = rng() < 0.4 ? 3 : 2;
      for (let k = 0; k < forks; k++) out.push(m('['), m('/', k * 360 / forks + lerp(-30, 30, rng())), m('&', lerp(25, 45, rng())), m('T', n - 1), m(']'));
      return out;
    }
  };
  return derive([m('B')], productions, o.depth + 2, rng);
}

function polylepis(options, detail) {
  const o = plantSettings('polylepis', options);
  const c = {bark: hex('#755044'), leaf: hex('#5e6345'), under: hex('#95988a')};
  const rng = random(o.seed);
  const surfaces = {
    // A tuft of compound leaves, each three leaflets on a short rachis.
    tuft(mesh, frame, _, rng) {
      for (let k = 0; k < o.leaves; k++) {
        const leaf = orient(frame, [['/', k * 137.5], ['&', lerp(40, 75, rng())], ['$']]);
        for (const a of [-35, 0, 35]) blade(mesh, orient(leaf, [['f', a ? 0.012 : 0.016], ['+', a]]), {length: 0.022, width: v => 0.006 * Math.sin(Math.PI * Math.min(1, v * 1.1)) + 0.0003, bend: -0.3, nu: 1, nv: 2,
          colour: (s, v) => s === 1 ? c.under : c.leaf});
      }
    }
  };
  detail?.(surfaces, o, c);
  const word = polylepisWord(o, rng);
  return interpret(word, {surfaces, rng, width: 0.12, colour: c.bark, e: o.lean * 0.15, tropism: [0.8, 0.6, 0], sides: 6});
}

// Oreocallis grandiflora (Proteaceae). Shrub or tree to 10 m, alternate branching
// and an irregular crown; simple, alternate, oblong, rigid, hairless leaves; erect
// terminal racemes 4–12 cm long with pink to cream petals (Plantas nativas de los
// ecosistemas del Azuay, 2021, p. 100). Modelled as a 1.8 m shrub; each flower is a
// curled pink tube with a long pale style, open below and in bud above (§3.3).
function oreocallis(options, detail) {
  const o = plantSettings('oreocallis', options);
  const c = {flower: hex('#ca8a95'), cream: hex('#e5dab4'), leaf: hex('#4f5c36'), stem: hex('#6e583e')};
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.trunks}, (_, k) => [m('['), m('/', k * 150 + lerp(-30, 30, rng())), m('&', lerp(5, 20, rng())), m('!', 0.04), m('T', o.depth), m(']')]).flat(),
    T: ([n]) => {
      const out = [];
      for (let i = 0; i < o.leaves; i++) out.push(m('F', o.segment / o.leaves, 0.008 + 0.01 * n), m('['), m('&', 50), m('$'), m('~', 'leaf'), m(']'), m('/', 137.5));
      if (n <= 0) return [...out, ...(rng() < o.racemeChance ? [m('R', o.flowers)] : [])];
      for (let k = 0; k < 2; k++) out.push(m('['), m('/', k * 180 + lerp(-30, 30, rng())), m('&', lerp(25, 40, rng())), m('T', n - 1), m(']'));
      return out;
    },
    // An erect raceme: one flower per node at 137.5°, open below and buds above.
    R: ([n]) => {
      const out = [];
      for (let j = 0; j < n; j++) out.push(m('F', 0.07 / n, 0.003), m('['), m('&', 60), m('$'), m('~', 'flower', j / n), m(']'), m('/', 137.5));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, _, rng) {
      const l = 0.08 * lerp(0.8, 1.1, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.17 * Math.sin(Math.PI * Math.min(1, v * 1.05)) ** 0.6 + 0.0004, bend: -0.25, keel: 0.3, nu: 2, nv: 3, colour: () => c.leaf});
    },
    flower(mesh, frame, [t]) {
      if (t > 0.7) { blade(mesh, frame, {length: 0.012, width: v => 0.0018 * Math.sin(Math.PI * v) + 0.0002, keel: 0.8, colour: () => mix(c.flower, c.cream, 0.3)}); return; }
      blade(mesh, frame, {length: 0.022, width: v => 0.0022, bend: 1.4, keel: 0.9, nu: 2, nv: 3, colour: (s, v) => v > 0.7 ? c.cream : c.flower});
      sliver(mesh, orient(frame, [['^', 10]]), 0.03, 0.0008, c.cream);
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.depth + 3, rng);
  return interpret(word, {surfaces, rng, width: 0.04, colour: c.stem, e: 0.05, tropism: [0, 1, 0], sides: 5});
}

// Valeriana microphylla. Shaped from the photographs (the Cajas guide entry, p. 56,
// was not read): a compact, rounded shrub of dense branches clothed in tiny opposite
// leaves, each shoot ending in a rounded cluster of small pale pink flowers.
function valeriana(options, detail) {
  const o = plantSettings('valeriana', options);
  const c = {flower: hex('#b1909d'), leaf: hex('#474e2a'), stem: hex('#66523b')};
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.stems}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-15, 15, rng())), m('&', lerp(10, 55, Math.sqrt(k / o.stems))), m('S', o.depth), m(']')]).flat(),
    // S(n): a shoot of tiny decussate leaves; it forks into two, or ends in a cluster.
    S: ([n]) => {
      const out = [];
      for (let i = 0; i < o.nodes; i++) {
        out.push(m('F', o.node * lerp(0.8, 1.2, rng()), 0.002 + 0.0015 * n));
        for (const side of [0, 180]) out.push(m('['), m('/', side), m('&', 40), m('~', 'leaf'), m(']'));
        out.push(m('/', 90));
      }
      if (n <= 0) return [...out, m('~', 'cluster')];
      out.push(m('['), m('&', lerp(18, 32, rng())), m('S', n - 1), m(']'), m('['), m('/', 180), m('&', lerp(18, 32, rng())), m('S', n - 1), m(']'));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame) { sliver(mesh, frame, 0.006, 0.0025, c.leaf); },
    // A rounded cluster: flowers on a small dome, each a tiny five-lobed star.
    cluster(mesh, frame, _, rng) {
      for (let k = 0; k < o.flowers; k++) {
        const out = Math.sqrt((k + 0.5) / o.flowers), f = orient(frame, [['/', k * 137.5], ['&', 70 * out], ['f', 0.007]]);
        for (let p = 0; p < 5; p++) sliver(mesh, orient(f, [['/', p * 72], ['&', 70]]), 0.0026, 0.0018, p % 2 ? c.flower : mix(c.flower, hex('#ffffff'), 0.15));
      }
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, o.depth + 2, rng);
  return interpret(word, {surfaces, rng, width: 0.004, colour: c.stem, e: 0.08, tropism: [0, 1, 0], sides: 4});
}

// Gentianella hyssopifolia. Taller than G. hirculus, with more numerous, smaller
// flowers (Minga et al. 2016, p. 70). From the photographs: upright stems with
// opposite leaf pairs, and slim closed corollas, orange-yellow tipped with red,
// in the upper leaf axils and at the top. Decussate nodes; axillary cymes.
function hyssopifolia(options, detail) {
  const o = plantSettings('hyssopifolia', options);
  const c = {red: hex('#c95046'), yellow: hex('#d9a824'), orange: hex('#d17836'), leaf: hex('#525a3b')};
  const rng = random(o.seed);
  const productions = {
    B: () => Array.from({length: o.stems}, (_, k) => [m('['), m('/', k * 137.5 + lerp(-20, 20, rng())), m('&', lerp(3, 18, rng())), m('S', o.nodes), m(']')]).flat(),
    S: ([n]) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        out.push(m('F', o.node * lerp(0.85, 1.15, rng()), 0.0018));
        const flowering = i >= n - o.flowerNodes;
        for (const side of [0, 180]) {
          out.push(m('['), m('/', side), m('&', 45), m('$'), m('~', 'leaf', flowering ? 0.7 : 1), m(']'));
          if (flowering) for (let f = 0; f < o.perNode; f++) out.push(m('['), m('/', side + lerp(-25, 25, rng())), m('&', lerp(20, 40, rng())), m('F', 0.008, 0.0009), m('~', 'flower', i / n), m(']'));
        }
        out.push(m('/', 90));
      }
      out.push(m('F', 0.01, 0.0012), m('~', 'flower', 1));
      return out;
    }
  };
  const surfaces = {
    leaf(mesh, frame, [size], rng) {
      const l = 0.018 * size * lerp(0.85, 1.1, rng());
      blade(mesh, frame, {length: l, width: v => l * 0.18 * Math.sin(Math.PI * Math.min(1, v * 1.05)) ** 0.7 + 0.0002, bend: 0.2, keel: 0.4, nu: 2, nv: 2, colour: () => c.leaf});
    },
    // A slim closed corolla of five twisted petals: yellow below, orange, red at the tip.
    flower(mesh, frame, [t], rng) {
      const len = 0.012 * lerp(0.8, 1.1, rng()), R = 0.0028;
      for (let k = 0; k < 5; k++) patch(mesh, frame, 2, 4, (u, v) => {
        const phi = k * 2 * Math.PI / 5 + (u - 0.5) * 1.6 + 0.5 * v, r = R * Math.sin(Math.PI * lerp(0.1, 0.95, v)) ** 0.8;
        return {p: [Math.cos(phi) * r, v * len, Math.sin(phi) * r], c: v > 0.75 ? c.red : v > 0.5 ? c.orange : c.yellow};
      });
    }
  };
  detail?.(surfaces, o, c);
  const word = derive([m('B')], productions, 2, rng);
  return interpret(word, {surfaces, rng, width: 0.0018, colour: mix(c.leaf, c.red, 0.2), e: 0.06, tropism: [0, 1, 0], sides: 4});
}

export const PLANT_MODELS = {puya, chuquiraga, lupinus, gentianella, pinguicula, orthrosanthus, berberis, epidendrum, gaultheria, brachyotum, pedicularis, eryngium, gynoxys, gynoxysMiniphylla, gynoxysBuxifolia, gynoxysTucshiStudy, cerastioides, polylepis, oreocallis, valeriana, hyssopifolia};

// Grow one plant: growPlant('lupinus', {seed: 12, shoots: 8}) returns its mesh.
export const growPlant = (model, options = {}) => PLANT_MODELS[model](options);
