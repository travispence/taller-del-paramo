const SVG_NS = 'http://www.w3.org/2000/svg';
const serializer = new XMLSerializer();
const controlElements = new Set(['script', 'foreignObject']);
const animationElements = new Set(['animate', 'animateMotion', 'animateTransform', 'set']);

export function svgElement(root, name, attributes) {
  const element = root.ownerDocument.createElementNS(root.namespaceURI, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function positiveLength(value) {
  return /^(?:\d+(?:\.\d+)?|\.\d+)(?:px)?$/.test(value?.trim())
    ? Number.parseFloat(value)
    : 0;
}

export function inspectSvg(source) {
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) {
    throw new Error('Remove XML document type and entity declarations.');
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(source, 'image/svg+xml');
  if (doc.querySelector('parsererror')) {
    const error = doc.querySelector('parsererror div')?.textContent.trim();
    throw new Error(error || 'The SVG markup contains an XML syntax error.');
  }
  let root = doc.documentElement;
  if (root.localName !== 'svg' || (root.namespaceURI && root.namespaceURI !== SVG_NS)) {
    throw new Error('The document must have an SVG root element.');
  }
  const warnings = [];
  const addedNamespace = !root.namespaceURI;
  if (addedNamespace) {
    root.setAttribute('xmlns', SVG_NS);
    root = parser.parseFromString(serializer.serializeToString(root), 'image/svg+xml').documentElement;
    warnings.push('Add the SVG namespace to the source for standalone use.');
  }

  const viewBox = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  const validBox = viewBox?.length === 4 && viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[3] > 0;
  const width = positiveLength(root.getAttribute('width'));
  const height = positiveLength(root.getAttribute('height'));
  if (!validBox) warnings.push('Add a valid viewBox for predictable scaling.');
  const dimensions = validBox ? viewBox.slice(2) : [width || 300, height || 150];
  const aspectRatio = width && height ? width / height : dimensions[0] / dimensions[1];
  const ratio = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;

  const layers = [];
  for (const [index, element] of Array.from(root.children).entries()) {
    if (element.localName !== 'g') continue;
    const name = element.getAttribute('aria-label') || element.getAttribute('inkscape:label') || element.id;
    if (name) layers.push({ index, name });
  }

  const elements = [root, ...root.querySelectorAll('*')];
  const ids = new Set();
  const duplicates = new Set();
  const colorCounts = new Map();
  let rasters = 0;
  let paths = 0;
  let external = false;
  let active = false;
  let animated = false;
  for (const node of elements) {
    if (node.localName === 'path') paths++;
    if (node.id) {
      if (ids.has(node.id)) duplicates.add(node.id);
      ids.add(node.id);
    }
    if (controlElements.has(node.localName)) active = true;
    if (animationElements.has(node.localName) ||
        (node.localName === 'style' && /@(?:-webkit-)?keyframes\s/i.test(node.textContent))) animated = true;
    for (const attribute of node.attributes) {
      const value = attribute.value.trim();
      if (/^on/i.test(attribute.name)) active = true;
      if (attribute.localName === 'href' && value && !/^(#|data:)/i.test(value)) external = true;
      if (/^(fill|stroke|stop-color)$/.test(attribute.name) && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) {
        const color = value.toLowerCase();
        colorCounts.set(color, (colorCounts.get(color) ?? 0) + 1);
      }
    }
    if (node.localName === 'image' || node.localName === 'feImage') rasters++;
  }
  if (duplicates.size) warnings.push(`Duplicate IDs: ${[...duplicates].slice(0, 4).join(', ')}.`);
  if (!root.querySelector('title') && !root.hasAttribute('aria-label')) warnings.push('Add a title or accessible name.');
  if (external) warnings.push('External links or resources may be unavailable in the preview.');
  if (active) warnings.push('The SVG contains active or embedded HTML content. The preview displays it in image mode.');
  if (rasters) warnings.push('Image elements can limit vector editability.');

  const palette = [...colorCounts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([color]) => color);
  return { root, addedNamespace, dimensions, ratio, layers, paths, rasters, animated, warnings, palette };
}

function stopAnimation(root) {
  for (const node of root.querySelectorAll('animate, animateMotion, animateTransform, set')) {
    node.remove();
  }
  const style = root.ownerDocument.createElementNS(SVG_NS, 'style');
  style.textContent = '* { animation: none !important; }';
  root.append(style);
}

export function previewSvg(audit, hiddenLayers, { still = false } = {}) {
  const root = audit.root.cloneNode(true);
  for (const index of hiddenLayers) root.children[index]?.style.setProperty('display', 'none', 'important');
  if (still && audit.animated) stopAnimation(root);
  return serializer.serializeToString(root);
}

export function svgBlob(source) {
  return new Blob([source], { type: 'image/svg+xml' });
}

export async function decodeImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export function canvasOfSize(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function fitSize(ratio, width, height) {
  const fittedWidth = Math.min(width, height * ratio);
  return [Math.max(1, Math.round(fittedWidth)), Math.max(1, Math.round(fittedWidth / ratio))];
}

function drawContained(context, image, width, height) {
  const [fittedWidth, fittedHeight] = fitSize(image.naturalWidth / image.naturalHeight, width, height);
  context.drawImage(image, (width - fittedWidth) / 2, (height - fittedHeight) / 2, fittedWidth, fittedHeight);
}

export function drawDifference(canvas, vector, reference, ratio) {
  const [width, height] = fitSize(ratio, 500, 500);
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.fillStyle = '#f2ecda';
  context.fillRect(0, 0, width, height);
  drawContained(context, reference, width, height);
  const referencePixels = context.getImageData(0, 0, width, height);
  context.fillRect(0, 0, width, height);
  drawContained(context, vector, width, height);
  const vectorPixels = context.getImageData(0, 0, width, height);
  const difference = context.createImageData(width, height);

  let total = 0;
  for (let offset = 0; offset < difference.data.length; offset += 4) {
    let sum = 0;
    for (let channel = 0; channel < 3; channel++) {
      sum += Math.abs(referencePixels.data[offset + channel] - vectorPixels.data[offset + channel]);
    }
    const delta = sum / 3;
    total += delta;
    difference.data[offset] = delta;
    difference.data[offset + 1] = delta;
    difference.data[offset + 2] = delta;
    difference.data[offset + 3] = 255;
  }
  context.putImageData(difference, 0, 0);
  return total / (width * height * 255) * 100;
}

export async function imageToPng(image, maxSize) {
  const [width, height] = fitSize(image.naturalWidth / image.naturalHeight, maxSize, maxSize);
  const canvas = canvasOfSize(width, height);
  canvas.getContext('2d').drawImage(image, 0, 0, width, height);
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('Could not render the PNG.'));
  }, 'image/png'));
}

export async function exportPng(source, ratio) {
  const [width, height] = fitSize(ratio, 1600, 1600);
  const { root, dimensions, animated } = inspectSvg(source);
  const svg = root.cloneNode(true);
  if (animated) stopAnimation(svg);
  svg.setAttribute('width', width);
  svg.setAttribute('height', height);
  if (!svg.hasAttribute('viewBox')) {
    svg.setAttribute('viewBox', `0 0 ${dimensions.join(' ')}`);
  }
  const url = URL.createObjectURL(svgBlob(serializer.serializeToString(svg)));
  try {
    return await imageToPng(await decodeImage(url), 1600);
  } finally {
    URL.revokeObjectURL(url);
  }
}
