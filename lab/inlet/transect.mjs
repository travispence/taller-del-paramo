import { community, onPlane, visitPlantStems } from './model.mjs';

export const TRANSECT = Object.freeze({ x: 480, y: 342, binWidth: 24, height: 22 });
export const FIELD_PROFILE = Object.freeze([
  'water', 'unclear', 'reed', 'reed', 'reed', 'reed', 'reed', 'reed', 'unclear',
  'reed', 'unclear', 'unclear', 'water', 'unclear', 'water', 'water', 'water',
]);

const colors = { reed: '#427a4b', water: '#75a6b9', unclear: '#c99b59' };
const labels = { reed: 'Reed fringe', water: 'Mostly open water', unclear: 'Unclear or mixed' };

export function binRange(index) {
  const start = TRANSECT.x + index * TRANSECT.binWidth;
  return [start, start + TRANSECT.binWidth];
}

export function transectStats(profile) {
  let clumps = 0;
  let open = 0;
  let currentGap = 0;
  let longestGap = 0;
  for (const [i, entry] of profile.entries()) {
    if (entry === 'reed' && profile[i - 1] !== 'reed') clumps++;
    if (entry === 'water') {
      open++;
      currentGap++;
      longestGap = Math.max(currentGap, longestGap);
    } else {
      currentGap = 0;
    }
  }
  return { clumps, open, longestGap };
}

export function measureTransect(model, roots = community(model)) {
  const { x, y, binWidth, height } = TRANSECT;
  const columns = new Uint8Array(FIELD_PROFILE.length * binWidth);
  let reedRoots = 0;
  for (const root of roots) if (root.species === 'reed') reedRoots++;
  visitPlantStems(model, roots, stem => {
    if (stem.species !== 'reed' || stem.tip[1] >= y + height || stem.base[1] < y) return;
    const { base, control, tip, width } = stem;
    if (Math.max(base[0], control[0], tip[0]) < x || Math.min(base[0], control[0], tip[0]) >= x + columns.length) return;
    const steps = Math.ceil(Math.max(base[1] - tip[1], Math.abs(base[0] - tip[0])) * 2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const row = u * u * base[1] + 2 * u * t * control[1] + t * t * tip[1];
      if (row < y || row >= y + height) continue;
      const column = u * u * base[0] + 2 * u * t * control[0] + t * t * tip[0] - x;
      const first = Math.max(0, Math.floor(column - width * .5));
      const last = Math.min(columns.length - 1, Math.floor(column + width * .5));
      for (let c = first; c <= last; c++) columns[c] = 1;
    }
  });

  const bins = FIELD_PROFILE.map((_, index) => {
    const [start] = binRange(index);
    const cover = columns.subarray(index * binWidth, (index + 1) * binWidth).reduce((sum, value) => sum + value, 0) / binWidth;
    let wet = 0;
    for (const row of [y + 3, y + height / 2, y + height - 3]) {
      for (let column = start + 2; column < start + binWidth; column += 4) {
        const point = onPlane(column, row, model.stage);
        if (model.waterAt(point.x, point.z)) wet++;
      }
    }
    const water = wet / 18;
    const label = cover >= .24 ? 'reed' : cover <= .06 && water >= .75 ? 'water' : 'unclear';
    return { cover, water, label };
  });
  const profile = bins.map(bin => bin.label);
  return {
    bins, reedRoots, profile, ...transectStats(profile),
    agreements: profile.filter((label, index) => FIELD_PROFILE[index] !== 'unclear' && label === FIELD_PROFILE[index]).length,
    legible: FIELD_PROFILE.filter(label => label !== 'unclear').length,
  };
}

export function drawTransect(context, profile) {
  const { x, y, binWidth, height } = TRANSECT;
  context.save();
  for (const [index, category] of profile.entries()) {
    const [left] = binRange(index);
    context.globalAlpha = .32;
    context.fillStyle = colors[category];
    context.fillRect(left, y, binWidth, height);
    context.globalAlpha = 1;
    context.lineWidth = 1;
    context.strokeStyle = '#fcf8df';
    context.strokeRect(left, y, binWidth, height);
  }
  context.lineWidth = 2;
  context.strokeStyle = '#fef8e0';
  context.strokeRect(x, y, binWidth * profile.length, height);
  context.restore();
}

export function showProfile(container, profile) {
  container.replaceChildren(...profile.map((category, index) => {
    const cell = document.createElement('span');
    const [start, end] = binRange(index);
    cell.dataset.category = category;
    cell.title = 'Image columns ' + start + '–' + (end - 1) + ' · ' + labels[category];
    return cell;
  }));
}
