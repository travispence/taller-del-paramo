// Capture the actual Ruta 1 controls, including framing after a zoom.
// Uses a fresh Playwright context. Photos stay in its temporary IndexedDB.
import path from 'node:path';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {mkdir} from 'node:fs/promises';
import {plants} from '../../../../cajas-expedition/experiments/flight/botanical/plants.js';
import {opticalFlowerIds} from '../../../../cajas-expedition/experiments/flight/js/optical-flowers.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const [name='walk',list=opticalFlowerIds.join(','),out='/private/tmp/cajas-florets']=process.argv.slice(2);
const base='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(name.startsWith('00-')?'/before':'')+'/experiments/flight/botanical/index.html';
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  await mkdir(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:1000,height:680},reducedMotion:'reduce'});
  page.on('pageerror',e=>console.error(e.message));
  page.on('response',r=>{
    if(r.status()>=400)console.error(r.status(),r.url());
    if(r.url().includes('/flora/optical/'))console.log('detail',r.status(),r.url());
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('#index:enabled').waitFor({timeout:60000});
  const frame=async(label)=>{
    await page.waitForTimeout(350);
    await page.screenshot({path:path.join(out,name+'-'+label+'.jpg'),quality:90});
  };
  for(const id of list.split(',')){
    const index=plants.findIndex(p=>p.id===id);
    if(index<0)throw Error('Unknown trail plant '+id);
    await page.locator('#index').selectOption(String(index));
    await page.locator('#record:enabled').waitFor();
    await frame(id+'-0');
    for(let k=1;k<=4;k++){
      await page.locator('#in').click();
      if(k===2||k===4)await frame(id+'-'+k);
    }
    await page.locator('#record').click();
    await page.locator('#record:enabled').waitFor();
    const saved=await page.evaluate(async()=>{
      const {listPhotos}=await import('./../js/photo-storage.js');
      const [photo]=await listPhotos();
      return photo && [photo.fileName,photo.zoom,photo.subjects.map(p=>p.speciesId)];
    });
    console.log(id,saved,await page.locator('#record-status').textContent(),await page.locator('#name').textContent());
  }
}finally{await browser.close();}
