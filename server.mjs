import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { optimizeSvg, traceSvg, tracePresets } from './scripts/svg-tool.mjs';
import { examples } from './examples/catalog.js';
import { LSYSTEM_PLANTS } from './scripts/plant_lsystem3d_svg.mjs';
import { readSettings, writePlant } from './scripts/build-lsystem-plants.mjs';
import { plantSettings } from './scripts/plant_lsystem3d_plants.mjs';

const hostname = '127.0.0.1';
const port = Number(process.env.TALLER_PORT || 8788);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid TALLER_PORT.');

const bearPath = '/examples/wildlife/spectacled-bear-puya';
const tealPath = '/examples/wildlife/andean-teal';
const assets = new Map();
function route(url, file, type) {
  assets.set(url, [file, type]);
}
function staticFile(url, type) {
  route(url, url.slice(1), type);
}
const js = 'text/javascript; charset=utf-8';
const css = 'text/css; charset=utf-8';
const html = 'text/html; charset=utf-8';
route('/', 'studio/index.html', html);
route('/lab/', 'lab/index.html', html);
staticFile('/lab/index.html', html);
staticFile('/lab/learn.html', html);
// The local terrain lab shares the sibling game's public renderer and data.
// Keep the server usable without that checkout. Never mount a project directory.
const flight = '../cajas-expedition';
try {
  const files = JSON.parse(await readFile(new URL(flight + '/files.json', import.meta.url), 'utf8'));
  const types = { js, mjs: js, bin: 'application/octet-stream', json: 'application/json',
    glb: 'model/gltf-binary', gltf: 'model/gltf+json', webp: 'image/webp', md: 'text/plain; charset=utf-8' };
  const allow = [
    /^\/experiments\/flight\/data\/atmosphere\/(?:morning|inversion|ridge|storm|sunset)\.bin$/,
    /^\/experiments\/flight\/data\/east\/(?:valley\.json|(?:cells|shorelines|lake-surface)\.bin)$/,
    /^\/studio\/dem-render\.js$/,
    /^\/examples\/plants\/[\w-]+\/model\.glb$/,
    /^\/experiments\/flight\/(?:DATA-SOURCES\.md|botanical\/plants\.js)$/,
    /^\/experiments\/flight\/js\/(?:(?:taller-boulders|after-rain|terrain|vegetation|hydrology|montane|llaviucu|illincocha)\/)?[\w-]+\.m?js$/,
    /^\/experiments\/flight\/vendor\/procedural-animals\/src\/core\/(?:[\w-]+\/)*[\w-]+\.js$/,
    /^\/experiments\/flight\/vendor\/(?:addons\/[\w-]+\/[\w-]+|three\.(?:core|module))\.js$/,
    /^\/experiments\/flight\/data\/(?:aerial|satellite|scenery|routes|terrain|land-cover|lake-surface|shorelines|shore-bank-grades|after-rain|night-sky)\.\w+$/,
    /^\/experiments\/flight\/data\/(?:(?:flora|polylepis|field-props)\/[\w-]+\.\w+|field\/(?:zones|sites)\.bin)$/,
  ];
  for (const path of files) {
    if (/^\/experiments\/flight\/data\/field\/cuenca-photo-[a-f0-9]{12}\.webp$/.test(path)) {
      route('/lab/outcrops/'+path.split('/').pop(),flight+path,'image/webp');
    }
    if (!allow.some(pattern => pattern.test(path))) continue;
    const type = types[path.split('.').at(-1)];
    if (type) route('/lab/terrain/cajas' + path, flight + path, type);
  }
} catch (error) {
  if (error.code !== 'ENOENT') console.warn('Terrain Studio could not load the Cajas manifest.', error.message);
}

// Only expose named local review products. Never serve the raw survey or arbitrary files.
const review = '/lab/outcrops/';
const product = name => route(review+name,'output/outcrops/'+name,
  name.endsWith('.json') ? 'application/json' : 'image/jpeg');
