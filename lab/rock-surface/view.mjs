import {mineralGrain} from './mineral-grain.mjs';
import * as THREE from '../../vendor/three/three.module.js';
import {generateRockGeometry, growRockSurface, ROCK_DEFAULTS, ROCK_SURFACES, ROCK_SURFACE_DEFAULTS, ROCK_SHAPES, rockColors, rockGeometryMatches, SHARED_ROCK_SUPPORT} from './rock.mjs';
import {encodeRockGLB} from './export.mjs';

const byId = id => document.getElementById(id);
const viewer = byId('viewer');
const canvas = byId('specimen');
const message = byId('viewer-message');
const download = byId('download');
const stages = Array.from(document.querySelectorAll('[name="view"]'));
const plates = Array.from(document.querySelectorAll('.plate'));
const textureKeys = ['lichenSize', 'mossSize', 'lichenCover', 'mossCover'];
const percentKeys = ['rounding', 'jointDepth', 'dampness', 'exposure', ...textureKeys];
const resolutionChoices = {
  '': [[24, '24 · coarse'], [48, '48 · medium'], [64, '64 · fine'], [80, '80 · extra fine']],
  [SHARED_ROCK_SUPPORT.mode]: [[SHARED_ROCK_SUPPORT.coarse, '24 · coarse'], [SHARED_ROCK_SUPPORT.fine, '48 · fine surface']],
};
const presets = {
  woodland: {dampness: 0.54, exposure: 0.56},
  shore: {dampness: 0.69, exposure: 0.79},
  open: {dampness: 0.29, exposure: 0.91},
};
const defaultCamera = {azimuth: 40, elevation: 17};
const views = {
  compare: ['Bare rock', 'The two panels share the same 3D geometry, light and camera.'],
  bare: ['Bare rock', 'Mineral tones and color changes along the weathered joints.'],
  surface: ['Lichen and moss', 'Seeded lichen colonies and moss cushions are painted onto the same stone mesh.'],
};
const masks = {
  shape: ['Unpainted shape', 'Planes, joints and rounded edges under a single neutral material.'],
  joint: ['Joint recesses', 'Where the dipping and cross-cutting fractures indent the stone.'],
  curvature: ['Signed curvature', 'Cool colors mark hollows. Warm colors mark convex edges.'],
  moisture: ['Moisture', 'Relative wetness from height, shelter, joints and a stylized drainage field.'],
  exposure: ['Exposure', 'Relative exposure from the orientation and height of each surface patch.'],
  lichen: ['Lichen', 'Potential crust strength before moss overlaps it.'],
  moss: ['Moss', 'Potential mat strength across moist shelves and recesses.'],
};
const integer = new Intl.NumberFormat('en', {maximumFractionDigits: 0});
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

const locationSettings = new URLSearchParams(location.search);
function queryNumber(key, min, max, fallback) {
  const raw = locationSettings.get(key);
  const value = Number(raw);
  return raw && Number.isFinite(value) && value >= min && value <= max ? value : fallback;
}
const requestedShape = locationSettings.get('shape');
const shape = Object.hasOwn(ROCK_SHAPES, requestedShape) ? requestedShape : 'boulder';
const defaults = ROCK_SHAPES[shape];
const state = {
  ...ROCK_DEFAULTS,
  ...ROCK_SURFACE_DEFAULTS,
  shape,
  size: queryNumber('size', .08, 16, defaults.size ?? 2.2),
  rounding: defaults.rounding ?? ROCK_DEFAULTS.rounding,
  jointDepth: defaults.jointDepth ?? ROCK_DEFAULTS.jointDepth,
  surfaceStyle: Object.hasOwn(ROCK_SURFACES, locationSettings.get('surfaceStyle'))
    ? locationSettings.get('surfaceStyle') : defaults.paint ?? (locationSettings.size ? 'legacy' : 'silver-mosaic'),
  ...defaultCamera,
  seed: Math.round(queryNumber('seed', 0, 4294967295, ROCK_DEFAULTS.seed)),
  azimuth: Math.round(queryNumber('azimuth', 0, 360, defaultCamera.azimuth)),
  elevation: Math.round(queryNumber('elevation', -10, 75, defaultCamera.elevation)),
  view: ['compare', 'bare', 'surface', 'mask'].includes(locationSettings.get('view')) ? locationSettings.get('view') : 'compare',
  mask: Object.hasOwn(masks, locationSettings.get('mask')) ? locationSettings.get('mask') : 'joint',
  support: locationSettings.get('support') === SHARED_ROCK_SUPPORT.mode ? SHARED_ROCK_SUPPORT.mode : '',
};
for (const key of percentKeys) state[key] = queryNumber(key, 0, 100, state[key] * 100) / 100;
const requestedResolution = queryNumber('resolution', 8, 96, state.resolution);
const resolutionFits = resolution => resolutionChoices[state.support].some(([number]) => number === resolution);
const defaultResolution = () => state.support ? SHARED_ROCK_SUPPORT.fine : ROCK_DEFAULTS.resolution;
state.resolution = resolutionFits(requestedResolution) ? requestedResolution : defaultResolution();
let rock, graphics, attributes, worker, pendingFrame, pendingBuild, drag;
let buildVersion = 0, building = false;
const stageMeshes = new Map();

