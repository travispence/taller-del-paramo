import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
import {imagePath,preset} from './preset.mjs';

const require = createRequire(import.meta.url);
const fallback = path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
let playwright;
try { playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright'); }
catch (error) {
  if (process.env.PLAYWRIGHT_MODULE || error.code !== 'MODULE_NOT_FOUND') throw error;
  playwright = require(fallback);
}

const base = process.argv[2] ?? 'http://127.0.0.1:8788';
const out = process.argv[3] ?? import.meta.dirname;
const browser = await playwright.chromium.launch({channel:process.env.CHROME_CHANNEL});
try {
  const page = await browser.newPage({viewport:{width:1200,height:850},deviceScaleFactor:1});
  await page.goto(new URL('/',base).href);
  for (const [seed, specimen] of Object.entries(preset.seeds)) {
    for (const [key, view] of Object.entries(preset.views)) {
      const frames = await page.evaluate(async ({seed,view,centre,aspect}) => {
        const [{growPlant,growTucshiCompactTerminalV1}, {renderComparison}] = await Promise.all([
          import('/scripts/plant_lsystem3d_plants.mjs'),import('/experiments/puya/render.mjs')
        ]);
        // Shift both meshes together so the shared orthographic renderer can
        // look at the same branch coordinates in each model.
        const aim = mesh => ({...mesh,pos:mesh.pos.map((value,index) => value-centre[index%3])});
        const baseline = aim(growPlant('gynoxysTucshiStudy',{seed}));
        const candidate = aim(growTucshiCompactTerminalV1({seed}));
        const outputs = {baseline:document.createElement('canvas'),candidate:document.createElement('canvas')};
        renderComparison({baseline,candidate,camera:{...view,aimY:0,distance:2.45,background:0xe9ebe3}},outputs,aspect);
        return Object.fromEntries(Object.entries(outputs).map(([name,canvas]) => [name,canvas.toDataURL('image/webp',.92)]));
      },{seed:Number(seed),view,centre:view.centre ?? specimen.shootCentre,aspect:preset.aspect});
      for (const [variant, data] of Object.entries(frames)) {
        if (!data.startsWith('data:image/webp;base64,')) throw new Error('The selected browser did not generate WebP');
        const file = path.join(out,imagePath(seed,key,variant));
        await mkdir(path.dirname(file),{recursive:true});
        await writeFile(file,Buffer.from(data.split(',')[1],'base64'));
        console.log(file);
      }
    }
  }
} finally { await browser.close(); }
