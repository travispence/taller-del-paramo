import { colibriArt, colibriDefs, colibriWingKeyframes } from './colibri-art.js';
import { dragonflyBody, dragonflyWingPair, fogSilhouette } from './nature-scenes.js';
import { svgElement as node } from './svg.js';

// Shared weather and bloom motion. Every element carries its own timing in custom properties.
const weatherMotion = `
@keyframes wx-fall {
  from { transform: translate(0, 0); opacity: 0; }
  18% { opacity: var(--o); }
  to { transform: translate(var(--dx), var(--dy)); opacity: var(--o); }
}
@keyframes wx-fade { from { opacity: var(--from); } to { opacity: var(--to); } }
@keyframes wx-move { from { transform: translate(var(--move)); } to { transform: translate(0, 0); } }
@keyframes wx-ring {
  from { transform: scale(.2); opacity: var(--o); }
  to { transform: scale(1.7); opacity: 0; }
}
@keyframes wx-open {
  from { transform: rotate(-24deg) scale(.18, .26); }
  72% { transform: rotate(3deg) scale(1.06); }
  to { transform: rotate(0) scale(1); }
}
@keyframes wx-bounce {
  from { transform: translate(var(--sx), var(--h)); opacity: .95; animation-timing-function: ease-in; }
  60% { transform: translate(0, 0); animation-timing-function: ease-out; }
  76% { transform: translate(var(--kick), var(--hop)); animation-timing-function: ease-in; }
  90% { transform: translate(var(--rest), 0); opacity: .95; }
  to { transform: translate(var(--rest), 0); opacity: 0; }
}
@keyframes wx-drip {
  from, 42% { transform: translate(0, 0) scale(.3); opacity: 0; }
  56% { transform: translate(0, 0) scale(1, 1.35); opacity: .95; animation-timing-function: ease-in; }
  92% { transform: translate(0, var(--drop)) scale(.75, 1.5); opacity: .9; }
  to { transform: translate(0, var(--drop)) scale(.2); opacity: 0; }
}
@keyframes wx-splash {
  from, 90% { transform: scale(.1); opacity: 0; }
  93% { opacity: .85; }
  to { transform: scale(1.5, .7); opacity: 0; }
}
@keyframes wx-shimmer { from, to { opacity: var(--lo); } 50% { opacity: var(--hi); } }
@keyframes wx-rise {
  from { transform: translate(0, 0) scale(.6); opacity: 0; }
  35% { opacity: var(--o); }
  to { transform: translate(var(--dx), var(--dy)) scale(1.4); opacity: 0; }
}
@keyframes wx-cover {
  from { opacity: 0; }
  40%, 62% { opacity: var(--peak); }
  to { opacity: 0; }
}
@keyframes wx-arrive { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: no-preference) {
  .wx-fall { animation: wx-fall var(--t) linear var(--d) var(--n) both; }
  .wx-fade { animation: wx-fade var(--t) ease-in-out var(--d, 0s) both; }
  .wx-move { animation: wx-move var(--t) ease-in-out var(--d, 0s) both; }
  .wx-ring { animation: wx-ring var(--t) ease-out var(--d) var(--n, 1) both; }
  .wx-open { animation: wx-open var(--t) cubic-bezier(.24,.72,.35,1) var(--d) both; }
  .wx-bounce { animation: wx-bounce var(--t) linear var(--d) both; }
  .wx-drip { animation: wx-drip var(--t) linear var(--d) var(--n) both; }
  .wx-splash { animation: wx-splash var(--t) linear var(--d) var(--n) both; }
  .wx-shimmer { animation: wx-shimmer var(--t) ease-in-out var(--d) var(--n, 1) both; }
  .wx-rise { animation: wx-rise var(--t) ease-out var(--d) both; }
  .wx-cover { animation: wx-cover var(--t) ease-in-out var(--d) both; }
}`;

const f1 = value => value.toFixed(1);
const f2 = value => value.toFixed(2);

function layer(root, id, label, after) {
  const group = node(root, 'g', { id, 'aria-label': label });
  if (after) root.querySelector('#' + after).after(group);
  else root.append(group);
  return group;
}

function definitions(root, markup) {
  const fragment = node(root, 'g', {});
  fragment.innerHTML = markup;
  root.querySelector('defs').append(...fragment.children);
}

