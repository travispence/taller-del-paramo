// Repeatable views through the live meadow field camera at 24 simulation steps per second.
// Named views keep the same physical plants and move the survey tripod.
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='test',views='6,12,24,36,flank,back,golds,gold,mist',dest='/tmp/cajas-florets']=process.argv.slice(2);
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
 const page=await browser.newPage({viewport:{width:1088,height:680},deviceScaleFactor:1,reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await page.addInitScript(()=>{
  localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
  let seed=82943;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
  window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
  const real=window.requestAnimationFrame.bind(window);
  let frame=0,waiter;
  window.requestAnimationFrame=callback=>{
    if(callback.name==='animate'&&window.cajasExplorer){waiter=callback;return -1;}
    return real(callback);
  };
  window.nextFrame=async(n,capture)=>{
    for(let i=0;i<n;i++)await new Promise((done,fail)=>real(()=>{
      try{
        const draw=waiter;waiter=null;
        draw(1000+(frame++)*1000/24);
        if(capture&&i===n-1)capture();
        done();
      }catch(e){fail(e);}
    }));
  };
 });
 await page.route('**/js/app.js*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const body=source.replace("Object.defineProperty(window,'cajasExplorer'",
    "window.qa={camera,scene,world,fieldCamera,atmosphere};Object.defineProperty(window,'cajasExplorer'");
  await route.fulfill({response,body});
 });
 const url='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/?watch=llaviucu-valley&site=meadow';
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
 await page.evaluate(()=>nextFrame(16));
 await page.waitForTimeout(450);
 await page.keyboard.press('p');
 await page.evaluate(()=>nextFrame(3));
 await page.evaluate(()=>qa.eye=qa.camera.position.clone());
 const records=[];
 for(const label of views.split(',')){
  if(label==='36')await page.locator('#photo-zoom').evaluate(el=>{
    el.value=el.max;
    el.dispatchEvent(new Event('input',{bubbles:true}));
  });
  else if(Number(label))await page.locator('[data-photo-zoom="'+label+'"]').evaluate(el=>el.click());
  const {bytes,...view}=await page.evaluate(async label=>{
    const {camera,world,fieldCamera,eye}=qa;
    const gold=label.startsWith('gold');
    const p=world.valleyForest.prepare().meadow.find(p=>p.id===(gold?'gynoxys-corymbs':'baccharis'));
    const aim=p.flowers[label==='back'?5:0].clone();
    const tripod=eye.clone();
    if(!Number(label)){
      if(gold){
        tripod.sub(p.flowers[0]).setLength(label==='golds'?3:1.56).add(aim);
        aim.y+=.012;
      }
      if(label==='flank'||label==='back'||label==='above'||label==='mist'){
        tripod.sub(p.flowers[0]).applyAxisAngle(eye.clone().set(0,1,0),label==='flank'?-1.2:.61).add(aim);
        if(label==='above')tripod.y+=1;
        if(label==='mist')qa.atmosphere('mist',false);
        aim.y+=.009;
      }
      fieldCamera.close();
      fieldCamera.open(tripod,null,{aimAt:aim,zoom:label==='golds'?12:24});
    }
    let bytes;
    await nextFrame(Number(label)?5:7,()=>{bytes=document.querySelector('#world-canvas').toDataURL('image/webp',.93).split(',')[1];});
    const {inspection,triangles:stand,draws}=cajasExplorer.getLlaviucu();
    return {label,bytes,eye:camera.position.toArray(),look:camera.quaternion.toArray(),target:aim.toArray(),
      matrix:p.matrix.toArray(),fov:camera.fov,heading:p.turn,inspection,stand,draws};
  },label);
  const zoom=Number(label)||(label==='golds'?12:24);
  if(Math.abs(360/Math.PI*Math.atan(Math.tan(28*Math.PI/180)/zoom)-view.fov)>.001)throw Error('Unexpected lens at '+label);
  if(!view.inspection.includes(label.startsWith('gold')?'gynoxys-corymbs':'baccharis'))throw Error('Missing promotion at '+label);
  records.push(view);
  await writeFile(dest+'/'+stage+'-'+label+'.webp',Buffer.from(bytes,'base64'));
  console.log(label,view.fov.toFixed(2),view.inspection,view.stand,view.draws);
 }
 await writeFile(dest+'/'+stage+'.json',JSON.stringify(records,null,1));
 if(errors.length)throw Error(errors.join(', '));
}finally{await browser.close()}
