import { letters, sample, lastFrame, rate, plan, presets, visits } from './watch.mjs';
import { createScene } from './scene.mjs';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const shots = { 2611: [], 7319: [] };
const pendingHover = { 2611: null, 7319: null };
const scene = createScene(canvas);
const options = new URLSearchParams(location.search);
const firstSeed = Object.hasOwn(presets, options.get('seed')) ? Number(options.get('seed')) : 2611;
const refill = /^([1-9]?\d|100)$/.test(options.get('refill')) ? Number(options.get('refill')) : null;
let seed = firstSeed;
const testSite = () => seed === 2611 ? 2 : 0;
const variation = () => seed === firstSeed && refill !== null;
let plant, trial, round, pose, prediction, animation, elapsed;
const log = () => shots[seed];
const other = () => seed === 2611 ? 7319 : 2611;
const focusOn = element => element.focus({ preventScroll: true });

function pause() {
  cancelAnimationFrame(animation);
  animation = 0;
  $('play').textContent = pose?.frame === lastFrame ? 'Replay' : 'Play';
}

function draw(frame) {
  pose = sample(plant, round, frame);
  const positions = scene.draw(pose, round);
  if (!$('markers').hidden) positions.forEach(([x, y], i) => {
    const marker = $('markers').children[i];
    const length = Math.min(65, canvas.clientWidth * .105);
    const dx = (x < .5 ? -1 : 1) * length;
    const dy = (y < .5 ? -1 : 1) * length * .54;
    marker.style.left = (x * canvas.clientWidth + dx) + 'px';
    marker.style.top = (y * canvas.clientHeight + dy) + 'px';
    marker.style.setProperty('--lead', (Math.hypot(dx, dy) - 6) + 'px');
    marker.style.setProperty('--tilt', Math.atan2(-dy, -dx) + 'rad');
  });
  $('frame').value = frame;
  $('clock').textContent = pose.t.toFixed(2) + ' / 5 s';
  $('frame').setAttribute('aria-valuetext', pose.t.toFixed(2) + ' seconds, ' + gap());
  if (frame === lastFrame) pause();
}

function gap() {
  return pose.contact !== null ? 'Bill touching ' + letters[pose.contact] :
    'Bill ' + Math.ceil(pose.gap * 1000) + ' mm from ' + letters[pose.nearest];
}

function describe() {
  const message = pose.frame === lastFrame
    ? 'The bird pulled back. Rewind to the bloom, or play the visit again.'
    : gap() + '. ' + (pose.contact !== null ? 'Take the photo now.' :
      pose.hovering ? 'Take a hover photo to compare later.' : 'Watch the tip of the bill.');
  if ($('feedback').textContent !== message) $('feedback').textContent = message;
}

// During playback announce changes in the action, not every millimetre.
function playingMessage() {
  if (pose.frame === lastFrame) return 'The bird pulled back. Rewind or replay the visit.';
  if (pose.contact !== null) return 'Bill touching ' + letters[pose.contact] + '. Take the photo now.';
  if (pose.hovering) return 'Hover beside ' + letters[pose.nearest] + '. Keep a photo for comparison.';
  if (pose.t >= 4.4) return 'The bird is pulling back.';
  if (pose.t > 1.52) return 'Watch where the bird goes next.';
  return 'Watch the bill. A pause beside a flower can be misleading.';
}

function tick(now) {
  elapsed += Math.max(0, Math.min(100, now - tick.previous));
  tick.previous = now;
  const frame = Math.min(lastFrame, Math.floor(elapsed * rate / 1000));
  if (frame !== pose.frame) {
    draw(frame);
    const msg = playingMessage();
    if ($('feedback').textContent !== msg) $('feedback').textContent = msg;
  }
  if (animation) animation = requestAnimationFrame(tick);
}

function play() {
  if (animation) { pause(); describe(); return; }
  if (pose.frame === lastFrame) draw(0);
  elapsed = pose.frame * 1000 / rate;
  tick.previous = performance.now();
  $('feedback').textContent = playingMessage();
  $('play').textContent = 'Pause';
  animation = requestAnimationFrame(tick);
}

function predict(i) {
  if ($('choose').hidden || i === round.previous) return;
  prediction = i;
  $('choose').hidden = $('markers').hidden = true;
  $('camera').hidden = false;
  hoverLink();
  $('action').textContent = 'Watching for ' + letters[i];
  focusOn($('shutter'));
  if (reduced.matches) {
    $('feedback').textContent = 'Use Next moment to step through the flight, or choose Play.';
  } else play();
}

