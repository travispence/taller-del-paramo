// Draw a 3-D L-system plant (scripts/plant_lsystem3d_plants.mjs) as files: the
// plant master SVG and the glTF model. Used by scripts/build-lsystem-plants.mjs
// and by the Workbench server when Plant growth settings are saved.
//
// The SVG projects the mesh orthographically into the 320 × 320 plant frame with
// the ground anchor at (160, 280), lights each face, and paints back to front;
// runs of faces with the same fill share one <path>. The GLB keeps the mesh in
// metres, Y up, with the ground point at the origin.
import {PLANT_PARAMS, growPlant, plantSettings} from './plant_lsystem3d_plants.mjs';
import {toGLB} from './plant_lsystem3d.mjs';

export const LSYSTEM_PLANTS = [
  {id: 'puya-clava-herculis', model: 'puya', title: 'Puya clava-herculis',
    desc: 'A rosette of narrow arching leaves below a woolly club-shaped spike of brown bracts with blue-green flowers, grown as a 3-D L-system.'},
  {id: 'chuquiraga-shrub', model: 'chuquiraga', title: 'Chuquiraga shrub',
    desc: 'Upright stems packed with small spiny leaves, each ending in a cone of orange bracts or an open head of florets, grown as a 3-D L-system.'},
  {id: 'lupine-shrub', model: 'lupinus', title: 'Lupine shrub',
    desc: 'A branching shrub with digitate leaves and racemes of violet pea flowers in whorls of three, open below and in bud above, grown as a 3-D L-system.'},
  {id: 'gentianella-globito', model: 'gentianella', title: 'Gentianella globito',
    desc: 'A cushion of short decussate shoots carrying closed yellow corollas with twisted red-edged petals, grown as a 3-D L-system.'},
  {id: 'pinguicula-rosettes', model: 'pinguicula', title: 'Pinguicula rosettes',
    desc: 'A colony of star-shaped mauve butterwort rosettes with up-rolled leaf margins, some carrying a two-lipped violet flower on a slender stalk, grown as a 3-D L-system.'},
  {id: 'orthrosanthus-fan', model: 'orthrosanthus', title: 'Orthrosanthus fan',
    desc: 'A fan of narrow iris leaves below slender flowering stems with green sheathing bracts, clusters of pale lavender-blue six-tepalled flowers and deep blue buds, grown as a 3-D L-system.'},
  {id: 'berberis-shrub', model: 'berberis', title: 'Berberis shrub',
    desc: 'An arching spiny shrub with three-pronged spines, fascicles of small rigid leaves, hanging orange bells and red buds, and blue berries, grown as a 3-D L-system.'},
  {id: 'epidendrum-canes', model: 'epidendrum', title: 'Epidendrum canes',
    desc: 'Reed-like orchid canes with two ranks of narrow leaves, each ending in a dense head of small pink flowers with fringed lips, grown as a 3-D L-system.'},
  {id: 'gaultheria-shoots', model: 'gaultheria', title: 'Gaultheria shoots',
    desc: 'Arching shoots on reddish stems with leathery elliptic leaves and nodding racemes of pink urn flowers or pale pink fruits, grown as a 3-D L-system.'},
  {id: 'brachyotum-bells', model: 'brachyotum', title: 'Brachyotum bells',
    desc: 'A small shrub with crossing pairs of hairy leaves and nodding crimson bell flowers in dark purple sepals, grown as a 3-D L-system.'},
  {id: 'pedicularis-incurva', model: 'pedicularis', title: 'Pedicularis incurva',
    desc: 'Purple-tinged stems with entire lower leaves and lobed upper leaves, ending in a spiral spike of red petal-like bracts and curved tubular flowers, grown as a 3-D L-system.'},
  {id: 'eryngium-humile', model: 'eryngium', title: 'Eryngium humile',
    desc: 'A rosette of spiny-toothed bright green leaves with short stalks carrying domed blue-grey flower heads ringed by stars of silvery bracts, grown as a 3-D L-system.'},
  {id: 'gynoxys-corymbs', model: 'gynoxys', title: 'Gynoxys corymbs',
    desc: 'A young shrub with opposite branching, leaves dark green above and whitish beneath, and flat-topped corymbs of yellow radiate heads, grown as a 3-D L-system.'},
  {id: 'gynoxys-miniphylla', model: 'gynoxysMiniphylla', title: 'Gynoxys miniphylla · Tucshi hembra',
    desc: 'Compact gray-green shrub with small ovate opposite leaves, pale undersides, woody stems and clusters of golden-yellow heads. Species-inspired reconstruction.'},
  {id: 'gynoxys-buxifolia', model: 'gynoxysBuxifolia', title: 'Gynoxys buxifolia · Tucshi',
    desc: 'Irregular multi-stemmed shrub with larger opposite elliptic leaves, dark upper surfaces, pale undersides and yellow terminal corymbs. Species-inspired reconstruction.'},
  {id: 'gynoxys-tucshi-study', model: 'gynoxysTucshiStudy', title: 'Tucshi hembra (Gynoxys cf. miniphylla)',
    desc: 'A provisional small-leaved Gynoxys study from Cajas: dark woody stems, silvery olive terminal foliage and yellow flower clusters, grown as a 3-D L-system.'},
  {id: 'gentianella-cerastioides', model: 'cerastioides', title: 'Gentianella cerastioides',
    desc: 'A small cushion of low decussate rosettes, each carrying one open five-lobed lavender flower with a pale throat, grown as a 3-D L-system.'},
  {id: 'polylepis-3d', model: 'polylepis', title: 'Polylepis (3-D)',
    desc: 'A young twisted, leaning Polylepis with red bark, kinked sympodial branches and tufts of three-leaflet leaves at the tips, grown as a 3-D L-system.'},
  {id: 'oreocallis-racemes', model: 'oreocallis', title: 'Oreocallis racemes',
    desc: 'A shrub with alternate branching, rigid oblong leaves and erect terminal racemes of curled pink flowers with long pale styles, grown as a 3-D L-system.'},
  {id: 'valeriana-microphylla', model: 'valeriana', title: 'Valeriana microphylla',
    desc: 'A compact rounded shrub of dense branches with tiny opposite leaves and rounded clusters of small pale pink flowers, grown as a 3-D L-system.'},
  {id: 'gentianella-hyssopifolia', model: 'hyssopifolia', title: 'Gentianella hyssopifolia',
    desc: 'Upright stems with opposite leaf pairs and many slim closed corollas, orange-yellow tipped with red, in the upper axils, grown as a 3-D L-system.'},
];

