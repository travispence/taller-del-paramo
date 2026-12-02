import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile, realpath} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {contactPlacement} from './contact-proxy.mjs';
import {generateRock, SHARED_ROCK_SUPPORT} from '../../lab/rock-surface/rock.mjs';
import {encodeRockGLB} from '../../lab/rock-surface/export.mjs';

const [checkoutArg, pin] = process.argv.slice(2);
assert.ok(checkoutArg && pin, 'Usage: node verify-terrain-contact.mjs <Cajas checkout> <Cajas revision>');
const checkout = await realpath(checkoutArg);
const flight = new URL('experiments/flight/', pathToFileURL(checkout + '/'));
const git = (...args) => execFileSync('git', ['-C', checkout, ...args], {encoding: 'utf8'}).trim();
const revision = git('rev-parse', 'HEAD');
assert.equal(revision, git('rev-parse', pin), 'Use the requested Cajas revision.');
assert.equal(git('status', '--porcelain', '--', 'experiments/flight'), '', 'Use clean Cajas flight files.');
const moduleFromGame = name => import(new URL(name, flight));
const THREE = await moduleFromGame('vendor/three.module.js');
const {GLTFLoader} = await moduleFromGame('vendor/addons/loaders/GLTFLoader.js');
const {createRockSurface} = await moduleFromGame('js/scenery.js');
const {createWorld} = await moduleFromGame('js/world.js');
const {createPilot, advancePilot, HIKER_PACE} = await moduleFromGame('js/motion.js');
const {makeHike, HIKE} = await moduleFromGame('js/expedition-route.js');

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const round = (value, digits = 5) => Number(value.toFixed(digits));
const hashedInputs = {};
async function load(name) {
  const bytes = await readFile(new URL(name, flight));
  hashedInputs[name] = hash(bytes);
  return bytes;
}
for (const name of ['js/world.js', 'js/scenery.js', 'js/shoreline.js', 'js/motion.js', 'js/expedition-route.js', 'js/flight-dynamics.js']) await load(name);
const assets = new Map([
  ['terrain.json', 'data/terrain.json'], ['terrain.bin', 'data/terrain.bin'],
  ['shorelines.json', 'data/shorelines.json'], ['lake-surface.bin', 'data/lake-surface.bin'],
  ['scenery.json', 'data/scenery.json'], ['land-cover.bin', 'data/land-cover.bin'],
  ['sites.json', 'data/field/sites.json'], ['zones.bin', 'data/field/zones.bin'],
]);
globalThis.fetch = async url => {
  const target = assets.get(new URL(url).pathname.split('/').at(-1));
  assert.ok(target, 'Unexpected fixture asset request.');
  return new Response(await load(target));
};
const routes = JSON.parse(await load('data/routes.json'));
const hike = makeHike(routes);
const world = await createWorld(new THREE.Scene(), {trailData: routes, withPlantTextures: false, withFieldSites: true});
const loader = new GLTFLoader();
const recipe = {seed: 4477, support: SHARED_ROCK_SUPPORT.mode};
const glbHashes = {};

async function visualTier(name, resolution) {
  const generated = generateRock({...recipe, resolution});
  const bytes = encodeRockGLB(generated);
  glbHashes[name] = hash(bytes);
  const {scene} = await loader.parseAsync(bytes.buffer, '');
  const mesh = scene.children[0];
  assert.deepEqual(mesh.position.toArray(), [0, 0, 0]);
  assert.deepEqual(mesh.scale.toArray(), [1, 1, 1]);
  assert.deepEqual(mesh.quaternion.toArray(), [0, 0, 0, 1]);
  mesh.material.dispose();
  mesh.geometry.computeBoundingBox();
  return {mesh: generated.geometry, geometry: mesh.geometry};
}
const coarse = await visualTier('coarse', SHARED_ROCK_SUPPORT.coarse);
const fine = await visualTier('fine', SHARED_ROCK_SUPPORT.fine);
assert.deepEqual(fine.geometry.boundingBox, coarse.geometry.boundingBox);
const proxy = new THREE.BufferGeometry();
proxy.setAttribute('position', new THREE.BufferAttribute(coarse.mesh.positions, 3));
proxy.setIndex(new THREE.BufferAttribute(coarse.mesh.indices, 1));
proxy.computeBoundingBox();

