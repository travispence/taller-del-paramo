// node capture.mjs stage bat,meadow,stream,amp /path/for/plates [normal|steady|detail|beat|portrait|crest]
// Fixed RAF, production camera, real meshes, no generated reference pixels.
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='study',sites='bat',dest='.',mode='normal']=process.argv.slice(2);
if(!/^[a-z0-9-]+$/.test(stage))throw Error('Invalid label');
if(!sites.split(',').every(s=>['bat','stream','meadow','amp'].includes(s)))
  throw Error('Choose bat, stream, meadow or amp');
if(mode==='portrait'&&sites!=='bat')throw Error('The tracking portrait is calibrated for the bat');
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  for(const site of sites.split(',')){
    const page=await browser.newPage({viewport:{width:920,height:575},deviceScaleFactor:1,reducedMotion:site==='amp'||mode==='steady'?'reduce':'no-preference'});
    const errors=[];
    // A missing JS module prevents the app from ever declaring ready.
    // Release the shared browser slot promptly when this happens.
    let fail;
    const failed=new Promise(resolve=>{fail=resolve;});
    page.on('pageerror',e=>{errors.push(e.message);fail(e.message);});
    page.on('response',r=>{
      if(r.status()<400)return;
      const message=r.status()+' '+r.url();
      errors.push(message);
      if(r.request().resourceType()==='script')fail(message);
    });
    try{
      await page.addInitScript(hz=>{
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
              draw(1000+(frame++)*1000/hz);
              if(capture&&i===n-1)capture();
              done();
            }catch(e){fail(e);}
          }));
        };
      },site==='amp'?20:mode==='beat'?60:24);
      await page.route('**/js/app.js*',async route=>{
        const response=await route.fetch(),source=await response.text();
        const body=source.replace("Object.defineProperty(window,'cajasExplorer'",
          "window.qa={camera,scene,world,fieldCamera};Object.defineProperty(window,'cajasExplorer'");
        await route.fulfill({response,body});
      });
      const query=site==='amp'?'illincocha&site=shallows':'llaviucu-valley&site='+site;
      const url='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/?watch='+query;
      await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
      const ready=await Promise.race([failed,
        page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000})]);
      if(typeof ready==='string')throw Error(ready);
      await page.evaluate(()=>nextFrame(16));
      await page.waitForTimeout(450);
      if(site==='amp'){
        const start=page.locator('#close-up button[aria-keyshortcuts="Space"]');
        if(!/play/i.test(await start.innerText()))throw Error('Expected reduced-motion pause');
        await page.locator('#close-up input[aria-label="Magnification"]').evaluate(el=>{
          el.value='2.15';el.dispatchEvent(new Event('input',{bubbles:true}));
        });
        await start.click();
        const data=await page.evaluate(async()=>{
          const c=document.querySelector('#close-up canvas');
          const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
          const w=400,h=Math.round(w*c.height/c.width);
          sheet.width=w*3;sheet.height=h*3;
          ctx.imageSmoothingQuality='high';
          const steps=[91,24,14,3,2,2,1,2,4];
          for(const [i,n] of steps.entries())await nextFrame(n,()=>{
            ctx.drawImage(c,i%3*w,Math.floor(i/3)*h,w-1,h-1);
          });
          return sheet.toDataURL('image/webp',.91).split(',')[1];
        });
        await writeFile(dest+'/'+stage+'-amp.webp',Buffer.from(data,'base64'));
        if(errors.length)throw Error(errors.join(', '));
        continue;
      }
      await page.keyboard.press('p');
      await page.evaluate(()=>nextFrame(3));
      const zoom=mode==='detail'?(site==='bat'?12:36):site==='bat'?6:24;
      if(zoom===36)await page.locator('#photo-zoom').evaluate(el=>{
        el.value=el.max;el.dispatchEvent(new Event('input',{bubbles:true}));
      });
      else await page.locator('[data-photo-zoom="'+zoom+'"]').evaluate(el=>el.click());
      const {bytes,meta}=await page.evaluate(async({site,mode})=>{
        const {camera,world,fieldCamera}=qa;
        const subject={bat:'tailless-bat',stream:'zurucucho-frog',meadow:'red-bumblebee'}[site];
        const actor=()=>[...world.valleyFauna.photoTargets()].find(x=>x.species.id===subject).animal;
        const host=world.valleyForest.prepare()[site==='stream'?'stream':'meadow'][0];
        const p=site==='stream'?host.perches[0]:host.flowers[0];
        const v=camera.position.clone(),eye=camera.position.clone().sub(p);
        const meta={heading:host.turn,eye:eye.toArray(),others:host.flowers?.slice(1).map(x=>x.clone().sub(p).multiplyScalar(1000).toArray()),frames:[]};
        const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
        const w=430,h=269;
        const steps=mode==='portrait'?[99,5,5]:mode==='beat'?[7,1,1,1,1,1,1,1,1]:
          mode==='crest'?[8,56,52,8,3,3,32,3,35]:
          site==='bat'?[5,24,17,6,4,4,4,8,9]:
          site==='meadow'?[8,56,52,8,3,3,3,3,3]:[6,23,25,25,9,11,15,11,14];
        sheet.width=3*w;sheet.height=steps.length/3*h;
        ctx.fillStyle='#142623';ctx.fillRect(0,0,sheet.width,sheet.height);
        ctx.imageSmoothingQuality='high';
        for(const [index,n] of steps.entries()){
          if(mode==='portrait'&&index>0){
            const z=index===1?12:24;
            const body=actor().model.group.children[0],face=body.children[0];
            const rect=document.querySelector('#world-canvas').getBoundingClientRect();
            const eye=face.localToWorld(v.set(12.5,1.01,7.51));
            const projected=eye.project(camera);
            fieldCamera.panPixels(projected.x*rect.width/2,-projected.y*rect.height/2);
            document.querySelector('[data-photo-zoom="'+z+'"]').click();
          }
          await window.nextFrame(n,()=>{
            ctx.drawImage(document.querySelector('#world-canvas'),index%3*w,Math.floor(index/3)*h,w-1,h-1);
            const a=actor(),m=a.model.group;
            let top=-1,bottom=1,clearance=Infinity;
            if(!index)meta.lens=[camera.fov,camera.aspect,...camera.quaternion.toArray(),camera.projectionMatrix.elements[9]];
            m.traverseVisible(o=>{
              if(!o.isMesh)return;
              for(let i=0;i<o.geometry.attributes.position.count;i++){
                o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);
                if(Math.hypot(v.x-p.x,v.z-p.z)<.012)clearance=Math.min(clearance,(v.y-p.y)*1000);
                v.project(camera);top=Math.max(top,v.y);bottom=Math.min(bottom,v.y);
              }
            });
            meta.frames.push([+a.time.toFixed(3),...m.position.clone().sub(p).multiplyScalar(1000).toArray().map(x=>+x.toFixed(1)),+bottom.toFixed(3),+top.toFixed(3),+clearance.toFixed(2)]);
          });
        }
        return {bytes:sheet.toDataURL('image/webp',.92).split(',')[1],meta};
      },{site,mode});
      const path=dest+'/'+stage+'-'+site;
      await writeFile(path+'.webp',Buffer.from(bytes,'base64'));
      await writeFile(path+'.json',JSON.stringify(meta));
      console.log(site,JSON.stringify(meta));
      if(errors.length)throw Error(errors.join(', '));
    }catch(e){console.error(site,e,errors.slice(0,5));process.exitCode=1;}
    finally{await page.close();}
  }
}finally{await browser.close();}
