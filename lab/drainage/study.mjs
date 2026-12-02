import { decodeTerrain } from '../../studio/dem-render.js';
import { compareReach } from './channel.mjs';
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
let mode = 'control';
let viewport;
let terrainMeta;
let mappedLake;
let reachFiles;
let reachRequest;
let comparison;
const reach = $('reach');
const focusReach = $('focus-reach');
const ratio = canvas.width / canvas.height;

async function fetchGridFile(file) {
  const response = await fetch(new URL(file, data));
  if (!response.ok) throw new Error('Terrain file unavailable (' + response.status + ').');
  return response;
}

function mapPoint([x, y]) {
  return [
    (x - viewport.west) / viewport.width * canvas.width,
    canvas.height - (y - viewport.south) / viewport.height * canvas.height,
  ];
}

function point(i) {
  return mapPoint(sourceCoordinates(i));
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

function drawSelection(trace = true) {
  if (trace && layer !== 'relief' && flow.receiver[selection] !== -1) {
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

function drawComparedReach() {
  const gap = 4;
  const stroke = (polyline, color, weight, dash = []) => {
    ctx.beginPath();
    ctx.moveTo(...mapPoint(polyline[0]));
    for (const coordinate of polyline.slice(1)) ctx.lineTo(...mapPoint(coordinate));
    ctx.setLineDash(dash);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fff9e7';
    ctx.lineWidth = weight + 2;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
    ctx.setLineDash([]);
  };
  ctx.save();
  for (const { cell, receiver, status } of comparison.cells) {
    const [x, y] = point(cell);
    if (status === 'unrouted') {
      ctx.fillStyle = '#8d1948';
      ctx.fillRect(x - 3, y - 3, 6, 6);
      continue;
    }
    if (receiver === undefined) continue;
    const [xx, yy] = point(receiver);
    const angle = Math.atan2(yy - y, xx - x);
    const tipX = x + 13 * Math.cos(angle), tipY = y + 13 * Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(x - gap * Math.cos(angle), y - gap * Math.sin(angle));
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tipX - 6 * Math.cos(angle - .57), tipY - 6 * Math.sin(angle - .57));
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - 6 * Math.cos(angle + .57), tipY - 6 * Math.sin(angle + .57));
    ctx.strokeStyle = status === 'aligned' ? '#334629' : '#693653';
    ctx.lineWidth = 2.4;
    ctx.setLineDash(status === 'aligned' ? [] : [3.3, 2.7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  stroke(comparison.line, '#006478', 3.5);
  if (comparison.trace.length > 1) stroke(comparison.trace, '#934414', 3.6, [9, 6]);
  const [endX, endY] = mapPoint(comparison.trace.at(-1));
  ctx.fillStyle = '#934414';
  ctx.fillRect(endX - 4, endY - 4, 8, 8);
  for (const terminal of comparison.unresolvedEnds) {
    const [x, y] = point(terminal);
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 5);
    ctx.lineTo(x + 5, y + 5);
    ctx.moveTo(x + 5, y - 5);
    ctx.lineTo(x - 5, y + 5);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#fff9e7';
    ctx.stroke();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#8d1948';
    ctx.stroke();
  }
  ctx.restore();
}

function updateViewport() {
  const west = grid.x - .5, south = grid.y - .5;
  viewport = { west, south, width: grid.width, height: grid.height };
  if (mode === 'comparison' && comparison && focusReach.checked) {
    const landmarks = [...comparison.line, ...comparison.trace, ...[...comparison.unresolvedEnds].map(index => sourceCoordinates(index))];
    const xs = landmarks.map(point => point[0]), ys = landmarks.map(point => point[1]);
    const lowX = Math.min(...xs), highX = Math.max(...xs);
    const lowY = Math.min(...ys), highY = Math.max(...ys);
    const width = Math.min(grid.width, Math.max(highX - lowX + 10, (highY - lowY + 10) * ratio, 25));
    const height = width / ratio;
    viewport = {
      west: Math.max(west, Math.min(west + grid.width - width, .5 * (lowX + highX - width))),
      south: Math.max(south, Math.min(south + grid.height - height, .5 * (lowY + highY - height))),
      width, height,
    };
  }
  $('scale').style.width = 100 * 400 / (viewport.width * grid.cell) + '%';
  if (mappedLake) {
    const [x, y] = mapPoint([mappedLake.x, mappedLake.y]);
    const name = $('lake-name');
    name.hidden = x < 64 || x > canvas.width - 64 || y < 25 || y > canvas.height - 25;
    name.style.setProperty('--lake-left', 100 * x / canvas.width + '%');
    name.style.setProperty('--lake-top', 100 * y / canvas.height + '%');
  }
}

function drawBackground() {
  const left = viewport.west - grid.x + .5;
  const top = grid.height - (viewport.south - grid.y + .5) - viewport.height;
  ctx.drawImage(terrainBase, left, top, viewport.width, viewport.height, 0, 0, canvas.width, canvas.height);
}

function drawMap() {
  ctx.imageSmoothingEnabled = false;
  updateViewport();
  drawBackground();
  $('map-credit').hidden = mode !== 'comparison' || !comparison;
  if (mode === 'comparison') {
    if (comparison) {
      drawComparedReach();
      drawSelection(false);
    }
    $('flow-control').hidden = true;
    $('map-description').textContent = comparison
      ? 'Solid line follows the mapped stream. Dashed line follows one raw D8 trace.'
      : 'Shaded 40 m elevation grid.';
    return;
  }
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

function setComparison() {
  const entry = reachFiles.find(record => String(record.feature.id) === reach.value);
  comparison = entry.result;
  const { aligned, divergent, unrouted, water, indeterminate, endsAtPitOrFlat } = comparison.counts;
  const landCount = aligned + divergent + unrouted + indeterminate;
  const summary = [];
  const distance = Math.round(comparison.reachLength);
  const endpoint = destinations[comparison.traceEnd];
  summary.push(`${distance} m mapped reach. ${comparison.near} of ${comparison.stations.length} samples within 40 m of the D8 trace. Farthest sample ${Math.round(comparison.maxOffset)} m away.`);
  summary.push(`${aligned} of ${landCount} land cells point within 45°. ${divergent} point farther off, ${unrouted} have no receiver${indeterminate ? ` and ${indeterminate} have no clear mapped tangent` : ''}.`);
  summary.push(`The trace stops at a ${endpoint}. Routes from ${endsAtPitOrFlat} of the crossed land cells end in pits or flats.${water ? ` The mapped line also crosses ${water} lake cell.` : ''}`);
  $('reach-summary').replaceChildren(...summary.map(detail => {
    const paragraph = document.createElement('p');
    paragraph.textContent = detail;
    return paragraph;
  }));
  $('osm-way').href = entry.feature.properties.way;
  gridX.value = comparison.trace[0][0];
  gridY.value = comparison.trace[0][1];
  select(gridX.valueAsNumber, gridY.valueAsNumber);
}

async function showComparedReaches() {
  if (reachFiles) return;
  $('reach-loading').textContent = 'Loading mapped streams…';
  try {
    const response = await fetch('./mapped-reach.json');
    if (!response.ok) throw new Error('Missing mapped stream extract.');
    const source = await response.json();
    reachFiles = source.features.map(feature => ({ feature, result: compareReach(feature, terrainMeta, grid, flow) }));
    reach.replaceChildren(...reachFiles.map(record => new Option(record.feature.properties.label, record.feature.id)));
    reach.disabled = false;
    $('reach-results').hidden = false;
    $('reach-loading').textContent = '';
  } catch {
    $('reach-loading').textContent = 'The mapped streams are unavailable. Switch to the Toreadora control to continue.';
  }
}

async function start() {
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  const [meta, buffer] = await Promise.all([
    fetchGridFile('terrain.json').then(response => response.json()),
    fetchGridFile('terrain.bin').then(response => response.arrayBuffer()),
  ]);
  if (buffer.byteLength !== meta.nx * meta.ny * Uint16Array.BYTES_PER_ELEMENT) throw new Error('Elevation grid size does not match its metadata.');
  terrainMeta = meta;
  grid = terrainWindow(decodeTerrain(buffer, meta), toreadora);
  flow = routeDrainage(grid);
  terrainBase = makeRelief();
  mappedLake = meta.lakes.find(entry => entry.name === toreadora.lakeName);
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
  $('drainage-view').disabled = false;
  $('probe-fields').disabled = false;
  threshold.disabled = false;

  let lastControl = selection;
  async function changeView(value, requestedReach) {
    if (mode === 'control') lastControl = selection;
    mode = value;
    $('reach-panel').hidden = mode !== 'comparison';
    $('layers').hidden = mode === 'comparison';
    if (mode === 'comparison') {
      drawMap();
      reachRequest ??= showComparedReaches().finally(() => { reachRequest = null; });
      await reachRequest;
      if (mode === 'comparison' && reachFiles) {
        const record = reachFiles.find(entry => entry.feature.properties.key === requestedReach);
        if (record) reach.value = String(record.feature.id);
        setComparison();
      }
    } else {
      select(...sourceCoordinates(lastControl));
    }
  }
  $('drainage-view').addEventListener('change', event => changeView(event.target.value));
  reach.addEventListener('change', setComparison);
  focusReach.addEventListener('change', drawMap);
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
    const column = Math.round(viewport.west + (event.clientX - rect.left) / rect.width * viewport.width);
    const row = Math.round(viewport.south + (1 - (event.clientY - rect.top) / rect.height) * viewport.height);
    if (column >= grid.x && column < grid.x + grid.width && row >= grid.y && row < grid.y + grid.height) {
      select(column, row);
    }
  });

  const search = new URLSearchParams(window.location.search);
  if (search.get('view') === 'mapped') {
    $('drainage-view').querySelector('input[value="comparison"]').checked = true;
    await changeView('comparison', search.get('reach'));
  }
}

start().catch(error => { reading.textContent = 'Could not display the Cajas terrain. ' + error.message; });
