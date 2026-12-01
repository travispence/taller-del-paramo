import { svgElement as node } from './svg.js';

const fogMotion = `
@keyframes valley-drift {
  from { transform: translate(var(--fog-start), 5px); opacity: var(--fog-thin); }
  46% { opacity: var(--fog-dense); }
  to { transform: translate(var(--fog-end), var(--fog-rise)); opacity: var(--fog-rest); }
}
@media (prefers-reduced-motion: no-preference) {
  .fog-bank { animation: valley-drift var(--fog-time) linear var(--fog-delay) both; }
}`;

const bloomMotion = `
@keyframes meadow-open {
  from { transform: scale(.24, .31); }
  72% { transform: scale(1.05, 1.07); }
  to { transform: scale(1); }
}
@keyframes petal-unfold {
  from { transform: scale(.61, .20); }
  73% { transform: scale(.96, 1.08); }
  to { transform: scale(1); }
}
@media (prefers-reduced-motion: no-preference) {
  .meadow-crown { animation: meadow-open var(--bloom-time) ease-out var(--bloom-start) both; }
  .opening-petal { animation: petal-unfold var(--bloom-time) ease-out var(--bloom-start) both; }
}`;

const patrolMotion = `
@keyframes dragonfly-route {
  from { offset-distance: 0%; animation-timing-function: ease-out; }
  42% { offset-distance: 51%; animation-timing-function: ease-in-out; }
  57% { offset-distance: 55%; animation-timing-function: ease-in; }
  83% { offset-distance: 89%; animation-timing-function: ease-out; }
  to { offset-distance: 100%; }
}
@keyframes dragonfly-wingbeat {
  from, to { transform: scaleY(1); }
  50% { transform: scaleY(.36) skewX(-7deg); }
}
@media (prefers-reduced-motion: no-preference) {
  @supports (offset-path: path("M0 0L1 1")) {
    .pool-patrol {
      transform: none;
      offset-path: var(--patrol-path);
      offset-distance: 100%;
      offset-anchor: 0 0;
      offset-rotate: auto;
      animation: dragonfly-route var(--patrol-time) linear both;
    }
    .patrol-wings { animation: dragonfly-wingbeat var(--wingbeat) ease-in-out var(--wingbeats); }
  }
}`;

function clearLagunasFlight(root) {
  root.querySelector('#colibri').remove();
  root.querySelector(':scope > style').remove();
}

export function fogSilhouette(x, y, width, height, random) {
  const sections = Array.from({ length: 10 }, (_, index) => ({
    x: x + (index / 9) * width,
    y: y + random(-.21, .21) * height,
    radius: random(.23, .62) * height,
  }));
  const upper = sections.map(point => [point.x, point.y - point.radius]);
  const lower = sections.map(point => [point.x, point.y + point.radius]).reverse();
  const outline = [...upper, ...lower];
  const first = outline[0];
  const last = outline.at(-1);
  const midpoint = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  return `M${midpoint(last, first)}` + outline.map((point, index) =>
    `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${midpoint(point, outline[(index + 1) % outline.length])}`).join('') + 'Z';
}