for (const name of ['review.json','assessment.json','overview.jpg','relief.jpg']) product(name);
for(let i=0;i<12;i++) for(let j=0;j<11;j++) product(i+'-'+j+'.jpg');
for (const area of ['togllacocha','west','north','diablo']) {
  for (const level of ['current','rugged','fractured','dramatic']) {
    staticFile('/lab/mountains/views/'+area+'-'+level+'.jpg','image/jpeg');
  }
}
route('/lab/wetlands/study.json','output/wetlands/study.json','application/json');
route('/lab/wetlands/cover.bin','output/wetlands/cover.bin','application/octet-stream');
route('/lab/groves/study.json','output/groves/study.json','application/json');
route('/lab/groves/cover.bin','output/groves/cover.bin','application/octet-stream');
for(const sky of ['morning','inversion','ridge','storm','sunset']){
  for(const view of ['shore','ridge','clouds']){
    staticFile('/lab/atmosphere/views/'+sky+'-'+view+'.webp','image/webp');
  }
}
route('/lab/atmosphere/recent.bin','output/atmosphere/recent.bin','application/octet-stream');
const researchPages = {
  '/lab/atmosphere': ['studio.css','studio.mjs','viewer.mjs','observation.mjs','README.md'],
  '/lab/wetlands': ['wetlands.mjs','README.md'],
  '/lab/groves': ['groves.css','groves.mjs','README.md'],
  '/lab/mountains': ['views/stats.json','studio.css','studio.mjs','relief.mjs','landscape.mjs','README.md'],
  '/lab/outcrops': ['review.css','review.mjs','map.mjs','model.mjs','README.md'],
  '/lab/acoustic': ['studio.css', 'studio.mjs', 'sound.mjs', 'land.mjs', 'scene.mjs', 'README.md',
    'audio/field.wav', 'audio/wind.wav', 'audio/grass.wav', 'audio/brush.wav',
    'audio/water.wav', 'audio/lap.wav', 'audio/birds.wav', 'audio/reply.wav'],
  '/lab/terrain': ['studio.css', 'studio.mjs', 'model.mjs', 'lake-editor.mjs', 'lake-field.mjs', 'live-lakes.mjs', 'landscape.mjs', 'materials.mjs', 'travel.mjs', 'README.md'],
  '/lab/reed-patrol': ['flight.mjs', 'plate.mjs', 'study.mjs', 'study.css', 'README.md', 'patrol.webp'],
  '/lab/river-memory': ['river.css', 'study.mjs', 'memory.mjs', 'plate.mjs', 'README.md'],
  '/lab/after-rain': ['rain.css', 'view.mjs', 'basin.mjs', 'fields.mjs', 'bed.mjs', 'land.mjs',
    'surface.mjs', 'scene.mjs', 'tracer.mjs', 'flow.bin', 'README.md', 'ford.webp'],
  '/lab/puya-watch': ['watch.css', 'view.mjs', 'watch.mjs', 'scene.mjs', 'backdrop.mjs', 'bird.mjs',
    'README.md', 'sources.md', 'contact.webp', 'rig-check.webp'],
  '/lab/togllacocha': ['compare.css', 'compare.mjs', 'stations.mjs', 'water.mjs', 'survey.json',
    'channel-original.webp', 'channel-revised.webp', 'margins-original.webp', 'margins-revised.webp', 'margins-prior.webp', 'ridge.webp',
    'bend.mjs', 'render.mjs', 'basin.json', 'channel.webp', 'margins.webp', 'condor.webp', 'walk.webp', 'comparison.webp'],
  '/lab/llaviucu-boulders': ['viewer.mjs', 'placement.mjs', 'terrain.mjs', 'growth.mjs', 'study.css', 'study.md', 'erratic.webp', 'streambed.webp', 'comparison.webp', 'before.webp', 'after.webp', 'cover-before.webp', 'cover-after.webp', 'cover-comparison.webp'],
  '/lab/research': ['waves.css', 'previews/field-marks.webp', 'previews/upper-crown.webp', 'previews/boulder.webp',
    'previews/stream.webp', 'previews/reeds.webp', 'previews/teal.webp', 'previews/woodland.webp', 'previews/alignment.webp'],
  '/lab/field-notebook': ['notebook.css', 'notebook.mjs', 'records.mjs', 'comparison.mjs'],
  '/lab/field-notebook/local': ['intake.mjs', 'observation.mjs', 'intake.css'],
  '/lab/stream-reaches': ['reaches.css', 'viewer.mjs', 'reach.mjs', 'banks.mjs', 'scene.mjs', 'photos/turfTile.webp', 'photos/stoneTile.webp',
    'photos/steps.webp', 'photos/lip.webp', 'photos/mist.webp', 'photos/meander.webp',
    'photos/sheet.webp', 'photos/bank.webp', 'photos/moss.webp', 'photos/valley.webp'],
  '/lab/drainage': ['drainage.css', 'routing.mjs', 'study.mjs', 'study.md', 'channel.mjs', 'mapped-reach.json',
    'evidence/accumulation-desktop.jpg', 'evidence/directions-desktop.jpg', 'evidence/accumulation-phone.jpg',
    'evidence/mapped-west.jpg', 'evidence/mapped-northwest.jpg', 'evidence/mapped-phone.jpg'],
  '/lab/inlet': ['study.css', 'ui.mjs', 'scene.mjs', 'model.mjs', 'preset-v1.json', 'notebook-fitted-v1-483.webp',
    'transect.mjs', 'transect-study.md', 'transect-evidence/photo-desktop.jpg', 'transect-evidence/fitted-desktop.jpg',
    'transect-evidence/independent-desktop.jpg', 'transect-evidence/fitted-phone.jpg'],
  '/lab/fungi': ['studio.css', 'view.mjs', 'model.mjs', 'export.mjs', 'mount.mjs', 'hosts.mjs', 'bank-substrate.mjs', 'references/red-litter.webp', 'references/brown-ground.webp', 'references/pale-wood.webp', 'references/field-comparison.webp', 'references/ground-comparison.webp', 'references/stem-comparison.webp'],
  '/lab/rock-surface': ['styles.css', 'view.mjs', 'rock.mjs', 'rock.worker.mjs', 'mineral-grain.mjs', 'export.mjs',
    'references/01-stream-boulder.webp', 'references/02-lake-shoulder.webp',
    'references/03-silver-hillside.webp', 'references/04-rock-crevice.webp',
    'references/05-foggy-scree.webp', 'references/06-upland-boulder.webp',
    'references/07-mossy-perch.webp', 'references/08-exposed-ridge.webp'],
  '/experiments/gynoxys': ['preview.css', 'viewer.mjs', 'preset.mjs', 'README.md', 'compact-terminal-v1-8127.glb',
    'renders/8127-whole-baseline.webp', 'renders/8127-whole-candidate.webp',
    'renders/8127-shoots-baseline.webp', 'renders/8127-shoots-candidate.webp',
    'renders/9473-whole-baseline.webp', 'renders/9473-whole-candidate.webp',
    'renders/9473-shoots-baseline.webp', 'renders/9473-shoots-candidate.webp'],
  '/experiments/puya': ['preview.css', 'viewer.mjs', 'render.mjs', 'preset.mjs', 'detail-review.mjs',
    'woodland.html', 'woodland.css', 'woodland.mjs', 'woodland-scene.mjs', 'walk-path.mjs',
    'README.md', 'detail-2611.webp', 'detail-7319.webp', 'notebook-estrellascocha-wool-v1-2611.webp'],
};
const researchTypes = { html, css, mjs: js, wav: 'audio/wav', json: 'application/json', md: 'text/plain; charset=utf-8',
  bin: 'application/octet-stream',
  jpg: 'image/jpeg', webp: 'image/webp', glb: 'model/gltf-binary' };
