import assert from 'node:assert/strict';
import {mkdir, writeFile, readFile} from 'node:fs/promises';
import {isAbsolute, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';

const {positionals, values} = parseArgs({
  allowPositionals: true,
  options: {playwright:{type:'string',default:'playwright'},chrome:{type:'string'}},
});
if (positionals.length !== 2) {
  throw new Error('Usage: node verify-browser.mjs <local editor URL> <output directory> [--playwright module] [--chrome executable]');
}
const [url,output] = positionals;
const base = new URL(url);
assert.equal(base.pathname.endsWith('/lab/field-notebook/local/'),true,'Pass the editor URL ending in /lab/field-notebook/local/');
base.search = '';
base.hash = '';
const here = resolve(output);
await mkdir(here,{recursive:true});
const {chromium} = await import(isAbsolute(values.playwright) ? pathToFileURL(values.playwright).href : values.playwright);
const local = path => fileURLToPath(new URL(path,import.meta.url));
const photo = local('../../../examples/photo-scenes/taitachugo-inlet/reference.webp');
const reconstruction = local('../../inlet/notebook-fitted-v1-483.webp');
const portrait = local('../../../examples/plants/puya-clava-herculis/reference.webp');
const browser = await chromium.launch({executablePath:values.chrome,headless:true});
const errors = [], results = {browser:browser.version()};
const inspect = page => {
  page.on('pageerror',error => errors.push(error.message));
  page.on('response',response => {
    if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) errors.push(response.status() + ' ' + response.url());
  });
};
const get = (page,id) => page.locator('#' + id);
async function findText(page,id,regex) {
  await page.waitForFunction(([name, pattern]) => new RegExp(pattern).test(document.getElementById(name).textContent),[id,regex.source]);
}
async function savedRecord(page) {
  const [download] = await Promise.all([page.waitForEvent('download'),get(page,'save-record').click()]);
  return JSON.parse(await readFile(await download.path(),'utf8'));
}
async function mode(page, name) {
  await page.getByRole('radio',{name,exact:true}).check();
}
try {
  const context = await browser.newContext({viewport:{width:1440,height:1000}});
  const original = await context.newPage();
  inspect(original);
  await original.goto(base.href,{waitUntil:'domcontentloaded'});
  await get(original,'title').fill('Private unfinished notes');
  const [preview] = await Promise.all([context.waitForEvent('page'),get(original,'example-link').click()]);
  inspect(preview);
  await findText(preview,'alignment-summary',/2 fit pairs/);
  assert.equal(await get(original,'title').inputValue(),'Private unfinished notes');
  assert.match(preview.url(),/example=inlet/);
  const check = await get(preview,'alignment-errors').textContent();
  assert.match(check,/Reed fringe · 4.60 photo px/);
  results.example = check;
  await preview.screenshot({path:here+'/desktop-example.png'});
  const transform = await get(preview,'artwork-overlay').evaluate(image => image.style.transform);
  assert.match(transform,/rotate\(.+rad\) scale\(/);
  for (const value of [0,100,42]) {
    await get(preview,'local-opacity').evaluate((slider,value) => {
      slider.value = value;
      slider.dispatchEvent(new Event('input',{bubbles:true}));
    },value);
    assert.equal(await get(preview,'artwork-overlay').evaluate(node => +node.style.opacity),value/100);
  }
  const downloaded = await savedRecord(preview);
  assert.equal(downloaded.comparison.opacity,42);
  assert.deepEqual(downloaded.landmarks.map(point => point.role),['fit','fit','check']);
  assert.deepEqual(downloaded.landmark,{x:downloaded.landmarks[0].x,y:downloaded.landmarks[0].y,note:'Left bank point'});
  await writeFile(here+'/example.json',JSON.stringify(downloaded));
  await get(preview,'selected-landmark').selectOption('2');
  await get(preview,'edit-artwork-point').click();
  assert.ok(await get(preview,'mode-pair').isChecked());
  assert.equal(await preview.evaluate(() => document.activeElement.id),'artwork-target');
  await preview.keyboard.press('ArrowRight');
  assert.equal(await get(preview,'artwork-x').inputValue(),'585.70');
  await get(preview,'artwork-y').fill('380');
  await get(preview,'artwork-y').blur();
  await mode(preview,'Overlay');
  assert.notEqual(await get(preview,'alignment-errors').textContent(),check);

  const restored = await context.newPage();
  inspect(restored);
  await restored.goto(base.href,{waitUntil:'domcontentloaded'});
  await get(restored,'record-open').locator('summary').click();
  await get(restored,'record-file').setInputFiles(here+'/example.json');
  await findText(restored,'record-status',/Reattach its original photo/);
  await get(restored,'photo-file').setInputFiles(reconstruction);
  await findText(restored,'photo-status',/same original file/);
  await get(restored,'artwork-file').setInputFiles(photo);
  await findText(restored,'artwork-status',/same reconstruction file/);
  await get(restored,'photo-file').setInputFiles(photo);
  await findText(restored,'photo-status',/Original photo reattached/);
  await get(restored,'artwork-file').setInputFiles(reconstruction);
  await findText(restored,'alignment-errors',/4.60 photo px/);
  assert.deepEqual(await savedRecord(restored),downloaded);
  await get(restored,'artwork-file').setInputFiles(portrait);
  await findText(restored,'artwork-status',/Reconstruction ready/);
  const after = await savedRecord(restored);
  assert.deepEqual(after.landmarks,downloaded.landmarks.map(({artwork,...point}) => point));
  assert.equal(after.comparison.opacity,42);
  const aspect = await get(restored,'artwork-overlay').evaluate(image => image.getBoundingClientRect().width/image.getBoundingClientRect().height);
  assert.ok(Math.abs(aspect - after.comparison.width/after.comparison.height) < .002);

  const upload = await context.newPage();
  inspect(upload);
  await upload.goto(base.href,{waitUntil:'networkidle'});
  const remote = [];
  upload.on('request',request => {if(request.url().startsWith('http')) remote.push(request.url());});
  await get(upload,'photo-file').setInputFiles(portrait);
  await get(upload,'artwork-file').setInputFiles(reconstruction);
  await findText(upload,'photo-status',/Photo ready/);
  await findText(upload,'artwork-status',/Reconstruction ready/);
  await get(upload,'photo-target').focus();
  await upload.keyboard.press('Enter');
  await upload.keyboard.press('ArrowRight');
  const photoX = Number(await get(upload,'photo-x').inputValue());
  const width = await get(upload,'image').evaluate(node => node.naturalWidth);
  assert.ok(Math.abs(photoX-width/2-1) < .01);
  const target = await get(upload,'artwork-image').boundingBox();
  await upload.mouse.click(target.x+target.width*.36,target.y+target.height*.43);
  await get(upload,'add-landmark').click();
  await upload.keyboard.press('Enter');
  await upload.keyboard.press('ArrowUp');
  await get(upload,'artwork-target').focus();
  await upload.keyboard.press('Enter');
  await findText(upload,'alignment-summary',/2 fit pairs/);
  await get(upload,'photo-x').fill(String(width/2+1));
  await get(upload,'photo-x').blur();
  const height = await get(upload,'image').evaluate(node => node.naturalHeight);
  await get(upload,'photo-y').fill(String(height/2));
  await get(upload,'photo-y').blur();
  await findText(upload,'alignment-summary',/cannot determine/);
  assert.deepEqual(remote,[]);
  results.numericalAndKeyboardPlacement = true;
  results.mismatchedImageFilesRejected = true;
  results.recordRoundTrip = true;
  results.localRequestsAfterAttach = remote;
  await upload.screenshot({path:here+'/desktop-degenerate.png'});

  const race = await context.newPage();
  inspect(race);
  let unblock;
  const delay = new Promise(resolve => {unblock=resolve;});
  await race.route('**/notebook-fitted-v1-483.webp', async route => {await delay; await route.continue();});
  await race.goto(new URL('?example=inlet',base).href,{waitUntil:'commit'});
  await get(race,'title').fill('Draft entered while public image loads');
  unblock();
  await findText(race,'example-status',/Current draft kept/);
  assert.equal(await get(race,'title').inputValue(),'Draft entered while public image loads');
  results.scratchPreservedDrafts = true;
  await context.close();
  for (const width of [390,320]) {
    const phone = await browser.newPage({viewport:{width,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    inspect(phone);
    await phone.goto(new URL('?example=inlet',base).href,{waitUntil:'commit'});
    await findText(phone,'alignment-errors',/4.60 photo px/);
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth),width);
    if (width === 390) {
      await phone.screenshot({path:here+'/phone-example.png'});
      await mode(phone,'Side by side');
      const a = await get(phone,'image').boundingBox(), b=await get(phone,'artwork-image').boundingBox();
      assert.ok(a.y < b.y);
      await get(phone,'local-plates').screenshot({path:here+'/phone-side-by-side.png'});
    }
    await phone.close();
  }
  assert.deepEqual(errors,[]);
  await writeFile(here+'/browser-report.json',JSON.stringify({results,errors},null,2));
  console.log(results);
} finally {
  await browser.close();
}
