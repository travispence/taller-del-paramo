import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { join } from 'node:path';

const { values } = parseArgs({ options: {
  playwright: { type: 'string', default: 'playwright' },
  chrome: { type: 'string' },
  url: { type: 'string', default: 'http://127.0.0.1:8788/' },
  output: { type: 'string' },
} });
const { chromium } = await import(values.playwright);
const browser = await chromium.launch({ executablePath: values.chrome });
const errors = [];
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch:true });
const page = await context.newPage();
page.setDefaultTimeout(120000);
page.on('pageerror', error => errors.push(error.message));
page.on('console', msg => {
  if (msg.type() === 'error' || /INVALID_OPERATION|context lost/i.test(msg.text())) errors.push(msg.text());
});
page.on('response', res => { if (res.status() >= 400) errors.push(res.status() + ' ' + res.url()); });
const get = id => page.locator('#' + id);
const click = id => get(id).click();
const panel = id => page.locator('[data-panel="' + id + '"]').click();
const look = name => page.locator('#looks').getByRole('button', { name, exact: true }).click();
const frame = async () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))));
async function ready() {
  await page.waitForFunction(() => document.querySelector('#loading').hidden || !document.querySelector('#retry').hidden);
  assert.ok(await get('retry').isHidden(), await get('loadingText').textContent());
  await frame();
}
async function capture(name, width, height) {
  if (width) await page.setViewportSize({ width, height });
  await frame();
  const metrics = await page.evaluate(() => {
    const canvas = document.querySelector('#scene').getBoundingClientRect();
    const rail = document.querySelector('#editor');
    return { width: innerWidth, overflow: Math.max(document.documentElement.scrollWidth - innerWidth,
      rail.scrollWidth - rail.clientWidth),
      share: canvas.width * canvas.height / (innerWidth * innerHeight) };
  });
  assert.ok(metrics.overflow <= 1, name + ' has horizontal overflow');
  assert.ok(metrics.share > (metrics.width >= 1000 ? .55 : .32), name + ' has a cramped preview');
  if (values.output) await page.screenshot({ path: join(values.output, name + '.png') });
}
async function checkReference() {
  // Compare only the landscape, away from the labels, divider and readout.
  const { x, y, width, height } = await get('scene').boundingBox();
  const sample = fraction => page.screenshot({ clip: {
    x: x + Math.floor(width * fraction), y: y + 100,
    width: Math.floor(width * .4), height: Math.floor(height - 200),
  } });
  const left = await sample(.05), right = await sample(.55);
  await get('rock').press('End');
  await frame();
  assert.ok(left.equals(await sample(.05)), 'Changing rock exposure altered the paused reference');
  assert.ok(!right.equals(await sample(.55)), 'Rock exposure had no effect on the edited view');
  await click('reset');
}
async function download() {
  await click('save');
  const [file] = await Promise.all([page.waitForEvent('download'), click('export')]);
  return JSON.parse(await readFile(await file.path(), 'utf8'));
}
async function openPreset(record) {
  await click('presets');
  await get('file').setInputFiles({name:'terrain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(record))});
  await get('library').waitFor({state:'hidden'});
  await ready();
}
async function travel(mode, site) {
  await click(mode);
  await get('site').selectOption(site);
  const start = await download();
  await click('play');
  await page.waitForTimeout(1100);
  await click('play');
  const end = await download();
  assert.equal(end.view.mode, mode);
  assert.ok(Math.hypot(end.view.x - start.view.x, end.view.z - start.view.z) > .2);
  if (mode === 'flight') assert.notEqual(end.view.y, start.view.y);
  await click('home');
  assert.deepEqual((await download()).view, start.view);
}

async function checkLiveDrag(split) {
  const slider = get('lakeLevel');
  await slider.evaluate(el => el.scrollIntoView({block:'center'}));
  await frame();
  const { x,y,width,height } = await slider.boundingBox();
  const box = await get('scene').boundingBox();
  const sample = fraction => page.screenshot({clip:{
    x:box.x+Math.floor(box.width*fraction),y:box.y+100,
    width:Math.floor(box.width*.4),height:Math.floor(box.height-200),
  }});
  const before = await sample(.55), left = await sample(.05);
  await page.mouse.move(x+width/2,y+height/2);
  await page.mouse.down();
  try {
    for (const [key,t] of [['down',.2],['up',.8],['reset',.5]]) {
      // These assertions run *before* pointerup. A change handler or a
      // deferred terrain rebuild is too late for a live slider.
      await page.mouse.move(x+width*t,y+height/2,{steps:8});
      await frame();
      assert.ok(await get('loading').isHidden());
      assert.ok(await get('save').isEnabled());
      assert.ok(await get('apply').isDisabled());
      const offset = Number(await slider.inputValue());
      assert.equal(Number(await get('lakeElevation').inputValue()),3917+offset);
      assert.equal(Math.sign(offset),Math.sign(t-.5));
      assert.equal(before.equals(await sample(.55)),key==='reset','terrain must follow the held pointer');
      if (split) assert.ok(left.equals(await sample(.05)), 'lake drag changed the reference');
      if (key!=='reset') await capture((split?'lake-split-':'lake-live-')+key);
    }
  } finally { await page.mouse.up(); }
}

async function checkTouchDrag() {
  const slider = get('lakeLevel'), b = await slider.boundingBox();
  const session = await context.newCDPSession(page);
  const touch = (type,t) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints:t===undefined ? [] : [{ x:b.x+t*b.width, y:b.y+b.height/2 }],
  });
  const {x,y,width,height} = await get('scene').boundingBox();
  const sample = () => page.screenshot({clip:{x:x+10,y:y+30,width:width-20,height:height-86}});
  const start = await sample();
  await touch('touchStart',.5);
  try {
    for (const t of [.2,.8]) {
      await touch('touchMove',t);
      await frame();
      assert.equal(Math.sign(Number(await slider.inputValue())),Math.sign(t-.5));
      assert.ok(await get('loading').isHidden() && await get('save').isEnabled());
      assert.ok(!start.equals(await sample()),'held touch did not move the lake');
      if (t<.5) await capture('lake-touch');
    }
  } finally {
    await touch('touchEnd');
    await session.detach();
  }
  await click('resetLake');
  await frame();
  assert.ok(start.equals(await sample()),'reset after a touch drag changed the scene');
}

