// Render Cajas DEM views to standalone SVGs, with a contact sheet, outside the Workbench.
//
//   node tools/render-seeds.mjs [overlook|shore] seed [seed ...]
//   node tools/render-seeds.mjs shore 230 5 31337
//   node tools/render-seeds.mjs overlook random 8      (eight random seeds)
//
// Writes out/<mode>-<seed>.svg and out/index.html. Each SVG is self-contained and animates
// when opened in a browser; it uses the plant symbols already stored in the template.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { composeView, decodeTerrain, demMotion, seededRandom } from '../studio/dem-render.js';

const here = new URL('../', import.meta.url);
const [mode = 'overlook', ...args] = process.argv.slice(2);
if (!['overlook', 'shore'].includes(mode)) throw new Error('The first argument is overlook or shore.');
const seeds = args[0] === 'random'
  ? Array.from({ length: Number(args[1] ?? 6) }, () => Math.floor(Math.random() * 4294967296))
  : args.map(Number);
if (!seeds.length || seeds.some(seed => !Number.isInteger(seed) || seed < 0)) throw new Error('Give one or more whole-number seeds.');

const folder = new URL('examples/dem-scenes/cajas/', here);
const template = await readFile(new URL(mode === 'shore' ? 'shore.svg' : 'master.svg', folder), 'utf8');
const metaText = template.match(/<metadata id="dem-meta">([\s\S]*?)<\/metadata>/)[1];
const buffer = await readFile(new URL('terrain.bin', folder));
const terrain = decodeTerrain(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength), JSON.parse(metaText));
const head = template.slice(0, template.indexOf('<g id="dem-view">')).replace(/<metadata id="dem-meta">[\s\S]*?<\/metadata>/, '');

const out = new URL('out/', here);
await mkdir(out, { recursive: true });
const cards = [];
for (const seed of seeds) {
  const started = performance.now();
  const view = composeView(terrain, seededRandom(seed), mode);
  const svg = `${head.replace(/(<desc id="description">)[^<]*/, `$1${view.summary}`)}${view.markup}\n<style>${demMotion}</style>\n</svg>\n`;
  const name = `${mode}-${seed}.svg`;
  await writeFile(new URL(name, out), svg);
  console.log(`${name}  ${(svg.length / 1024).toFixed(0)} KB  ${view.plants} plants  ${Math.round(performance.now() - started)} ms  ${view.summary}`);
  cards.push(`<figure><img src="${name}" alt=""><figcaption><b>${mode} ${seed}</b> · ${view.summary}</figcaption></figure>`);
}
await writeFile(new URL('index.html', out), `<!doctype html><meta charset="utf-8"><title>Cajas DEM views</title>
<style>body{margin:0;padding:12px;background:#151a17;color:#dfe5da;font:13px system-ui;display:grid;grid-template-columns:repeat(auto-fill,minmax(460px,1fr));gap:12px}
figure{margin:0}img{width:100%;display:block;border-radius:6px}figcaption{padding:4px 2px}</style>${cards.join('')}`);
console.log(`Open ${new URL('index.html', out).pathname}`);
