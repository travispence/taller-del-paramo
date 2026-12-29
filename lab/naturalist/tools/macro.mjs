// Controls and real camera only. Fresh local browser storage for each run.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
import {plants} from '../../../../cajas-expedition/experiments/flight/botanical/plants.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [tag='walk',list='all',dir='output/macro',size='994x652',mode='test']=process.argv.slice(2);
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
const ids=list==='all'?plants.map(p=>p.id):list.split(',').map(i=>plants[i]?.id??i);
const [width,height]=size.split('x').map(Number);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/botanical/';
const errors=[],records=[];
try{
  await mkdir(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<580});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,300))});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(-290));}});
  page.on('response',m=>{if(m.status()>=400)console.error('HTTP',m.status(),m.url());});
  if(mode==='software')await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...a){return k==='webgl2'?null:get.call(this,k,...a);};
  });
  const preview=process.argv[7];
  if(preview)await page.route('**/data/flora/optical/*.glb',async route=>{
    const file=path.basename(new URL(route.request().url()).pathname);
    if(!/^[a-z0-9-]+\.glb$/.test(file))return route.abort();
    const {readFile}=await import('node:fs/promises');
    try{await route.fulfill({body:await readFile(path.join(preview,file)),contentType:'model/gltf-binary'});}
    catch(e){if(e.code!=='ENOENT')throw e;await route.continue();}
  });
  // Test-context capture only. Export the input pose for offline tests.
  await page.route('**/botanical/walk.js',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:(await response.text())+
      '\nwindow.studyPose=()=>({camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),mesh:stops[current].mesh.matrixWorld.toArray(),lens:camera.zoom,fov:camera.fov,aspect:camera.aspect,tilt,yaw,focus:focused?.point?.toArray(),near:camera.near,far:camera.far});'});
  });
  await page.goto(root+'index.html?plant='+ids[0],{waitUntil:'domcontentloaded'});
  const snap=async (name)=>{
    await page.waitForTimeout(120);
    await page.screenshot({path:path.join(dir,tag+'-'+name+'.jpg'),quality:91,timeout:55000});
  };
  const lens=async()=>page.locator('#power').textContent();
  await page.locator('#index:enabled').waitFor({timeout:90000});
  for(const [i,id] of ids.entries()){
    const stop=plants.findIndex(p=>p.id===id);
    if(i)await page.locator('#index').selectOption(String(stop));
    await page.locator('#record:enabled').waitFor({timeout:60000});
    await page.waitForFunction(()=>document.querySelector('#power').textContent==='1×');
    await page.waitForTimeout(mode==='software'?300:610);
    if(mode!=='scan')await snap(id+'-1');
    const powers=await page.evaluate(async(mode)=>{
      const labels=[],get=()=>document.querySelector('#power').textContent;
      for(let i=0;i<15;i++){
        const power=get();
        if(i===4)window.inputPose=window.studyPose();
        if(power==='24×'||(mode==='test'&&power==='6×'))break;
        document.querySelector('#in').click();
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        labels.push(get());
      }
      return labels;
    },mode);
    if(mode==='test'){
      if(powers.at(-1)==='6×')await snap(id+'-6');
      for(let j=0;j<5&&await lens()!=='24×';j++){
        await page.locator('#in').click();
        await page.waitForTimeout(64);
        if(await lens()==='12×')await snap(id+'-12');
      }
    }
    await snap(id+'-24');
    await page.locator('#record').click({timeout:60000});
    await page.locator('#record:enabled').waitFor({timeout:60000});
    const report=await page.evaluate(async()=>{
      const {listPhotos}=await import('./../js/photo-storage.js');
      const [photo]=await listPhotos();
      return {input:window.inputPose,view:window.studyPose(),zoom:photo?.zoom,subjects:photo?.subjects.map(p=>p.speciesId),status:document.querySelector('#record-status').textContent,
        lens:document.querySelector('#power').textContent};
    });
    console.log(id,powers.join(' '),report.lens,report.zoom,report.subjects,report.status);
    records.push({id,powers,...report});
    if(Math.abs(report.zoom-24)>1e-6||!report.subjects?.includes('plant:'+id))errors.push('Missed '+id);
    if(mode!=='scan'){
      await page.locator('#whole').click();await page.waitForFunction(()=>document.querySelector('#power').textContent==='1×');
      const view=page.locator('#landscape canvas');await view.focus();
      await page.keyboard.press('ArrowRight');await page.keyboard.press('+');
      await page.waitForTimeout(108);
      const xy={x:Math.round(width*.5),y:Math.round(height*.433)};
      if(width<590)await view.tap({position:xy,force:true});else await view.click({position:xy,force:true});
      if(!i)await snap(id+'-tap');
      await page.keyboard.press('Home');
    }
  }
  await writeFile(path.join(dir,tag+'.json'),JSON.stringify(records,null,2));
  if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}