function footprintShadows() {
  const image = document.createElement('canvas');
  image.width = 128;
  image.height = 128;
  const paint = image.getContext('2d');
  const shade = paint.createRadialGradient(64, 64, 0, 64, 64, 62);
  shade.addColorStop(0, 'rgba(39, 51, 39, .47)');
  shade.addColorStop(0.42, 'rgba(39, 51, 39, .34)');
  shade.addColorStop(0.76, 'rgba(39, 51, 39, .12)');
  shade.addColorStop(1, 'rgba(39, 51, 39, 0)');
  paint.fillStyle = shade;
  paint.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  return [0.68, 0.93].map((opacity, i) => {
    const material = new THREE.MeshBasicMaterial({map, opacity, transparent: true, depthWrite: false});
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.002 + i * 0.001;
    return shadow;
  });
}

function createGraphics() {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
  renderer.setClearColor(new THREE.Color('#e9ece2'));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setScissorTest(true);
  const pose = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 24);
  const scene = new THREE.Scene();
  const matte = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.92});
  const flat = new THREE.MeshBasicMaterial({vertexColors: true});
  const mesh = new THREE.Mesh(undefined, matte);
  const shadows = footprintShadows();
  scene.add(mesh, ...shadows);
  scene.add(new THREE.HemisphereLight(0xf4f2e5, 0x686b5d, 1.38));
  const key = new THREE.DirectionalLight(0xfff2df, 2.24);
  key.position.set(-2.4, 5, 3.2);
  const fill = new THREE.DirectionalLight(0xc3d8dc, 0.66);
  fill.position.set(3.2, 2.8, -3.3);
  scene.add(key, fill);
  return {renderer, pose, scene, mesh, matte, grain:mineralGrain(matte.clone()), flat, shadows, width: 0, height: 0};
}

byId('rock-shape').replaceChildren(...Object.entries(ROCK_SHAPES).map(([id, {label}]) => new Option(label,id)));

function updateOrbitControls() {
  for (const key of ['azimuth', 'elevation']) {
    byId(key).value = state[key];
    byId(`${key}-value`).value = `${state[key]}°`;
  }
}

byId('surfaceStyle').replaceChildren(...Object.entries(ROCK_SURFACES).map(([id, {label}]) => new Option(label,id)));

function updateRecipeControls() {
  byId('surfaceStyle').value = state.surfaceStyle;
  byId('surface-note').textContent = ROCK_SURFACES[state.surfaceStyle].note;
  byId('texture-controls').disabled = state.surfaceStyle === 'legacy';
  byId('seed').value = state.seed;
  byId('resolution').value = state.resolution;
  const matching = Object.entries(presets).find(([, recipe]) => (
    recipe.dampness === state.dampness && recipe.exposure === state.exposure
  ));
  byId('habitat').value = matching?.[0] ?? 'custom';
  for (const key of percentKeys) {
    byId(key).value = state[key] * 100;
    byId(`${key}-value`).value = `${Math.round(state[key] * 100)}%`;
  }
}

function updateShapeControls() {
  byId('rock-shape').value = state.shape;
  byId('shape-note').textContent = ROCK_SHAPES[state.shape].note;
  byId('size-control').hidden = state.shape === 'boulder';
  byId('rock-size').value = state.size;
  byId('support').checked = Boolean(state.support);
  byId('resolution').replaceChildren(...resolutionChoices[state.support].map(([resolution, text]) => new Option(text, resolution)));
  byId('resolution').value = state.resolution;
  byId('contact-link').hidden = !state.support;
}

