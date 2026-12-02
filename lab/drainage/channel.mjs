import { terminalKind } from './routing.mjs';

const lengthBetween = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const interpolate = (a, b, t) => a.map((coordinate, index) => coordinate + (b[index] - coordinate) * t);
const cellCenter = (grid, index) => [grid.x + index % grid.width, grid.y + Math.floor(index / grid.width)];

export function onTerrainGrid([longitude, latitude], { bounds, metresPerDegree, cell }) {
  return [
    (longitude - bounds[0]) * metresPerDegree[0] / cell,
    (latitude - bounds[1]) * metresPerDegree[1] / cell,
  ];
}

function crossings(a, b) {
  if (a === b) return [];
  const cross = [];
  for (let border = Math.floor(Math.min(a, b) - .5) + 1.5; border < Math.max(a, b); border++) {
    const t = (border - a) / (b - a);
    if (t > 0 && t < 1) cross.push(t);
  }
  return cross;
}

export function crossedCells(line, grid) {
  const entries = new Map();
  for (let index = 1; index < line.length; index++) {
    const start = line[index - 1], end = line[index];
    const splits = [0, ...crossings(start[0], end[0]), ...crossings(start[1], end[1]), 1].sort((a, b) => a - b);
    for (let split = 1; split < splits.length; split++) {
      const from = splits[split - 1], to = splits[split];
      if (to - from < 1e-10) continue;
      const [x, y] = interpolate(start, end, (from + to) / 2).map(Math.round);
      if (x < grid.x || x >= grid.x + grid.width || y < grid.y || y >= grid.y + grid.height) continue;
      const cell = (y - grid.y) * grid.width + x - grid.x;
      const found = entries.get(cell) ?? { cell, east: 0, north: 0 };
      found.east += (end[0] - start[0]) * (to - from);
      found.north += (end[1] - start[1]) * (to - from);
      entries.set(cell, found);
    }
  }
  return [...entries.values()];
}

function nearestDistance(point, trace) {
  let nearest = lengthBetween(point, trace[0]);
  for (let index = 1; index < trace.length; index++) {
    const a = trace[index - 1], b = trace[index];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const station = ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy);
    const nearestPoint = interpolate(a, b, Math.max(0, Math.min(1, station)));
    nearest = Math.min(nearest, lengthBetween(point, nearestPoint));
  }
  return nearest;
}

function measureTrace(line, trace, spacing) {
  // Equal arc-length midpoint stations give short source segments no extra weight.
  const lengths = line.slice(1).map((point, index) => lengthBetween(line[index], point));
  const reachLength = lengths.reduce((sum, value) => sum + value, 0) * spacing;
  const count = Math.ceil(reachLength / 10);
  const stations = [];
  let segment = 0, previous = 0;
  for (let sample = 0; sample < count; sample++) {
    const at = (sample + .5) * reachLength / (count * spacing);
    while (at > previous + lengths[segment] && segment < lengths.length - 1) {
      previous += lengths[segment];
      segment++;
    }
    const point = interpolate(line[segment], line[segment + 1], (at - previous) / lengths[segment]);
    const distance = spacing * nearestDistance(point, trace);
    stations.push({ point, distance });
  }
  const near = stations.filter(station => station.distance <= spacing + 1e-7).length;
  const maxOffset = Math.max(...stations.map(station => station.distance));
  return { reachLength, stations, near, maxOffset };
}

export function compareReach(feature, terrain, grid, flow) {
  if (feature?.geometry?.type !== 'LineString' || feature.geometry.coordinates.length < 2) throw new Error('Expected a mapped line.');
  const line = feature.geometry.coordinates.map(point => onTerrainGrid(point, terrain))
    .filter((point, index, points) => index === 0 || lengthBetween(point, points[index - 1]) > 1e-10);
  if (line.length < 2) throw new Error('The mapped reach has no length.');
  if (line.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y)
      || x < grid.x - .5 || x > grid.x + grid.width - .5 || y < grid.y - .5 || y > grid.y + grid.height - .5)) {
    throw new Error('The mapped reach lies outside the fixed terrain window.');
  }
  const cells = crossedCells(line, grid).map(entry => {
    const { cell, east, north } = entry;
    const receiver = flow.receiver[cell];
    if (grid.lakes[cell]) return { cell, status: 'water' };
    if (receiver < 0) return { cell, status: 'unrouted' };
    const [fromX, fromY] = cellCenter(grid, cell);
    const [toX, toY] = cellCenter(grid, receiver);
    const dx = toX - fromX, dy = toY - fromY;
    const roll = Math.hypot(east, north);
    if (!roll) return { cell, status: 'indeterminate' };
    const dot = (east * dx + north * dy) / (roll * Math.hypot(dx, dy));
    const status = dot + 1e-10 >= Math.SQRT1_2 ? 'aligned' : 'divergent';
    return { cell, receiver, status };
  });
  const starts = cells.filter(entry => entry.status !== 'water');
  if (!starts.length) throw new Error('The mapped reach crosses no land cells.');
  const trace = [];
  for (let index = starts[0].cell; index >= 0; index = flow.receiver[index]) trace.push(cellCenter(grid, index));
  const counts = { aligned: 0, divergent: 0, unrouted: 0, water: 0, indeterminate: 0, endsAtPitOrFlat: 0 };
  const unresolvedEnds = new Set();
  for (const { cell, status } of cells) {
    counts[status]++;
    if (status === 'water') continue;
    const terminal = flow.destination[cell];
    const kind = flow.endKind[terminal];
    if (kind === terminalKind.flat || kind === terminalKind.pit) {
      counts.endsAtPitOrFlat++;
      unresolvedEnds.add(terminal);
    }
  }
  return {
    line, cells, trace, counts, unresolvedEnds,
    traceEnd: flow.endKind[flow.destination[starts[0].cell]],
    ...measureTrace(line, trace, grid.cell),
  };
}
