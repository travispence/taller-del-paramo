import { demScenes } from './dem-scene.js';
import { natureScenes } from './nature-scenes.js';
import { photoScenes } from './photo-scenes.js';
import { inspectSvg, svgElement as node } from './svg.js';
import { weatherScenes } from './weather-scenes.js';

// The plant studies provide the terrain, authored anchors, and reusable SVG symbols.
const placementPattern = /^translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\) scale\(([-\d.]+) ([-\d.]+)\)$/;

const windMotion = `
@keyframes seeded-gust {
  from, to { transform: skewX(0deg); }
  24% { transform: skewX(var(--gust)); }
  43% { transform: skewX(var(--rebound)); }
  64% { transform: skewX(var(--aftergust)); }
  83% { transform: skewX(var(--rebound)); }
}
@keyframes seeded-glint {
  from, to { transform: translateX(0); opacity: .28; }
  38% { transform: translateX(var(--glint)); opacity: .76; }
  70% { transform: translateX(var(--glint)); opacity: .38; }
}
@media (prefers-reduced-motion: no-preference) {
  .seeded-gust { animation: seeded-gust var(--time) ease-in-out var(--delay); }
  .seeded-glint { animation: seeded-glint var(--time) ease-in-out var(--delay); }
}`;

const waterMotion = `
@keyframes seeded-foam {
  from { stroke-dashoffset: var(--flow-start); }
  to { stroke-dashoffset: var(--flow-end); }
}
@keyframes seeded-ripple {
  from { transform: scale(.36, .44); opacity: .83; }
  to { transform: scale(1.3, 1.22); opacity: 0; }
}
@keyframes seeded-spray {
  from { transform: translate(0, 1px); opacity: .42; }
  47% { transform: translate(var(--spray-half), var(--spray-lift)); opacity: .56; }
  to { transform: translate(var(--spray-x), var(--spray-y)); opacity: 0; }
}
@media (prefers-reduced-motion: no-preference) {
  .seeded-foam { animation: seeded-foam var(--time) linear 3; }
  .seeded-ripple { animation: seeded-ripple var(--time) ease-out var(--delay) 3; }
  .seeded-spray { animation: seeded-spray var(--time) ease-out var(--delay) 3; }
}`;

function seededRandom(seed) {
  // Mulberry32 keeps SVG geometry and timing repeatable for a given seed.
  let state = seed >>> 0;
  return (min, max) => {
    state = (state + 0x6D2B79F5) >>> 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    const unit = ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    return min + unit * (max - min);
  };
}

function varyPlants(root, selector, random, options) {
  const { shift, scale, motionStrength = 0, variants = [] } = options;
  for (const use of root.querySelectorAll(selector)) {
    const match = use.getAttribute('transform')?.match(placementPattern);
    if (!match) continue;
    const [x, y, angle, sx, sy] = match.slice(1).map(Number);
    const at = `${(x + random(-shift, shift)).toFixed(2)} ${(y + random(-shift * .35, shift * .35)).toFixed(2)}`;
    const size = random(1 - scale, 1 + scale);
    const turn = angle + random(-5, 5);
    const choices = variants.find(group => group.includes(use.getAttribute('href')));
    if (choices) use.setAttribute('href', choices[Math.floor(random(0, choices.length))]);

    const hinge = node(root, 'g', { transform: `translate(${at})` });
    use.replaceWith(hinge);
    use.setAttribute('transform', `rotate(${turn.toFixed(2)}) scale(${(sx * size).toFixed(3)} ${(sy * size).toFixed(3)})`);
    if (motionStrength) {
      const strength = random(.55, 1.20) * motionStrength;
      const across = motionStrength < 0 ? x / 1000 : 1 - x / 1000;
      const delay = .06 + .70 * Math.max(0, Math.min(1, across)) + random(0, .16);
      const gust = node(root, 'g', {
        class: 'seeded-gust',
        style: `--time:${random(3.48, 3.85).toFixed(2)}s;--delay:${delay.toFixed(2)}s;`
          + `--gust:${strength.toFixed(1)}deg;--rebound:${(-strength * .27).toFixed(1)}deg;`
          + `--aftergust:${(strength * .47).toFixed(1)}deg`,
      });
      hinge.append(gust);
      gust.append(use);
    } else {
      hinge.append(use);
    }
  }
}

