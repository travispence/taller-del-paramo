// Use the Naturalist local comparison server to visit the existing game.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||
  homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='current',sites='leaves,bark,flock,log',path='.']=process.argv.slice(2);
const origin='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(stage==='00'?'/before':'')+'/experiments/flight/';
mkdirSync(path,{recursive:true});
const browser=await chromium.launch({channel:'chrome',timeout:90000,args:['--use-angle=metal','--disable-gpu-shader-disk-cache','--mute-audio']});
const page=await browser.newPage({viewport:{width:1152,height:720},reducedMotion:'reduce'});
const errors=[],data=[];
try{
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  page.on('console',m=>{if(/shader error|GL_INVALID|INVALID_OPERATION/i.test(m.text()))errors.push(m.text().slice(0,350));});
  await page.goto(origin+'?explore',{waitUntil:'domcontentloaded',timeout:180000});
  await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:300000});
  assert.equal(await page.evaluate(()=>cajasExplorer.getState().renderer),'webgl');
  for(const site of sites.split(',')){
    const watch=['leaves','bark','thicket','dusk','ridge'].includes(site)?'illincocha':'llaviucu-valley';
    const url='?watch='+watch+(site==='leaves'?'':'&site='+site);
    await page.evaluate(href=>document.querySelector('#field-walk-directory a[href="'+href+'"]').click(),url);
    await page.waitForTimeout(2800);
    await page.locator('#world-canvas').focus();await page.keyboard.press('p');await page.locator('#photo-shutter').waitFor();
    for(const zoom of [1,6,12,24]){
      await page.locator('[data-photo-zoom="'+zoom+'"]').click();
      await page.mouse.move(23,687);
      await page.waitForTimeout(1000);
      const info=await page.evaluate(()=>{
        const {x,y,z,triangles,drawCalls,fps,buffer}=cajasExplorer.getState();
        const {yaw,pitch}=cajasExplorer.getView();
        return {x,y,z,yaw,pitch,triangles,drawCalls,fps,buffer,forest:cajasExplorer.getLlaviucu()?.triangles,inspection:cajasExplorer.getLlaviucu()?.inspection,
          focus:document.querySelector('#focus-caption').innerText};
      });
      data.push({stage,site,zoom,...info});
      console.log(stage,site,zoom,info.triangles,info.forest,info.focus.slice(0,50));
      await page.screenshot({path:resolve(path,stage+'-'+site+'-'+zoom+'.jpg'),quality:90});
    }
    await page.keyboard.press('Escape');
    await page.locator('#photo-shutter').waitFor({state:'hidden'});
    writeFileSync(resolve(path,stage+'-outings.json'),JSON.stringify(data,null,2));
    assert.deepEqual(errors,[]);
  }
}finally{await browser.close();}