const footprintStep = .10;
const footprintRadius = 1.80;
const offsetFromTrail = 1.17;
const gapThreshold = .20;
const decisionTolerance = 1e-4;
const walkHalfDistance = 2.475;
const sampleGroundDelta = .02;
const eyeHeight = 1.85;
const terrainMeshes = world.terrainGroup.children.filter(object => object.name.startsWith('Terrain '));
assert.ok(terrainMeshes.length > 0, 'Expected the real Cajas terrain render meshes.');
const candidates = [
  {label: 'Gentle late approach', distance: 928},
  {label: 'Steep mid-route traverse', distance: 696},
];
const place = (origin, direction, delta) => [origin[0] + direction[0] * delta, origin[1] + direction[1] * delta];
const coords = point => [point.x, point.z];

function unit(from, to) {
  const distance = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return [(to[0] - from[0]) / distance, (to[1] - from[1]) / distance];
}

function walk(sampleHeight, from, to) {
  const direction = unit(from, to);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const pilot = createPilot();
  Object.assign(pilot, {mode: 'walk', x: from[0], z: from[1], heading: Math.atan2(direction[0], -direction[1])});
  const fixture = {width: world.width, depth: world.depth, sampleWater: world.sampleWater, sampleHeight};
  const pace = HIKER_PACE.walk * pilot.walkPace;
  const track = [[0, sampleHeight(...from)]];
  let count = 0;
  while (pilot.distance < length - 1e-7 && !pilot.walkingBlocked) {
    assert.ok(++count < 100, 'Guided motion did not progress.');
    advancePilot(pilot, {forward: 1, guided: true}, Math.min(.05, (length - pilot.distance) / pace), fixture);
    track.push([pilot.distance, pilot.y - eyeHeight]);
  }
  return {
    reached: pilot.distance >= length - 1e-7,
    stopped: pilot.walkingBlocked,
    meters: round(pilot.distance),
    end: coords(pilot).map(value => round(value)),
    track: track.map(point => point.map(value => round(value))),
  };
}

function installedSurface(geometry, matrix) {
  const surface = createRockSurface(world.meta);
  surface.add(geometry, matrix, {geometry, matrix});
  return (x, z) => surface.heightAt(x, z, world.sampleBase(x, z));
}