export const VIEW = {yaw: 30, pitch: 12};
// Tenths of a pixel to the shortest SVG number: 12 → 1.2, -5 → -.5, 30 → 3.
const num = tenths => (tenths / 10).toString().replace(/^(-?)0\./, '$1.');
const LIGHT = (() => { const v = [-0.5, 0.8, 0.6], l = Math.hypot(...v); return v.map(x => x / l); })();

function project(mesh, yaw, pitch) {
  const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const out = new Float64Array(mesh.pos.length);
  for (let i = 0; i < mesh.pos.length; i += 3) {
    const [x, y, z] = [mesh.pos[i], mesh.pos[i + 1], mesh.pos[i + 2]];
    const x1 = x * ca - z * sa, z1 = x * sa + z * ca;      // turn about the vertical
    out[i] = x1; out[i + 1] = y * cb - z1 * sb; out[i + 2] = y * sb + z1 * cb; // tip toward the viewer
  }
  return out;
}

// The plant master: the mesh projected into the plant frame and painted as SVG.
export function renderPlantSvg({id, model, title, desc}, mesh, yaw = VIEW.yaw) {
  const p = project(mesh, yaw, VIEW.pitch);
  // Fit: the ground origin sits at (160, 280); the plant fills the frame above it.
  let up = 0, down = 0, side = 0;
  for (let i = 0; i < p.length; i += 3) { up = Math.max(up, p[i + 1]); down = Math.max(down, -p[i + 1]); side = Math.max(side, Math.abs(p[i])); }
  const scale = Math.min(264 / up, 152 / side, down > 0 ? 36 / down : Infinity);
  const sx = i => 160 + p[i] * scale, sy = i => 280 - p[i + 1] * scale;
  // Faces: the two triangles of a surface cell end on the same corner and carry
  // one colour, so a pair that shares an edge becomes a single quad.
  const faces = [];
  for (let t = 0; t < mesh.idx.length; t += 3) {
    const tri = mesh.idx.slice(t, t + 3), next = mesh.idx.slice(t + 3, t + 6);
    const shared = next.filter(v => tri.includes(v));
    let corners = tri;
    if (next.length === 3 && shared.length === 2 && tri[2] === next[2]) {
      const extra = next.find(v => !tri.includes(v));
      corners = [tri[0], tri[1], tri[2], extra]; // a, b, c and the cell's fourth corner
      t += 3;
    }
    const k = corners.at(corners.length === 4 ? 2 : -1) * 3;
    faces.push({corners, colour: [mesh.col[k], mesh.col[k + 1], mesh.col[k + 2]]});
  }
  // Keep only faces that cover a pixel of a 3× z-buffer of the frame.
  const R = 960, f = R / 320, zbuf = new Float64Array(R * R).fill(-Infinity), owner = new Int32Array(R * R).fill(-1);
  faces.forEach((face, id) => {
    const pts = face.corners.map(v => [sx(v * 3) * f, sy(v * 3) * f, p[v * 3 + 2]]);
    for (const [a, b, c] of pts.length === 4 ? [[pts[0], pts[1], pts[2]], [pts[0], pts[2], pts[3]]] : [pts]) {
      const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(det) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(R - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(R - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w1 = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / det;
        const w2 = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / det;
        if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
        const z = a[2] + w1 * (b[2] - a[2]) + w2 * (c[2] - a[2]), i = y * R + x;
        if (z > zbuf[i]) { zbuf[i] = z; owner[i] = id; }
      }
    }
  });
  const visible = new Set(owner);
  const drawn = [];
  faces.forEach((face, id) => {
    if (!visible.has(id)) return;
    const v = face.corners.map(c => c * 3), [a, b, c] = v;
    const u1 = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], u2 = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    let n = [u1[1] * u2[2] - u1[2] * u2[1], u1[2] * u2[0] - u1[0] * u2[2], u1[0] * u2[1] - u1[1] * u2[0]];
    const len = Math.hypot(...n) || 1; n = n.map(x => x / len);
    if (n[2] < 0) n = n.map(x => -x);
    // Four light bands, like a screenprint, so neighbouring faces share fills.
    const shade = 0.62 + 0.48 * Math.round(4 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2])) / 4;
    const fill = '#' + face.colour.map(x => Math.min(255, Math.round(x * shade)).toString(16).padStart(2, '0')).join('');
    // Absolute first corner, then relative steps, in tenths of a pixel.
    const xy = v.map(i => [Math.round(sx(i) * 10), Math.round(sy(i) * 10)]);
    const d = `M${num(xy[0][0])} ${num(xy[0][1])}l` + xy.slice(1).map((q, i) => `${num(q[0] - xy[i][0])} ${num(q[1] - xy[i][1])}`).join(' ') + 'z';
    const box = [Math.min(...xy.map(q => q[0])) / 10, Math.min(...xy.map(q => q[1])) / 10, Math.max(...xy.map(q => q[0])) / 10, Math.max(...xy.map(q => q[1])) / 10];
    drawn.push({depth: v.reduce((sum, i) => sum + p[i + 2], 0) / v.length, fill, d, box});
  });
  drawn.sort((g, h) => g.depth - h.depth);
  // A face may join an earlier path of the same fill when no face painted after
  // that path overlaps it, so moving it earlier cannot change what shows.
  const paths = [];
  const overlaps = (g, h) => g[0] < h[2] && h[0] < g[2] && g[1] < h[3] && h[1] < g[3];
  for (const face of drawn) {
    const box = face.box;
    let target = null;
    for (let i = paths.length - 1; i >= Math.max(0, paths.length - 600); i--) {
      const path = paths[i];
      if (path.fill === face.fill) { target = path; break; }
      if (overlaps(path.box, box) && path.boxes.some(other => overlaps(other, box))) break;
    }
    if (!target) { target = {fill: face.fill, d: '', box: [...box], boxes: []}; paths.push(target); }
    target.d += face.d; target.boxes.push(box);
    target.box = [Math.min(target.box[0], box[0]), Math.min(target.box[1], box[1]), Math.max(target.box[2], box[2]), Math.max(target.box[3], box[3])];
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" role="img" aria-labelledby="${id}-title ${id}-description">
  <title id="${id}-title">${title}</title>
  <desc id="${id}-description">${desc}</desc>
  <!-- Generated by scripts/build-lsystem-plants.mjs from the ${model} L-system: ${drawn.length} visible faces, view ${yaw}° / ${VIEW.pitch}°. -->
  <g id="${id}-plant" aria-label="${title}">
${paths.map(path => `    <path fill="${path.fill}" d="${path.d}"/>`).join('\n')}
  </g>
</svg>
`;
  return {svg, faces: drawn.length, paths: paths.length};
}


const isDefault = (model, settings) => PLANT_PARAMS[model].every(({key, value}) => settings[key] === value);

// Grow one plant with the given settings and return its master SVG and GLB bytes.
export function plantFiles(plant, options = {}, yaw = VIEW.yaw) {
  const settings = plantSettings(plant.model, options);
  const mesh = growPlant(plant.model, settings);
  const {svg, faces, paths} = renderPlantSvg(plant, mesh, yaw);
  let height = 0;
  for (let i = 1; i < mesh.pos.length; i += 3) height = Math.max(height, mesh.pos[i]);
  const extras = {title: plant.title, heightMetres: +height.toFixed(3), units: 'metres', up: 'Y', origin: 'ground point at the base of the plant', generator: `node scripts/build-lsystem-plants.mjs ${plant.model}`};
  if (!isDefault(plant.model, settings)) extras.settings = settings;
  const glb = toGLB(mesh, {name: plant.id, extras});
  return {svg, glb, settings, isDefault: isDefault(plant.model, settings), stats: {faces, paths, triangles: mesh.idx.length / 3, height}};
}
