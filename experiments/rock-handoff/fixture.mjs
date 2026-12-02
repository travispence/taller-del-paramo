import * as THREE from '/game/experiments/flight/vendor/three.module.js';
import {GLTFLoader} from '/game/experiments/flight/vendor/addons/loaders/GLTFLoader.js';
import {SoftwareRenderer} from '/game/experiments/flight/js/software-renderer.js';
import {createRockGeometry} from '/game/experiments/flight/js/scenery.js';
import {createWorld} from '/game/experiments/flight/js/world.js';

// Fixed field-height view. Both renderers draw these same nine transform slots.
const sites = [
  [-2.1, -5.3, .77], [.45, -6.5, 1], [3.2, -7.4, .88],
  [-5.6, -11.6, 1.1], [-1.8, -12.1, .65], [3.1, -13.5, .85],
  [-7.4, -19, 1], [.9, -19.1, 1.15], [6.8, -19, .97],
];
const width = 960, height = 600;
const groundColor = '#777756', skyColor = '#bdd0c9';
const camera = new THREE.PerspectiveCamera(65, width / height, .5, 70000);
camera.position.set(0, 1.70, .9);
camera.lookAt(0, .76, -8);
camera.updateMatrixWorld(true);
const up = new THREE.Vector3(0, 1, 0);
const matrices = sites.map(([x, z, scale], i) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, -.08 * scale, z),
  new THREE.Quaternion().setFromAxisAngle(up, .12 + i * .65),
  new THREE.Vector3(scale, scale, scale),
));
function sceneLighting(scene) {
  scene.background = new THREE.Color(skyColor);
  scene.fog = new THREE.Fog(skyColor, 6000, 24000);
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.3);
  sun.position.set(-6000, 9000, -4000);
  scene.add(new THREE.HemisphereLight(0xc8dcdf, 0x655638, 2), sun, new THREE.AmbientLight(0xffffff, .15));
}
function ground() {
  const geometry = new THREE.PlaneGeometry(80, 80);
  const material = new THREE.MeshLambertMaterial({color: groundColor});
  const plane = new THREE.Mesh(geometry, material);
  plane.rotation.x = -Math.PI / 2;
  plane.position.z = -14;
  return plane;
}
const main = document.createElement('main');
main.style.cssText = 'padding:20px; font:14px/1.35 system-ui,sans-serif; color:#223830; background:#f5f4ea;';
const title = document.createElement('h1');
title.textContent = 'Cajas boulder handoff';
title.style.cssText = 'font:700 30px Georgia,serif; margin:0 0 3px';
const subtitle = document.createElement('p');
subtitle.textContent = 'Same camera and nine placement slots · seed 4477 unless specified';
subtitle.style.cssText = 'margin:0 0 13px';
const grid = document.createElement('section');
grid.style.cssText = 'display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px';
main.append(title, subtitle, grid);
document.body.append(main);

function addPlate(label, source, note) {
  const figure = document.createElement('figure');
  figure.style.cssText = 'margin:0; border:1px solid #cbd1c3; background:#f9f8ef';
  const heading = document.createElement('figcaption');
  heading.style.cssText = 'font-weight:700; padding:6px 8px';
  heading.textContent = label;
  figure.append(heading);
  if (source) {
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    canvas.getContext('2d').drawImage(source, 0, 0);
    canvas.style.cssText = 'display:block; width:100%; aspect-ratio:8/5';
    figure.append(canvas);
  } else {
    const failure = document.createElement('p');
    failure.style.cssText = 'margin:0; padding:14px; aspect-ratio:8/5; background:#e3e6dc; box-sizing:border-box; display:grid; align-content:center';
    failure.textContent = 'The boulder draw reaches an incomplete sequential triangle and throws before it can commit pixels.';
    figure.append(failure);
  }
  const detail = document.createElement('p');
  detail.style.cssText = 'margin:0; padding:6px 8px; color:#405648; font-size:12px;';
  detail.textContent = note;
  figure.append(detail);
  grid.append(figure);
}
const rounded = value => Number(value.toFixed(2));

function timedRender(render, finish = () => {}) {
  for (let i = 0; i < 5; i++) {
    render();
    finish();
  }
  const samples = [];
  for (let i = 0; i < 21; i++) {
    const started = performance.now();
    render();
    finish();
    samples.push(performance.now() - started);
  }
  samples.sort((a, b) => a - b);
  return {medianMilliseconds: rounded(samples[10]), p95Milliseconds: rounded(samples[19]), samples: samples.length};
}

function canvasFixture(geometry) {
  const renderer = new SoftwareRenderer();
  renderer.setSize(width, height);
  const scene = new THREE.Scene();
  sceneLighting(scene);
  const shade = new THREE.Color(groundColor).convertLinearToSRGB().toArray().map(x => Math.round(x * 255));
  const stones = matrices.map(matrix => ({form: 'split', matrix, geometry}));
  renderer.setWorld({
    meta: {nx: 7, ny: 7, cell: 24}, width: 144, depth: 144, baseElevation: 3000,
    sampleBase: () => 0, sampleHeight: () => 0, sampleGroundColor: () => shade,
    terrainPatch: () => undefined, summitGroup: new THREE.Group(), waterGroup: new THREE.Group(),
    nearbyBoulders: () => stones, vegetationEnabled: false,
  });
  const draw = () => renderer.render(scene, camera, true);
  return {renderer, draw, stones};
}

function canvasBits(renderer) {
  return renderer.context.getImageData(0, 0, renderer.domElement.width, renderer.domElement.height).data;
}