function lagunasWind(root, random) {
  const gust = random(9, 17) * (random(0, 1) < .5 ? -1 : 1);
  varyPlants(root, '#tussocks > use, #flowers > use, #lupines > use, #oreocallis > use, #herbs > use', random, {
    shift: 11, scale: .20, motionStrength: gust,
    variants: [['#plant-lupine-spires', '#plant-lupine-fan']],
  });
  varyPlants(root, '#gentians > use, #paramo-groundcover > use, #clubmoss > use', random, {
    shift: 15, scale: .22,
    variants: [['#plant-gentian-mat', '#plant-gentian-islets']],
  });

  // Clip reflections to the two base lake silhouettes. The near slope still occludes them.
  const water = root.querySelector('#water');
  const clip = node(root, 'clipPath', { id: 'seeded-lake-clip' });
  for (const index of [0, 2]) {
    clip.append(node(root, 'path', { d: water.children[index].getAttribute('d') }));
  }
  root.querySelector('defs').append(clip);
  const glints = node(root, 'g', {
    id: 'seeded-lake-glints', 'aria-label': 'Lake glints', 'clip-path': 'url(#seeded-lake-clip)',
    fill: 'none', stroke: '#c6ded1', 'stroke-linecap': 'round',
  });
  water.after(glints);
  for (let i = 0; i < 28; i++) {
    const distant = i < 8;
    const x = random(distant ? 582 : 272, distant ? 788 : 715);
    const y = random(distant ? 152 : 198, distant ? 188 : 285);
    glints.append(node(root, 'path', {
      class: 'seeded-glint', opacity: '.28',
      d: `M${x.toFixed(1)} ${y.toFixed(1)}h${random(9, distant ? 26 : 54).toFixed(1)}`,
      'stroke-width': random(.65, distant ? 1.1 : 1.7).toFixed(2),
      style: `--glint:${(random(6, 23) * (gust < 0 ? 1 : -1)).toFixed(1)}px;`
        + `--time:${random(3, 4.1).toFixed(2)}s;--delay:${random(.05, .62).toFixed(2)}s`,
    }));
  }
}

function ravineFlow(root, random) {
  root.querySelector(':scope > style')?.remove();
  varyPlants(root, '#understory > use, #rock-moss > use, #orchids > use', random, {
    shift: 10, scale: .21,
    variants: [['#plant-fern-full', '#plant-fern-compact', '#plant-fern-leaning']],
  });
  const tempo = random(.90, 1.18);
  for (const path of root.querySelectorAll('#foam-travel > path')) {
    const pattern = Array.from({ length: 6 }, (_, index) =>
      Math.round(index % 2 ? random(8, 21) : random(5, 15)));
    const offset = -Math.round(random(0, 46));
    const repeat = pattern.reduce((length, part) => length + part, 0);
    path.setAttribute('class', 'seeded-foam');
    path.setAttribute('stroke-dasharray', pattern.join(' '));
    path.setAttribute('stroke-dashoffset', offset);
    path.setAttribute('style', `--flow-start:${offset}px;--flow-end:${offset - repeat}px;`
      + `--time:${(random(.85, 1.29) * tempo).toFixed(2)}s`);
  }

  const ripples = root.querySelector('#ripples');
  ripples.querySelectorAll('ellipse').forEach(ellipse => ellipse.remove());
  for (let i = 0; i < 3; i++) {
    const pivot = node(root, 'g', {
      transform: `translate(${random(-9, 12).toFixed(1)} ${(i * 3 + random(-2, 3)).toFixed(1)})`,
    });
    pivot.append(node(root, 'ellipse', {
      class: 'seeded-ripple', rx: random(36, 64).toFixed(1), ry: random(5, 10).toFixed(1),
      'stroke-width': i === 0 ? '1.5' : '1.1', opacity: i === 0 ? '.46' : '.23',
      style: `--time:${(random(1.05, 1.16) * tempo).toFixed(2)}s;--delay:${(i * .22).toFixed(2)}s`,
    }));
    ripples.append(pivot);
  }

  const spray = node(root, 'g', { id: 'seeded-spray', 'aria-label': 'Water spray', fill: '#f0eed1' });
  ripples.after(spray);
  for (let i = 0; i < 19; i++) {
    const drift = random(-43, 38);
    const lift = random(-38, -13);
    spray.append(node(root, 'circle', {
      class: 'seeded-spray', cx: random(406, 446).toFixed(1), cy: random(475, 488).toFixed(1),
      r: random(.65, 1.75).toFixed(2), opacity: '.25',
      style: `--spray-half:${(drift * .55).toFixed(1)}px;--spray-lift:${lift.toFixed(1)}px;`
        + `--spray-x:${drift.toFixed(1)}px;--spray-y:${random(1, 9).toFixed(1)}px;`
        + `--time:${(random(.63, 1.02) * tempo).toFixed(2)}s;--delay:${random(0, .86).toFixed(2)}s`,
    }));
  }
}

