// Assemble examples/dem-scenes/cajas/master.svg: plant symbols, the mini-map, the DEM metadata,
// and a rendered default view. The Workbench re-renders the view for each seed.
import { readFile, writeFile } from 'node:fs/promises';
import { composeView, decodeTerrain, flora, H, seededRandom, W, zoneKind } from '../studio/dem-render.js';

const folder = new URL('../examples/dem-scenes/cajas/', import.meta.url);
const meta = JSON.parse(await readFile(new URL('terrain.json', folder), 'utf8'));
const buffer = await readFile(new URL('terrain.bin', folder));
const terrain = decodeTerrain(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength), meta);
const sprite = await readFile(new URL('../examples/plants/sprite.svg', import.meta.url), 'utf8');
export const DEFAULT_SEED = Number(process.argv[2] ?? 88);

const symbols = Object.keys(flora).filter(id => !['boulder', 'reeds'].includes(id)).map(id => {
  const match = sprite.match(new RegExp(`<symbol id="plant-${id}"[\\s\\S]*?</symbol>`));
  if (!match) throw new Error(`The sprite has no symbol for ${id}.`);
  return match[0];
});

const contours = meta.contours.map(({ level, d }) =>
  `<path d="${d}" stroke-width="${level % 500 === 0 ? 2.2 : 1}"/>`).join('');
const lakes = meta.lakes.map(lake => `<path d="M${lake.outline.map(([x, y]) => `${x} ${(meta.ny - y).toFixed(1)}`).join('L')}Z"/>`).join('');
// Contours are drawn on a 3-cell coarse grid in grid units, south-up; flip them north-up here.
const map = `<symbol id="dem-map" viewBox="0 0 ${meta.nx} ${meta.ny}" width="${meta.nx}" height="${meta.ny}" overflow="hidden">
    <rect width="${meta.nx}" height="${meta.ny}" fill="#2a332c"/>
    <g transform="translate(0 ${meta.ny}) scale(1 -1)" fill="none" stroke="#8f9a83" opacity=".75">${contours}</g>
    <g fill="#6fa3b4">${lakes}</g></symbol>`;

// Forest-edge viewpoints: open ground looking into Polylepis woods 60–320 m away, using the same
// zone rule as the renderer, spread at least 600 m apart.
const edges = [];
{
  const found = [];
  const cell = (x, y) => terrain.height[Math.round(y) * terrain.nx + Math.round(x)];
  for (let y = 20; y < terrain.ny - 20; y += 3) {
    for (let x = 20; x < terrain.nx - 20; x += 3) {
      const here = zoneKind(terrain, x, y);
      if (here !== 'tussock' && here !== 'wet') continue;
      for (let heading = 0; heading < 360; heading += 20) {
        const ux = Math.sin(heading * Math.PI / 180), uy = Math.cos(heading * Math.PI / 180);
        let woods = 0, open = 0, blocked = false;
        for (let step = 1.5; step <= 8; step += .5) {
          const kind = zoneKind(terrain, x + ux * step, y + uy * step);
          if (kind === 'woodland') woods++; else if (step < 3) open++;
          const rise = cell(x + ux * step, y + uy * step) - cell(x, y);
          if (step <= 3 && rise > 22) blocked = true;
          // Ground that falls away faster than about 15° drops out of the bottom of the frame.
          if (step <= 5 && -rise / (step * meta.cell) > .26) blocked = true;
        }
        if (blocked || woods < 5 || open < 2) continue;
        // Relief behind the wood, so the view has a far side.
        let low = Infinity, high = -Infinity;
        for (let step = 10; step < 120; step += 6) {
          const h = cell(Math.max(1, Math.min(terrain.nx - 2, x + ux * step)), Math.max(1, Math.min(terrain.ny - 2, y + uy * step)));
          low = Math.min(low, h); high = Math.max(high, h);
        }
        found.push({ score: woods + (high - low) / 60, x, y, heading, ground: Math.round(cell(x, y)), lake: null });
      }
    }
  }
  found.sort((a, b) => b.score - a.score);
  for (const view of found) {
    if (edges.some(other => Math.hypot(other.x - view.x, other.y - view.y) * meta.cell < 600)) continue;
    edges.push({ ...view, score: Math.round(view.score * 10) / 10, woods: true });
    if (edges.length === 32) break;
  }
  terrain.edges = edges;
}

const stored = { ...meta, edges, contours: undefined, lakes: meta.lakes.map(({ outline, ...lake }) => lake) };
// One template per mode; each stores a default view so the file is complete on its own.
for (const [file, mode, seed, title] of [['master.svg', 'overlook', DEFAULT_SEED, 'Cajas from the DEM'], ['shore.svg', 'shore', 230, 'Cajas lake shores']]) {
  const view = composeView(terrain, seededRandom(seed), mode);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title description">
  <title id="title">${title}</title>
  <desc id="description">A view of the Cajas massif rendered from the GeoData terrain model and planted by terrain zone. ${view.summary}</desc>
  <metadata id="dem-meta">${JSON.stringify(stored)}</metadata>
  <defs>
    <filter id="dem-soft" x="-30%" y="-120%" width="160%" height="340%"><feGaussianBlur stdDeviation="7"/></filter>
    ${map}
    ${symbols.join('\n    ')}
  </defs>
  <g id="dem-view">${view.markup}</g>
</svg>
`;
  await writeFile(new URL(file, folder), svg);
  console.log(`${file} ${(Buffer.byteLength(svg) / 1024).toFixed(0)} KB, ${view.plants} plants · ${view.summary}`);
}
console.log(`${edges.length} forest-edge viewpoints`);