function hoverLink() {
  const saved = pendingHover[seed];
  $('hint').hidden = !!saved;
  $('hover-photo').hidden = !saved;
  if (!saved) return;
  $('hover-photo').href = saved.url;
  $('hover-photo').download = saved.filename;
}

function print(shot, alt, label) {
  const link = document.createElement('a'), img = new Image();
  link.href = img.src = shot.url;
  link.download = shot.filename;
  img.alt = alt;
  link.append(img, label);
  return link;
}

function sheet() {
  const list = log();
  $('log').hidden = !list.length;
  $('tally').textContent = list.length + ' of ' + visits + ' visits photographed · ' +
    list.filter(s => s.guess === s.contact).length + ' predicted correctly';
  $('review').hidden = !list.at(-1)?.hover;
  $('resume').hidden = !list.some(shot => shot.hover);
  $('pairs').replaceChildren();
  $('prints').replaceChildren(...list.map((shot, i) => {
    const { contact, guess, hover } = shot;
    const alt = 'Hummingbird touching flower ' + letters[contact];
    if (hover) {
      const pair = document.createElement('details'), summary = document.createElement('summary');
      summary.textContent = 'Visit ' + (i + 1) + ' · Hover at ' + letters[hover.flower] + ', contact at ' + letters[contact];
      const photos = document.createElement('div');
      photos.className = 'pair';
      photos.append(print(hover, 'Hover beside ' + letters[hover.flower], (hover.frame / rate).toFixed(2) + ' s · ' + hover.gap),
        print(shot, alt, (shot.frame / rate).toFixed(2) + ' s · Bill touching ' + letters[contact]));
      pair.append(summary, photos);
      $('pairs').append(pair);
    }
    return print(shot, alt, (i + 1) + ' · ' + letters[contact] + (contact === guess ? ' · Matched' : ' · Picked ' + letters[guess]));
  }));
}

function reason({ ranking, fill }) {
  const [picked, second] = ranking;
  const nectar = Math.round((fill[picked.i] - fill[second.i]) * 100);
  const sheltered = picked.shelter > second.shelter;
  const closer = picked.travel < second.travel;
  if (nectar < 0) {
    const benefit = sheltered && closer ? 'Shelter and a shorter flight' : sheltered ? 'Shelter' : 'A shorter flight';
    return benefit + ' outweighed the extra nectar at ' + letters[second.i] + '.';
  }
  if (nectar > 0 && picked.shelter < second.shelter) {
    return closer ? 'More nectar and a shorter flight made up for less shelter.' : 'More nectar made up for less shelter.';
  }
  if (nectar > 0) return letters[picked.i] + ' held more nectar.';
  return sheltered ? 'Both held the same amount, but ' + letters[picked.i] + ' had more shelter.' : 'The shorter flight won.';
}

function shutter() {
  if ($('camera').hidden) return;
  pause();
  const name = 'puya-' + seed + '-visit-' + (round.index + 1);
  if (pose.hovering) {
    const url = URL.createObjectURL(photo());
    if (pendingHover[seed]) URL.revokeObjectURL(pendingHover[seed].url);
    pendingHover[seed] = { url, frame: pose.frame, gap: gap(), flower: pose.nearest,
      filename: name + '-hover-' + letters[pose.nearest] + '.jpg' };
    hoverLink();
    $('feedback').textContent = 'Hover saved. ' + gap() + '. Play on to catch the touch.';
    return;
  }
  if (pose.contact === null) {
    $('feedback').textContent = gap() + '. ' + (pose.t < 4 ? 'Move forward and try again.' : 'Move back and try again.');
    return;
  }
  const image = { url: URL.createObjectURL(photo()), guess: prediction, contact: pose.contact, frame: pose.frame,
    hover: pendingHover[seed], filename: name + '-' + letters[pose.contact] + '.jpg' };
  pendingHover[seed] = null;
  log().push(image);
  $('save').href = image.url;
  $('save').download = image.filename;
  $('camera').hidden = true;
  $('record').hidden = false;
  const hit = prediction === image.contact;
  $('result').textContent = (hit ? 'You predicted ' : 'Contact at ') + letters[image.contact];
  $('caption').textContent = 'The bird hovered at ' + letters[round.hover] + ' and touched ' + letters[image.contact] +
    '. ' + (hit ? '' : 'You picked ' + letters[prediction] + '. ') +
    reason(round);
  $('next').textContent = log().length === visits ? 'Compare routes' : 'Next visit';
  focusOn($('result'));
  sheet();
}

