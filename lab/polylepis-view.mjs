import {compareCrowns} from './polylepis-study.mjs';

const byId = id => document.getElementById(id);
const habit = byId('habit'), seed = byId('seed'), view = byId('view');
const growth = byId('growth'), showTargets = byId('targets');
const canvas = [byId('fork'), byId('attraction')];
let study, trunks;
const plus = (a, b) => a.map((v, i) => v + b[i]);

function redraw() {
  const stem = trunks[habit.value][seed.value], tip = stem.at(-1);
  const angle = Number(view.value) * Math.PI / 180;
  function project([x, y, z]) {
    const depth = Math.sin(angle) * x + Math.cos(angle) * z;
    return [x * Math.cos(angle) - z * Math.sin(angle), -y + 0.09 * depth, depth];
  }

  // Fit both complete trees and their target envelope together. Growth and the
  // target toggle therefore cannot change the scale or shift the common origin.
  const all = [...stem, ...[...study.fork, ...study.attraction, ...study.targets].map(n => plus(tip, n.p))].map(project);
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const fraction = Number(growth.value) / 100;
  byId('value').value = growth.value + '%';
  growth.setAttribute('aria-valuetext', growth.value + ' percent of growth steps');

  for (const plate of canvas) {
    const {width, height} = plate.getBoundingClientRect();
    if (!width || !height) continue;
    const dpr = window.devicePixelRatio || 1;
    plate.width = Math.round(width * dpr);
    plate.height = Math.round(height * dpr);
    const ctx = plate.getContext('2d');
    ctx.scale(plate.width / width, plate.height / height);
    const scale = Math.min(width * .86 / (right - left || 1), height * .88 / (bottom - top || 1));
    const screen = p => {
      const [x, y, depth] = project(p);
      return [width / 2 + (x - (left + right) / 2) * scale, height / 2 + (y - (top + bottom) / 2) * scale, depth];
    };
    const nodes = study[plate.id];
    const lastStep = Math.max(...nodes.map(n => n.step));
    const step = Math.floor(fraction * lastStep);
    const at = p => screen(plus(tip, p));
    if (plate.id === 'attraction' && showTargets.checked) {
      for (const target of study.targets) {
        const [x, y] = at(target.p);
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, 2 * Math.PI);
        ctx.strokeStyle = '#77886e';
        if (target.reached <= step) ctx.stroke();
        else { ctx.fillStyle = '#627855'; ctx.fill(); }
      }
    }
    const limbs = [];
    for (let i = 1; i < stem.length; i++) {
      const t = (i - 1) / (stem.length - 1);
      limbs.push({a: screen(stem[i - 1]), b: screen(stem[i]), radius: .09 - .048 * t, bark: '#855338'});
    }
    const visible = nodes.filter(n => n.parent >= 0 && n.step <= step);
    for (const node of visible) {
      limbs.push({a: at(nodes[node.parent].p), b: at(node.p), radius: node.radius, bark: '#674a38'});
    }
    limbs.sort((one, two) => (one.a[2] + one.b[2]) - (two.a[2] + two.b[2]));
    ctx.lineCap = 'round';
    for (const {a, b, radius, bark} of limbs) {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.strokeStyle = bark;
      ctx.lineWidth = Math.max(.8, 2 * radius * scale);
      ctx.stroke();
    }
    byId(plate.id + '-stats').textContent = visible.length + ' crown segments · step ' + step + '/' + lastStep;
  }
}

function selectTree() {
  study = compareCrowns(Number(seed.value));
  const leaning = habit.value === 'leaning';
  const photo = '../examples/plants/polylepis-' + (leaning ? 'leaning-40' : 'zigzag-55') + '/reference.webp';
  byId('photo-link').href = byId('photo').src = photo;
  byId('photo').alt = leaning ? 'Several long Polylepis trunks leaning across a woodland path' : 'A horizontal limb crossing upright red-barked trunks';
  redraw();
}

try {
  const response = await fetch('./polylepis-trunks.json');
  if (!response.ok) throw new Error('Trunk samples unavailable');
  trunks = await response.json();
  selectTree();
  for (const control of [seed, habit]) control.addEventListener('change', selectTree);
  for (const control of [view, showTargets, growth]) control.addEventListener('input', redraw);
  new ResizeObserver(redraw).observe(byId('fork'));
} catch (error) {
  byId('fork-stats').textContent = 'Could not load the study. ' + error.message;
}
