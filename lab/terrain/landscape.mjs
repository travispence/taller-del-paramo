import * as T from './cajas/experiments/flight/vendor/three.module.js';
import { createWorld } from './cajas/experiments/flight/js/world.js';
import { createRoutes } from './cajas/experiments/flight/js/routes.js';
import { makeHike } from './cajas/experiments/flight/js/expedition-route.js';
import { loadGroundTexture } from './cajas/experiments/flight/js/scenery.js';
import { makeFinish, terrainControls, lakeSelection } from './materials.mjs';
import { makeGround } from './cajas/experiments/flight/js/terrain/ground.js';
import { prepareTerrain } from './cajas/experiments/flight/js/terrain/detail.js';
import { liveLakes, livePlacements } from './live-lakes.mjs';
import { lakeField } from './lake-field.mjs';
import { appliedLevels, worldPool, style } from './model.mjs';
import { travel, cameraHeight, lakeView } from './travel.mjs';

// Same three fixed lighting rigs as Cajas Expedition. Both halves always
// share lighting, projection, heading and animation time.
export const light = {
  daylight: [0xb4ccd1, 0x96b8cd, 0xffedcf, 0x6e6444, 2.85, 1.87, [-6000,6000,-4000], 1.07, 1],
  golden: [0xc4b8a4, 0xa6b4bb, 0xffca84, 0x715838, 2.7, 1.6, [-9000,3000,2000], 1.02, .93],
  mist: [0xb7c6c8, 0xb2c4cc, 0xe4edf0, 0x62705b, .85, 2, [-6000,9000,-4000], 1.06, .62],
};
export function lighting(scene, world) {
  const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight();
  scene.add(hemi, sun, new T.AmbientLight(0xffffff, .15));
  let last;
  return sky => {
    if (sky === last) return;
    last = sky;
    const [fog, top, tint, ground, intensity, ambient, position, , distance] = light[sky];
    const far = 28000 * distance;
    scene.fog = new T.Fog(fog, far * (sky === 'mist' ? .12 : .34), far);
    scene.background = new T.Color(fog);
    hemi.color.setHex(top);
    hemi.groundColor.setHex(ground);
    hemi.intensity = ambient;
    sun.color.setHex(tint);
    sun.position.set(...position);
    sun.intensity = intensity;
    world.setAtmosphere(sky);
  };
}