// A placed plant is `translate(x y) rotate(a) scale(sx sy)` over a symbol whose ground sits at (160, 280).
function placement(use) {
  const [x, y, angle, sx, sy] = use.getAttribute('transform').match(/[-\d.]+/g).map(Number);
  const radians = angle * Math.PI / 180;
  return ([px, py]) => {
    const [lx, ly] = [(px - 160) * sx, (py - 280) * (sy ?? sx)];
    return [x + lx * Math.cos(radians) - ly * Math.sin(radians), y + lx * Math.sin(radians) + ly * Math.cos(radians)];
  };
}

// Weather overlays sit above every plant layer but below the birds and insects.
function lastPlantLayer(root) {
  return ['herbs', 'clubmoss'].find(id => root.querySelector('#' + id));
}

function timing(properties) {
  return Object.entries(properties).map(([key, value]) => `--${key}:${value}`).join(';');
}

/**
 * Move a symbol's flower group out of the shared symbol and into each placement, so every
 * flower can open at its own time. `delayOf` receives the flower's position in the scene.
 */
function bloomPlacements(root, groupId, useSelector, delayOf, random) {
  const heads = root.querySelector('#' + groupId);
  if (!heads) return [];
  heads.remove();
  const opened = [];
  for (const use of root.querySelectorAll(useSelector)) {
    const toScene = placement(use);
    const copy = node(root, 'g', { transform: `${use.getAttribute('transform')} translate(-160 -280)`, 'aria-label': 'Opening flowers' });
    for (const original of heads.children) {
      const head = original.cloneNode(true);
      const at = (head.getAttribute('transform') ?? '').match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/);
      const local = at ? [Number(at[1]), Number(at[2])] : [160, 200];
      const hinge = node(root, 'g', { transform: head.getAttribute('transform') ?? '' });
      head.removeAttribute('transform');
      const scene = toScene(local);
      const fold = node(root, 'g', {
        class: 'wx-open', style: timing({ d: `${f2(delayOf(scene))}s`, t: `${f2(random(.7, 1.25))}s` }),
      });
      fold.append(head);
      hinge.append(fold);
      copy.append(hinge);
      opened.push(scene);
    }
    use.after(copy);
  }
  return opened;
}

function rainStreaks(root, parent, random, { count, length, width, colour, opacity, slant, until, period }) {
  for (let i = 0; i < count; i++) {
    const x = random(-140, 1120);
    const y = random(-60, 540);
    const fall = random(110, 170);
    const dx = Math.tan(slant * Math.PI / 180) * fall;
    const cycle = random(...period);
    const start = random(0, cycle);
    parent.append(node(root, 'line', {
      class: 'wx-fall', x1: f1(x), y1: f1(y), x2: f1(x + Math.tan(slant * Math.PI / 180) * length), y2: f1(y + length),
      stroke: colour, 'stroke-width': f2(width * random(.8, 1.2)), 'stroke-linecap': 'round', opacity: 0,
      style: timing({ o: f2(opacity * random(.7, 1.15)), dx: `${f1(dx)}px`, dy: `${f1(fall)}px`, t: `${f2(cycle)}s`,
        d: `${f2(start)}s`, n: Math.max(1, Math.floor((until - start) / cycle)) }),
    }));
  }
}

function ringsOn(root, parent, random, { count, region, until, size }) {
  for (let i = 0; i < count; i++) {
    const [x0, y0, x1, y1] = region;
    const cycle = random(.6, .95);
    const start = random(0, Math.max(.2, until - cycle));
    const pivot = node(root, 'g', { transform: `translate(${f1(random(x0, x1))} ${f1(random(y0, y1))})` });
    pivot.append(node(root, 'ellipse', {
      class: 'wx-ring', rx: f1(random(...size)), ry: f1(random(...size) * .3), fill: 'none', stroke: '#e3eee9',
      'stroke-width': '.9', opacity: 0,
      style: timing({ o: f2(random(.45, .8)), t: `${f2(cycle)}s`, d: `${f2(start)}s`, n: Math.max(1, Math.floor((until - start) / cycle)) }),
    }));
    parent.append(pivot);
  }
}