async function checkLakePicking() {
  const initial = await download();
  const lake = get('lake'), elevation = get('lakeElevation'), slider = get('lakeLevel');
  const ids = await lake.locator('option:enabled').evaluateAll(options => options.map(o => o.value));
  assert.equal(new Set(ids).size,307);
  const point = async (u,v) => {
    const b = await get('scene').boundingBox();
    return [b.x+b.width*u, b.y+b.height*v];
  };
  const water = await point(.46,.45);
  await page.mouse.move(...water);
  await page.mouse.down();
  await page.mouse.move(water[0]+40,water[1]);
  await page.mouse.move(...water);
  await page.mouse.up();
  assert.ok(await get('landforms').isHidden(), 'a drag ending on water selected a lake');
  await click('home');
  await frame();
  await page.mouse.click(...await point(.655,.47));
  assert.ok(await get('landforms').isHidden(), 'a dry island selected a lake');
  await page.mouse.click(...water);
  assert.ok(await get('landforms').isVisible());
  assert.equal(await lake.inputValue(),'4554');
  assert.deepEqual((await download()).view,initial.view,'selection moved the camera');
  await capture('lake-picked');
  await checkLiveDrag(false);
  await elevation.fill('4100');
  assert.ok(await get('apply').isDisabled());
  assert.ok(await get('save').isDisabled());
  await elevation.fill('3907.5');
  assert.equal(await slider.inputValue(),'-9.5');
  await get('broad').press('Home');
  await slider.press('ArrowLeft');
  assert.ok(await get('save').isDisabled() && await get('apply').isEnabled());
  await click('undo');
  assert.equal(await slider.inputValue(),'-9.6','discarding hill changes dropped a live edit');
  await slider.press('ArrowRight');
  await page.mouse.click(...await point(.11,.49));
  assert.equal(await lake.inputValue(),'4265');
  assert.match(await lake.locator('option:checked').textContent(),/Unnamed/);
  await slider.press('End');
  assert.equal(await slider.inputValue(),'50');
  await click('resetLake');
  assert.equal(await slider.inputValue(),'0');
  assert.deepEqual((await download()).settings.lakeOffsets,{2844:-30,4554:-9.5});
  await elevation.fill('3919.3');
  await page.mouse.click(...water);
  assert.equal(await elevation.inputValue(),'3907.5');
  await capture('lake-live');
  const saved = await download();
  assert.deepEqual(saved.settings.lakeOffsets,{2844:-30,4265:4.6,4554:-9.5});
  assert.deepEqual(saved.view,initial.view);
  await click('compare');
  await ready();
  await panel('surface');
  await page.mouse.click(...await point(.11,.49));
  assert.equal(await lake.inputValue(),'4265');
  assert.equal(await slider.inputValue(),'4.6','clicking on the left must edit the right');
  await page.mouse.click(...await point(.555,.44));
  assert.equal(await lake.inputValue(),'4554');
  await page.keyboard.press('Escape');
  await capture('lake-height-compare');
  await click('resetLake');
  await checkLiveDrag(true);
  await elevation.fill('3907.5');
  await click('compare');
  await lake.selectOption('1477');
  await click('locateLake');
  await frame();
  const found = await download();
  assert.equal(found.view.lakeId,1477);
  assert.notEqual(found.view.z,initial.view.z);
  await capture('lake-located');
  await lake.selectOption('4554');
  await page.mouse.click(...await point(.5,.5));
  assert.equal(await lake.inputValue(),'1477','the chosen lake should be in view');
  await openPreset(initial);
  assert.deepEqual(await download(),initial);
  await openPreset(found);
  assert.equal(await lake.inputValue(),'1477');
  assert.deepEqual(await download(),found,'lake edits and the selected lake should survive a JSON round trip');
  await get('lake').selectOption('4554');
  assert.equal(await elevation.inputValue(),'3907.5');
  await openPreset(initial);
  await click('focus');
  await frame();
  await page.mouse.click(...await point(.46,.45));
  assert.ok(await get('editor').isVisible());
  await click('play');
  await page.waitForTimeout(240);
  await page.mouse.click(...await point(.46,.45));
  await frame();
  assert.equal(await get('play').getAttribute('aria-pressed'),'false','picking should pause glide');
  await click('home');
  for (const [width,height,name] of [[390,844,'phone'],[320,640,'narrow'],[844,390,'landscape']]) {
    await page.setViewportSize({width,height});
    await panel('surface');
    await frame();
    await page.touchscreen.tap(...await point(.46,.45));
    assert.ok(await get('landforms').isVisible());
    assert.equal(await lake.inputValue(),'4554');
    await slider.press('ArrowLeft');
    assert.equal(await slider.inputValue(),'-0.1');
    await capture('lake-'+name);
    const bar = await slider.boundingBox();
    assert.ok(bar.y+bar.height <= height, 'lake controls obscured');
    assert.ok(await get('save').isEnabled());
    await click('resetLake');
    if (name==='phone') { await frame(); await checkTouchDrag(); }
  }
  await page.setViewportSize({width:1440,height:900});
  await panel('surface');
  await click('walk');
  await page.mouse.click(...water);
  assert.ok(await get('landforms').isHidden());
  await panel('landforms');
  const originalHeight = await get('height').textContent(), originalWalk = await download();
  await slider.press('End');
  await frame();
  assert.notEqual(await get('height').textContent(),originalHeight,'walker did not follow the raised shore');
  const raisedWalk = await download();
  assert.ok(raisedWalk.view.y > originalWalk.view.y,'saved viewpoint stayed below the raised ground');
  await openPreset(raisedWalk);
  assert.deepEqual(await download(),raisedWalk);
  await click('resetLake');
  await frame();
  assert.equal(await get('height').textContent(),originalHeight);
  await click('flight');
}