export async function landscape(canvas, progress, notice) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!context) throw new Error('Terrain Studio needs WebGL 2. Enable hardware acceleration or try another browser.');
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    console.error(gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment));
    throw new Error('A landscape shader could not compile. Check the Cajas version and WebGL support.');
  };
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.setScissorTest(true);
  const camera = new T.PerspectiveCamera(65, 1, .35, 70000);
  const leftCamera = camera.clone(), rightCamera = camera.clone();
  const detailCamera = camera.clone();
  const finish = makeFinish(renderer);
  const textures = {};
  const routes = await fetch(new URL('./cajas/experiments/flight/data/routes.json', import.meta.url)).then(r => {
    if (!r.ok) throw new Error('Cajas route data unavailable. Check the neighboring checkout.');
    return r.json();
  });
  const motion = travel(makeHike(routes), notice);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const imagesReady = Promise.all(['aerial', 'satellite'].map(async key => {
    try { textures[key] = await loadGroundTexture(key); }
    catch { textures[key] = null; }
  }));
  let elapsed = 10, previousPilot, previousHeading, shores, lastFrame;
  const quality = canvas.clientWidth < 640 ? 'medium' : 'high';
  const pool = worldPool(async hillRelief => {
    const scene = new T.Scene();
    const groundFit = makeGround(hillRelief, lakeField);
    const world = await createWorld(scene, {
      hillRelief, groundFit, trailData: routes, withGroundImagery: true, withWildFlora: true,
      withFieldSites: true, withMappedReaches: true, withPlantTextures: true, onProgress: progress,
    });
    await imagesReady;
    if (!world.groundImageryAvailable) {
      for (const id of Object.keys(textures)) {
        textures[id]?.dispose();
        textures[id] = null;
      }
    }
    if (!world.terrainMaterial) {
      world.dispose();
      throw new Error('The Cajas checkout needs Terrain Studio support. Update both local projects.');
    }
    progress(92, 'Fitting the walking trails');
    const trails = createRoutes(world, routes, true);
    trails.configure({ osm: true, etapa: true, guides: false });
    scene.add(trails.group);
    const configure = terrainControls(world, textures);
    const levels = attachLakes(world, trails.group, groundFit.levels);
    // Both sides of a comparison share the same plan-view bank distances.
    const surface = prepareTerrain(world, renderer.capabilities.maxTextureSize, {levels, maps:shores});
    shores = surface.maps;
    const detail = surface.update;
    const water = world.waterGroup.getObjectByName('Mapped Cajas lakes');
    const highlight = lakeSelection(water, world.lakes);
    const illuminate = lighting(scene, world);
    world.setQuality(quality);
    return {
      scene, world, configure, illuminate, detail, water, highlight, levels,
      dispose() {
        trails.group.traverse(mesh => { mesh.geometry?.dispose(); mesh.material?.dispose(); });
        world.dispose();
        scene.clear();
        renderer.renderLists.dispose();
      },
    };
  });

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    const scale = Math.min(devicePixelRatio, 1.5, 1800 / clientWidth, 1200 / clientHeight);
    const w = Math.max(1, Math.round(clientWidth * scale)), h = Math.max(1, Math.round(clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    renderer.setViewport(0, 0, w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function update(entry, offsets, sky, dt, selected, snapshot) {
    const { world } = entry, p = motion.pilot;
    entry.levels.set(offsets);
    entry.illuminate(sky);
    camera.position.set(p.x, cameraHeight(p, world), p.z);
    camera.rotation.set(p.pitch, -p.heading, reduced.matches ? 0 : p.bank * .36, 'YXZ');
    camera.updateMatrixWorld();
    snapshot.copy(camera);
    entry.highlight(selected);
    renderer.toneMappingExposure = light[sky][7];
    entry.detail?.(camera);
    // Cajas tests camera clearance against the unshifted source terrain
    // when streaming grass, reeds and trees. Keep that relative height.
    const lift = entry.levels.sample(p.x,p.z);
    if (lift) {
      detailCamera.copy(camera);
      detailCamera.position.y -= lift;
      detailCamera.updateMatrixWorld();
    }
    world.update(dt, elapsed, lift ? detailCamera : camera, reduced.matches, p.mode === 'walk' ? 1 : 0);
    entry.levels.placements();
  }
  function paint(entry, settings, left, right, w, h) {
    renderer.setScissor(left, 0, right - left, h);
    entry.configure(settings);
    renderer.render(entry.scene, camera);
    finish.draw(settings, w, h, left, right);
  }
  function draw({ edit, reference, sky, split, solo, highlight, preview }, dt) {
    const b = pool.get(edit), a = split && pool.get(reference);
    const left = appliedLevels(reference), right = preview ?? appliedLevels(edit);
    const w = canvas.width, h = canvas.height;
    const cut = !a || solo === 'right' ? 0 : solo === 'left' ? w : Math.round(w * split);
    // Paused comparisons must keep the same clouds, grass and water ripples
    // as sliders move. A jump or turn still needs the game's detail refresh.
    if (motion.moving) elapsed += dt;
    else if (previousPilot !== motion.pilot || previousHeading !== motion.pilot.heading) elapsed += .1;
    else dt = 0;
    previousPilot = motion.pilot;
    previousHeading = motion.pilot.heading;
    // A stationary slider sweep should only touch the right side. Keep a
    // copy of the finished left pixels, including its style and lighting.
    // The previous camera is still available for picking on that side.
    const p = motion.pilot;
    const still = !motion.moving && cut>0 && cut<w;
    const key = still && [p.mode,p.x,p.y,p.z,p.heading,p.pitch,p.bank,sky,elapsed,highlight,w,h,cut].join('/');
    const reuse = still && lastFrame?.key===key && lastFrame.a===a &&
      lastFrame.reference===reference && lastFrame.right!==right;
    if (!reuse && a && cut > 0) {
      update(a, left, sky, dt, highlight, leftCamera);
      paint(a, reference, 0, cut, w, h);
      if (still) finish.freeze(w,h);
    }
    // Use the same multisample resolve on the first and subsequent frames.
    if (still) finish.replay(cut,w,h);
    if (cut < w) {
      if (reuse || a !== b || !cut || left !== right) {
        update(b, right, sky, a===b && cut ? 0 : dt, highlight, rightCamera);
      } else rightCamera.copy(leftCamera);
      paint(b, edit, cut, w, w, h);
    }
    lastFrame = { a, b, cut:cut/w, key, reference, left, right };
    const { world } = cut === w ? a : b;
    const { x, y, z } = camera.position;
    const base = Math.max(world.sampleHeight(x, z), world.sampleWaterLevel(x, z) ?? -Infinity);
    if (cut===w && a===b) b.levels.set(right);
    return { altitude: world.baseElevation + y, clearance: y - base };
  }

  // A split uses two full-width cameras with different possible ground
  // clearances. Pick against the one that painted this pixel, in CSS units.
  function pickLake(clientX, clientY) {
    if (!lastFrame) return;
    const rect = canvas.getBoundingClientRect();
    const u = (clientX-rect.left)/rect.width, v = (clientY-rect.top)/rect.height;
    if (u<0 || u>=1 || v<0 || v>=1) return;
    const left = u < lastFrame.cut, entry = left ? lastFrame.a : lastFrame.b;
    entry.levels.set(left ? lastFrame.left : lastFrame.right);
    try {
      return intersectLake(entry, left ? leftCamera : rightCamera, u, v);
    } finally {
      if (entry===lastFrame.b) entry.levels.set(lastFrame.right);
    }
  }
  function intersectLake({ world, water }, viewCamera, u, v) {
    const ray = new T.Raycaster();
    ray.setFromCamera({ x:2*u-1, y:1-2*v }, viewCamera);
    ray.near = viewCamera.near;
    const hit = ray.intersectObject(water, false)[0];
    if (!hit) return;
    // A water triangle behind a hillside or an island isn't selectable.
    // Ignore instanced vegetation and stones as they thin with distance.
    ray.far = hit.distance - .02;
    let blocked = false;
    world.terrainGroup.traverseVisible(mesh => {
      if (blocked || !mesh.isMesh || mesh.isInstancedMesh || mesh.geometry.isInstancedBufferGeometry) return;
      blocked = ray.intersectObject(mesh, false).length > 0;
    });
    if (blocked) return;
    const uv = water.geometry.attributes.lakeUv.getZ(hit.face.a);
    return world.lakes[Math.floor(uv * world.lakes.length)].sourceId;
  }

  // Render the style thumbnails from the same default camera.
  // No stored or uploaded photographs, and no additional WebGL contexts.
  function thumbnails(edit, targets) {
    const b = pool.get(edit);
    const w = Math.min(192, canvas.width), h = Math.min(96, canvas.height);
    renderer.setViewport(0, 0, w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    update(b, appliedLevels(edit), 'daylight', 0, null, rightCamera);
    for (const [id, target] of targets) {
      if (target.parentElement.disabled) continue;
      paint(b, style(id), 0, w, w, h);
      target.getContext('2d').drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, target.width, target.height);
    }
    resize();
  }
  function dispose() {
    pool.dispose();
    shores?.dispose();
    for (const texture of Object.values(textures)) texture?.dispose();
    finish.dispose();
    renderer.dispose();
  }
  function locateLake(world, id) {
    return lakeView(world, id, canvas.clientWidth / canvas.clientHeight);
  }
  return { pool, motion, resize, draw, pickLake, locateLake, thumbnails, dispose, textures };
}

// Bind the render buffers once. Stream chunks share a position attribute.
// A movable group such as the ford has a local frame and moves as a unit.
function attachLakes(world, routes, field) {
  const levels = liveLakes(world,field);
  const seen = new Set(), anchors = [], dynamic = [];
  const instances = livePlacements(levels);
  function terrain(geometry) {
    const { position } = geometry.attributes;
    const lift = new T.BufferAttribute(new Float32Array(position.count),1);
    geometry.setAttribute('studyLift',lift);
    return levels.bind(position,{lift});
  }
  function visit(object) {
    if (object.position.x || object.position.z) {
      anchors.push({ object, initial:object.position.y });
      return;
    }
    if (object.isInstancedMesh) {
      const matrix = object.instanceMatrix;
      if (matrix.usage===T.StaticDrawUsage && object.count===matrix.count) {
        levels.bind(matrix);
        if (object.boundingSphere) object.boundingSphere.radius += 100;
      } else dynamic.push(object);
    } else if (object.isMesh) {
      const { geometry } = object;
      const { position, lakeUv } = geometry.attributes;
      // Reserve enough vertical room for the full slider range, including
      // a move from the starting Charco study to its upper limit.
      if (geometry.boundingSphere) geometry.boundingSphere.radius += 100;
      if (geometry.boundingBox) {
        geometry.boundingBox.min.y -= 100;
        geometry.boundingBox.max.y += 100;
      }
      if (!seen.has(position)) {
        seen.add(position);
        if (object.material === world.terrainMaterial) terrain(geometry);
        else levels.bind(position,{lakeUv, skirt:!object.name});
      }
    }
    for (const child of object.children) visit(child);
  }
  const roots = [world.terrainGroup, world.waterGroup, world.vegetationGroup, routes];
  for (const group of roots) visit(group);
  let placed = 0;
  function placements() {
    if (!levels.revision) return;
    if (placed!==levels.revision) {
      for (const { object, initial } of anchors) {
        const p = object.position;
        p.y = initial + field.sample(p.x,p.z);
      }
      placed = levels.revision;
    }
    for (const mesh of dynamic) if (mesh.visible) instances(mesh);
  }
  return { set:levels.set, sample:field.sample, terrain, placements };
}
