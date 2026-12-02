import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, realpath, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, isAbsolute, relative, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {generateRock, ROCK_VERSION, SHARED_ROCK_SUPPORT} from '../../lab/rock-surface/rock.mjs';
import {encodeRockGLB} from '../../lab/rock-surface/export.mjs';
import {contactPlacement, evaluateContactProxy, evaluateSharedSupport} from './contact-proxy.mjs';

const {positionals, values} = parseArgs({
  allowPositionals: true,
  options: {playwright: {type: 'string'}, chrome: {type: 'string'}, revision: {type: 'string'},
    collision: {type: 'boolean'}, 'shared-support': {type: 'boolean'}},
});
const [checkoutArg, outputArg] = positionals;
if (positionals.length !== 2) {
  throw new Error('Usage: node verify-cajas.mjs <Cajas checkout> <output folder> [--revision commit] [--playwright module] [--chrome executable] [--collision] [--shared-support]');
}

const flight = 'experiments/flight';
const checkout = await realpath(checkoutArg);
const output = resolve(outputArg);
const corePaths = [
  'files.json', 'studio/dem-render.js', `${flight}/js/plant-geometry.js`, `${flight}/js/scenery.js`, `${flight}/js/world.js`,
  `${flight}/js/software-renderer.js`, `${flight}/vendor/three.module.js`,
  `${flight}/vendor/addons/loaders/GLTFLoader.js`,
];
const movementPaths = ['js/scenery.js', 'js/motion.js', 'js/flight-dynamics.js', 'vendor/three.core.js', 'vendor/three.module.js',
  'vendor/addons/loaders/GLTFLoader.js', 'vendor/addons/utils/BufferGeometryUtils.js'].map(file => `${flight}/${file}`);