function drawFog(root, random) {
  clearLagunasFlight(root);
  const heading = random(0, 1) < .5 ? -1 : 1;
  const distance = random(138, 216);
  const defs = root.querySelector('defs');
  const body = node(root, 'linearGradient', { id: 'fog-density', x1: 0, y1: 0, x2: 0, y2: 1 });
  for (const [offset, opacity] of [[0, 0], [.33, .68], [.56, .87], [1, 0]]) {
    body.append(node(root, 'stop', { offset, 'stop-color': '#dbe6df', 'stop-opacity': opacity }));
  }
  const ends = node(root, 'linearGradient', { id: 'fog-feather' });
  for (const [offset, opacity] of [[0, 0], [.19, .93], [.72, 1], [1, 0]]) {
    ends.append(node(root, 'stop', { offset, 'stop-color': '#fff', 'stop-opacity': opacity }));
  }
  const mask = node(root, 'mask', {
    id: 'fog-edges', maskContentUnits: 'objectBoundingBox', x: 0, y: 0, width: 1, height: 1,
  });
  mask.append(node(root, 'rect', { width: 1, height: 1, fill: 'url(#fog-feather)' }));
  defs.append(body, ends, mask);

  const strata = [
    { id: 'ridge-mist', label: 'Ridge mist', after: 'high-slopes', y: 86, speed: .53, density: .60 },
    { id: 'lake-fog', label: 'Lake fog', after: 'water', y: 180, speed: .98, density: .94 },
    { id: 'slope-wisps', label: 'Slope wisps', after: 'foreground', y: 247, speed: 1.3, density: .62 },
  ];
  for (const { id, label, after, y, speed, density } of strata) {
    const layer = node(root, 'g', {
      id, 'aria-label': label, 'clip-path': 'url(#plant-composition-frame)', fill: 'url(#fog-density)',
    });
    root.querySelector('#' + after).after(layer);
    for (let index = 0; index < 3; index++) {
      const rest = density * random(.55, .88);
      const travel = heading * speed * distance * random(.81, 1.13);
      const width = random(414, 713);
      const x = index * 287 - random(130, 290);
      const center = y + index * random(9, 19) + random(-15, 18);
      const height = random(28, 61);
      const bank = node(root, 'g', {
        class: 'fog-bank', opacity: rest.toFixed(2),
        style: `--fog-start:${(-travel * .57).toFixed(1)}px;--fog-end:${(travel * .43).toFixed(1)}px;`
          + `--fog-rise:${random(-16, -4).toFixed(1)}px;--fog-thin:${(rest * .58).toFixed(2)};`
          + `--fog-dense:${density};--fog-rest:${rest.toFixed(2)};`
          + `--fog-time:${random(3.95, 4.32).toFixed(2)}s;--fog-delay:${random(0, .40).toFixed(2)}s`,
      });
      bank.append(node(root, 'path', { d: fogSilhouette(x, center, width, height, random), mask: 'url(#fog-edges)' }));
      layer.append(bank);
    }
  }
}

