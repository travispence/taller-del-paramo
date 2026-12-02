// Run from the checkout with the Taller server running. Space-separated stages
// are supported. Stage 0 captures the original study, now linked as Branching.
// PLAYWRIGHT_MODULE may point to an external Playwright installation.
import {createRequire} from 'node:module';
import {captureLeafPlate} from './leaf-profile-plate.mjs';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';

const here = import.meta.dirname;
const require = createRequire(import.meta.url);
const cli = process.argv.slice(2);
const urlFlag = cli.indexOf('--url');
const url = urlFlag < 0 ? 'http://127.0.0.1:8789' : cli.splice(urlFlag, 2)[1];
const presetFlag = cli.indexOf('--preset');
const preset = presetFlag < 0 ? 'comparison' : cli.splice(presetFlag, 2)[1];
const outputFlag = cli.indexOf('--out');
const outputRoot = outputFlag < 0 ? path.join(here, 'renders') : cli.splice(outputFlag, 2)[1];
const timingFlag = cli.indexOf('--time-forks');
const timings = timingFlag >= 0;
if (timings) cli.splice(timingFlag, 1);
if (!['comparison', 'validation', 'leaves', 'forks'].includes(preset)) throw Error('Unknown evidence preset');
const profile = JSON.parse(await readFile(path.join(here, 'presets', preset + '.json')));
const fieldProfile = JSON.parse(await readFile(path.join(here, 'presets/field.json')));
if (!url || !outputRoot || !cli.length || !cli.every(s => /^\d+$/.test(s))) {
  throw Error('Usage: node experiments/polylepis/run-iteration.mjs STAGE [STAGE ...] [--preset comparison|validation|leaves|forks] [--url http://127.0.0.1:8789] [--out DIRECTORY] [--time-forks]');
}
if (timings && (preset !== 'forks' || cli.includes('0'))) throw Error('--time-forks requires the forks preset and nonzero stages.');

if (preset === 'leaves' && cli.some(s => Number(s) < 30)) {
  throw Error('Species leaf profiles are available from stage 30.');
}
const baseline = JSON.parse(await readFile(path.join(here, 'baseline.json')));

function loadPlaywright() {
  const locations = process.env.PLAYWRIGHT_MODULE ? [process.env.PLAYWRIGHT_MODULE] : [
    'playwright', path.join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
  ];
  for (const location of locations) {
    try { return require(location); } catch (err) { if (err.code !== 'MODULE_NOT_FOUND') throw err; }
  }
  throw Error('Set PLAYWRIGHT_MODULE to a Playwright installation to render comparisons.');
}
const {chromium} = loadPlaywright();
const launch = process.env.CHROME_CHANNEL ? {channel: process.env.CHROME_CHANNEL} : {};
let browser;
try { browser = await chromium.launch(launch); }
catch (err) { if (launch.channel) throw err; browser = await chromium.launch({channel:'chrome'}); }

