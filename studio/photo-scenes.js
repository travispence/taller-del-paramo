import { svgElement as node } from './svg.js';

function layer(root, id, label, markup = '') {
  const group = node(root, 'g', { id, 'aria-label': label });
  group.innerHTML = markup;
  root.append(group);
  return group;
}

function definitions(root, markup) {
  const fragment = node(root, 'g', {});
  fragment.innerHTML = markup;
  root.querySelector('defs').append(...fragment.children);
}

const woodlandMotion = `
@keyframes woodland-depth {
  from { transform: scale(1.02); }
  to { transform: scale(var(--depth-scale)); }
}
@keyframes woodland-trunks {
  from { transform: scale(1.02); }
  to { transform: translateX(var(--near-x)) scale(var(--near-scale)); }
}
@keyframes woodland-mote {
  from, to { opacity: 0; }
  38% { opacity: .47; }
}
@keyframes woodland-carry {
  from { transform: translate(0,0); }
  to { transform: translate(var(--mote-x), var(--mote-y)); }
}
@media (prefers-reduced-motion: no-preference) {
  #woodland-depth, #woodland-trunks { transform-origin: 490px 288px; }
  #woodland-depth { animation: woodland-depth var(--push-time) ease-out both; }
  #woodland-trunks { animation: woodland-trunks var(--push-time) ease-out both; }
  .woodland-mote { animation: woodland-mote 3.3s ease-in-out var(--start) both, woodland-carry 3.3s linear var(--start) both; }
}`;

function drawWoodland(root, random) {
  // The wide photo captures the near trunks on both sides of the walkable opening.
  definitions(root, `
    <path id="woods-cutout" d="M0 176Q160 128 375 128L404 80 445 0H517L476 119 448 180 420 230 410 260 398 300 384 340 366 370 344 400 322 460 308 500 300 540H252L262 500 276 460 296 400 314 360 324 330 336 300 352 260 366 230 372 158Q172 150 0 222ZM960 0L923 68 887 144 905 235 873 310 831 406 772 540H861L915 414 946 337 960 259Z"/>
    <clipPath id="woods-trunks-clip"><use href="#woods-cutout"/></clipPath>
    <mask id="woods-depth-mask"><rect width="960" height="540" fill="#fff"/><use href="#woods-cutout" fill="#000"/></mask>`);
  const photo = root.querySelector('#photo-base');
  photo.id = 'woodland-depth';
  photo.setAttribute('aria-label', 'Middle and far woodland');
  photo.innerHTML = `<rect width="960" height="540" fill="#58604e"/>
    <use href="#photo-field" transform="translate(45 64) scale(1.09)" opacity=".68"/>
    <use href="#photo-field" mask="url(#woods-depth-mask)"/>`;
  const time = random(4.22, 4.77).toFixed(2);
  photo.setAttribute('style', `--push-time:${time}s;--depth-scale:${random(1.061, 1.092).toFixed(3)}`);
  const trunks = layer(root, 'woodland-trunks', 'Near trunks and branches', '<use href="#photo-field" clip-path="url(#woods-trunks-clip)"/>');
  trunks.setAttribute('style', `--push-time:${time}s;--near-x:${random(-9, 9).toFixed(1)}px;--near-scale:${random(1.139, 1.188).toFixed(3)}`);
  const motes = layer(root, 'woodland-air', 'Sunlit motes');
  for (let i = 0; i < 21; i++) {
    motes.append(node(root, 'circle', {
      class: 'woodland-mote', cx: random(328, 700).toFixed(1), cy: random(150, 454).toFixed(1),
      r: random(.85, 2.55).toFixed(2), fill: '#ebd6a6', opacity: '.11',
      style: `--start:${random(0, 1.18).toFixed(2)}s;--mote-x:${random(20, 78).toFixed(1)}px;--mote-y:${random(-33, 9).toFixed(1)}px`,
    }));
  }
}

const inletMotion = `
@keyframes inlet-bend {
  from, to { transform: skewX(0); }
  24% { transform: skewX(var(--reed-lean)); }
  47% { transform: skewX(var(--reed-recoil)); }
  72% { transform: skewX(var(--reed-echo)); }
}
@keyframes inlet-reflection {
  from, to { transform: skewX(0) scaleY(1); }
  29% { transform: skewX(var(--reed-lean)) scaleY(.84); }
  60% { transform: skewX(var(--reed-echo)) scaleY(1.09); }
}
@keyframes inlet-glint {
  from, to { opacity: .22; transform: translateX(0); }
  49% { opacity: .70; transform: translateX(var(--glint-x)); }
}
@media (prefers-reduced-motion: no-preference) {
  .inlet-reed { animation: inlet-bend 4.02s ease-in-out var(--reed-delay) both; }
  .inlet-reflection { animation: inlet-reflection 4.05s ease-in-out var(--reed-delay) both; }
  .inlet-glint { animation: inlet-glint 3.82s ease-in-out var(--glint-delay) both; }
}`;

