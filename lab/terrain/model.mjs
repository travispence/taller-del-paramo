// The first three treatments use the game's own surface and imagery settings.
// A style is independent of the generated hill coefficients and the camera.
export const looks = {
  original: { name: 'Cajas', source: 'aerial' },
  satellite: { name: 'Sentinel-2', source: 'satellite' },
  illustrated: { name: 'Illustrated', source: 'illustrated' },
  painted: { name: 'Gouache', source: 'illustrated', saturation: 134, warmth: 12, ink: 70 },
  facets: { name: 'Faceted', source: 'illustrated', saturation: 117, grass: 48, trees: 65, facets: 100 },
  pixel: { name: 'Pixel art', source: 'illustrated', saturation: 140, pixels: 5 },
};
// Use stable source IDs. The same name can occur more than once in the park.
export const siteLakes = { toreadora:4554, luspa:4535, charco:2844, zharos:4710 };
export const lakeLimit = 50;
const noOffsets = Object.freeze({});
// Drafts, pinned comparisons and presets may share the same starting settings.
// Never mutate a previously applied set of elevations.
export function withLakeOffset(offsets, id, metres) {
  const next = { ...offsets };
  if (metres) next[id] = metres;
  else delete next[id];
  return Object.freeze(next);
}
export const sliders = {
  mix: ['Imagery strength', 0, 150, 100],
  rock: ['Rock exposure', -100, 100, 0],
  wet: ['Ground moisture', -100, 100, 0],
  scale: ['Texture size', 25, 300, 100],
  warmth: ['Warmth', -100, 100, 0],
  saturation: ['Saturation', 0, 200, 100],
  facets: ['Face shading', 0, 100, 0],
  ink: ['Paint strokes', 0, 100, 0],
  pixels: ['Pixel size', 1, 12, 1, 'px'],
  grass: ['Grass & tussocks', 0, 100, 100],
  trees: ['Woodland', 0, 100, 100],
  scree: ['Loose scree', 0, 100, 100],
  broad: ['Rolling hills', 0, 92, 46, 'm'],
  fold: ['Ridge folds', 0, 34, 17, 'm'],
  shoulder: ['Small undulations', 0, 12, 6, 'm'],
};
export const hillKeys = ['broad', 'fold', 'shoulder'];
export const fitKeys = ['trails', 'streams', 'lakes'];
// Only these settings determine the mesh that lives in the world pool.
export const shapeKeys = [...hillKeys, ...fitKeys];
export const shapeKey = settings => JSON.stringify(shapeKeys.map(key => settings[key]));
export const relief = settings => ({ ...Object.fromEntries(shapeKeys.map(key => [key, settings[key]])),
  lakeOffsets:settings.lakeOffsets });
export const mappedLevels = settings => ({ ...settings, lakeOffsets:noOffsets });
export const appliedLevels = settings => settings.lakes ? settings.lakeOffsets : noOffsets;
export const originalGround = settings => ({ ...mappedLevels(settings), trails: false, streams: false, lakes: false });
const defaults = { ...Object.fromEntries(Object.entries(sliders).map(([key, spec]) => [key, spec[3]])),
  trails: true, streams: true, lakes: true, lakeOffsets:withLakeOffset(noOffsets, siteLakes.charco, -30) };
export function style(id, shape = defaults) {
  const { name, ...overrides } = looks[id];
  return { ...defaults, ...overrides, ...relief(shape), style: id };
}
export const sameSettings = (a, b) => Object.keys(a).every(k => a[k] === b[k]
  || (k === 'lakeOffsets' && JSON.stringify(a[k]) === JSON.stringify(b[k])));
export function title(settings) {
  const suffix = fitKeys.every(k => !settings[k]) ? ' · original ground'
    : sameSettings(settings, style(settings.style)) ? '' : ' · edited';
  return looks[settings.style].name + suffix;
}