function updateView() {
  for (const input of stages) input.checked = input.value === state.view;
  byId('mask').value = state.mask;
  viewer.dataset.view = state.view;
  const info = state.view === 'mask' ? masks[state.mask] : views[state.view];
  byId('plate-left').textContent = info[0];
  canvas.setAttribute('aria-label', state.view === 'compare' ? 'Bare rock and surface ecology on the same boulder' : info[0]);
  byId('figure-detail').textContent = info[1];
  byId('mask-control').hidden = state.view !== 'mask';
  const maskKey = byId('mask-key');
  maskKey.hidden = state.view !== 'mask' || state.mask === 'shape';
  maskKey.dataset.mask = state.mask;
  byId('mask-low').textContent = state.mask === 'curvature' ? 'Hollow' : 'Low';
  byId('mask-high').textContent = state.mask === 'curvature' ? 'Convex' : 'High';
  download.textContent = ({
    compare: 'Download surface GLB',
    surface: 'Download surface GLB',
    bare: 'Download bare-rock GLB',
    mask: 'Download mask GLB',
  })[state.view];
  byId('export-status').textContent = '';
  scheduleDraw();
}

function storeRecipe() {
  const query = new URLSearchParams();
  for (const key of ['seed', 'resolution', 'surfaceStyle', ...percentKeys, 'azimuth', 'elevation', 'view', 'mask']) {
    const value = percentKeys.includes(key) ? Math.round(state[key] * 100) : state[key];
    query.set(key, value);
  }
  if (state.support) query.set('support', state.support);
  if (state.shape !== 'boulder') {
    query.set('shape', state.shape);
    query.set('size', state.size);
  }
  history.replaceState(null, '', `?${query}`);
}

function scheduleDraw() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(draw);
}

function stageMesh(mode) {
  if (!stageMeshes.has(mode)) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', attributes.position);
    geometry.setAttribute('normal', attributes.normal);
    geometry.setIndex(attributes.index);
    geometry.setAttribute('color', new THREE.BufferAttribute(rockColors(rock, mode), 3));
    stageMeshes.set(mode, geometry);
  }
  return stageMeshes.get(mode);
}

function draw() {
  pendingFrame = 0;
  if (!graphics || !rock || !attributes) return;
  const {renderer, pose, scene, mesh, matte, flat} = graphics;
  const rect = canvas.getBoundingClientRect();
  const width = Math.round(rect.width), height = Math.round(rect.height);
  if (!(width && height)) return;
  if (width !== graphics.width || height !== graphics.height) {
    renderer.setSize(width, height, false);
    graphics.width = width;
    graphics.height = height;
  }
  const compare = state.view === 'compare';
  const stacked = compare && plates[0].getBoundingClientRect().height < height * 0.75;
  const modes = compare ? ['bare', 'surface'] : [state.view === 'mask' ? state.mask : state.view];
  const bounds = rock.geometry.bounds;
  const center = new THREE.Vector3(
    (bounds.min[0] + bounds.max[0]) / 2, bounds.max[1] * 0.49, (bounds.min[2] + bounds.max[2]) / 2,
  );
  const yaw = THREE.MathUtils.degToRad(state.azimuth), pitch = THREE.MathUtils.degToRad(state.elevation);
  const framing = rock.geometry.params.shape ? rock.geometry.params.size / 2.2 : 1;
  pose.near = .1 * framing;
  pose.far = 24 * framing;
  const distance = 7 * framing;
  pose.position.set(center.x + distance * Math.sin(yaw) * Math.cos(pitch), center.y + distance * Math.sin(pitch), center.z + distance * Math.cos(yaw) * Math.cos(pitch));
  pose.lookAt(center);
  let halfWidth = 0, halfHeight = 0;
  if (rock.geometry.params.shape) {
    pose.updateMatrixWorld();
    const corner = new THREE.Vector3();
    for (const x of [bounds.min[0],bounds.max[0]]) for (const y of [bounds.min[1],bounds.max[1]]) {
      for (const z of [bounds.min[2],bounds.max[2]]) {
        corner.set(x,y,z).applyMatrix4(pose.matrixWorldInverse);
        halfWidth = Math.max(halfWidth,Math.abs(corner.x));
        halfHeight = Math.max(halfHeight,Math.abs(corner.y));
      }
    }
  }
  for (const [i, mode] of modes.entries()) {
    const plate = plates[i].getBoundingClientRect();
    const x = Math.round(plate.left - rect.left);
    const y = Math.round(rect.bottom - plate.bottom);
    const w = Math.round(plate.width), h = Math.round(plate.height);
    const aspect = w / h;
    const downwardSpace = stacked ? 0.115 * framing : 0;
    const span = Math.max(
      Math.max(compare && !stacked ? 1.05 : 1.23, 1.42 / aspect) * framing,
      1.08*halfHeight + downwardSpace, 1.08*halfWidth/aspect,
    );
    pose.left = -span * aspect;
    pose.right = span * aspect;
    pose.top = span + downwardSpace;
    pose.bottom = -span + downwardSpace;
    pose.updateProjectionMatrix();
    mesh.geometry = stageMesh(mode);
    mesh.material = ['bare', 'surface', 'shape'].includes(mode) ? matte : flat;
    if (state.surfaceStyle !== 'legacy' && ['bare','surface'].includes(mode)) mesh.material = graphics.grain;
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(x, y, w, h);
    renderer.render(scene, pose);
  }
}