function cloudBanks(root, parent, random, { count, band, colour, heading, until, density }) {
  for (let i = 0; i < count; i++) {
    const exit = heading * random(520, 820);
    const drift = node(root, 'g', {
      class: 'wx-move', style: timing({ move: `${f1(-exit)}px, ${f1(random(-8, 8))}px`, t: `${f2(until * random(.9, 1.1))}s` }),
      transform: `translate(${f1(exit)} 0)`,
    });
    const fade = node(root, 'g', {
      class: 'wx-fade', opacity: 0, style: timing({ from: f2(density * random(.75, 1)), to: 0, t: `${f2(until)}s` }),
    });
    fade.append(node(root, 'path', {
      d: fogSilhouette(random(-120, 860), random(...band), random(320, 560), random(40, 82), random),
      fill: colour, filter: 'url(#wx-soft)',
    }));
    drift.append(fade);
    parent.append(drift);
  }
}

/* Squall over Lagunas ----------------------------------------------------------------------- */

function drawSquall(root, random) {
  const heading = random(0, 1) < .5 ? -1 : 1;
  const rainEnds = random(3.2, 3.9);
  const sunStarts = rainEnds - random(.4, .7);
  const sweep = x => (heading > 0 ? x : 1000 - x) / 1000;
  definitions(root, `
    <filter id="wx-soft" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
    <clipPath id="wx-lakes"><path d="${root.querySelector('#water').children[0].getAttribute('d')}"/>
      <path d="${root.querySelector('#water').children[2].getAttribute('d')}"/></clipPath>
    <linearGradient id="wx-sunband" x1="0" x2="1"><stop stop-color="#ffe3a0" stop-opacity="0"/>
      <stop offset=".5" stop-color="#ffe3a0" stop-opacity=".34"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></linearGradient>
    <linearGradient id="wx-bow-fade" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".2"/>
      <stop offset=".35" stop-color="#fff"/><stop offset=".72" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="wx-bow-mask"><rect width="1000" height="563" fill="url(#wx-bow-fade)"/></mask>`);

  // The rainbow stands over the lake, in front of the far slopes and behind the near ground.
  const bow = layer(root, 'squall-rainbow', 'Rainbow over the lake', 'water');
  const centre = [random(420, 600), random(330, 370)];
  const radius = random(250, 300);
  bow.setAttribute('class', 'wx-fade');
  bow.setAttribute('opacity', '.42');
  bow.setAttribute('mask', 'url(#wx-bow-mask)');
  bow.setAttribute('style', timing({ from: 0, to: .42, d: `${f2(sunStarts + 1)}s`, t: '1.8s' }));
  ['#d9584a', '#e79a4a', '#efd36a', '#8fbf73', '#5f9fc4', '#6e6fb8', '#8a62a8'].forEach((colour, band) => {
    const r = radius - band * 5.2;
    bow.append(node(root, 'path', {
      d: `M${f1(centre[0] - r)} ${f1(centre[1])}A${f1(r)} ${f1(r * .92)} 0 0 1 ${f1(centre[0] + r)} ${f1(centre[1])}`,
      fill: 'none', stroke: colour, 'stroke-width': '5.6', opacity: '.75',
    }));
  });

  const rings = layer(root, 'squall-rings', 'Rain on the lakes', 'water');
  rings.setAttribute('clip-path', 'url(#wx-lakes)');
  ringsOn(root, rings, random, { count: 46, region: [250, 145, 810, 305], until: rainEnds, size: [3, 7] });

  const sky = layer(root, 'squall-clouds', 'Storm clouds clearing', 'high-slopes');
  cloudBanks(root, sky, random, { count: 6, band: [10, 150], colour: '#3e4a55', heading, until: sunStarts + 1.6, density: .9 });

  // Opening flowers follow the light across the valley.
  const bloomAt = ([x]) => sunStarts + .5 + 2.2 * sweep(x) + random(0, .45);
  bloomPlacements(root, 'paramo-daisies-flower-heads', '#flowers > use', bloomAt, random);
  bloomPlacements(root, 'gentian-mat-open-stars', '#gentians > use[href="#plant-gentian-mat"]', bloomAt, random);
  bloomPlacements(root, 'gentian-islets-open-stars', '#gentians > use[href="#plant-gentian-islets"]', bloomAt, random);

  const gloom = layer(root, 'squall-gloom', 'Storm light', lastPlantLayer(root));
  gloom.append(node(root, 'rect', {
    class: 'wx-fade', width: 1000, height: 563, fill: '#1c2834', opacity: 0,
    style: timing({ from: .46, to: 0, d: `${f2(sunStarts - .6)}s`, t: '2.6s' }),
  }));
  const light = node(root, 'g', {
    class: 'wx-move', transform: `translate(${heading * 1300} 0)`,
    style: timing({ move: `${-heading * 1300}px, 0px`, d: `${f2(sunStarts)}s`, t: '3.4s' }),
  });
  light.append(node(root, 'rect', { x: -250, y: 0, width: 520, height: 563, fill: 'url(#wx-sunband)' }));
  gloom.append(light);
  gloom.append(node(root, 'rect', {
    class: 'wx-fade', width: 1000, height: 563, fill: '#ffe7b0', opacity: '.07',
    style: timing({ from: 0, to: .07, d: `${f2(sunStarts + 1)}s`, t: '2s' }),
  }));

  const rain = layer(root, 'squall-rain', 'Rain squall', 'squall-gloom');
  rain.setAttribute('class', 'wx-fade');
  rain.setAttribute('opacity', 0);
  rain.setAttribute('style', timing({ from: 1, to: 0, d: `${f2(rainEnds - 1.1)}s`, t: '1.3s' }));
  const slant = heading * random(10, 20);
  for (const [count, length, width, opacity, period] of [[120, 11, .7, .28, [.55, .75]], [80, 18, 1, .36, [.42, .55]], [42, 30, 1.4, .42, [.32, .42]]]) {
    rainStreaks(root, rain, random, { count, length, width, colour: '#d7e2e6', opacity, slant, until: rainEnds, period });
  }

  // The colibrí waits out the rain, then makes its usual visit.
  const arrives = sunStarts + random(1.6, 2.2);
  return `@media (prefers-reduced-motion: no-preference) {
  #colibri { animation: wx-arrive .2s linear ${f2(arrives)}s both; }
  #colibri .colibri-flight, #colibri .colibri-near-wing, #colibri .colibri-far-wing { animation-delay: ${f2(arrives)}s; }
}`;
}