export const sites = {
  toreadora: 'Toreadora',
  ruta: 'Ruta 1',
  grove: 'Polylepis grove',
  luspa: 'Luspa',
  llaviucu: 'Río Llaviucu',
  ridge: 'Eastern ridge',
  traverse: 'Ruta 1 hillside',
  watercourse: 'Hillside stream',
  zharos: 'Los Zharos',
  charco: 'Charco 1 · Ingacocha',
};
export const skies = { daylight: 'Daylight', golden: 'Golden hour', mist: 'Mist' };
const format = 'taller-terrain';
function requireValid(ok) {
  if (!ok) throw new Error('Choose a valid Terrain Studio preset (version 1).');
}
const validId = id => Number.isInteger(id) && id > 0 && id < 0xffffffff;
function checkedOffsets(data, legacy) {
  const offsets = {};
  if (Object.hasOwn(data, 'lakeOffsets')) {
    const values = data.lakeOffsets;
    requireValid(values && typeof values === 'object' && !Array.isArray(values));
    for (const [key, n] of Object.entries(values)) {
      requireValid(validId(+key) && String(+key) === key && Number.isFinite(n)
        && Math.abs(n) <= lakeLimit && Number.isInteger(n * 10));
      if (n) offsets[key] = n;
    }
  } else if (!legacy) {
    // Older version 1 studies had two dedicated lower-only sliders.
    for (const [site, min] of [['charco',-45], ['zharos',-25]]) {
      const key = site + 'Level';
      if (!Object.hasOwn(data, key)) continue;
      const n = data[key];
      requireValid(Number.isInteger(n) && n >= min && n <= 0);
      if (n) offsets[siteLakes[site]] = n;
    }
  }
  return Object.freeze(offsets);
}
function checkedSettings(data) {
  requireValid(data && Object.hasOwn(looks, data.style) && typeof data.style === 'string'
    && ['aerial', 'satellite', 'illustrated'].includes(data.source));
  const result = { style: data.style, source: data.source };
  // Version 1 files saved before the fitting study used the game ground.
  const legacy = fitKeys.every(key => !Object.hasOwn(data, key));
  for (const key of fitKeys) {
    requireValid(legacy || typeof data[key] === 'boolean');
    result[key] = legacy ? false : data[key];
  }
  result.lakeOffsets = checkedOffsets(data, legacy);
  for (const [key, [, min, max]] of Object.entries(sliders)) {
    const n = data[key];
    requireValid(Number.isInteger(n) && n >= min && n <= max);
    result[key] = n;
  }
  return result;
}

export function preset(name, settings, view) {
  requireValid(typeof name === 'string' && name.trim().length > 0 && name.length <= 48 && view);
  const { site, sky, mode, x, z, y, heading, pitch, lakeId } = view;
  requireValid(lakeId == null || validId(lakeId));
  requireValid(typeof site === 'string' && Object.hasOwn(sites, site)
    && typeof sky === 'string' && Object.hasOwn(skies, sky) && ['walk', 'flight'].includes(mode)
    && [x, z, y, heading, pitch].every(Number.isFinite)
    && Math.abs(x) <= 9940 && Math.abs(z) <= 9880 && y >= -1000 && y <= 8000
    && Math.abs(heading) <= Math.PI && Math.abs(pitch) <= 1.15);
  return { format, version: 1, name: name.trim(), settings: checkedSettings(settings),
    view: { site, sky, mode, x, z, y, heading, pitch, ...(lakeId == null ? {} : { lakeId }) } };
}
export function readPreset(input) {
  requireValid(input?.format === format && input.version === 1);
  return preset(input.name, input.settings, input.view);
}

// At most two independent worlds, even if the user keeps trying new shapes.
// Protect the unchanged half during a rebuild. Repeated adjustments to one
// side of a comparison should never rebuild the other side.
export function worldPool(build) {
  const pool = new Map();
  function remove(key) {
    pool.get(key).dispose();
    pool.delete(key);
  }
  return {
    get(settings) { return pool.get(shapeKey(settings)); },
    async prepare(settings, preserve) {
      const key = shapeKey(settings);
      if (!pool.has(key)) {
        if (pool.size === 2) {
          const keep = preserve && shapeKey(preserve);
          remove([...pool.keys()].find(k => k !== keep));
        }
        // Always start at the original fitted study, regardless of which
        // preset or side of a comparison requested this world first.
        const lakeOffsets = settings.lakes ? defaults.lakeOffsets : noOffsets;
        pool.set(key, await build({ ...relief(settings), lakeOffsets }));
      }
      return pool.get(key);
    },
    dispose() { for (const key of pool.keys()) remove(key); },
  };
}
