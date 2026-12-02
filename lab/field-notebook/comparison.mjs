export const defaults = { view: 'pair', marks: false, opacity: 55, x: 0, y: 0, zoom: 100 };
export const ranges = { opacity: [0, 100], x: [-35, 35], y: [-35, 35], zoom: [60, 150] };
const sharedKeys = Object.keys(defaults);

export function readComparison(source = {}) {
  const state = {
    ...defaults,
    view: source.view === 'overlay' ? 'overlay' : defaults.view,
    marks: source.marks === true || source.marks === 'true'
  };

  for (const [key, [min, max]] of Object.entries(ranges)) {
    const raw = source[key];
    const value = Number(raw);
    if ((typeof raw === 'number' || (typeof raw === 'string' && raw.trim())) && Number.isFinite(value)) {
      state[key] = Math.min(max, Math.max(min, Math.round(value)));
    }
  }
  return state;
}

export function comparisonFromQuery(params) {
  if (params.get('compare') !== '1') return null;
  return readComparison(Object.fromEntries(params));
}

export function comparisonQuery(id, state, artwork) {
  const params = new URLSearchParams({ case: id, compare: '1' });
  if (artwork) params.set('art', artwork);
  for (const key of sharedKeys) params.set(key, state[key]);
  return params;
}

export function selectArtwork(record, params, savedArtwork) {
  const requested = params.get('art') || (params.get('compare') === '1' ? record.legacyArtwork : savedArtwork);
  return record.artworks.find(artwork => artwork.id === requested) ?? record.artworks[0];
}

export function artworkStorageKey(record, artwork) {
  const key = 'taller.field-notebook.v1.' + record.id;
  return artwork.id === record.legacyArtwork ? key : key + '.' + artwork.id;
}

export function contain(frame, image) {
  const scale = Math.min(frame[0] / image[0], frame[1] / image[1]);
  return {
    scale,
    angle: 0,
    x: (frame[0] - image[0] * scale) / 2,
    y: (frame[1] - image[1] * scale) / 2
  };
}

function imagePoint([x, y], [width, height]) {
  return [x * width, y * height];
}

export function project([x, y], placement) {
  const { scale, angle } = placement;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [
    placement.x + scale * (cos * x - sin * y),
    placement.y + scale * (sin * x + cos * y)
  ];
}

export function landmarkPoint(landmark, key, record, placement) {
  return project(imagePoint(landmark[key], record[key === 'photo' ? 'reference' : 'artwork'].size), placement);
}

function alignPair(record) {
  const { reference, artwork, landmarks } = record;
  const [first, second] = landmarks;
  const photoStart = imagePoint(first.photo, reference.size);
  const photoEnd = imagePoint(second.photo, reference.size);
  const artStart = imagePoint(first.artwork, artwork.size);
  const artEnd = imagePoint(second.artwork, artwork.size);
  const photoDelta = [photoEnd[0] - photoStart[0], photoEnd[1] - photoStart[1]];
  const artDelta = [artEnd[0] - artStart[0], artEnd[1] - artStart[1]];
  const fitted = {
    scale: Math.hypot(...photoDelta) / Math.hypot(...artDelta),
    angle: Math.atan2(photoDelta[1], photoDelta[0]) - Math.atan2(artDelta[1], artDelta[0]),
    x: 0,
    y: 0
  };
  const [artX, artY] = project(artStart, fitted);
  return { ...fitted, x: photoStart[0] - artX, y: photoStart[1] - artY };
}

export function overlayPlacement(record, state) {
  const [width, height] = record.reference.size;
  const { artwork } = record;
  let base;
  if (artwork.mode === 'analogue') {
    base = alignPair(record);
  } else if (artwork.mode === 'authored-crop') {
    const [x, y, width] = artwork.crop;
    base = { x, y, scale: width / artwork.size[0], angle: 0 };
  } else {
    base = contain(record.reference.size, artwork.size);
  }
  const scale = state.zoom / 100;
  return {
    ...base,
    scale: base.scale * scale,
    x: width / 2 + (base.x - width / 2) * scale + width * state.x / 100,
    y: height / 2 + (base.y - height / 2) * scale + height * state.y / 100
  };
}