async function saveData(file, dataUrl) {
  await writeFile(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
}

async function baselineCapture(page, dir) {
  const response = await page.goto(new URL(baseline.sourcePage, url).href);
  if (!response?.ok()) await page.goto(new URL(baseline.fallbackPage, url).href);
  await page.waitForFunction(() => document.getElementById('fork-stats')?.textContent.includes('189'));
  await page.screenshot({path:path.join(dir, 'workshop.png')});
  const shots = [];
  for (const {seed, habit, yaw} of baseline.panels) {
    await page.selectOption('#habit', habit);
    await page.selectOption('#seed', String(seed));
    await page.selectOption('#view', String(yaw));
    shots.push([await page.locator('#attraction').evaluate(c => c.toDataURL()), habit+' · '+seed+' · '+yaw+'°']);
  }
  const result = await page.evaluate(async shots => {
    const sheet = document.createElement('canvas'); sheet.width = 1000; sheet.height = 740;
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#f7f6ef'; ctx.fillRect(0, 0, sheet.width, sheet.height);
    async function add(src, label, x, y, w, h, crop) {
      const img = new Image(); img.src = src; await img.decode();
      const [sx,sy,sw,sh] = crop ? crop.map((v, i) => v * (i%2 ? img.height : img.width)) : [0,0,img.width,img.height];
      const k = Math.min(w / sw, h / sh);
      ctx.fillStyle = '#eaf0e5'; ctx.fillRect(x,y,w,h);
      ctx.drawImage(img,sx,sy,sw,sh,x+(w-sw*k)/2,y+(h-sh*k)/2,sw*k,sh*k);
      ctx.font = '16px system-ui'; ctx.fillStyle = '#293a2e'; ctx.fillText(label,x+5,y+h+21);
    }
    ctx.fillStyle = '#23382b'; ctx.font = 'bold 24px Georgia';
    ctx.fillText('Polylepis · original bare-wood study',12,32);
    for(let i=0;i<shots.length;i++) await add(...shots[i],12+246*i,48,239,280);
    await add('../examples/plants/polylepis-leaning-40/reference.webp','Leaning stems · field reference',12,367,320,320);
    await add('../examples/plants/polylepis-zigzag-55/reference.webp','Low elbow · field reference',342,367,320,320);
    await add(shots[0][0],'Original branch junction · enlarged',672,367,316,320,[.45,.28,.34,.34]);
    return sheet.toDataURL('image/jpeg',.91);
  }, shots);
  await saveData(path.join(dir,'review.jpg'),result);
}

async function comparisonCapture(page, stage, dir, profile, name = 'review') {
  await page.goto(new URL('/lab/', url).href);
  const {sheet, details} = await page.evaluate(async ({profile,stage}) => {
    const {drawField} = await import('/lab/polylepis-field.mjs');
    if (stage >= 17) {
      const bark = await import('/lab/polylepis-bark.mjs');
      await bark.prepareBark?.(stage);
    }
    // Explicit pixel sizes also give renderers relying on element bounds an
    // identical camera viewport for every iteration, including fine detail views.
    const full = document.createElement('canvas');
    full.width = 840; full.height = 620;
    Object.assign(full.style,{width:'840px',height:'620px',aspectRatio:'auto',maxWidth:'none'});
    document.body.replaceChildren(full);
    const sheet = document.createElement('canvas');
    const cellW = 336, artH = 248, labelH = 32;
    sheet.width = 4*cellW; sheet.height = 40+Math.ceil(profile.panels.length/4)*(artH+labelH);
    const ctx = sheet.getContext('2d');
    ctx.fillStyle='#f8f7ef'; ctx.fillRect(0,0,sheet.width,sheet.height);
    ctx.fillStyle='#243a2c'; ctx.font='bold 23px Georgia';
    ctx.fillText('Polylepis · '+(profile.title ?? 'field comparison')+' '+String(stage).padStart(2,'0'),12,28);
    const details = [];
    for(const [i, panel] of profile.panels.entries()) {
      const x = i%4*cellW, y = 40+Math.floor(i/4)*(artH+labelH);
      ctx.fillStyle='#edf0e6'; ctx.fillRect(x+3,y,cellW-6,artH);
      let source = full;
      if(panel.photo || panel.fieldPhoto) {
        source = new Image();
        source.src = panel.fieldPhoto ? '/experiments/polylepis/references/'+panel.fieldPhoto+'.webp' : '/examples/plants/'+panel.photo+'/reference.webp';
        await source.decode();
      } else {
        const {id,label,save,...options} = panel;
        await drawField(full,{...profile.defaults,...options,stage});
        if(save) details.push([id,full.toDataURL('image/jpeg',.92)]);
      }
      const k = Math.min((cellW-6)/source.width,artH/source.height);
      ctx.drawImage(source,x+(cellW-source.width*k)/2,y+(artH-source.height*k)/2,source.width*k,source.height*k);
      ctx.fillStyle='#243a2c'; ctx.font='15px system-ui'; ctx.fillText(panel.label,x+8,y+artH+21);
    }
    return {sheet:sheet.toDataURL('image/jpeg',.90),details};
  },{profile,stage});
  await saveData(path.join(dir,name+'.jpg'),sheet);
  for (const [key,image] of details) await saveData(path.join(dir,key+'.jpg'),image);
}

async function timeForks(page, stages) {
  await page.goto(new URL('/lab/',url).href);
  const ids = ['elbow-5113','selected-28','woodland','edge'];
  const panels = ids.map(id => profile.panels.find(panel => panel.id === id));
  return page.evaluate(async ({stages,panels,defaults}) => {
    const [{drawField}, {prepareBark}] = await Promise.all([
      import('/lab/polylepis-field.mjs'), import('/lab/polylepis-bark.mjs')
    ]);
    await prepareBark(Math.max(...stages));
    const viewport = {width:840,height:620,density:1};
    const results = [];
    for (const {id,label,save,...options} of panels) {
      const series = stages.map(stage => ({stage,canvas:document.createElement('canvas'),samples:[]}));
      for (let run = 0; run < 7; run++) {
        for (let index = 0; index < stages.length; index++) {
          const {stage,canvas,samples} = series[(index+run)%stages.length];
          const start = performance.now();
          drawField(canvas,{...defaults,...options,stage},viewport);
          canvas.getContext('2d').getImageData(0,0,1,1);
          if (run >= 2) samples.push(Math.round((performance.now()-start)*10)/10);
        }
      }
      results.push({id,label,stages:series.map(({stage,samples}) => {
        const ordered = [...samples].sort((a,b) => a-b);
        return {stage,medianMs:ordered[2],samplesMs:samples};
      })});
    }
    return {viewport,browser:navigator.userAgent,results};
  },{stages,panels,defaults:profile.defaults});
}

async function captureStages(stages) {
  for (const stage of stages) {
    const suffix = ['validation', 'forks'].includes(preset) ? '-' + preset : '';
    const subdir = stage === 0 ? '00-baseline' : String(stage).padStart(2,'0') + suffix;
    const dir = path.join(outputRoot,subdir);
    await mkdir(dir,{recursive:true});
    const viewport = profile.viewport ?? {width:1200,height:900};
    const page = await browser.newPage({viewport,deviceScaleFactor:1});
    const output = path.join(dir, preset === 'leaves' ? 'leaf-profiles.jpg' : 'review.jpg');
    if (preset === 'leaves') await captureLeafPlate(page, url, stage, profile, output);
    else if(stage===0) await baselineCapture(page,dir);
    else {
      await comparisonCapture(page,stage,dir,profile);
      if (stage >= 13 && preset === 'comparison') {
        const supplemental = {...fieldProfile, panels: fieldProfile.panels.filter(p => !p.fromStage || stage >= p.fromStage)};
        await comparisonCapture(page,stage,dir,supplemental,'field');
      }
    }
    await page.close();
    console.log(output);
  }
}

try {
  const stages = cli.map(Number);
  if (timings) {
    const page = await browser.newPage({viewport:{width:1200,height:900},deviceScaleFactor:1});
    const result = await timeForks(page, stages);
    await mkdir(outputRoot,{recursive:true});
    const output = path.join(outputRoot,'forks-timings.json');
    await writeFile(output,JSON.stringify(result,null,2)+'\n');
    console.log(output);
  } else {
    await captureStages(stages);
  }
} finally { await browser.close(); }