const git = (...args) => execFileSync('git', ['-C', checkout, ...args], {encoding: 'utf8'}).trim();
const revision = git('rev-parse', 'HEAD');
if (values.revision) assert.equal(revision, git('rev-parse', values.revision), 'Cajas revision differs from requested pin');
const dirty = git('status', '--porcelain', '--', flight, 'files.json', 'studio/dem-render.js');
const nodeOnlyShared = values['shared-support'] && !values.playwright;
const modifiedInputs = nodeOnlyShared ? git('status', '--porcelain', '--', ...corePaths, ...movementPaths) : dirty;
assert.equal(modifiedInputs, '', 'Use a clean copy of the Cajas sources evaluated by this fixture.');
function checkOutput(path) {
  const location = relative(checkout, path);
  assert.ok(location.startsWith('..' + sep) || isAbsolute(location), 'Choose an output folder outside the Cajas checkout');
}
checkOutput(output);
// Resolve ancestors before creating missing directories so a parent symlink
// pointing back into the game cannot turn an output path into a game write.
async function outputLocation(path) {
  try {
    return await realpath(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const parent = resolve(path, '..');
    return resolve(await outputLocation(parent), relative(parent, path));
  }
}
checkOutput(await outputLocation(output));
await mkdir(output, {recursive: true});

const moduleFromGame = file => import(pathToFileURL(resolve(checkout, flight, file)).href);
const THREE = await moduleFromGame('vendor/three.module.js');
const {GLTFLoader} = await moduleFromGame('vendor/addons/loaders/GLTFLoader.js');
const {loadPlantGeometry} = await moduleFromGame('js/plant-geometry.js');
const {createRockSurface, createRockGeometry} = await moduleFromGame('js/scenery.js');
const loader = new GLTFLoader();
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const round = (value, digits = 5) => Number(value.toFixed(digits));

const placements = {
  center: [13, 100, 11],
  yaw: 0.51,
  scale: [0.83, 1.24, 1.07],
  burial: 0.12,
};
const matrix = contactPlacement(THREE, placements);

function verifyContact(geometry) {
  const floor = placements.center[1];
  const surface = createRockSurface({nx: 8, ny: 8, cell: 40});
  const stone = {form: 'split', geometry, matrix};
  surface.add(geometry, matrix, stone);
  assert.ok(surface.nearbyBoulders(13, 11, 4).has(stone));
  assert.equal(surface.heightAt(30, 34, floor), floor);
  const collider = surface.itemsNear(13, 11, 4)[0];
  const reference = new THREE.Mesh(geometry);
  reference.matrixWorld.copy(matrix);
  const cast = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  const hits = [];
  let largestError = 0, rockHits = 0;
  for (let j = -5; j <= 5; j++) {
    for (let i = -5; i <= 5; i++) {
      const x = placements.center[0] + i * 0.22, z = placements.center[2] + j * 0.22;
      const actual = surface.heightAt(x, z, floor);
      cast.ray.origin.set(x, floor + 8, z);
      const first = cast.intersectObject(reference, false)[0];
      const expected = Math.max(floor, first?.point.y ?? floor);
      largestError = Math.max(largestError, Math.abs(actual - expected));
      rockHits += Number(actual > floor);
      hits.push(actual - floor);
    }
  }
  reference.material.dispose();
  assert.ok(rockHits > 40, 'Footprint contact grid found too few rock hits');
  assert.ok(largestError < 0.0001, 'Cajas contact diverged from a ray cast of the same positioned triangles');
  const samples = [];
  for (let batch = 0; batch < 9; batch++) {
    let total = 0;
    const start = performance.now();
    for (let pass = 0; pass < 6; pass++) {
      for (let j = -5; j <= 5; j++) {
        for (let i = -5; i <= 5; i++) {
          total += surface.heightAt(placements.center[0] + i * 0.22, placements.center[2] + j * 0.22, floor);
        }
      }
    }
    if (batch > 1) samples.push((performance.now() - start) / (6 * 121) * 1000);
    assert.ok(total > floor);
  }
  samples.sort((a, b) => a - b);
  return {hits, rockHits, largestError: round(largestError, 8), upwardFaces: collider.faces.length,
    heightAtPivot: round(surface.heightAt(13, 11, floor) - floor),
    medianMicrosecondsPerQuery: round(samples[3], 2)};
}

const recipes = {
  woodland: {seed: 4477},
  heldOut: {seed: 12913, rounding: 0.24, jointDepth: 0.83, dampness: 0.69, exposure: 0.79},
};
const tiers = {coarse: 24, fine: 64};
const assets = new Map();
const results = {};
const contactComparisons = {};
for (const [recipe, options] of Object.entries(recipes)) {
  const contacts = {};
  results[recipe] = {};
  for (const [tier, resolution] of Object.entries(tiers)) {
    const rock = generateRock({...options, resolution});
    const bytes = encodeRockGLB(rock);
    const name = `${recipe}-${tier}.glb`;
    assets.set(name, bytes);
    await writeFile(resolve(output, name), bytes, {flag: 'wx'});
    const {scene, asset} = await loader.parseAsync(bytes.buffer, '');
    const mesh = scene.children[0];
    const geometry = mesh.geometry;
    geometry.computeBoundingBox();
    assert.ok(mesh.isMesh && mesh.material.vertexColors);
    assert.deepEqual(mesh.position.toArray(), [0, 0, 0]);
    assert.deepEqual(mesh.scale.toArray(), [1, 1, 1]);
    assert.deepEqual(mesh.quaternion.toArray(), [0, 0, 0, 1]);
    assert.equal(geometry.boundingBox.min.y, 0);
    assert.deepEqual(geometry.boundingBox.min.toArray(), rock.geometry.bounds.min);
    assert.deepEqual(geometry.boundingBox.max.toArray(), rock.geometry.bounds.max);
    assert.deepEqual(geometry.attributes.position.array, rock.geometry.positions);
    assert.deepEqual(geometry.attributes.normal.array, rock.geometry.normals);
    assert.deepEqual(geometry.attributes.color.array, rock.ecology.surface);
    assert.deepEqual(geometry.index.array, rock.geometry.indices);
    assert.equal(asset.extras.generatorVersion, ROCK_VERSION);
    assert.deepEqual(asset.extras.parameters, {...rock.geometry.params, ...rock.ecology.params});
    let maximumNormalError = 0, colorMin = 1, colorMax = 0;
    const normal = geometry.attributes.normal.array, color = geometry.attributes.color.array;
    for (let i = 0; i < normal.length; i += 3) {
      maximumNormalError = Math.max(maximumNormalError, Math.abs(1 - Math.hypot(normal[i], normal[i + 1], normal[i + 2])));
      colorMin = Math.min(colorMin, color[i], color[i + 1], color[i + 2]);
      colorMax = Math.max(colorMax, color[i], color[i + 1], color[i + 2]);
    }
    assert.ok(maximumNormalError < 1e-6 && colorMin >= 0 && colorMax <= 1 && colorMax > colorMin);
    const url = URL.createObjectURL(new Blob([bytes], {type: 'model/gltf-binary'}));
    try {
      const plant = await loadPlantGeometry(url);
      assert.deepEqual(plant.attributes.position.array, geometry.attributes.position.array);
      assert.deepEqual(plant.attributes.color.array, geometry.attributes.color.array);
      assert.deepEqual(plant.index.array, geometry.index.array);
      assert.equal(plant.hasAttribute('normal'), false, 'The flora loader changed its treatment of authored normals');
      const {hits, ...contact} = verifyContact(geometry);
      contacts[tier] = hits;
      results[recipe][tier] = {
        parameters: asset.extras.parameters,
        bytes: bytes.byteLength, sha256: sha256(bytes), triangles: geometry.index.count / 3,
        vertices: geometry.attributes.position.count, indexType: geometry.index.array.constructor.name,
        bounds: {min: geometry.boundingBox.min.toArray(), max: geometry.boundingBox.max.toArray()},
        dimensionsMeters: geometry.boundingBox.getSize(new THREE.Vector3()).toArray().map(value => round(value)),
        pivot: mesh.position.toArray(), nodeScale: mesh.scale.toArray(),
        colorRangeLinear: [round(colorMin), round(colorMax)], maximumNormalError: round(maximumNormalError, 8),
        contact,
      };
      plant.dispose();
    } finally {
      URL.revokeObjectURL(url);
      geometry.dispose();
      mesh.material.dispose();
    }
  }
  const delta = contacts.coarse.map((height, i) => Math.abs(height - contacts.fine[i]));
  const largestDifference = Math.max(...delta);
  const worst = delta.indexOf(largestDifference);
  contactComparisons[recipe] = {
    sampleCount: delta.length,
    maximumCoarseFineDifferenceMeters: round(largestDifference),
    meanCoarseFineDifferenceMeters: round(delta.reduce((sum, value) => sum + value, 0) / delta.length),
    samplesOverTenCentimeters: delta.filter(value => value > 0.10).length,
    largestDifferenceSite: {
      x: round(placements.center[0] + (worst % 11 - 5) * 0.22),
      z: round(placements.center[2] + (Math.floor(worst / 11) - 5) * 0.22),
      coarseAboveGround: round(contacts.coarse[worst]),
      fineAboveGround: round(contacts.fine[worst]),
    },
  };
}

const base = createRockGeometry('split');
const baseline = {triangles: base.attributes.position.count / 3, vertices: base.attributes.position.count};
base.dispose();
const report = {
  source: {revision, cleanFlightTree: !dirty, threeRevision: THREE.REVISION, generatorVersion: ROCK_VERSION,
    files: Object.fromEntries(await Promise.all(corePaths.map(async path => [path, sha256(await readFile(resolve(checkout, path)))])))},
  placements,
  baseline,
  results,
  contactComparisons,
  browser: null,
};

if (values.collision || values['shared-support']) {
  const motion = await moduleFromGame('js/motion.js');
  report.source.files[`${flight}/js/motion.js`] = sha256(await readFile(resolve(checkout, flight, 'js/motion.js')));
  const contact = {THREE, loader, createRockSurface, motion, assets, recipes, firstPlacement: placements};
  if (values.collision) report.collision = await evaluateContactProxy(contact);
  if (values['shared-support']) {
    const movementPin = 'ca75b3f80c323daa2617e9f687a5f7e441b68ab8';
    git('diff', '--exit-code', movementPin, revision, '--', ...movementPaths);
    const movementFiles = Object.fromEntries(await Promise.all(
      movementPaths.map(async path => [path, sha256(await readFile(resolve(checkout, path)))]),
    ));
    const sharedAssets = new Map(), exports = {};
    for (const [name, recipe] of Object.entries(recipes)) {
      exports[name] = {};
      for (const [tier, resolution] of Object.entries({coarse: SHARED_ROCK_SUPPORT.coarse, fine: SHARED_ROCK_SUPPORT.fine})) {
        const rock = generateRock({...recipe, resolution, support: SHARED_ROCK_SUPPORT.mode});
        const bytes = encodeRockGLB(rock);
        const file = `${name}-shared-${tier}.glb`;
        sharedAssets.set(file, bytes);
        exports[name][tier] = {file, bytes: bytes.byteLength, sha256: sha256(bytes), triangles: rock.geometry.indices.length / 3};
        await writeFile(resolve(output, file), bytes, {flag: 'wx'});
      }
    }
    report.sharedSupport = {movementPin, movementFiles, exports, ...await evaluateSharedSupport({...contact, sharedAssets})};
  }
}

if (values.playwright) {
  const {chromium} = await import(isAbsolute(values.playwright) ? pathToFileURL(values.playwright).href : values.playwright);
  const types = {'.js': 'text/javascript', '.json': 'application/json', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary',
    '.webp': 'image/webp', '.bin': 'application/octet-stream'};
  const manifest = new Set(JSON.parse(await readFile(resolve(checkout, 'files.json'), 'utf8')));
  const fixture = await readFile(new URL('./fixture.mjs', import.meta.url));
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const send = (type, bytes) => {
      res.writeHead(200, {'Content-Type': type, 'X-Content-Type-Options': 'nosniff'});
      res.end(bytes);
    };
    if (path === '/') return send('text/html; charset=utf-8', '<!doctype html><meta charset=utf-8><title>Cajas boulder handoff</title><body style="margin:0"><script type=module src="/fixture.mjs"></script>');
    if (path === '/fixture.mjs') return send('text/javascript', fixture);
    const name = path.slice(1);
    if (assets.has(name)) return send('model/gltf-binary', assets.get(name));
    const saved = path.startsWith('/game/') ? path.slice(5) : '';
    if (manifest.has(saved) && (saved.startsWith('/' + flight + '/') || saved === '/studio/dem-render.js') && types[extname(saved)]) {
      try {
        return send(types[extname(saved)], await readFile(resolve(checkout, '.' + saved)));
      } catch (error) {
        res.writeHead(error.code === 'ENOENT' ? 404 : 500);
        res.end();
        return;
      }
    }
    res.writeHead(path === '/favicon.ico' ? 204 : 404);
    res.end();
  });
  await new Promise((ok, fail) => server.listen(0, '127.0.0.1', ok).once('error', fail));
  let browser;
  try {
    browser = await chromium.launch({executablePath: values.chrome, args: ['--enable-unsafe-swiftshader']});
    const page = await browser.newPage({viewport: {width: 1050, height: 910}, deviceScaleFactor: 1});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${new URL(response.url()).pathname}`);
    });
    page.on('requestfailed', request => {
      if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(`${request.failure()?.errorText} ${new URL(request.url()).pathname}`);
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/`, {waitUntil: 'domcontentloaded'});
    try {
      await page.locator('main').waitFor({state: 'attached', timeout: 12_000});
      await page.waitForFunction(() => globalThis.handoff || globalThis.handoffError, undefined, {timeout: 90_000});
    } catch (error) {
      const stage = await page.evaluate(() => globalThis.handoffStage);
      throw new Error(`Browser handoff timed out at ${stage ?? 'module startup'}. ${errors.join(' | ')}`, {cause: error});
    }
    const outcome = await page.evaluate(() => ({report: globalThis.handoff, error: globalThis.handoffError}));
    assert.ok(!outcome.error, outcome.error);
    assert.deepEqual(errors, []);
    report.browser = outcome.report;
    report.browser.version = browser.version();
    const screenshot = await page.locator('main').screenshot();
    await writeFile(resolve(output, 'cajas-render-handoff.png'), screenshot, {flag: 'wx'});
  } finally {
    await browser?.close();
    server.close();
  }
}
await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
console.log(JSON.stringify({output, revision, tiers, contactComparisons, browser: report.browser}, null, 2));