async function checkFitting() {
  await get('site').selectOption('zharos');
  await panel('landforms');
  const fixed = await download();
  assert.deepEqual(['trails','streams','lakes'].map(key => fixed.settings[key]), [true,true,true]);
  await click('baseline');
  await ready();
  assert.equal(await get('leftLabel').textContent(), 'Original ground');
  assert.equal(await get('rightLabel').textContent(), 'Fitted ground');
  assert.deepEqual((await download()).view, fixed.view);
  await capture('basins');
  const { x, y, width, height } = await get('scene').boundingBox();
  const clip = { x, y: y+80, width, height: height-160 };
  await click('leftLabel');
  await frame();
  const left = await page.screenshot({clip});
  await click('leftLabel');
  await click('rightLabel');
  await frame();
  assert.ok(!left.equals(await page.screenshot({clip})), 'Fitting had no effect on the lake');
  await click('rightLabel');
  await click('walk');
  assert.equal((await download()).view.mode, 'walk');
  await capture('lake-walk');
  await travel('walk','traverse');
  await capture('trails');
  await get('site').selectOption('watercourse');
  assert.equal((await download()).view.site, 'watercourse');
  await capture('stream-bank');
  await travel('flight', 'watercourse');
  await capture('stream-flight');
  await capture('bank-phone',390,844);
  await panel('landforms');
  await click('lakes');
  assert.ok(await get('lakeLevels').isHidden());
  await click('trails');
  await capture('pending-phone');
  assert.ok(await get('save').isDisabled());
  assert.ok(await get('baseline').isDisabled());
  await look('Illustrated');
  assert.ok(!await get('lakes').isChecked(), 'changing style lost a pending checkbox');
  await click('undo');
  assert.ok(await get('lakes').isChecked());
  await page.setViewportSize({width:1440,height:900});
  await look('Cajas');
  assert.equal(await get('baseline').textContent(),'End comparison');
  await checkLakeLevels();
  await get('reference').selectOption('original');
  await ready();
  await click('compare');
  await get('site').selectOption('toreadora');
  await panel('surface');
  await page.evaluate(() => document.querySelector('#editor').scrollTop = 0);
}

