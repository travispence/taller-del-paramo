export const terminalKind = Object.freeze({ lake: 1, edge: 2, flat: 3, pit: 4 });

export const toreadora = Object.freeze({
  x: 289, y: 279, width: 64, height: 53, lakeName: 'Toreadora',
});

export function terrainWindow(terrain, preset) {
  const { x, y, width, height } = preset;
  if ([x, y, width, height].some(value => !Number.isInteger(value)) ||
      x < 0 || y < 0 || width < 1 || height < 1 ||
      x + width > terrain.nx || y + height > terrain.ny) {
    throw new RangeError('The study window must fit the source grid.');
  }
  const heights = new Float32Array(width * height);
  const lakes = new Uint8Array(heights.length);
  for (let row = 0; row < height; row++) {
    const start = (y + row) * terrain.nx + x;
    heights.set(terrain.height.subarray(start, start + width), row * width);
    lakes.set(terrain.water.subarray(start, start + width), row * width);
  }
  return { x, y, width, height, heights, lakes, cell: terrain.cell };
}

export function routeDrainage({ width, height, heights, lakes, cell }) {
  const size = width * height;
  const receiver = new Int32Array(size).fill(-1);
  const endKind = new Uint8Array(size);
  const incoming = new Uint8Array(size);
  const accumulation = new Uint32Array(size);
  const edgeLength = cell * Math.SQRT2;
  // Visit cardinal neighbors first and use a fixed order to break equal slopes.
  const directions = [
    [0, 1, cell], [1, 0, cell], [0, -1, cell], [-1, 0, cell],
    [1, 1, edgeLength], [1, -1, edgeLength], [-1, -1, edgeLength], [-1, 1, edgeLength],
  ];
  for (let i = 0; i < size; i++) {
    if (lakes[i]) {
      endKind[i] = terminalKind.lake;
      continue;
    }
    accumulation[i] = 1;
    const x = i % width;
    const y = Math.floor(i / width);
    let largestSlope = 0;
    let hasLevelNeighbor = false;
    for (const [dx, dy, distance] of directions) {
      const xx = x + dx;
      const yy = y + dy;
      if (xx < 0 || xx >= width || yy < 0 || yy >= height) continue;
      const next = yy * width + xx;
      const drop = heights[i] - heights[next];
      hasLevelNeighbor ||= drop === 0;
      const slope = drop / distance;
      if (slope > largestSlope) {
        largestSlope = slope;
        receiver[i] = next;
      }
    }
    if (receiver[i] !== -1) {
      incoming[receiver[i]]++;
    } else if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
      endKind[i] = terminalKind.edge;
    } else {
      endKind[i] = hasLevelNeighbor ? terminalKind.flat : terminalKind.pit;
    }
  }

  // Accumulate each cell once, after all of its contributors. Every edge descends
  // strictly in elevation, so the graph is acyclic even on level ground.
  const order = new Uint32Array(size);
  let queued = 0;
  for (let i = 0; i < size; i++) {
    if (!incoming[i]) order[queued++] = i;
  }
  for (let i = 0; i < queued; i++) {
    const source = order[i];
    const target = receiver[source];
    if (target === -1) continue;
    accumulation[target] += accumulation[source];
    if (--incoming[target] === 0) order[queued++] = target;
  }

  const destination = new Uint32Array(size);
  const budget = { lake: 0, edge: 0, flat: 0, pit: 0 };
  for (let i = size - 1; i >= 0; i--) {
    const source = order[i];
    const target = receiver[source];
    destination[source] = target === -1 ? source : destination[target];
    if (endKind[source] === terminalKind.lake) budget.lake += accumulation[source];
    if (endKind[source] === terminalKind.edge) budget.edge += accumulation[source];
    if (endKind[source] === terminalKind.flat) budget.flat += accumulation[source];
    if (endKind[source] === terminalKind.pit) budget.pit += accumulation[source];
  }
  return { receiver, accumulation, destination, endKind, budget };
}