function drawBloom(root, random) {
  clearLagunasFlight(root);
  const symbols = new Map([
    ['#plant-paramo-daisies', '#paramo-daisies-flower-heads'],
    ['#plant-gentian-mat', '#gentian-mat-open-stars'],
    ['#plant-gentian-islets', '#gentian-islets-open-stars'],
  ].map(([symbol, id]) => [symbol, root.querySelector(id)]));
  for (const heads of symbols.values()) heads.remove();

  const foreground = [165, 838].map((x, index) => {
    const size = random(.68, .86).toFixed(2);
    const use = node(root, 'use', {
      href: '#plant-paramo-daisies', x: -160, y: -280, width: 320, height: 320,
      transform: `translate(${x} ${index === 0 ? 551 : 563}) rotate(${random(-13, 12).toFixed(1)}) scale(${size})`,
    });
    root.querySelector('#flowers').append(use);
    return use;
  });
  const direction = random(0, 1) < .5 ? -1 : 1;
  for (const use of root.querySelectorAll('#flowers > use, #gentians > use')) {
    const placement = use.getAttribute('transform');
    const x = Number(placement.match(/^translate\(([-\d.]+)/)[1]);
    const sweep = direction > 0 ? x / 1000 : 1 - x / 1000;
    const patchDelay = .18 + 1.12 * sweep + random(0, .60);
    const patch = node(root, 'g', {
      transform: `translate(${random(-12, 12).toFixed(1)} ${random(-6, 5).toFixed(1)}) ${placement}`,
    });
    use.replaceWith(patch);
    use.removeAttribute('transform');
    patch.append(use);
    const bloom = node(root, 'g', { transform: 'translate(-160 -280)' });
    patch.append(bloom);

    for (const original of symbols.get(use.getAttribute('href')).children) {
      const head = original.cloneNode(true);
      const petals = [...head.children].filter(child => child.hasAttribute('transform'));
      const start = patchDelay + random(0, 1.11);
      const time = random(.65, 1.34).toFixed(2);
      if (foreground.includes(use)) {
        petals.forEach((petal, index) => {
          const hinge = node(root, 'g', { transform: petal.getAttribute('transform') });
          const fold = node(root, 'g', {
            class: 'opening-petal',
            style: `--bloom-start:${(start + index * .027).toFixed(2)}s;--bloom-time:${time}s`,
          });
          petal.replaceWith(hinge);
          petal.removeAttribute('transform');
          hinge.append(fold);
          fold.append(petal);
        });
      } else {
        const ring = node(root, 'g', {
          class: 'meadow-crown', style: `--bloom-start:${start.toFixed(2)}s;--bloom-time:${time}s`,
        });
        head.prepend(ring);
        ring.append(...petals);
      }
      bloom.append(head);
    }
  }
}

// The dragonfly is drawn heading right along +x. Other scenes reuse these parts.
export const dragonflyWingPair = `<path d="M3 0C11-10 32-40 21-49C7-55-6-19-1-2Z" fill="#f4edc9" fill-opacity=".72" stroke="#8f9f88" stroke-width="1.1"/>
    <path d="M-7 1C-11-10-4-36-18-44C-34-48-29-23-11 0Z" fill="#d1e0cd" fill-opacity=".72" stroke="#879782" stroke-width="1.05"/>
    <path d="M1-2Q16-22 21-47M9-17l8-1M13-25l-2-9M18-34l8-2M-9-2Q-18-19-20-41m2 9-7 1m10 10 6-7" fill="none" stroke="#839781" stroke-width=".7"/>`;
export const dragonflyBody = `<path d="M-6-5C-15-5-35-2-48 0Q-37 5-7 5C2 4 3-3-6-5Z" fill="#cb654b" stroke="#573d38" stroke-width="1"/>
    <path d="M-10-3l-2 6m-7-5-1.8 4m-6.8-3-1 3m-5-2.3-.6 2" fill="none" stroke="#8a4038" stroke-width="1.05"/>
    <path d="M-9 0C-11-5-4-10 3-7 10-5 13 1 8 5 3 9-6 8-9 0Z" fill="#92472f" stroke="#573d38" stroke-width="1"/>
    <path d="M-4-2Q0-6 6-4" fill="none" stroke="#e89261" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="11" cy="0" r="5.4" fill="#62413b"/><ellipse cx="13.1" cy="-3.3" rx="4" ry="3.5" fill="#312e2b"/>
    <ellipse cx="13.1" cy="3.3" rx="4" ry="3.5" fill="#312e2b"/><circle cx="14.4" cy="-4.4" r="1.3" fill="#ded1a7"/>`;

function drawPatrol(root, random) {
  const x = random(563, 621).toFixed(1);
  const y = random(467, 500).toFixed(1);
  const curve = random(.86, 1.14);
  const dive = random(16, 46).toFixed(0);
  const crest = random(-149, -111).toFixed(0);
  const route = `M${(135 * curve).toFixed(0)} -86 C54 ${crest} -106 -120 -209 -60 `
    + `C${(-314 * curve).toFixed(0)} -${dive} -268 35 -162 14 `
    + 'C-89 0 -87 -76 -16 -54 C38 -35 41 -8 0 0';
  const time = random(4.08, 4.74);
  const beat = random(.133, .181);
  const layer = node(root, 'g', { id: 'pool-dragonfly', 'aria-label': 'Dragonfly patrol', transform: `translate(${x} ${y})` });
  layer.innerHTML = `<path d="M23 43Q16 23 0 0M19 33l11-11" fill="none" stroke="#65533d" stroke-width="2.2" stroke-linecap="round"/>`;
  const flight = node(root, 'g', {
    class: 'pool-patrol', transform: 'rotate(180)',
    style: `--patrol-path:path("${route}");--patrol-time:${time.toFixed(2)}s;`
      + `--wingbeat:${beat.toFixed(3)}s;--wingbeats:${Math.floor(time * .89 / beat)}`,
  });
  const art = node(root, 'g', { transform: `scale(${random(.94, 1.16).toFixed(2)})` });
  const wings = node(root, 'g', { class: 'patrol-wings' });
  wings.innerHTML = `${dragonflyWingPair}<g transform="scale(1 -1)">${dragonflyWingPair}</g>`;
  art.append(wings);
  const body = node(root, 'g', {});
  body.innerHTML = dragonflyBody;
  art.append(body);
  flight.append(art);
  layer.append(flight);
  root.append(layer);
}

export const natureScenes = {
  fog: {
    title: 'Fog over Lagunas', draw: drawFog, motion: fogMotion,
    description: 'Pale banks of fog roll at different speeds behind the ridge, over the lakes, and above the near slope.',
  },
  bloom: {
    title: 'Páramo in bloom', draw: drawBloom, motion: bloomMotion,
    description: 'Daisies and blue gentians open in staggered patches among the tawny grasses of Lagunas Unidas.',
  },
  patrol: {
    title: 'Dragonfly patrol', draw: drawPatrol, motion: patrolMotion,
    description: 'A rust-red dragonfly follows a curved course above the ravine pool, briefly hovers, and settles on a twig.',
  },
};
