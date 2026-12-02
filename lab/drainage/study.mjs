import { decodeTerrain } from '../../studio/dem-render.js';
import { routeDrainage, terminalKind, terrainWindow, toreadora } from './routing.mjs';

const $ = id => document.getElementById(id);
const canvas = $('map');
const ctx = canvas.getContext('2d');
const area = $('area');
const threshold = $('threshold');
const reading = $('cell-reading');
const gridX = $('grid-x');
const gridY = $('grid-y');
const elevation = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const percentage = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
const totals = new Intl.NumberFormat('en');

const destinations = {
  [terminalKind.lake]: 'mapped lake cell',
  [terminalKind.edge]: 'window edge',
  [terminalKind.flat]: 'unrouted flat',
  [terminalKind.pit]: 'unfilled pit',
};

const layerDescriptions = {
  relief: 'Shaded 40 m elevation grid. Teal shows mapped lake cells.',
  directions: 'Arrows sample the downhill direction. Dots mark unresolved land endpoints.',
  accumulation: 'Blue lines meet the area threshold. The brown line traces the selected cell.',
};

const data = new URL('../../examples/dem-scenes/cajas/', import.meta.url);
const initial = { x: 315, y: 315 };
let grid;
let flow;
let terrainBase;
let selection;
let layer = 'accumulation';

async function fetchGridFile(file) {
  const response = await fetch(new URL(file, data));
  if (!response.ok) throw new Error('Terrain file unavailable (' + response.status + ').');
  return response;
}

function point(i) {
  const unit = canvas.width / grid.width;
  return [(i % grid.width + .5) * unit, (grid.height - Math.floor(i / grid.width) - .5) * unit];
}

function sourceCoordinates(i) {
  return [i % grid.width + grid.x, Math.floor(i / grid.width) + grid.y];
}

function makeRelief() {
  const raster = document.createElement('canvas');
  raster.width = grid.width;
  raster.height = grid.height;
  const paint = raster.getContext('2d');
  const pixels = paint.createImageData(grid.width, grid.height);
  const { width, height, heights, lakes, cell } = grid;
  const sample = (x, y) => heights[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))];
  const low = Math.min(...heights);
  const high = Math.max(...heights);
  for (let i = 0; i < heights.length; i++) {
    const x = i % width;
    const y = Math.floor(i / width);
    const red = (height - 1 - y) * width * 4 + x * 4;
    if (lakes[i]) {
      pixels.data.set([78, 126, 131, 255], red);
      continue;
    }
    const east = (sample(x + 1, y) - sample(x - 1, y)) / (2 * cell);
    const north = (sample(x, y + 1) - sample(x, y - 1)) / (2 * cell);
    const light = (.95 + .39 * east - .42 * north) / Math.hypot(1, east, north);
    const altitude = (heights[i] - low) / (high - low);
    const shade = 96 * (light - .72);
    pixels.data.set([142 + 54 * altitude + shade, 154 + 38 * altitude + shade, 112 + 47 * altitude + shade, 255], red);
  }
  paint.putImageData(pixels, 0, 0);
  return raster;
}