const scenes = {
  wind: {
    draw: lagunasWind, motion: windMotion,
    description: 'A gust travels through the grass and glints cross the lakes.',
  },
  flow: {
    draw: ravineFlow, motion: waterMotion,
    description: 'Water spray arcs from the lower fall as ripples spread across the pool.',
  },
  ...natureScenes,
  ...photoScenes,
  ...weatherScenes,
  ...demScenes,
};

export function isSceneSeed(value) {
  return Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
}

const insectAnimation = 'animate, animateMotion, animateTransform, set';
const insectMotion = `
@media (prefers-reduced-motion: no-preference) {
  .scene-insect-motion { display: inline; }
  .scene-insect-rest { display: none; }
}`;

function prefixInsectIds(group, prefix) {
  const elements = [...group.querySelectorAll('*')];
  const ids = new Map(elements.filter(element => element.id).map(element => [element.id, prefix + element.id]));
  if (!ids.size) return;
  for (const element of elements) {
    if (element.id) element.id = ids.get(element.id);
    for (const { name, localName, namespaceURI, value } of [...element.attributes]) {
      let updated = value.replace(/url\(#([^)]+)\)/g, (reference, id) => ids.has(id) ? `url(#${ids.get(id)})` : reference);
      if (localName === 'href' && ids.has(updated.slice(1)) && updated.startsWith('#')) updated = '#' + ids.get(updated.slice(1));
      if (name === 'aria-labelledby' || name === 'aria-describedby') updated = updated.split(/\s+/).map(id => ids.get(id) ?? id).join(' ');
      if (updated !== value) element.setAttributeNS(namespaceURI, name, updated);
    }
  }
}

function drawInsect(root, { source, label, at, anchor, scale, angle = 0, delay = 0 }, index) {
  const actor = inspectSvg(source).root;
  const layer = node(root, 'g', {
    id: `scene-insect-${index + 1}`, 'aria-label': label,
    transform: `translate(${at.join(' ')}) rotate(${angle}) scale(${scale}) translate(${-anchor[0]} ${-anchor[1]})`,
  });
  const motion = node(root, 'g', { class: 'scene-insect-motion', display: 'none' });
  for (const child of actor.children) {
    if (child.localName === 'g' || child.localName === 'defs') motion.append(root.ownerDocument.importNode(child, true));
  }
  prefixInsectIds(motion, `${layer.id}-`);

  // The animated and still poses share the gradients and clip paths.
  const sceneDefs = root.querySelector(':scope > defs');
  for (const defs of motion.querySelectorAll('defs')) {
    sceneDefs.append(...defs.children);
    defs.remove();
  }
  const still = motion.cloneNode(true);
  still.setAttribute('class', 'scene-insect-rest');
  still.removeAttribute('display');
  for (const animation of still.querySelectorAll(insectAnimation)) animation.remove();
  prefixInsectIds(still, 'rest-');

  for (const animation of motion.querySelectorAll(insectAnimation)) {
    animation.setAttribute('begin', `${delay}s`);
    animation.setAttribute('repeatCount', '1');
  }
  layer.append(still, motion);
  root.append(layer);
}

export function generateScene(template, scene, seed, data, { name, insects = [] } = {}) {
  const root = new DOMParser().parseFromString(template, 'image/svg+xml').documentElement;
  const recipe = scenes[scene];
  // A recipe returns extra CSS, or { motion, summary } when it also describes what it drew.
  const result = recipe.draw(root, seededRandom(seed), data);
  const generatedMotion = typeof result === 'object' && result ? result.motion : result;
  const style = node(root, 'style', {});
  const title = root.querySelector('title');
  const description = root.querySelector('desc');
  title.textContent = `${(insects.length && name) || recipe.title || title.textContent} · seed ${seed}`;
  description.textContent = recipe.title ? recipe.description : `${description.textContent} ${recipe.description}`;
  if (result?.summary) description.textContent += ` ${result.summary}`;
  if (insects.length) {
    insects.forEach((placement, index) => drawInsect(root, placement, index));
    description.textContent += ` Insect illustrations with staged motion: ${insects.map(({ label }) => label).join(', ')}.`;
  }
  root.setAttribute('data-seed', seed);
  style.textContent = recipe.motion + (generatedMotion ?? '') + (insects.length ? insectMotion : '');
  root.append(style);
  return new XMLSerializer().serializeToString(root);
}
