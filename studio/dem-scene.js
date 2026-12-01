import { composeView, decodeTerrain, demMotion } from './dem-render.js';

// Decoding the 500 × 500 grid takes a few milliseconds; keep one copy per loaded buffer.
const decoded = new WeakMap();

function drawDem(root, random, data, mode = 'overlook') {
  if (!data) throw new Error('This scene needs its terrain data.');
  const metadata = root.querySelector('#dem-meta');
  const meta = JSON.parse(metadata.textContent);
  if (!decoded.has(data)) decoded.set(data, decodeTerrain(data, meta));
  const view = composeView(decoded.get(data), random, mode);
  // Lift the sky, terrain, glints and mini-map to the top level so each is its own layer.
  const holder = root.querySelector('#dem-view');
  holder.innerHTML = view.markup;
  holder.replaceWith(...holder.children);
  // The exported scene does not need the grid description.
  metadata.remove();
  return { motion: '', summary: view.summary };
}

export const demScenes = {
  'cajas-dem': {
    title: 'Cajas from the DEM', draw: drawDem, motion: demMotion,
    description: 'A view of the Cajas massif rendered from the GeoData terrain model. Terrain zones from slope, hollows and lake margins decide where tussock, cushion bog, Polylepis, rock and boulders go.',
  },
  'cajas-shores': {
    title: 'Cajas lake shores', draw: (root, random, data) => drawDem(root, random, data, 'shore'), motion: demMotion,
    description: 'A low view from the water\'s edge of a named Cajas lake, rendered from the GeoData terrain model. The far shore reflects in the water about the lake\'s surveyed level, wind streaks break the reflection, and reeds stand in the shallows.',
  },
};
