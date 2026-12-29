// From the naturalist local server. One visit, then repeatable private
// survey tripods around the flower. No changes to scene or camera code.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||
  homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='current',site='nectar',frames='1,6,12,24,left,right,mist',path='/tmp/cajas-florets']=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const orchid=site==='orchid';
mkdirSync(path,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache','--use-angle=metal','--mute-audio']});
try{
  const page=await browser.newPage({viewport:{width:1152,height:720},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/shader error|GL_INVALID|INVALID_OPERATION/i.test(m.text()))errors.push(m.text().slice(0,350));});
  await page.route('**/js/app.js*',async route=>{
    const response=await route.fetch(),script=await response.text();
    await route.fulfill({response,body:script.replace("Object.defineProperty(window,'cajasExplorer'",
      "window.survey={camera,world,fieldCamera,atmosphere};Object.defineProperty(window,'cajasExplorer'")});
  });
  await page.addInitScript(seed=>{
    const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
    window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
  },82943);
  const query=orchid?'epiphyte&view=plant:orchid':'nectar';
  await page.goto(root+'?watch=llaviucu-valley&site='+query,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:150000});
  await page.waitForTimeout(1800);
  await page.locator('#world-canvas').focus();await page.keyboard.press('p');
  await page.locator('#photo-shutter').waitFor();
  await page.evaluate(orchid=>{
    const {camera,world}=window.survey;
    const plant=world.valleyForest.prepare()[orchid?'epiphyte':'nectar'].find(p=>p.id===(orchid?'orchid':'passiflora'));
    window.survey.start=camera.position.clone();
    window.survey.flower=plant.flowers[0];
    window.survey.root=camera.position.clone().set(plant.x,plant.y,plant.z);
  },orchid);
  const records=[];
  for(const label of frames.split(',')){
    const view=await page.evaluate(([label,orchid])=>{
      const {camera,world,fieldCamera,start,flower,root,atmosphere}=window.survey;
      const eye=start.clone(),aim=start.clone().copy(flower);
      const zoom=Number(label)||(label==='wide'?6:label==='root'&&orchid?12:24);
      if(label==='left'||label==='right'||label==='wide'){
        const radians=label==='left'?-.72:.83;
        eye.sub(aim).applyAxisAngle(start.clone().set(0,1,0),radians).multiplyScalar(label==='wide'?1.7:.91).add(aim);
        if(!orchid&&label!=='wide')aim.y+=.061;
      }
      if(label==='root')aim.copy(root).y+=orchid?.125:1.55;
      if(label==='mist')atmosphere('mist',false);
      if(!Number(label)){fieldCamera.close();fieldCamera.open(eye,null,{aimAt:aim,zoom});}
      return {zoom,aim:aim.toArray(),distance:eye.distanceTo(aim)};
    },[label,orchid]);
    if(Number(label))await page.locator('[data-photo-zoom="'+label+'"]').evaluate(el=>el.click());
    await page.mouse.move(14,694);
    await page.waitForTimeout(1100);
    const result=await page.evaluate(async()=>{
      const {camera}=window.survey;
      const {instances,draws,triangles:stand,inspection}=cajasExplorer.getLlaviucu();
      const bytes=await new Promise(done=>requestAnimationFrame(()=>{
        const c=document.querySelector('#world-canvas');
        done(c.toDataURL('image/webp',.91).split(',')[1]);
      }));
      return {eye:camera.position.toArray(),look:camera.quaternion.toArray(),fov:camera.fov,instances,draws,stand,inspection,bytes};
    });
    const {bytes,...info}=result;
    const filename=resolve(path,stage+'-'+site+'-'+label+'.webp');
    if(Math.abs(info.fov-360/Math.PI*Math.atan(Math.tan(28*Math.PI/180)/view.zoom))>.001)throw Error('Unexpected field of view');
    if(bytes.length<10000)throw Error('Empty canvas');
    writeFileSync(filename,Buffer.from(bytes,'base64'));
    console.log(label,view.distance.toFixed(1),info.fov.toFixed(1),info.stand,info.inspection,bytes.length);
    records.push({label,...view,...info});
  }
  if(errors.length)throw Error(errors.join('\n'));
  writeFileSync(resolve(path,stage+'-'+site+'.json'),JSON.stringify(records,null,2));
}finally{await browser.close();}
