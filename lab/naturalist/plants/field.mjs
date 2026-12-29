import path from 'node:path';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const [name='current',list='passiflora,orchid,bromeliad',levels='6,12,24',out='/private/tmp/cajas-florets']=process.argv.slice(2);
const base='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(name.startsWith('00-')?'/before':'')+'/experiments/flight/';
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  await mkdir(out,{recursive:true});
  for(const id of list.split(',')){
    const page=await browser.newPage({viewport:{width:1152,height:720},reducedMotion:'reduce'});
    const site={passiflora:'nectar',piper:'stream',moss:'epiphyte',lichen:'epiphyte',bromeliad:'epiphyte',orchid:'epiphyte',
      'forest-fern':'log','tree-fern':'log',totora:'marsh',uncinia:'pasture',monnina:'nectar',calceolaria:'pasture',
      'berberis-conferta':'nectar','fuchsia-loxensis':'stream',palicourea:'shade',axinaea:'fruit','viburnum-triphyllum':'fruit'};
    page.on('pageerror',e=>console.error(e.message));
    page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});
    page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,500));});
    const url=base+(id==='chuquiraga'?'?watch=illincocha&site=flowers':'?watch=llaviucu-valley&site='+(site[id]??'meadow')+'&view=plant%3A'+id);
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:100000});
    console.log(id,await page.evaluate(()=>cajasExplorer.getState().renderer));
    await page.locator('#world-canvas').focus();
    await page.keyboard.press('p');
    await page.locator('#photo-shutter').waitFor();
    for(const level of levels.split(',')){
      await page.locator('[data-photo-zoom="'+level+'"]').click();
      await page.waitForFunction(level=>document.querySelector('#photo-zoom-value').textContent===level+'×',level);
      await page.waitForTimeout(1000);
      await page.screenshot({path:path.join(out,name+'-'+id+'-'+level+'.jpg'),quality:90});
      console.log(level,await page.locator('#focus-caption').innerText(),await page.evaluate(()=>cajasExplorer.getLlaviucu()?.inspection));
    }
    await page.close();
  }
}finally{await browser.close();}
