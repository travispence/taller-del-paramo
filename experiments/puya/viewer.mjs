import { growComparison, preset } from './preset.mjs';
import { renderComparison } from './render.mjs';

const get = id => document.getElementById(id);
const requested = new URLSearchParams(location.search).get('view');
const selected = Object.hasOwn(preset.cases, requested) ? requested : 'reference';

for (const [key, view] of Object.entries(preset.cases)) {
  const link = document.createElement('a');
  link.href = '?' + new URLSearchParams({ view: key });
  link.textContent = view.label;
  if (key === selected) link.setAttribute('aria-current', 'page');
  get('cases').append(link);
}

const { path, size: [width, height], crop: [x, y, cropWidth, cropHeight] } = preset.reference;
const aspect = cropWidth / cropHeight;
const reference = get('reference');
get('plates').style.setProperty('--crop-ratio', aspect);
reference.width = width;
reference.height = height;
reference.style.width = width / cropWidth * 100 + '%';
reference.style.height = height / cropHeight * 100 + '%';
reference.style.left = -x / cropWidth * 100 + '%';
reference.style.top = -y / cropHeight * 100 + '%';
reference.src = path;

const comparison = growComparison(selected);
const { yaw, pitch } = comparison.camera;
try {
  renderComparison(comparison, { baseline: get('baseline'), candidate: get('candidate') }, aspect);
  for (const key of ['baseline', 'candidate']) {
    const count = new Intl.NumberFormat('en').format(comparison[key].triangles);
    get(key + '-count').textContent = count + ' whole-plant triangles';
  }
  get('status').textContent = 'Azimuth ' + yaw + '° · elevation ' + pitch + '° · orthographic head crop';
} catch (error) {
  console.error(error);
  get('status').textContent = 'The comparison requires WebGL. The field photograph remains available.';
}