/* Drizzle in the ravine --------------------------------------------------------------------- */

const BILL = [-51, 3];

function birdPose(target, facing, tilt, scale) {
  // Place the bird so its bill tip touches `target`. The drawing faces left; facing −1 mirrors it.
  const radians = tilt * Math.PI / 180;
  const bx = BILL[0] * scale * facing;
  const by = BILL[1] * scale;
  return [target[0] - (bx * Math.cos(radians) - by * Math.sin(radians)), target[1] - (bx * Math.sin(radians) + by * Math.cos(radians))];
}

function drawDrizzle(root, random) {
  const drizzleEnds = random(3.4, 4.1);
  const clears = drizzleEnds - .5;
  definitions(root, `
    <filter id="wx-soft" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="8"/></filter>
    <clipPath id="wx-pool"><path d="${root.querySelector('#water').children[0].getAttribute('d')}"/></clipPath>
    <linearGradient id="wx-shaft" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="#fff8dc" stop-opacity=".62"/>
      <stop offset=".7" stop-color="#fff8dc" stop-opacity=".12"/><stop offset="1" stop-color="#fff8dc" stop-opacity="0"/></linearGradient>
    <radialGradient id="wx-drop" cx=".35" cy=".3"><stop stop-color="#ffffff"/><stop offset=".5" stop-color="#cfe6e4"/><stop offset="1" stop-color="#7fa8a6"/></radialGradient>
    ${colibriDefs}`);

  const pool = layer(root, 'drizzle-rings', 'Drizzle on the pool', 'ripples');
  pool.setAttribute('clip-path', 'url(#wx-pool)');
  ringsOn(root, pool, random, { count: 22, region: [318, 470, 510, 556], until: drizzleEnds, size: [3, 6] });

  const mist = layer(root, 'drizzle-mist', 'Mist in the ravine', 'woodland');
  const heading = random(0, 1) < .5 ? -1 : 1;
  for (let i = 0; i < 4; i++) {
    const drift = node(root, 'g', { class: 'wx-move', style: timing({ move: `${f1(-heading * random(120, 220))}px, 0px`, t: `${f2(random(6.5, 8))}s` }) });
    const fade = node(root, 'g', { class: 'wx-fade', opacity: '.16', style: timing({ from: f2(random(.55, .75)), to: .16, t: `${f2(clears + 2.4)}s` }) });
    fade.append(node(root, 'path', { d: fogSilhouette(random(-200, 640), random(150, 460), random(420, 640), random(50, 90), random), fill: '#e2ebe6', filter: 'url(#wx-soft)' }));
    drift.append(fade);
    mist.append(drift);
  }

  // Light breaks in through the gap above the falls once the drizzle eases.
  const shafts = layer(root, 'drizzle-light', 'Light shafts', 'drizzle-mist');
  for (let i = 0; i < 3; i++) {
    const top = random(520, 760);
    const width = random(34, 70);
    const lean = random(-260, -170);
    const beam = node(root, 'polygon', {
      points: `${f1(top)},-10 ${f1(top + width)},-10 ${f1(top + width * 2.4 + lean)},563 ${f1(top + lean)},563`,
      fill: 'url(#wx-shaft)', class: 'wx-shimmer', opacity: '.3',
      style: timing({ lo: .18, hi: .42, t: `${f2(random(2.6, 3.4))}s`, d: `${f2(clears + i * .35)}s`, n: 2 }),
    });
    const fade = node(root, 'g', { class: 'wx-fade', opacity: 1, style: timing({ from: 0, to: 1, d: `${f2(clears)}s`, t: '1.6s' }) });
    fade.append(beam);
    shafts.append(fade);
  }

  // Drops gather on leaf tips and fall into the understory.
  const drips = layer(root, 'drizzle-drips', 'Drops falling from leaves');
  const leafy = [...root.querySelectorAll('#understory > use, #macleania > use')];
  for (let i = 0; i < 14; i++) {
    const toScene = placement(leafy[Math.floor(random(0, leafy.length))]);
    const [x, y] = toScene([160 + random(-95, 95), 280 - random(110, 230)]);
    const cycle = random(1.3, 2.1);
    const start = random(0, 1.2);
    const runs = Math.max(1, Math.floor((drizzleEnds + 1.5 - start) / cycle));
    const fall = random(24, 58);
    const pivot = node(root, 'g', { transform: `translate(${f1(x)} ${f1(y)})` });
    pivot.append(node(root, 'ellipse', {
      class: 'wx-drip', rx: '1.7', ry: '2.3', fill: 'url(#wx-drop)', opacity: 0,
      style: timing({ drop: `${f1(fall)}px`, t: `${f2(cycle)}s`, d: `${f2(start)}s`, n: runs }),
    }));
    const splash = node(root, 'g', { transform: `translate(0 ${f1(fall + 2)})` });
    splash.append(node(root, 'ellipse', {
      class: 'wx-splash', rx: 5, ry: 2, fill: 'none', stroke: '#e9f4f0', 'stroke-width': '.8', opacity: 0,
      style: timing({ t: `${f2(cycle)}s`, d: `${f2(start)}s`, n: runs }),
    }));
    pivot.append(splash);
    drips.append(pivot);
  }

  const drizzle = layer(root, 'drizzle-rain', 'Drizzle');
  drizzle.setAttribute('class', 'wx-fade');
  drizzle.setAttribute('opacity', 0);
  drizzle.setAttribute('style', timing({ from: 1, to: 0, d: `${f2(drizzleEnds - 1.2)}s`, t: '1.4s' }));
  rainStreaks(root, drizzle, random, { count: 170, length: 7, width: .55, colour: '#e3ece9', opacity: .32, slant: heading * random(4, 9), until: drizzleEnds, period: [.6, .85] });

  const bloomAt = ([x, y]) => clears + .6 + (563 - y) * .002 + random(0, 1.1);
  bloomPlacements(root, 'epidendrum-violet-fringed-flowers', '#orchids > use[href="#plant-epidendrum-violet"]', bloomAt, random);
  bloomPlacements(root, 'epidendrum-ivory-fringed-flowers', '#orchids > use[href="#plant-epidendrum-ivory"]', bloomAt, random);
  bloomPlacements(root, 'gentian-islets-open-stars', '#gentians > use', bloomAt, random);

  // The colibrí works along the Macleania bells, probing each mouth from below.
  const bells = [];
  for (const use of root.querySelectorAll('#macleania > use')) {
    const toScene = placement(use);
    const id = use.getAttribute('href').slice(1).replace('plant-', '') + '-pendant-bells';
    for (const bell of root.querySelector('#' + id).children) {
      const [x, y, turn, size] = bell.getAttribute('transform').match(/[-\d.]+/g).map(Number);
      const radians = turn * Math.PI / 180;
      bells.push(toScene([x - Math.sin(radians) * 42 * size, y + Math.cos(radians) * 42 * size]));
    }
  }
  const left = bells.filter(([x]) => x < 500).sort(() => random(-1, 1));
  const right = bells.filter(([x]) => x >= 500).sort(() => random(-1, 1));
  const route = random(0, 1) < .5 ? [left[0], left[1], right[0]] : [right[0], right[1], left[0]];
  const scale = random(.56, .64);
  const frames = [];
  let t = clears + random(.9, 1.4);
  const enterFrom = route[0][0] < 500 ? -1 : 1;
  // Enter from the nearer side, facing the direction of flight.
  frames.push([t - 1.1, [enterFrom < 0 ? -120 : 1120, route[0][1] - 140], enterFrom < 0 ? -1 : 1, -10, scale * .8]);
  let facing = enterFrom < 0 ? -1 : 1;
  route.forEach((mouth, index) => {
    if (index) {
      facing = mouth[0] > route[index - 1][0] ? -1 : 1;
      t += Math.min(1.4, .35 + Math.abs(mouth[0] - route[index - 1][0]) / 700);
    }
    const tilt = facing * 34;
    const hover = birdPose(mouth, facing, tilt, scale);
    const back = [hover[0] + facing * 7, hover[1] + 6];
    frames.push([t, back, facing, tilt, scale]);
    frames.push([t + .35, hover, facing, tilt, scale]);
    frames.push([t + .7, [hover[0] + facing * 2, hover[1] + 2], facing, tilt + facing * 4, scale]);
    frames.push([t + 1, hover, facing, tilt, scale]);
    frames.push([t + 1.25, back, facing, tilt - facing * 8, scale]);
    t += 1.25;
  });
  const exit = route.at(-1)[0] < 500 ? -1 : 1;
  frames.push([t + 1.1, [exit < 0 ? -140 : 1140, route.at(-1)[1] - 190], exit < 0 ? 1 : -1, -12, scale * .8]);
  const total = frames.at(-1)[0] - frames[0][0];
  const begin = frames[0][0];
  const keyframes = frames.map(([time, [x, y], face, tilt, size]) =>
    `${f2((time - begin) / total * 100)}% { transform: translate(${f1(x)}px, ${f1(y)}px) rotate(${f1(tilt)}deg) scale(${f2(face * size)}, ${f2(size)}); }`).join('\n  ');

  const bird = layer(root, 'drizzle-colibri', 'Colibrí at the Macleania');
  // The still pose shows the colibrí at its first bell.
  const rest = frames[2];
  const flight = node(root, 'g', {
    class: 'wx-colibri-flight',
    transform: `translate(${f1(rest[1][0])} ${f1(rest[1][1])}) rotate(${f1(rest[3])}) scale(${f2(rest[2] * rest[4])} ${f2(rest[4])})`,
  });
  flight.innerHTML = colibriArt;
  bird.append(flight);
  const beats = Math.ceil(total / .15);
  return `${colibriWingKeyframes}
@keyframes wx-colibri-route {
  ${keyframes}
}
@media (prefers-reduced-motion: no-preference) {
  #drizzle-colibri .wx-colibri-flight { animation: wx-colibri-route ${f2(total)}s linear ${f2(begin)}s both; }
  #drizzle-colibri .colibri-near-wing { animation: colibri-near-stroke 150ms ease-in-out ${f2(begin)}s ${beats}; }
  #drizzle-colibri .colibri-far-wing { animation: colibri-far-stroke 150ms ease-in-out ${f2(begin)}s ${beats}; }
}`;
}

