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

export function imagePoint([x, y], [width, height]) {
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

// In 2D an orientation-preserving similarity is multiplication by a
// complex coefficient followed by translation. Centering the pairs removes
// translation from the least-squares solve for that coefficient.
export function fitSimilarity(pairs) {
  if (pairs.length < 2) return null;
  const artworkMean = [0, 0], photoMean = [0, 0];
  for (const {artwork, photo} of pairs) {
    artworkMean[0] += artwork[0] / pairs.length;
    artworkMean[1] += artwork[1] / pairs.length;
    photoMean[0] += photo[0] / pairs.length;
    photoMean[1] += photo[1] / pairs.length;
  }
  let real = 0, imaginary = 0, artworkSpread = 0, photoSpread = 0;
  for (const {artwork, photo} of pairs) {
    const u = artwork[0] - artworkMean[0], v = artwork[1] - artworkMean[1];
    const x = photo[0] - photoMean[0], y = photo[1] - photoMean[1];
    artworkSpread += u * u + v * v;
    photoSpread += x * x + y * y;
    real += u * x + v * y;
    imaginary += u * y - v * x;
  }
  const covariance = Math.hypot(real, imaginary);
  if (artworkSpread < 1e-12 || photoSpread < 1e-12 ||
      covariance <= Number.EPSILON * Math.sqrt(artworkSpread * photoSpread)) return null;
  const scale = covariance / artworkSpread, angle = Math.atan2(imaginary, real);
  if (!Number.isFinite(scale) || !(scale > 0) || !Number.isFinite(angle)) return null;
  const [x, y] = project(artworkMean, {scale, angle, x: 0, y: 0});
  return {scale, angle, x: photoMean[0] - x, y: photoMean[1] - y};
}

function alignPair({reference, artwork, landmarks}) {
  const pairs = landmarks.slice(0, 2).map(point => ({
    artwork: imagePoint(point.artwork, artwork.size),
    photo: imagePoint(point.photo, reference.size)
  }));
  return fitSimilarity(pairs) ?? contain(reference.size, artwork.size);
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