async function checkLakeLevels() {
  await get('site').selectOption('charco');
  await get('editor').evaluate(el=>el.scrollTop=0);
  const edit = await download();
  assert.deepEqual(edit.settings.lakeOffsets,{2844:-30});
  assert.equal(await get('lake').inputValue(),'2844');
  assert.equal(await get('lakeElevation').inputValue(),'4016.0');
  await capture('charco-ground');
  await get('reference').selectOption('levels');
  await ready();
  assert.equal(await get('leftLabel').textContent(),'Mapped levels');
  assert.equal(await get('rightLabel').textContent(),'Charco 1 −30 m');
  await capture('charco-levels');
  await click('walk');
  await capture('charco-walk');
  await click('flight');
  await click('mapped');
  assert.equal(await get('lakeLevel').inputValue(),'0');
  assert.ok(await get('apply').isDisabled());
  assert.deepEqual((await download()).settings.lakeOffsets,{});
  await get('site').selectOption('zharos');
  await get('lakeElevation').fill('4228');
  assert.equal(await get('lakeLevel').inputValue(),'-25');
  await page.setViewportSize({width:390,height:844});
  await get('lakeLevel').evaluate(el=>el.scrollIntoView({block:'center'}));
  await capture('levels-phone');
  await page.setViewportSize({width:1440,height:900});
  assert.deepEqual((await download()).settings.lakeOffsets,{4710:-25});
  assert.equal(await get('rightLabel').textContent(),'Los Zharos −25 m');
  await get('editor').evaluate(el=>el.scrollTop=0);
  await capture('zharos-lower');
  await click('resetLake');
  await get('lake').selectOption('2844');
  await get('lakeElevation').fill('4016');
  assert.deepEqual((await download()).settings,edit.settings);
}