function applyBuild({id, geometry, ecology}) {
  building = false;
  if (id !== buildVersion) {
    requestBuild();
    return;
  }
  const geometryChanged = !rockGeometryMatches(rock?.geometry, geometry.params);
  rock = {geometry, ecology};
  if (graphics) {
    if (geometryChanged) {
      for (const stage of stageMeshes.values()) stage.dispose();
      stageMeshes.clear();
      attributes = {
        position: new THREE.BufferAttribute(geometry.positions, 3),
        normal: new THREE.BufferAttribute(geometry.normals, 3),
        index: new THREE.BufferAttribute(geometry.indices, 1),
      };
      const {min, max} = geometry.contact;
      const centerX = (min[0] + max[0]) / 2, centerZ = (min[1] + max[1]) / 2;
      const l = geometry.params.shape ? geometry.params.size / 2.2 : 1;
      for (const [i, shadow] of graphics.shadows.entries()) {
        const spread = i === 0 ? 1.75 : 1.25;
        const skirt = (i === 0 ? 0.52 : 0.28) * l;
        shadow.position.x = centerX + (i === 0 ? 0.08 : 0) * l;
        shadow.position.z = centerZ + (i === 0 ? -0.04 : 0) * l;
        shadow.position.y = (-.002+i*.001)*l;
        shadow.scale.set((max[0] - min[0]) * spread + skirt, (max[1] - min[1]) * spread + skirt, 1);
      }
    } else {
      for (const [mode, stage] of stageMeshes) {
        if (!['bare', 'surface'].includes(mode) && !Object.hasOwn(ecology.fields, mode)) continue;
        const color = stage.getAttribute('color');
        color.array.set(rockColors(rock, mode));
        color.needsUpdate = true;
      }
    }
  }
  const count = integer.format(geometry.indices.length / 3);
  const support = geometry.params.support ? ' · Shared support' : '';
  const size = geometry.params.size ? ` · ${geometry.params.size} m` : '';
  byId('mesh-stats').value = `Seed ${state.seed} · ${count} triangles${size}${support}`;
  download.disabled = false;
  viewer.removeAttribute('aria-busy');
  if (graphics) message.hidden = true;
  scheduleDraw();
}

function requestBuild() {
  if (building) return;
  building = true;
  const id = buildVersion;
  const params = Object.fromEntries(Object.keys(ROCK_DEFAULTS).map(key => [key, state[key]]));
  params.support = state.support;
  params.surfaceStyle = state.surfaceStyle;
  params.shape = state.shape;
  if (state.shape !== 'boulder') params.size = state.size;
  for (const key of textureKeys) params[key] = state[key];
  if (worker) {
    worker.postMessage({id, params});
    return;
  }
  const geometry = rockGeometryMatches(rock?.geometry, params) ? rock.geometry : generateRockGeometry(params);
  applyBuild({id, geometry, ecology: growRockSurface(geometry, params)});
}

function queueBuild() {
  clearTimeout(pendingBuild);
  buildVersion++;
  if (graphics && !rock) {
    message.hidden = false;
    message.textContent = 'Building boulder…';
  }
  viewer.setAttribute('aria-busy', 'true');
  download.disabled = true;
  pendingBuild = setTimeout(requestBuild, 35);
}

function applySeed() {
  const raw = byId('seed').valueAsNumber;
  state.seed = Number.isFinite(raw) ? clamp(Math.round(raw), 0, 4294967295) : state.seed;
  byId('seed').value = state.seed;
  storeRecipe();
  queueBuild();
}

