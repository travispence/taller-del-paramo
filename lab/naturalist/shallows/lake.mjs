// On the local naturalist server, walk from the Hyalella watch to the waterline.
// node lake.mjs label /tmp/output [step count at 20 Hz] [6,12,24] [shutters] [mist] [both]
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [label='live',dir='output',steps=0,lens='6,12,24',mode='webgl',sky,selection='both']=process.argv.slice(2);
const url='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(label==='before'?'/before':'')+'/experiments/flight/?watch=illincocha&site=shallows';
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache',mode==='software'?'--disable-webgl':'--use-angle=metal']});
const frames=[],errors=[];
const save=(name,bytes)=>writeFile(dir+'/'+label+'-'+name+'.webp',Buffer.from(bytes,'base64'));
try{
  await mkdir(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:mode==='waves'?'no-preference':'reduce'});
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.route('**/js/app.js*',async route=>{
    const response=await route.fetch(),source=await response.text();
    await route.fulfill({response,body:source.replace("Object.defineProperty(window,'cajasExplorer'",
      "window.study={world,camera,fieldCamera,scene,atmosphere}; Object.defineProperty(window,'cajasExplorer'")});
  });
  await page.addInitScript(shutters=>{
    localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
    let seed=82943;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
    window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
    let frame=0,waiter;
    if(shutters)window.Date.now=()=>instant+50*frame;
    const real=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>{
      if(callback.name==='animate'&&window.cajasExplorer){waiter=callback;return -1;}
      return real(callback);
    };
    window.step=async(n,photo=false)=>{
      const times=[];
      let image,prev;
      for(let i=0;i<n;i++)await new Promise((done,fail)=>real(now=>{
        try{
          if(prev!=null)times.push(+(now-prev).toFixed(2));
          prev=now;
          const draw=waiter;waiter=null;
          draw(1000+(frame++)*50);
          if(i===n-1&&photo){
            const c=document.querySelector('#world-canvas');
            const copy=document.createElement('canvas');copy.width=c.width;copy.height=c.height;
            copy.getContext('2d').drawImage(c,0,0);
            image=copy.toDataURL('image/webp',.93).split(',')[1];
          }
          done();
        }catch(e){fail(e)}
      }));
      if(!photo)return;
      const {world,camera}=study,level=world.illincocha.level;
      const beds=world.illincocha.group.children.filter(o=>o.visible&&/(myriophyllum|ranunculus)/.test(o.name));
      const bodies=beds.map(o=>[o.name.slice(-12),o.position.x,o.geometry.index.count/3,o.count??1]);
      const s=cajasExplorer.getState();
      const layer=world.illincocha.group.children.find(o=>o.visible&&o.geometry?.attributes.shore);
      const surface=layer?{triangles:layer.geometry.index.count/3,sun:layer.material.uniforms.uSunStrength.value,
        time:layer.material.uniforms.uTime.value,position:layer.matrix.elements.slice(12,15)}:null;
      return {image,level,bodies,surface,times,fov:camera.fov,eye:camera.position.toArray(),look:camera.getWorldDirection(camera.position.clone()).toArray(),
        zoom:document.getElementById('photo-zoom-value').textContent,caption:document.getElementById('focus-caption').innerText,
        triangles:s.triangles,draws:s.drawCalls,renderer:s.renderer};
    };
  },mode==='shutters');
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
  await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
  await page.locator('#close-return').waitFor({timeout:15000});
  await page.locator('#close-return').click();
  await page.locator('#world-canvas').focus();
  async function run(n,name){
    const out=await page.evaluate(([n,name])=>window.step(n,Boolean(name)),[n,name]);
    if(!name)return;
    const {image,...rest}=out;
    await save(name,image);
    console.log(name,rest.caption,rest.triangles,rest.draws,rest.eye.map(x=>+x.toFixed(2)));
    frames.push({name,...rest});
  }
  await run(10);
  if(+steps){await page.keyboard.down('w');await run(+steps);await page.keyboard.up('w');}
  if(sky)await page.evaluate(s=>study.atmosphere(s,false),sky);
  await run(8,'walk');
  await page.keyboard.press('p');await run(3);
  let saved=0;
  for(const species of selection==='both'?['milfoil','buttercup']:[selection]){
    await page.evaluate(([species,alternate])=>{
      const {world,camera,fieldCamera}=study;
      if(alternate){
        const aim=camera.position.clone().set(...(species==='milfoil'?[2114.1,world.illincocha.level+.025,-2274.2]:[2115.5,world.illincocha.level+.01,-2274.4]));
        const eye=aim.clone().add(camera.position.clone().set(species==='milfoil'?2.31:3.24,species==='milfoil'?2.14:1.58,2.66));
        fieldCamera.close();
        fieldCamera.open(eye,null,{aimAt:aim,zoom:1});
        return;
      }
      const v=camera.position.clone().set(...(species==='milfoil'?[2128,world.illincocha.level+.034,-2274]:[2129.2,world.illincocha.level+.01,-2274.6]));
      v.sub(camera.position).normalize();
      fieldCamera.setZoom(1);
      fieldCamera.turn(Math.atan2(v.x,-v.z)+camera.rotation.y,Math.asin(v.y)-camera.rotation.x);
    },[species,mode==='waves']);
    await run(3);
    for(const z of lens.split(',')){
      if(z==='36')await page.locator('#photo-zoom').evaluate(el=>{
        el.value=el.max;
        el.dispatchEvent(new Event('input',{bubbles:true}));
      });
      else await page.locator('[data-photo-zoom="'+z+'"]').evaluate(el=>el.click());
      await run(6);
      await run(mode==='timing'?45:5,species+'-'+z+'x');
      if(mode==='waves'){
        await run(9,species+'-wave1');
        await run(9,species+'-wave2');
      }
      if(mode==='shutters'){
        const expected=360/Math.PI*Math.atan(Math.tan(Math.PI*28/180)/Number(z));
        if(Math.abs(frames.at(-1).fov-expected)>.001)throw Error('Wrong lens at '+z);
      }
      if((z==='24'&&mode!=='software')||mode==='shutters'){
        await page.locator('#photo-shutter').evaluate(el=>el.click());
        await page.locator('#photo-shutter[aria-disabled="false"]').waitFor({timeout:10000});
        const {subjects,bytes,count}=await page.evaluate(async()=>{
          const {listPhotos}=await import('./js/photo-storage.js');
          const photos=await listPhotos(),photo=photos[0];
          const img=await createImageBitmap(photo.blob);
          const copy=document.createElement('canvas');copy.width=img.width;copy.height=img.height;
          copy.getContext('2d').drawImage(img,0,0);img.close();
          return {count:photos.length,subjects:photo.subjects.map(q=>[q.speciesId,q.stars]),bytes:copy.toDataURL('image/webp',.95).split(',')[1]};
        });
        if(count!==++saved)throw Error('The shutter failed to save a new photograph');
        const target=species==='milfoil'?'plant:myriophyllum-quitense':'plant:ranunculus-limoselloides';
        if(mode==='shutters'&&!subjects.some(([id])=>id===target))throw Error(target+' was missing at '+z);
        await save(species+(mode==='shutters'?'-'+z:'')+'-photo',bytes);frames.at(-1).photo=subjects;
        console.log(species,subjects);
      }
    }
  }
  await writeFile(dir+'/'+label+'.json',JSON.stringify({frames,errors},null,2));
  if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