function placeSite(candidate) {
  const onTrail = coords(hike.at(candidate.distance));
  const fromTrail = coords(hike.at(candidate.distance - walkHalfDistance));
  const toTrail = coords(hike.at(candidate.distance + walkHalfDistance));
  const tangent = unit(fromTrail, toTrail);
  const left = [-tangent[1], tangent[0]];
  const crossGrade = (world.sampleBase(...place(onTrail, left, 2)) - world.sampleBase(...place(onTrail, left, -2))) / 4;
  const downslope = left.map(value => (-Math.sign(crossGrade) || 1) * value);
  const xz = place(onTrail, downslope, offsetFromTrail);
  const ground = world.sampleBase(...xz);
  const pose = {center: [xz[0], ground, xz[1]], yaw: Math.atan2(-downslope[1], downslope[0]) + .51,
    scale: [.83, 1.24, 1.07], burial: .12};
  const matrix = contactPlacement(THREE, pose);
  const surfaces = {
    terrain: world.sampleBase,
    collider: installedSurface(proxy, matrix),
    coarse: installedSurface(coarse.geometry, matrix),
    fine: installedSurface(fine.geometry, matrix),
  };
  const stone = new THREE.Mesh(coarse.geometry, new THREE.MeshBasicMaterial({side: THREE.DoubleSide}));
  stone.matrixWorld.copy(matrix);
  const bounds = coarse.geometry.boundingBox.clone().applyMatrix4(matrix);
  const down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0), origin = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  function shell(x, z) {
    ray.set(origin.set(x, bounds.max.y + 1, z), down);
    const top = ray.intersectObject(stone, false)[0]?.point.y;
    if (top === undefined) return null;
    ray.set(origin.set(x, bounds.min.y - 1, z), up);
    return [ray.intersectObject(stone, false)[0].point.y, top];
  }
  const sweep = {samples: 0, intersecting: 0, buried: 0, clearUnder: 0, maxBuriedDepth: 0, maxGap: 0,
    maxCoreGap: 0, reportedGap: null, coreSamples: 0, maxVisualHeightDelta: 0, maxRayTopDelta: 0, supportMismatches: 0,
    waterSamples: 0, nativeHits: 0};
  const samplesEachSide = Math.round(footprintRadius / footprintStep);
  for (let row = -samplesEachSide; row <= samplesEachSide; row++) for (let col = -samplesEachSide; col <= samplesEachSide; col++) {
    const x = xz[0] + col * footprintStep, z = xz[1] + row * footprintStep;
    const h = world.sampleBase(x, z);
    const contact = surfaces.collider(x, z);
    for (const tier of ['coarse', 'fine']) {
      const top = surfaces[tier](x, z);
      sweep.maxVisualHeightDelta = Math.max(sweep.maxVisualHeightDelta, Math.abs(top - contact));
      sweep.supportMismatches += Number((top > h + decisionTolerance) !== (contact > h + decisionTolerance));
    }
    sweep.waterSamples += Number(world.sampleWater(x, z));
    sweep.nativeHits += Number(world.sampleHeight(x, z) > h + decisionTolerance);
    const span = shell(x, z);
    if (!span) continue;
    sweep.samples++;
    const [bottom, top] = span;
    sweep.maxRayTopDelta = Math.max(sweep.maxRayTopDelta, Math.abs(Math.max(top, h) - contact));
    const gap = bottom - h;
    if (gap > sampleGroundDelta) sweep.clearUnder++;
    else if (top < h - sampleGroundDelta) sweep.buried++;
    else sweep.intersecting++;
    sweep.maxBuriedDepth = Math.max(sweep.maxBuriedDepth, h - top);
    if (gap > sweep.maxGap) {
      sweep.maxGap = gap;
      sweep.reportedGap = [round(x - xz[0]), round(z - xz[1])];
    }
    if (Math.hypot(x - xz[0], z - xz[1]) <= .5) {
      sweep.coreSamples++;
      sweep.maxCoreGap = Math.max(sweep.maxCoreGap, gap);
    }
  }
  assert.equal(sweep.supportMismatches, 0);
  assert.ok(sweep.maxVisualHeightDelta < decisionTolerance);
  assert.ok(sweep.maxRayTopDelta < decisionTolerance, 'Collider differs from the visible ray-cast top.');
  assert.equal(sweep.waterSamples, 0, 'The selected area covers lake cells.');
  assert.equal(sweep.nativeHits, 0, 'A native obstacle is present in the sampled area.');
  const crossFrom = place(xz, downslope, -walkHalfDistance), crossTo = place(xz, downslope, walkHalfDistance);
  const bypass = place(xz, tangent, 1.75);
  const sections = {
    tread: [fromTrail, toTrail],
    'upper-to-lower edge': [crossFrom, crossTo],
    'lower-to-upper edge': [crossTo, crossFrom],
    bypass: [place(bypass, downslope, -walkHalfDistance), place(bypass, downslope, walkHalfDistance)],
  };
  const outcomes = {};
  for (const [name, points] of Object.entries(sections)) {
    const walkResults = Object.fromEntries(Object.entries(surfaces).map(([label, surface]) => [label, walk(surface, ...points)]));
    assert.equal(walkResults.terrain.reached, true, 'Terrain alone did not complete the selected crossing.');
    assert.deepEqual(walkResults.fine, walkResults.collider);
    assert.deepEqual(walkResults.coarse, walkResults.collider);
    outcomes[name] = {section: points.map(point => point.map(value => round(value))), ...walkResults};
  }
  const treadMidpoint = place(fromTrail, tangent, Math.hypot(toTrail[0] - fromTrail[0], toTrail[1] - fromTrail[1]) / 2);
  const maxTreadOffset = Math.max(...Array.from({length: 17}, (_, step) => {
    const fraction = step / 16;
    const [x, z] = fromTrail.map((coord, index) => coord + (toTrail[index] - coord) * fraction);
    return hike.nearest({x, z}).distance;
  }));
  assert.ok(maxTreadOffset < .08, 'The tread walk shortcuts a major bend.');
  const terrainRayError = Math.max(...[fromTrail, onTrail, toTrail, crossFrom, xz, crossTo].map(([x, z]) => {
    ray.set(origin.set(x, 3000, z), down);
    const hit = ray.intersectObjects(terrainMeshes, false)[0];
    assert.ok(hit, 'A test path is outside the rendered terrain.');
    return Math.abs(hit.point.y - world.sampleBase(x, z));
  }));
  assert.ok(terrainRayError < .02, 'Flight ground sampling changed relative to the terrain mesh.');
  const profile = Array.from({length: 401}, (_, step) => {
    const along = -walkHalfDistance + 2 * walkHalfDistance * step / 400;
    const point = place(xz, downslope, along);
    const relative = y => round(y - ground);
    return {along: round(along), ground: relative(world.sampleBase(...point)),
      shell: shell(...point)?.map(relative) ?? null};
  });
  stone.material.dispose();
  const geo = world.worldToGeo(...xz);
  const alongGrade = (world.sampleBase(...toTrail) - world.sampleBase(...fromTrail)) / outcomes.tread.terrain.meters;
  return {
    ...candidate, totalRouteMeters: HIKE.start + candidate.distance,
    placement: pose, gridCenter: [round((xz[0] + world.width / 2) / world.meta.cell), round((world.depth / 2 - xz[1]) / world.meta.cell)],
    altitude: round(ground + world.baseElevation), geo, alongGrade: round(alongGrade), crossGrade: round(crossGrade),
    treadMidpoint: treadMidpoint.map(value => round(value)), maxTreadOffset: round(maxTreadOffset),
    terrainRayError, footprint: sweep, walks: outcomes, profile,
    passesPilotGate: outcomes.tread.collider.reached && outcomes.bypass.collider.reached,
    passesSeatScreen: sweep.intersecting > 0 && sweep.maxCoreGap <= gapThreshold,
  };
}
try {
  const sites = candidates.map(placeSite);
  assert.ok(Math.abs(sites[1].crossGrade) >= Math.abs(sites[0].crossGrade) + .3);
  console.log(JSON.stringify({
    revision, hashedInputs: Object.fromEntries(Object.entries(hashedInputs).sort(([a], [b]) => a.localeCompare(b))),
    glbHashes, recipe, route: HIKE.routeId,
    convention: 'Public flight height field and its current interpolation, X east, negative Z north, Y altitude minus 3000 m',
    geometryGate: {decisionTolerance, footprintStep, footprintRadius, sampleGroundDelta, offsetFromTrail, gapThreshold},
    walkGate: {tread: 'complete', bypass: 'complete', dtMax: .05, walkMetersPerSecond: HIKER_PACE.walk * HIKER_PACE.initial},
    sites,
  }, null, 2));
} finally {
  proxy.dispose();
  coarse.geometry.dispose();
  fine.geometry.dispose();
  world.dispose();
}