staticFile('/CREDITS.md', researchTypes.md);
staticFile('/experiments/rock-handoff/shared-support.webp', researchTypes.webp);
staticFile('/experiments/rock-handoff/terrain-contact.webp', researchTypes.webp);
for (const [path, files] of Object.entries(researchPages)) {
  route(path + '/', path.slice(1) + '/index.html', html);
  staticFile(path + '/index.html', html);
  for (const file of files) staticFile(path + '/' + file, researchTypes[file.split('.').pop()]);
}
staticFile('/lab/polylepis.html', html);
staticFile('/lab/polylepis-branching.html', html);
staticFile('/lab/polylepis-forest.html', html);
staticFile('/lab/polylepis-forest.css', css);
staticFile('/lab/polylepis-crossing.html', html);
staticFile('/lab/polylepis-crossing.css', css);
for (const part of ['crossing', 'timber', 'physics']) staticFile('/lab/polylepis-' + part + '.mjs', js);
staticFile('/vendor/ammo/ammo.wasm.js', js);
staticFile('/vendor/ammo/ammo.wasm.wasm', 'application/wasm');
staticFile('/lab/polylepis-workshop.css', css);
staticFile('/experiments/polylepis/best.json', 'application/json');
staticFile('/experiments/polylepis/renders/30/leaf-profiles.jpg', 'image/jpeg');
staticFile('/experiments/polylepis/renders/39-forks/elbow-5113-upper-crown.jpg', 'image/jpeg');
staticFile('/experiments/polylepis/references/field-01-bark-swatches.webp', 'image/webp');
for (let i = 1; i <= 6; i++) {
  staticFile(`/experiments/polylepis/references/field-0${i}.webp`, 'image/webp');
}
for (const part of ['workshop', 'worker', 'canvas', 'field', 'wood', 'bark', 'leaves', 'grove', 'trail', 'forest']) {
  staticFile(`/lab/polylepis-${part}.mjs`, js);
}
staticFile('/lab/polylepis-study.mjs', js);
staticFile('/lab/polylepis-view.mjs', js);
staticFile('/lab/polylepis-trunks.json', 'application/json');
staticFile('/lab/lab.mjs', js);
staticFile('/lab/experiments.mjs', js);
staticFile('/lab/community-habitat.mjs', js);
staticFile('/lab/community-view.mjs', js);
staticFile('/lab/community-study.md', researchTypes.md);
for (const view of ['synthetic-desktop', 'toreadora-desktop', 'toreadora-phone']) {
  staticFile(`/lab/community-evidence/${view}.jpg`, researchTypes.jpg);
}
staticFile('/plant-studio.html', html);
staticFile('/index.html', html);
staticFile('/collection.html', html);
staticFile('/collection.js', js);
staticFile('/site-nav.css', css);
staticFile('/workshop-nav.js', js);
staticFile('/plant-studio.js', js);
staticFile('/studio/styles.css', css);
staticFile('/studio/icons.svg', 'image/svg+xml');
for (const module of ['app', 'scenes', 'svg', 'nature-scenes', 'photo-scenes', 'dem-scene',
  'dem-render', 'weather-scenes', 'colibri-art', 'model-view', 'plant-growth']) {
  staticFile(`/studio/${module}.js`, js);
}
for (const module of ['plant_lsystem3d', 'plant_lsystem3d_plants', 'seeded-random']) {
  staticFile(`/scripts/${module}.mjs`, js);
}
for (const module of ['three.core.js', 'three.module.js']) {
  route(`/vendor/three/${module}`, `node_modules/three/build/${module}`, js);
}
staticFile('/examples/catalog.js', js);
staticFile('/examples/plants/sprite.svg', 'image/svg+xml');
staticFile('/examples/dem-scenes/cajas/terrain.json', 'application/json');
staticFile(`${bearPath}/encounter.js`, js);
route(`${bearPath}/`, `${bearPath.slice(1)}/index.html`, html);
route(`${tealPath}/`, `${tealPath.slice(1)}/index.html`, html);
for (const module of ['preview', 'preview-water', 'landing', 'read-model', 'group', 'group-scene']) {
  staticFile(`${tealPath}/${module}.js`, js);
}
staticFile(`${tealPath}/preview.css`, css);
staticFile(`${tealPath}/group.html`, html);
staticFile(`${tealPath}/group.css`, css);
staticFile(`${tealPath}/group-motion.mjs`, js);
staticFile(`${tealPath}/group-poster.webp`, researchTypes.webp);
staticFile(`${tealPath}/group-sequence.webp`, researchTypes.webp);
staticFile(`${tealPath}/landing-study.webp`, 'image/webp');
staticFile(`${tealPath}/andean-teal.glb`, 'model/gltf-binary');