for (const input of stages) input.addEventListener('change', () => {
  state.view = input.value;
  updateView();
  storeRecipe();
});
byId('mask').addEventListener('change', event => {
  state.mask = event.target.value;
  updateView();
  storeRecipe();
});
byId('habitat').addEventListener('change', event => {
  if (event.target.value === 'custom') {
    byId('tuning').open = true;
    byId('dampness').focus();
    return;
  }
  Object.assign(state, presets[event.target.value]);
  updateRecipeControls();
  storeRecipe();
  queueBuild();
});
byId('rock-shape').addEventListener('change', event => {
  state.shape = event.target.value;
  const next = ROCK_SHAPES[state.shape];
  state.size = next.size ?? 2.2;
  state.rounding = next.rounding ?? ROCK_DEFAULTS.rounding;
  state.jointDepth = next.jointDepth ?? ROCK_DEFAULTS.jointDepth;
  updateShapeControls();
  updateRecipeControls();
  storeRecipe();
  queueBuild();
});
byId('rock-size').addEventListener('change', event => {
  if (Number.isFinite(event.target.valueAsNumber)) state.size = clamp(event.target.valueAsNumber, .08, 16);
  event.target.value = state.size;
  storeRecipe();
  queueBuild();
});
byId('surfaceStyle').addEventListener('change', event => {
  state.surfaceStyle = event.target.value;
  updateRecipeControls();
  storeRecipe();
  queueBuild();
});
byId('seed').addEventListener('change', applySeed);
byId('seed').addEventListener('keydown', event => {
  if (event.key === 'Enter') applySeed();
});
byId('next').addEventListener('click', () => {
  byId('seed').value = (state.seed + 1) >>> 0;
  applySeed();
});
byId('support').addEventListener('change', event => {
  state.support = event.target.checked ? SHARED_ROCK_SUPPORT.mode : '';
  if (!resolutionFits(state.resolution)) state.resolution = defaultResolution();
  updateShapeControls();
  if (state.support) byId('tuning').open = true;
  storeRecipe();
  queueBuild();
});
byId('contact-link').addEventListener('click', () => { byId('walk-contact').open = true; });
byId('resolution').addEventListener('change', event => {
  state.resolution = Number(event.target.value);
  storeRecipe();
  queueBuild();
});
for (const key of percentKeys) {
  byId(key).addEventListener('input', event => {
    byId(`${key}-value`).value = `${event.target.value}%`;
  });
  byId(key).addEventListener('change', event => {
    state[key] = Number(event.target.value) / 100;
    updateRecipeControls();
    storeRecipe();
    queueBuild();
  });
}
for (const key of ['azimuth', 'elevation']) {
  byId(key).addEventListener('input', event => {
    state[key] = Number(event.target.value);
    updateOrbitControls();
    scheduleDraw();
  });
  byId(key).addEventListener('change', storeRecipe);
}
byId('reset-camera').addEventListener('click', () => {
  Object.assign(state, defaultCamera);
  updateOrbitControls();
  storeRecipe();
  scheduleDraw();
});

canvas.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY, azimuth: state.azimuth, elevation: state.elevation};
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  state.azimuth = ((Math.round(drag.azimuth - (event.clientX - drag.x) * 0.6) % 360) + 360) % 360;
  state.elevation = clamp(Math.round(drag.elevation + (event.clientY - drag.y) * 0.4), -10, 75);
  updateOrbitControls();
  scheduleDraw();
});
canvas.addEventListener('lostpointercapture', () => {
  if (drag) storeRecipe();
  drag = null;
});

download.addEventListener('click', () => {
  const mode = state.view === 'compare' ? 'surface' : state.view === 'mask' ? state.mask : state.view;
  const bytes = encodeRockGLB(rock, mode);
  const url = URL.createObjectURL(new Blob([bytes], {type: 'model/gltf-binary'}));
  const anchor = document.createElement('a');
  anchor.href = url;
  const tier = state.support ? `-shared-${state.resolution}` : '';
  const form = state.shape === 'boulder' ? 'boulder' : `${state.shape}-${state.size}m`;
  const paint = mode==='surface' && state.surfaceStyle!=='legacy' ? `-${state.surfaceStyle}` : '';
  anchor.download = `cajas-${form}-${state.seed}${tier}${paint}-${mode}.glb`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  byId('export-status').textContent = `${(bytes.length / 1048576).toFixed(2)} MiB · seed and parameters embedded`;
});

try {
  graphics = createGraphics();
  new ResizeObserver(scheduleDraw).observe(viewer);
  canvas.addEventListener('webglcontextlost', () => {
    message.textContent = 'The 3D preview is unavailable. GLB export is still available.';
    message.hidden = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    message.hidden = true;
    scheduleDraw();
  });
} catch {
  message.textContent = 'The 3D preview requires WebGL 2. GLB export is still available.';
}
try {
  worker = new Worker(new URL('./rock.worker.mjs', import.meta.url), {type: 'module'});
  worker.onmessage = ({data}) => applyBuild(data);
  worker.onerror = event => {
    event.preventDefault();
    worker.terminate();
    worker = null;
    building = false;
    requestBuild();
  };
} catch {
  worker = null;
}
updateShapeControls();
updateRecipeControls();
if (state.support) byId('tuning').open = true;
updateOrbitControls();
updateView();
queueBuild();