try {
  if (values.output) await mkdir(values.output, { recursive: true });
  await page.goto(values.url);
  await page.locator('.studio-sections summary').click();
  await captureMenu();
  await page.getByRole('link', { name: 'Terrain Studio' }).click();
  await ready();
  await capture('flight');
  await click('presets');
  assert.match(await get('records').textContent(), /No presets/);
  await get('file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await get('importError').waitFor({ state: 'visible' });
  await capture('bad-import');
  await page.keyboard.press('Escape');
  await checkLakePicking();
  await checkFitting();

  await look('Gouache');
  await click('compare');
  await capture('split');
  await checkReference();
  await get('handle').press('ArrowRight');
  assert.equal(await get('handle').getAttribute('aria-valuenow'), '53');
  await click('leftLabel');
  assert.ok(await get('handle').isHidden());
  await click('leftLabel');
  assert.ok(await get('handle').isVisible());
  await click('pin');
  await look('Pixel art');
  await travel('walk', 'ruta');
  await capture('walking');
  await travel('flight', 'ridge');
  await get('sky').selectOption('golden');
  await panel('landforms');
  await click('plain');
  await click('streams');
  await get('fold').press('ArrowRight');
  assert.ok(await get('save').isDisabled());
  const before = await get('height').textContent();
  await click('apply');
  await ready();
  assert.equal(await get('height').textContent(), before, 'flight altitude moved during the rebuild');
  await capture('relief');
  await click('walk');
  const saved = await download();
  assert.equal(saved.settings.broad, 0);
  assert.equal(saved.settings.fold, 1);
  assert.equal(saved.settings.shoulder, 0);
  assert.equal(saved.settings.streams, false);
  assert.equal(saved.view.mode, 'walk');
  assert.equal(saved.settings.pixels, 5);
  await click('save');
  await get('name').fill('A long name for a comparison in the páramo 123456');
  await get('name').press('Enter');
  await click('presets');
  assert.equal(await page.locator('#records article').count(), 1);
  await capture('saved');
  // Simulate another tab saving and deleting without building a second world.
  const other = await context.newPage();
  await other.goto(new URL('lab/terrain/README.md', values.url).href);
  const key = 'taller-terrain-presets-v1';
  const records = await other.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  const otherRecords = [...records, { ...saved, name: 'Other tab' }];
  const write = data => other.evaluate(([key, data]) => localStorage.setItem(key, JSON.stringify(data)), [key, data]);
  await write(otherRecords);
  await page.getByRole('heading', { name: 'Other tab' }).waitFor();
  await write(records);
  await page.getByRole('heading', { name: 'Other tab' }).waitFor({ state: 'detached' });
  await other.close();
  await page.bringToFront();
  await page.keyboard.press('Escape');
  await click('compare');
  await click('flight');
  await look('Faceted');
  await openPreset(saved);
  assert.deepEqual(await download(), saved);
  await panel('color');
  await get('warmth').press('End');
  await get('saturation').press('Home');
  await panel('plants');
  await get('grass').press('Home');
  const adjusted = await download();
  assert.equal(adjusted.settings.grass, 0);
  assert.equal(adjusted.settings.warmth, 100);
  assert.equal(adjusted.settings.saturation, 0);
  await click('presets');
  await page.locator('#records button').first().click();
  await ready();
  const opened = await download();
  assert.deepEqual(opened.settings, saved.settings);
  assert.deepEqual(opened.view, saved.view);

  await click('flight');
  await get('site').selectOption('luspa');
  await look('Cajas');
  await panel('surface');
  await page.evaluate(() => document.querySelector('#editor').scrollTop = 0);
  await capture('phone', 390, 844);
  await panel('color');
  await capture('phone-color');
  await click('compare');
  await capture('narrow', 320, 640);
  assert.equal(await get('editor').evaluate(el => el.scrollTop), 0);
  await capture('landscape', 844, 390);
  await click('focus');
  assert.ok(await get('editor').isHidden());
  await page.keyboard.press('Escape');
  assert.ok(await get('editor').isVisible());
  await click('presets');
  await capture('phone-presets', 390, 844);
  await page.locator('#records .remove').click();
  await page.locator('#records .remove').click();
  assert.equal(await page.locator('#records article').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Terrain Studio passed live lake edits, fitting, travel, split, relief, presets and responsive checks.');
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}

async function captureMenu() {
  if (!values.output) return;
  await page.screenshot({ path: join(values.output, 'menu.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: join(values.output, 'menu-phone.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
}