for (const example of examples) {
  assets.set(example.url, [example.url.slice(1), 'image/svg+xml']);
  if (example.reference) assets.set(example.reference.url, [example.reference.url.slice(1), 'image/webp']);
  if (example.data) assets.set(example.data, [example.data.slice(1), 'application/octet-stream']);
  if (example.model) assets.set(example.model, [example.model.slice(1), 'model/gltf-binary']);
  for (const { url } of example.insects ?? []) assets.set(url, [url.slice(1), 'image/svg+xml']);
}

function send(res, code, contentType, body, wasm=false) {
  res.writeHead(code, {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': (wasm ? "script-src 'self' 'wasm-unsafe-eval'; " : "") + "default-src 'self'; img-src 'self' blob:; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'",
  });
  res.end(body);
}

async function readBody(request, limit) {
  if (Number(request.headers['content-length']) > limit) throw new Error('The input is too large.');
  const parts = [];
  let size = 0;
  for await (const part of request.iterator({ destroyOnReturn: false })) {
    size += part.length;
    if (size > limit) {
      request.resume();
      throw new Error('The input is too large.');
    }
    parts.push(part);
  }
  return Buffer.concat(parts);
}

function isTraceablePng(input) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (input.length < 24 || !input.subarray(0, 8).equals(signature) ||
      input.subarray(12, 16).toString() !== 'IHDR') return false;
  const width = input.readUInt32BE(16);
  const height = input.readUInt32BE(20);
  return width > 0 && height > 0 && width <= 720 && height <= 720;
}

