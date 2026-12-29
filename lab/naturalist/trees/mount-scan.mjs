// Probe a continuous camera path on the live forest. Hold the viewer still in
// a private page, vary only zoom and aim, and call the same per-frame update
// with the game's active quality policy. The browser is discarded afterwards.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||
  homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='current',path='.']=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
mkdirSync(path,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache','--use-angle=metal','--mute-audio']});
try{
  const page=await browser.newPage({viewport:{width:1152,height:720},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/shader error|GL_INVALID|INVALID_OPERATION/i.test(m.text()))errors.push(m.text().slice(0,350));});
  await page.route('**/js/app.js*',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("Object.defineProperty(window,'cajasExplorer'",
      "window.survey={camera,world,scene,renderer};Object.defineProperty(window,'cajasExplorer'");
    await route.fulfill({response,body});
  });
  await page.route('**/js/world.js*',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('world.valleyForest?.update(camera.position',
      'window.scanQuality=growing;world.valleyForest?.update(camera.position');
    await route.fulfill({response,body});
  });
  await page.addInitScript(()=>{
    let seed=82943;
    const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
    window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
  });
  await page.goto(root+'?watch=llaviucu-valley&site=epiphyte&view=plant:orchid',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:150000});
  await page.locator('#world-canvas').focus();await page.keyboard.press('p');
  await page.locator('#photo-shutter').waitFor();
  await page.locator('[data-photo-zoom="12"]').evaluate(el=>el.click());
  await page.waitForTimeout(1200);
  const result=await page.evaluate(()=>{
    const {world,camera,scene,renderer}=window.survey,eye=camera.position.clone();
    const forest=world.valleyForest;
    const plants=Object.fromEntries(forest.prepare().epiphyte.map(p=>[p.id,p]));
    const frames=[],images={};
    function step(id,phase,q,zoom,name){
      const p=plants[id];
      const aim=eye.clone().set(...q).applyMatrix4(p.matrix);
      camera.lookAt(aim);
      camera.fov=360/Math.PI*Math.atan(Math.tan(28*Math.PI/180)/zoom);
      camera.updateProjectionMatrix();
      forest.update(eye,true,window.scanQuality,camera);
      const {inspection,draws,triangles}=forest.diagnostics();
      const level=p.mesh.geometry.index.count/3;
      frames.push([id,phase,zoom,...q.map(v=>v.toFixed(4)),inspection.join('+'),draws,triangles,level]);
      if(name){
        renderer.render(scene,camera);
        images[name]=renderer.domElement.toDataURL('image/webp',.92).split(',')[1];
      }
    }
    for(const id of ['orchid','bromeliad']){
      const flower=id==='orchid'?[.14,.31,.13]:[.08,.54,.07];
      const arch=id==='orchid'?[.165,.181,.081]:[.006,.263,.036];
      const basal=[0,.125,0];
      const low=id==='orchid'?[0,.051,0]:[0,.024,0];
      const leaf=id==='orchid'?[-.079,.18,-.062]:[-.12,.201,-.16];
      const pan=(phase,from,to,zoom,n,name)=>{
        for(let i=1;i<=n;i++)step(id,phase,from.map((v,j)=>v+(to[j]-v)*i/n),zoom,i===n&&name);
      };
      for(const z of [3,4,5,6,7,8,9,10,11,12])step(id,'flower',flower,z);
      pan('stem',flower,arch,12,8);
      pan('base',arch,basal,12,8,id+'-root');
      for(const z of [13,14,15,16,17,18,19,20,21,22,23,24])step(id,'zoom',basal,z);
      pan('lower',basal,low,24,6,id+'-foot');
      pan('blade',low,leaf,24,10,id+'-leaf');
      pan('return',leaf,flower,24,14,id+'-tip');
      for(const z of [21,18,15,12,9,6,3])step(id,'release',flower,z);
    }
    for(const id of ['lichen','moss','orchid','bromeliad']){
      const p=plants[id],aim=forest.guidePlant('epiphyte','plant:'+id).aim.clone().applyMatrix4(p.matrix.clone().invert());
      step(id,'guide',aim.toArray(),24);
    }
    return {frames,images,eye:eye.toArray()};
  });
  if(errors.length)throw Error(errors.join('\n'));
  const {images,frames}=result;
  for(const [key,bytes] of Object.entries(images))writeFileSync(resolve(path,stage+'-'+key+'.webp'),Buffer.from(bytes,'base64'));
  writeFileSync(resolve(path,stage+'-scan.csv'),['id,phase,zoom,x,y,z,inspection,draws,stand_triangles,target_triangles',...frames.map(r=>r.join(','))].join('\n')+'\n');
  const missed=frames.filter(row=>!row[6].includes(row[0])||!row[6].includes('myrcianthes'));
  console.log('eye',result.eye,'missed',missed.length,'of',frames.length);
  console.log(missed.slice(0,6));
}finally{await browser.close();}