// The clean canvas excludes the sighting letters and controls. Use a blob
// URL so the thumbnail and full photograph share one bounded local copy.
function photo() {
  const data = atob(canvas.toDataURL('image/jpeg', .93).split(',')[1]);
  return new Blob([Uint8Array.from(data, ch => ch.charCodeAt(0))], { type: 'image/jpeg' });
}

function offer(focus) {
  pause();
  round = trial[log().length];
  $('choose').hidden = $('markers').hidden = false;
  $('camera').hidden = $('record').hidden = true;
  $('number').textContent = 'Visit ' + (round.index + 1) + ' of ' + visits;
  $('wind').textContent = round.flow === 1 ? 'Wind to the right →' : round.flow === -1 ? '← Wind to the left' : 'Still air';
  $('clue').textContent = 'Compare nectar levels. ' + (round.flow ? 'The ' + (round.flow > 0 ? 'right' : 'left') + ' side is sheltered.' : 'A short flight saves effort.') +
    (round.previous !== null ? ' It just left ' + letters[round.previous] + '.' : '');
  $('choices').replaceChildren();
  $('markers').replaceChildren();
  letters.forEach((letter, i) => {
    const button = document.createElement('button'), marker = document.createElement('button');
    const percent = Math.round(round.fill[i] * 100) + '%';
    button.className = 'choice';
    button.setAttribute('aria-label', 'Flower ' + letter + ', ' + percent + ' nectar');
    button.innerHTML = '<strong>' + letter + '</strong><span class="meter"><i></i></span><small>' + percent + '</small>';
    button.querySelector('i').style.width = percent;
    marker.className = 'marker';
    marker.tabIndex = -1;
    marker.setAttribute('aria-label', 'Predict ' + letter);
    marker.innerHTML = '<span>' + letter + '</span>';
    marker.hidden = button.disabled = i === round.previous;
    button.onclick = marker.onclick = () => predict(i);
    button.onfocus = button.onmouseenter = () => marker.classList.add('lit');
    button.onblur = button.onmouseleave = () => marker.classList.remove('lit');
    $('choices').append(button);
    $('markers').append(marker);
  });
  draw(0);
  if (focus) focusOn($('question-title'));
}

function routeRow(label, route) {
  const row = document.createElement('tr');
  const title = document.createElement('th');
  title.scope = 'row';
  title.textContent = label;
  row.append(title);
  let total = 0;
  for (const r of route) {
    const cell = row.insertCell();
    cell.textContent = letters[r.target];
    if (r.target !== trial[r.index].target) cell.className = 'changed';
    total += r.reward;
  }
  row.insertCell().textContent = total.toFixed(2);
  return row;
}

function adjustRefill() {
  const index = testSite();
  const value = Number($('refill').value);
  const sites = plant.sites.map((s, i) => i === index ? { ...s, refill: value / 100 } : s);
  const run = plan({ sites });
  $('variant').replaceChildren(routeRow('Your test', run));
  $('amount').textContent = value + '%';
  const split = run.findIndex((r, i) => r.target !== trial[i].target);
  $('difference').textContent = split === -1 ? 'All five choices still match the first row.' :
    'The first change comes on visit ' + (split + 1) + '. The bird chooses ' +
    letters[run[split].target] + ' instead of ' + letters[trial[split].target] + '.';
  const url = new URL(location.href);
  url.searchParams.set('seed', seed);
  url.searchParams.set('refill', value);
  $('try').href = url.href;
  const local=['localhost','127.0.0.1'].includes(location.hostname);
  const game=new URL(local?'http://'+location.hostname+':8794/experiments/flight/':'https://travispence.github.io/cajas-expedition/experiments/flight/');
  game.search=new URLSearchParams({watch:'puya',seed,refill:value});
  $('try-game').href=game.href;
}