function drawInlet(root, random) {
  definitions(root, `
    <clipPath id="inlet-water"><path d="M0 179Q226 167 500 145L508 132Q576 124 915 123L918 140 695 142Q681 165 792 183L913 235 951 282 939 353 901 396 929 480 839 529 396 535 235 397 92 357 0 309Z"/></clipPath>
    <linearGradient id="inlet-reflection-fade" x2="0" y2="1"><stop stop-color="#fff"/>
      <stop offset=".23" stop-color="#fff"/><stop offset=".72" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="inlet-reflection-mask"><rect x="0" y="388" width="960" height="133" fill="url(#inlet-reflection-fade)"/>
      <path d="M308 428h493m-521 8h511m-451 13h466m-489 15h510m-522 10h514" fill="none" stroke="#000" stroke-width="2.3"/>
    </mask>`);
  const reflections = layer(root, 'inlet-reflections', 'Broken reed reflections');
  reflections.setAttribute('mask', 'url(#inlet-reflection-mask)');
  reflections.setAttribute('clip-path', 'url(#inlet-water)');
  const reeds = layer(root, 'inlet-reeds', 'Reeds along the waterline');
  const glints = layer(root, 'inlet-glints', 'Surface ripples');
  glints.setAttribute('clip-path', 'url(#inlet-water)');
  const defs = root.querySelector('defs');
  const wind = random(0, 1) < .5 ? -1 : 1;
  for (let i = 0; i < 42; i++) {
    const x = (392 + i * 9 + random(-14, 14)).toFixed(1);
    const y = random(389, 437).toFixed(1);
    const height = random(29, i % 11 === 0 ? 99 : 69);
    const side = random(-15, 16);
    const stem = node(root, 'path', {
      id: `inlet-stem-${i}`, fill: 'none', stroke: i % 3 ? '#777749' : '#aca379',
      'stroke-width': random(.72, 1.65).toFixed(2), 'stroke-linecap': 'round',
      d: `M0 0Q${(side * .41).toFixed(1)} ${(-height * .67).toFixed(1)} ${side.toFixed(1)} ${(-height).toFixed(1)}`,
    });
    defs.append(stem);
    const lean = wind * random(6, 17);
    const style = `--reed-lean:${lean.toFixed(1)}deg;--reed-recoil:${(-.32 * lean).toFixed(1)}deg;`
      + `--reed-echo:${(.47 * lean).toFixed(1)}deg;--reed-delay:${random(0,.56).toFixed(2)}s`;
    const upright = node(root, 'g', { transform: `translate(${x} ${y})` });
    upright.append(node(root, 'use', { href: '#'+stem.id, class: 'inlet-reed', style }));
    reeds.append(upright);
    const mirror = node(root, 'g', { transform: `translate(${x} ${y}) scale(1 -.75)`, opacity: '.56' });
    mirror.append(node(root, 'use', { href: '#'+stem.id, class: 'inlet-reflection', style }));
    reflections.append(mirror);
  }
  for (let i = 0; i < 26; i++) {
    glints.append(node(root, 'path', {
      class: 'inlet-glint', fill: 'none', stroke: '#c8d5d5', 'stroke-width': random(.75, 1.65).toFixed(2), opacity: '.22',
      d: `M${random(112, 871).toFixed(1)} ${random(164, 464).toFixed(1)}h${random(11, 64).toFixed(1)}`,
      style: `--glint-x:${(wind * random(7, 26)).toFixed(1)}px;--glint-delay:${random(0, .7).toFixed(2)}s`,
    }));
  }
}

export const photoScenes = {
  'woodland-tunnel': { draw: drawWoodland, motion: woodlandMotion, description: 'A slow push into a woodland path separates near trunks from the deeper forest.' },
  'taitachugo-inlet': { draw: drawInlet, motion: inletMotion, description: 'A gust bends reeds while broken reflections and pale glints move across the inlet.' },
};