createServer(async (req, res) => {
  const origin = `http://${hostname}:${port}`;
  const { pathname, search, searchParams } = new URL(req.url, origin);

  if (req.headers.host !== `${hostname}:${port}` && req.headers.host !== `localhost:${port}`) {
    send(res, 403, 'text/plain', 'Open this tool on localhost.');
    return;
  }

  if (req.method === 'GET' && (pathname === tealPath || pathname === bearPath || pathname === '/lab' || Object.hasOwn(researchPages, pathname))) {
    res.writeHead(308, { Location: `${pathname}/${search}` });
    res.end();
    return;
  }

  if (req.method === 'GET' && assets.has(pathname)) {
    const [file, type] = assets.get(pathname);
    try {
      const bytes = await readFile(new URL(file, import.meta.url));
      send(res, 200, type, bytes, pathname === '/lab/polylepis-crossing.html');
    } catch (error) {
      if(pathname==='/lab/atmosphere/recent.bin' && error.code==='ENOENT'){
        res.writeHead(204,{'Cache-Control':'no-store'});
        res.end();
        return;
      }
      console.error(error.message);
      send(res, 500, 'text/plain', 'Could not read this studio asset.');
    }
    return;
  }

  // Plant growth settings for the 3-D L-system plants: read them, or save them and
  // regrow the plant's master.svg and model.glb (scripts/build-lsystem-plants.mjs).
  const plantMatch = pathname.match(/^\/api\/plants\/([a-z0-9-]+)$/);
  if (plantMatch && ['GET', 'POST'].includes(req.method)) {
    const plant = LSYSTEM_PLANTS.find(entry => entry.id === plantMatch[1]);
    if (!plant) {
      send(res, 404, 'text/plain', 'Unknown plant.');
      return;
    }
    if (req.method === 'POST' && req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) {
      send(res, 403, 'text/plain', 'Open the studio to use this operation.');
      return;
    }
    try {
      if (req.method === 'GET') {
        send(res, 200, 'application/json', JSON.stringify({ settings: plantSettings(plant.model, readSettings(plant)) }));
      } else {
        const { settings } = JSON.parse((await readBody(req, 16 * 1024)).toString('utf8'));
        const files = writePlant(plant, settings ?? {});
        send(res, 200, 'application/json', JSON.stringify({ settings: files.settings, isDefault: files.isDefault, stats: files.stats }));
      }
    } catch (error) {
      send(res, 422, 'text/plain; charset=utf-8', error.message);
    }
    return;
  }

  if (req.method === 'POST' && ['/api/trace', '/api/optimize'].includes(pathname)) {
    if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) {
      send(res, 403, 'text/plain', 'Open the studio to use this operation.');
      return;
    }
    try {
      if (pathname === '/api/trace') {
        const preset = searchParams.get('preset') || 'balanced';
        const png = await readBody(req, 3 * 1024 * 1024);
        if (!isTraceablePng(png) || !Object.hasOwn(tracePresets, preset)) {
          throw new Error('Tracing requires a PNG up to 720 px per side and a supported preset.');
        }
        send(res, 200, 'image/svg+xml', traceSvg(png, preset));
      } else {
        const input = await readBody(req, 3 * 1024 * 1024);
        send(res, 200, 'image/svg+xml', optimizeSvg(input.toString('utf8')));
      }
    } catch (error) {
      send(res, 422, 'text/plain; charset=utf-8', error.message);
    }
    return;
  }

  send(res, 404, 'text/plain', 'Page not found.');
}).listen(port, hostname, () => console.log(`Taller del Páramo at http://${hostname}:${port}/`));