/* Graupel on Lagunas ------------------------------------------------------------------------ */

// A large seeded tile of scattered pellets, so the settled graupel does not read as a grid.
function pelletTile(random) {
  return Array.from({ length: 140 }, () => {
    const r = random(.5, 1.7) ** 1.4;
    return `<ellipse cx="${f1(random(0, 150))}" cy="${f1(random(0, 96))}" rx="${f2(r)}" ry="${f2(r * .8)}" `
      + `fill="${['#f7f9f6', '#e8eeea', '#ffffff', '#dfe7e4'][Math.floor(random(0, 4))]}"/>`;
  }).join('');
}

function drawGraupel(root, random) {
  root.querySelector('#colibri')?.remove();
  root.querySelector(':scope > style')?.remove();
  const stormEnds = random(3.4, 4);
  const melt = stormEnds + random(.3, .7);
  definitions(root, `
    <filter id="wx-soft" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>
    <pattern id="wx-graupel" width="150" height="96" patternUnits="userSpaceOnUse">${pelletTile(random)}</pattern>`);

  // Graupel collects on the ground, then melts once the sun returns.
  const cover = layer(root, 'graupel-cover', 'Graupel on the ground', 'foreground');
  for (const id of ['basin', 'foreground']) {
    for (const shape of root.querySelector('#' + id).children) {
      if (!shape.getAttribute('d') || shape.getAttribute('fill') === 'none') continue;
      cover.append(node(root, 'path', { d: shape.getAttribute('d'), fill: 'url(#wx-graupel)' }));
    }
  }
  cover.setAttribute('class', 'wx-cover');
  cover.setAttribute('opacity', 0);
  cover.setAttribute('style', timing({ peak: .8, t: `${f2(melt + 2.2)}s`, d: '.3s' }));

  const cold = layer(root, 'graupel-sky', 'Cold light', lastPlantLayer(root));
  cold.append(node(root, 'rect', {
    class: 'wx-fade', width: 1000, height: 563, fill: '#a9bccb', opacity: 0,
    style: timing({ from: .32, to: 0, d: `${f2(stormEnds - .7)}s`, t: '2.2s' }),
  }));
  cold.append(node(root, 'rect', {
    class: 'wx-fade', width: 1000, height: 563, fill: '#ffe2a6', opacity: '.08',
    style: timing({ from: 0, to: .08, d: `${f2(stormEnds)}s`, t: '2s' }),
  }));
  const heading = random(0, 1) < .5 ? -1 : 1;
  const clouds = layer(root, 'graupel-clouds', 'Snow clouds', 'high-slopes');
  cloudBanks(root, clouds, random, { count: 6, band: [0, 140], colour: '#8f9ba5', heading, until: stormEnds + 1, density: .95 });

  // Each pellet falls, bounces once, and rolls to rest.
  const pellets = layer(root, 'graupel-pellets', 'Bouncing graupel');
  for (let i = 0; i < 260; i++) {
    const x = random(0, 1000);
    const y = random(190, 560);
    const pivot = node(root, 'g', { transform: `translate(${f1(x)} ${f1(y)})` });
    const size = random(.9, 2.1) * (.6 + .4 * (y - 190) / 370);
    pivot.append(node(root, 'circle', {
      class: 'wx-bounce', r: f2(size), fill: '#f7f9f6', opacity: 0,
      style: timing({ h: `${f1(-random(160, 260))}px`, sx: `${f1(heading * -random(10, 30))}px`, kick: `${f1(heading * random(2, 8))}px`,
        hop: `${f1(-random(4, 11) * size)}px`, rest: `${f1(heading * random(5, 12))}px`, t: `${f2(random(.75, 1))}s`, d: `${f2(random(0, stormEnds - .6))}s` }),
    }));
    pellets.append(pivot);
  }

  // Steam lifts from the warmed ground as the cover melts.
  const steam = layer(root, 'graupel-steam', 'Rising steam', 'graupel-cover');
  for (let i = 0; i < 16; i++) {
    const at = [random(30, 970), random(260, 540)];
    steam.append(node(root, 'ellipse', {
      class: 'wx-rise', cx: f1(at[0]), cy: f1(at[1]), rx: f1(random(14, 30)), ry: f1(random(5, 9)), fill: '#f2f4ef', opacity: 0,
      filter: 'url(#wx-soft)',
      style: timing({ o: f2(random(.3, .5)), dx: `${f1(heading * random(8, 30))}px`, dy: `${f1(-random(30, 60))}px`, t: `${f2(random(2, 3))}s`, d: `${f2(melt + random(0, 1.6))}s` }),
    }));
  }

  const bloomAt = ([x]) => melt + 1 + 1.6 * (heading > 0 ? x : 1000 - x) / 1000 + random(0, .5);
  bloomPlacements(root, 'paramo-daisies-flower-heads', '#flowers > use', bloomAt, random);
  bloomPlacements(root, 'gentian-mat-open-stars', '#gentians > use[href="#plant-gentian-mat"]', bloomAt, random);
  bloomPlacements(root, 'gentian-islets-open-stars', '#gentians > use[href="#plant-gentian-islets"]', bloomAt, random);

  // After the storm the dragonfly crosses the lake, hovers, and lands on the tip of the tallest lupine
  // stem, which sits at (152, 47) in the lupine-spires symbol.
  const spire = placement(root.querySelector('#lupines > use[href="#plant-lupine-spires"]'))([152, 49]);
  const loop = random(.85, 1.2);
  const route = `M${f1(820 - spire[0])} ${f1(160 - spire[1])}C${f1(620 - spire[0])} ${f1(120 - spire[1])} ${f1(430 - spire[0])} ${f1(200 * loop - spire[1])} ${f1(330 - spire[0])} ${f1(240 - spire[1])}`
    + `C${f1(250 - spire[0])} ${f1(270 - spire[1])} ${f1(200 - spire[0])} ${f1(330 - spire[1])} ${f1(238 - spire[0])} ${f1(375 - spire[1])}`
    + 'C10 -52 -40 -18 -22 -6C-12 0 -5 0 0 0';
  const patrol = layer(root, 'graupel-dragonfly', 'Dragonfly after the storm');
  patrol.setAttribute('transform', `translate(${f1(spire[0])} ${f1(spire[1])})`);
  const time = random(3.6, 4.4);
  const beat = random(.13, .17);
  const start = melt + random(.8, 1.4);
  const flight = node(root, 'g', { class: 'wx-dragonfly', transform: 'rotate(-4)' });
  const art = node(root, 'g', { transform: 'scale(.62)' });
  const wings = node(root, 'g', { class: 'wx-dragonfly-wings' });
  wings.innerHTML = `${dragonflyWingPair}<g transform="scale(1 -1)">${dragonflyWingPair}</g>`;
  const body = node(root, 'g', {});
  body.innerHTML = dragonflyBody;
  art.append(wings, body);
  flight.append(art);
  patrol.append(flight);
  return `@keyframes wx-dragonfly-route {
  from { offset-distance: 0%; opacity: 0; animation-timing-function: ease-out; }
  6% { opacity: 1; }
  55% { offset-distance: 62%; animation-timing-function: ease-in-out; }
  70% { offset-distance: 70%; animation-timing-function: ease-in; }
  to { offset-distance: 100%; opacity: 1; }
}
@keyframes wx-dragonfly-beat { from, to { transform: scaleY(1); } 50% { transform: scaleY(.34) skewX(-7deg); } }
@media (prefers-reduced-motion: no-preference) {
  @supports (offset-path: path("M0 0L1 1")) {
    #graupel-dragonfly .wx-dragonfly {
      transform: none; offset-path: path("${route}"); offset-distance: 100%; offset-anchor: 0 0; offset-rotate: auto;
      animation: wx-dragonfly-route ${f2(time)}s linear ${f2(start)}s both;
    }
    #graupel-dragonfly .wx-dragonfly-wings { animation: wx-dragonfly-beat ${f2(beat)}s ease-in-out ${f2(start)}s ${Math.floor(time * .92 / beat)}; }
  }
}`;
}

export const weatherScenes = {
  squall: {
    title: 'Squall over Lagunas', draw: drawSquall, motion: weatherMotion,
    description: 'A rain squall crosses the lakes and clears behind a band of sunlight. A rainbow forms, the daisies and gentians reopen, and the colibrí returns to the Chuquiraga.',
  },
  drizzle: {
    title: 'Drizzle in the ravine', draw: drawDrizzle, motion: weatherMotion,
    description: 'Drizzle and mist drift through the ravine and drops fall from the leaves. Light breaks in, the orchids and gentians open, and a colibrí probes the Macleania bells.',
  },
  graupel: {
    title: 'Graupel on Lagunas', draw: drawGraupel, motion: weatherMotion,
    description: 'Soft hail bounces across the páramo and whitens the ground, then melts in the sun. Steam rises, the flowers open, and a dragonfly crosses the lake to land on a lupine.',
  },
};