async function run() {
  globalThis.handoffStage = 'loading GLBs';
  const loader = new GLTFLoader();
  const meshes = Object.fromEntries(await Promise.all(['woodland-coarse', 'woodland-fine', 'heldOut-coarse'].map(async id => {
    const {scene} = await loader.loadAsync('/' + id + '.glb');
    const mesh = scene.children[0];
    mesh.geometry.computeBoundingBox();
    return [id, mesh];
  })));
  const coarse = meshes['woodland-coarse'], fine = meshes['woodland-fine'];
  const nativeScene = new THREE.Scene();
  // The game's terrain material is scoped within createWorld. Build the real
  // source world once to retrieve it. Draw only the fixed fixture below.
  const world = await createWorld(nativeScene, {withPlantTextures: true,
    onProgress: (progress, message) => { globalThis.handoffStage = `loading Cajas material (${progress} ${message ?? ''})`; }});
  const native = world.terrainGroup.children.find(child => child.name === 'Boulders: split');
  if (!native?.material?.isMeshLambertMaterial) throw new Error('Cajas split-boulder material could not be found');

  const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance', alpha: false});
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const adapter = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  renderer.debug.onShaderError = () => { throw new Error('Game renderer could not compile the isolated material'); };
  const scene = new THREE.Scene();
  sceneLighting(scene);
  scene.add(ground());
  const webgl = {};
  for (const [key, geometry, material, caption, note] of [
    ['nativeSplit', native.geometry, native.material, 'WebGL · current rock', 'Cajas split form and rock shader'],
    ['coarse', coarse.geometry, coarse.material, 'WebGL · coarse GLB', 'Authored surface colors and normals'],
    ['fine', fine.geometry, fine.material, 'WebGL · fine GLB', 'Authored surface colors and normals'],
    ['nativePaintCoarse', coarse.geometry, native.material, 'WebGL · existing rock paint', 'Cajas rock shader over coarse GLB vertex colors'],
    ['heldOutCoarse', meshes['heldOut-coarse'].geometry, meshes['heldOut-coarse'].material, 'WebGL · held-out GLB', 'Coarse tier · wetter seed 12913'],
  ]) {
    globalThis.handoffStage = `rendering ${key} in WebGL`;
    const batch = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((matrix, i) => {
      batch.setMatrixAt(i, matrix);
      if (material === native.material) {
        const tint = (i * .618) % 1;
        batch.setColorAt(i, new THREE.Color().setRGB(.82 + tint * .25, .85 + tint * .2, .87 + tint * .18));
      }
    });
    batch.computeBoundingSphere();
    scene.add(batch);
    const render = () => renderer.render(scene, camera);
    const budget = timedRender(render, () => gl.finish());
    const {triangles, calls} = renderer.info.render;
    webgl[key] = {...budget, triangles, calls};
    render();
    addPlate(caption, renderer.domElement, note);
    scene.remove(batch);
    batch.dispose();
  }
  const rawNative = createRockGeometry('split');
  globalThis.handoffStage = 'rendering in Canvas';
  const baselineCanvas = canvasFixture(rawNative);
  const oldBudget = timedRender(baselineCanvas.draw);
  baselineCanvas.draw();
  addPlate('Canvas · current rock', baselineCanvas.renderer.domElement, 'Cajas Canvas boulder path · native sequential triangles');
  const direct = {};
  for (const [key, mesh] of Object.entries(meshes)) {
    const attempt = canvasFixture(mesh.geometry);
    try {
      attempt.draw();
      throw new Error('Direct draw unexpectedly succeeded.');
    } catch (error) {
      if (error.name !== 'TypeError' || !error.stack.includes('triangleNormal')) throw error;
      direct[key] = error.name + ': ' + error.message;
    }
    attempt.renderer.dispose();
  }
  addPlate('Canvas · intact GLB', null, direct['woodland-coarse']);

  // Off-tree diagnostic only. Expand the index stream before supplying geometry
  // to Canvas. Keep the game renderer untouched and try a provocative color.
  const expanded = coarse.geometry.toNonIndexed();
  expanded.computeBoundingBox();
  const repair = canvasFixture(expanded);
  const repairedBudget = timedRender(repair.draw);
  const faces = repair.renderer.boulderCache.get(repair.stones[0]).faces.length;
  if (faces !== coarse.geometry.index.count / 3) throw new Error('Expanded geometry did not preserve all faces');
  const pixels = canvasBits(repair.renderer);
  addPlate('Canvas · expanded GLB', repair.renderer.domElement, 'Complete coarse triangles · game palette still replaces ecology');
  const changed = expanded.clone();
  changed.setAttribute('color', new THREE.Float32BufferAttribute(
    Float32Array.from({length: changed.attributes.position.count * 3}, (_, i) => Number(i % 3 === 0)), 3));
  const normals = changed.attributes.normal.array;
  for (let i = 0; i < normals.length; i++) normals[i] *= -1;
  const repainted = canvasFixture(changed);
  repainted.draw();
  const colorAndNormalPixelParity = canvasBits(repainted.renderer).every((value, i) => value === pixels[i]);
  if (!colorAndNormalPixelParity) throw new Error('Canvas unexpectedly rendered authored color or normals');

  globalThis.handoff = {
    hardware: {adapter, vendor: gl.getParameter(gl.VENDOR), version: gl.getParameter(gl.VERSION)},
    webglViewport: [width, height],
    camera: {fov: camera.fov, position: camera.position.toArray(), target: [0, .76, -8], instances: matrices.length},
    webgl,
    canvas: {
      viewport: [repair.renderer.domElement.width, repair.renderer.domElement.height],
      baseline: oldBudget, expandedCoarse: repairedBudget, expandedFacesPerStone: faces,
      direct, colorAndNormalPixelParity,
    },
  };
  world.dispose();
}

run().catch(error => { globalThis.handoffError = error.stack; });
