// Distances are in the plant generator's world units. Both crowns attach to the
// same sampled trunk tip. Nodes retain their parent and the step they appeared.
import {interpret, m, random} from '../scripts/plant_lsystem3d.mjs';
import {plantSettings, polylepisWord} from '../scripts/plant_lsystem3d_plants.mjs';

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const root = () => ({p: [0, 0, 0], parent: -1, step: 0});

function forkCrown(seed) {
  const settings = plantSettings('polylepis', {seed, trunks: 1});
  const word = polylepisWord(settings, random(seed));
  const nodes = [root()];
  // Mark the two ends of each actual wood segment. The turtle restores the
  // same position object when it returns from a fork, preserving its topology.
  const marked = word.flatMap(mod => mod.s === 'F'
    ? [m('~', 'start'), mod, m('~', 'end')] : [mod]);
  const indices = new Map();
  let parent;
  interpret(marked, {
    e: settings.lean * 0.15, tropism: [0.8, 0.6, 0],
    surfaces: {
      tuft() {},
      start(mesh, frame) { parent = indices.get(frame.pos) ?? 0; },
      end(mesh, frame) {
        indices.set(frame.pos, nodes.length);
        nodes.push({p: frame.pos, parent, step: nodes[parent].step + 1});
      }
    }
  });
  return nodes;
}

function crownPoints(seed) {
  const rng = random(seed);
  const lobes = [
    // [centre, radii] relative to the trunk tip. These are artistic controls.
    [[0.18, 0.60, 0.06], [0.51, 0.62, 0.46]],
    [[0.69, 0.76, -0.18], [0.42, 0.38, 0.39]],
    [[-0.32, 0.73, 0.25], [0.34, 0.36, 0.33]]
  ];
  return Array.from({length: 140}, (_, i) => {
    const [centre, radii] = lobes[i % lobes.length];
    let offset;
    do { offset = Array.from({length: 3}, () => rng() * 2 - 1); }
    while (Math.hypot(...offset) > 1);
    return {p: centre.map((v, k) => v + offset[k] * radii[k]), reached: Infinity};
  });
}

// Runions, Lane & Prusinkiewicz (2007), §2, eq. 2. Assign points to their
// nearest node, extend along the summed unit vectors, then retire reached points.
function attractedCrown(targets) {
  const nodes = [root()];
  const influence = 0.48, kill = 0.115, length = 0.070;
  for (let step = 1; step <= 60; step++) {
    const sums = new Map();
    for (const target of targets) {
      if (target.reached !== Infinity) continue;
      let nearest = -1, best = influence;
      for (const [i, node] of nodes.entries()) {
        const d = distance(node.p, target.p);
        if (d > 0 && d < best) { nearest = i; best = d; }
      }
      if (nearest < 0) continue;
      const sum = sums.get(nearest) ?? [0, 0, 0];
      for (let k = 0; k < 3; k++) sum[k] += (target.p[k] - nodes[nearest].p[k]) / best;
      sums.set(nearest, sum);
    }
    const added = [];
    for (const [parent, sum] of sums) {
      const norm = Math.hypot(...sum);
      if (norm < 1e-8) continue;
      const p = nodes[parent].p.map((v, k) => v + length * sum[k] / norm);
      // Two remaining targets can pull a tip back and forth. Suppress a
      // repeated position so the drawing does not accumulate overlapping wood.
      if (nodes.some(node => distance(node.p, p) < length * 0.1) ||
          added.some(node => distance(node.p, p) < length * 0.1)) continue;
      added.push({p, parent, step});
    }
    if (!added.length) break;
    nodes.push(...added);
    for (const target of targets) {
      if (target.reached === Infinity && added.some(n => distance(n.p, target.p) < kill))
        target.reached = step;
    }
  }
  return nodes;
}

function thicken(nodes) {
  // Same pipe rule for both drawings (paper §2, eq. 1). Leafless tips have
  // identical radius. Supporting limbs inherit the summed terminal areas.
  const tips = nodes.map(() => 0);
  for (let i = nodes.length - 1; i >= 0; i--) {
    tips[i] ||= 1;
    nodes[i].radius = 0.009 * Math.sqrt(tips[i]);
    if (nodes[i].parent >= 0) tips[nodes[i].parent] += tips[i];
  }
  return nodes;
}

export function compareCrowns(seed) {
  const targets = crownPoints(seed);
  const fork = thicken(forkCrown(seed));
  const attraction = thicken(attractedCrown(targets));
  // Bound both crowns by the shared trunk's tip using one scale factor.
  const scale = 0.042 / Math.max(fork[0].radius, attraction[0].radius);
  for (const node of [...fork, ...attraction]) node.radius *= scale;
  return {fork, attraction, targets};
}