function compare() {
  const controls = [trial, plan(plant, { memory: false }), plan(plant, { wind: false })];
  const labels = ['Remember visits', 'Ignore nectar', 'No wind'];
  $('routes').replaceChildren(...controls.map((route, index) => routeRow(labels[index], route)));
  const i = testSite(), amount = Math.round(plant.sites[i].refill * 100);
  $('question').textContent = 'Flower ' + letters[i] + ' regains ' + amount +
    '% of its capacity between visits. How far can you change that rate before the bird changes course?';
  $('control-label').textContent = letters[i] + ' · Refill per visit';
  $('refill').value = amount;
  adjustRefill();
  const split = controls[1].findIndex((r, i) => trial[i].target !== r.target);
  const calm = controls[2].filter((r, i) => trial[i].target !== r.target).length;
  $('explanation').textContent =
    (split === -1 ? 'Ignoring nectar changed no choices.' : 'The first two routes split on visit ' + (split + 1) +
    '. ' + letters[trial[split].target] + ' held ' + Math.round(trial[split].reward * 100) + '% and ' +
    letters[controls[1][split].target] + ' held ' + Math.round(controls[1][split].reward * 100) + '%.') +
    (calm === visits ? ' Removing wind changed every destination.' :
      calm ? ' Removing wind changed ' + calm + ' of the five destinations.' : ' Removing wind left all five destinations unchanged.');
}

function changePlant(focus) {
  plant = scene.grow(seed, options.get('detail') === 'mid' ? 'middle' : 'full');
  if (variation()) plant.sites[testSite()].refill = refill / 100;
  trial = plan(plant);
  $('identity').textContent = 'Plant ' + seed + (options.get('detail') === 'mid' ? ' · Mid detail' : '');
  if (variation()) $('identity').textContent += ' · ' + letters[testSite()] + ' refills ' + refill + '%';
  $('swap').textContent = 'Watch plant ' + other();
  $('compare').open = false;
  compare();
  sheet();
  if (log().length === visits) {
    round = trial.at(-1);
    const final = log().at(-1);
    $('choose').hidden = $('markers').hidden = $('camera').hidden = true;
    $('record').hidden = false;
    $('number').textContent = '5 of 5 photographed';
    $('wind').textContent = '';
    $('save').href = final.url;
    $('save').download = final.filename;
    $('result').textContent = 'Watch complete';
    $('caption').textContent = $('tally').textContent;
    $('next').textContent = 'Compare routes';
    draw(final.frame);
  } else offer(focus);
  $('loading').hidden = true;
}

$('refill').oninput = adjustRefill;
$('play').onclick = play;
$('shutter').onclick = shutter;
$('review').onclick = () => {
  const pair = $('pairs').lastElementChild;
  pair.open = true;
  focusOn(pair.querySelector('summary'));
  pair.scrollIntoView({ block: 'start' });
};
$('resume').onclick = () => {
  focusOn(!$('record').hidden ? $('next') : !$('camera').hidden ? $('shutter') : $('question-title'));
  document.querySelector('.watch').scrollIntoView({ block: 'start' });
};
$('frame').oninput = () => { draw(Number($('frame').value)); pause(); describe(); };
$('step').onclick = () => {
  draw([72, 135, 175, 204, 234, 275, lastFrame].find(frame => frame > pose.frame) ?? 0);
  pause();
  describe();
};
$('next').onclick = () => {
  if (log().length < visits) return offer(true);
  $('compare').open = true;
  $('compare').querySelector('summary').focus();
  $('compare').scrollIntoView({ block: 'start' });
};
$('swap').onclick = () => {
  pause();
  seed = other();
  const url = new URL(location.href);
  url.searchParams.set('seed', seed);
  if (variation()) url.searchParams.set('refill', refill);
  else url.searchParams.delete('refill');
  history.replaceState(null, '', url);
  changePlant(true);
  document.querySelector('.watch').scrollIntoView({ block: 'nearest' });
};
document.addEventListener('keydown', event => {
  if (event.repeat || event.metaKey || event.altKey || event.ctrlKey) return;
  if (!$('camera').hidden && event.key.toLowerCase() === 'c') shutter();
  else if (!$('choose').hidden && ['1', '2', '3'].includes(event.key)) predict(Number(event.key) - 1);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && animation) { pause(); describe(); } });
scene.resize();
$('mode').hidden = !scene.software;
changePlant(false);
new ResizeObserver(() => { scene.resize(); draw(pose.frame); }).observe(canvas);