function lineNetwork(minimum) {
  let segments = 0;
  const path = new Path2D();
  for (let i = 0; i < flow.receiver.length; i++) {
    if (flow.receiver[i] < 0 || flow.accumulation[i] < minimum) continue;
    segments++;
    path.moveTo(...point(i));
    path.lineTo(...point(flow.receiver[i]));
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#f2f2dcda';
  ctx.stroke(path);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#234e63';
  ctx.stroke(path);
  return segments;
}

function directionArrows() {
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = '#283f34';
  ctx.beginPath();
  for (let y = 2; y < grid.height; y += 3) {
    for (let x = 2; x < grid.width; x += 3) {
      const i = y * grid.width + x;
      if (flow.receiver[i] < 0) continue;
      const [fromX, fromY] = point(i);
      const [toX, toY] = point(flow.receiver[i]);
      const angle = Math.atan2(toY - fromY, toX - fromX);
      const tipX = fromX + 7 * Math.cos(angle);
      const tipY = fromY + 7 * Math.sin(angle);
      ctx.moveTo(fromX - 6 * Math.cos(angle), fromY - 6 * Math.sin(angle));
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(tipX - 5 * Math.cos(angle - .54), tipY - 5 * Math.sin(angle - .54));
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - 5 * Math.cos(angle + .54), tipY - 5 * Math.sin(angle + .54));
    }
  }
  ctx.stroke();
  ctx.fillStyle = '#8c4935';
  for (let i = 0; i < flow.endKind.length; i++) {
    if (flow.endKind[i] < terminalKind.edge) continue;
    const [x, y] = point(i);
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSelection() {
  if (layer !== 'relief' && flow.receiver[selection] !== -1) {
    const route = new Path2D();
    route.moveTo(...point(selection));
    for (let i = flow.receiver[selection]; i !== -1; i = flow.receiver[i]) route.lineTo(...point(i));
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#fff3d6';
    ctx.stroke(route);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#754720';
    ctx.stroke(route);
    ctx.fillStyle = '#754720';
    const [endX, endY] = point(flow.destination[selection]);
    ctx.fillRect(endX - 3, endY - 3, 6, 6);
  }
  const [x, y] = point(selection);
  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = '#754720';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawMap() {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(terrainBase, 0, 0, canvas.width, canvas.height);
  const minimum = threshold.valueAsNumber;
  if (layer === 'accumulation') {
    const segments = lineNetwork(minimum);
    area.textContent = (minimum * grid.cell ** 2 / 10_000).toFixed(2) + ' ha';
    threshold.setAttribute('aria-valuetext', area.textContent + ', ' + minimum + ' cells');
    $('flow-count').textContent = totals.format(segments) + ' downhill links shown';
  }
  if (layer === 'directions') directionArrows();
  drawSelection();
  $('flow-control').hidden = layer !== 'accumulation';
  $('map-description').textContent = layerDescriptions[layer];
}

function describeSelection() {
  const [x, y] = sourceCoordinates(selection);
  gridX.value = x;
  gridY.value = y;
  const [endX, endY] = sourceCoordinates(flow.destination[selection]);
  const end = destinations[flow.endKind[flow.destination[selection]]];
  const accumulated = totals.format(flow.accumulation[selection]);
  const title = document.createElement('p');
  const label = document.createElement('strong');
  label.textContent = x + ', ' + y + ' · ' + elevation.format(grid.heights[selection]) + ' m';
  title.append(label);
  const detail = document.createElement('p');
  detail.textContent = accumulated + ' contributing land cells. Ends at a ' + end + ' (' + endX + ', ' + endY + ').';
  reading.replaceChildren(title, detail);
  const target = flow.receiver[selection];
  if (target !== -1) {
    const [nextX, nextY] = sourceCoordinates(target);
    const distance = Math.hypot(nextX - x, nextY - y) * grid.cell;
    const grade = 100 * (grid.heights[selection] - grid.heights[target]) / distance;
    const next = document.createElement('p');
    next.className = 'quiet';
    next.textContent = 'Next cell (' + nextX + ', ' + nextY + ') · ' + percentage.format(grade) + '% downhill grade';
    reading.append(next);
  }
}

function select(x, y) {
  selection = (y - grid.y) * grid.width + x - grid.x;
  describeSelection();
  drawMap();
}

async function start() {
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  const [meta, buffer] = await Promise.all([
    fetchGridFile('terrain.json').then(response => response.json()),
    fetchGridFile('terrain.bin').then(response => response.arrayBuffer()),
  ]);
  if (buffer.byteLength !== meta.nx * meta.ny * Uint16Array.BYTES_PER_ELEMENT) throw new Error('Elevation grid size does not match its metadata.');
  grid = terrainWindow(decodeTerrain(buffer, meta), toreadora);
  flow = routeDrainage(grid);
  terrainBase = makeRelief();

  const lake = meta.lakes.find(entry => entry.name === toreadora.lakeName);
  if (lake) {
    const name = $('lake-name');
    name.style.left = 100 * (lake.x - grid.x + .5) / grid.width + '%';
    name.style.top = 100 * (1 - (lake.y - grid.y + .5) / grid.height) + '%';
    name.hidden = false;
  }
  const total = Object.values(flow.budget).reduce((sum, value) => sum + value, 0);
  for (const [end, value] of Object.entries(flow.budget)) {
    $('budget-' + end).textContent = percentage.format(100 * value / total) + '%';
  }
  $('budget').hidden = false;
  gridX.min = grid.x;
  gridX.max = grid.x + grid.width - 1;
  gridY.min = grid.y;
  gridY.max = grid.y + grid.height - 1;
  select(initial.x, initial.y);
  $('layers').disabled = false;
  $('probe-fields').disabled = false;
  threshold.disabled = false;

  $('layers').addEventListener('change', event => {
    layer = event.target.value;
    drawMap();
  });
  threshold.addEventListener('input', drawMap);
  $('probe-form').addEventListener('submit', event => {
    event.preventDefault();
    select(gridX.valueAsNumber, gridY.valueAsNumber);
  });
  canvas.addEventListener('click', event => {
    const rect = canvas.getBoundingClientRect();
    const column = Math.floor((event.clientX - rect.left) / rect.width * grid.width);
    const row = Math.floor((event.clientY - rect.top) / rect.height * grid.height);
    if (column >= 0 && column < grid.width && row >= 0 && row < grid.height) {
      select(grid.x + column, grid.y + grid.height - 1 - row);
    }
  });
}

start().catch(error => { reading.textContent = 'Could not display the Cajas terrain. ' + error.message; });
