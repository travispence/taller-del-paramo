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
staticFile('/lab/polylepis.html', html);
staticFile('/lab/polylepis-branching.html', html);
staticFile('/lab/polylepis-forest.html', html);
staticFile('/lab/polylepis-forest.css', css);
staticFile('/lab/polylepis-crossing.html', html);
staticFile('/lab/polylepis-crossing.css', css);
for (const part of ['crossing', 'timber', 'physics']) staticFile('/lab/polylepis-' + part + '.mjs', js);
route('/vendor/ammo/ammo.wasm.js', 'node_modules/three/examples/jsm/libs/ammo.wasm.js', js);
route('/vendor/ammo/ammo.wasm.wasm', 'node_modules/three/examples/jsm/libs/ammo.wasm.wasm', 'application/wasm');
staticFile('/lab/polylepis-workshop.css', css);
staticFile('/experiments/polylepis/best.json', 'application/json');
staticFile('/experiments/polylepis/renders/30/leaf-profiles.jpg', 'image/jpeg');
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
staticFile('/plant-studio.html', html);
staticFile('/plant-studio.js', js);
staticFile('/studio/styles.css', css);
staticFile('/studio/icons.svg', 'image/svg+xml');
for (const module of ['app', 'scenes', 'svg', 'nature-scenes', 'photo-scenes', 'dem-scene',
  'dem-render', 'weather-scenes', 'colibri-art', 'model-view', 'plant-growth']) {
  staticFile(`/studio/${module}.js`, js);
}
for (const module of ['plant_lsystem3d', 'plant_lsystem3d_plants']) {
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
for (const module of ['preview', 'preview-water', 'read-model']) {
  staticFile(`${tealPath}/${module}.js`, js);
}
staticFile(`${tealPath}/preview.css`, css);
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

  if (req.method === 'GET' && (pathname === tealPath || pathname === bearPath || pathname === '/lab')) {
    res.writeHead(308, { Location: `${pathname}/${search}` });
    res.end();
    return;
  }

  if (req.method === 'GET' && assets.has(pathname)) {
    const [file, type] = assets.get(pathname);
    try {
      send(res, 200, type, await readFile(new URL(file, import.meta.url)), pathname === '/lab/polylepis-crossing.html');
    } catch (error) {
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
