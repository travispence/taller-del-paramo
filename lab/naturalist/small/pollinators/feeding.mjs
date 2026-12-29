// node feeding.mjs 01 iris,vallea /private/tmp/ca-poll [side|watch|steady]
// Fixed RAF, production camera, real meshes, no generated reference pixels.
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='study',sites='iris',dest='.',mode='side']=process.argv.slice(2);
if(!/^[a-z0-9-]+$/.test(stage))throw Error('Invalid label');
if(!sites.split(',').every(s=>['iris','vallea'].includes(s)))throw Error('Choose iris, vallea or both');
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  for(const site of sites.split(',')){
    const page=await browser.newPage({viewport:{width:920,height:575},deviceScaleFactor:1,reducedMotion:mode==='steady'?'reduce':'no-preference'});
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
      },20);
      await page.route('**/js/app.js*',async route=>{
        const response=await route.fetch(),source=await response.text();
        const body=source.replace("Object.defineProperty(window,'cajasExplorer'",
          "window.qa={camera,scene,world,fieldCamera,flowers};Object.defineProperty(window,'cajasExplorer'");
        await route.fulfill({response,body});
      });
      // Pollen can sit on an anther independently of the mouth.
      // Read the actual centre used by the actor for consistent aiming.
      await page.route('**/js/flower-visitors.js*',async route=>{
        const response=await route.fetch(),source=await response.text();
        const body=source.replace('tip.copy(tips[target]);','tip.copy(tips[target]);window.studyMouth=tip;');
        await route.fulfill({response,body});
      });
      const query=site==='iris'?'habitats&site=nearby':'montane';
      const url='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/?watch='+query;
      await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
      const ready=await Promise.race([failed,
        page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000})]);
      if(typeof ready==='string')throw Error(ready);
      await page.evaluate(()=>nextFrame(16));
      await page.waitForTimeout(450);
      if(site==='iris'){
        if(mode!=='side')throw Error('The habitat lens pauses the scene. Use encounters.mjs for the full moving visit.');
        for(let n=0;n<5;n++)await page.keyboard.press('ArrowDown');
        for(let n=0;n<22;n++)await page.keyboard.press('ArrowRight');
        for(let n=0;n<8;n++)await page.keyboard.press('=');
      }
      if(site==='iris')await page.evaluate(()=>nextFrame(49));
      if(site==='vallea'&&mode!=='side')await page.evaluate(async n=>{
        const {flowers,fieldCamera}=qa;
        const first=window.studyMouth;
        const eye=first.clone(),turn=flowers.site.turn+.73;
        eye.x+=Math.sin(turn)*1.08;eye.z+=Math.cos(turn)*1.08;eye.y-=.22;
        fieldCamera.open(eye,null,{aimAt:first,zoom:24});
        await nextFrame(n);
      },mode==='steady'?44:22);
      const data=await page.evaluate(async({site,mode})=>{
        const {camera,fieldCamera,scene,flowers}=qa;
        const root=scene.getObjectByName('Flower visitors');
        if(!flowers.site)throw Error('no flowers');
        const id=flowers.site.form.id,model=root.children[0],body=model.children[0].children[0];
        const tag={id,variant:flowers.site.form.variant,turn:flowers.site.turn,scale:flowers.site.scale};
        if(site==='vallea'&&id!==site)throw Error('montane visitor on '+id);
        const viewer=document.querySelector('#world-canvas');
        const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
        const w=mode==='side'?680:396,h=Math.round(w*.625);
        sheet.width=w*(mode==='side'?2:3);sheet.height=h*(mode==='side'?2:4);
        ctx.imageSmoothingQuality='high';
        const meta=[],shots=mode==='side'?[site==='iris'?6:41,4,4,4]:mode==='steady'?[9,5,3,4,2,3,23,28,5,4,5,6]:[6,3,2,2,2,2,15,19,3,2,5,3];
        for(const [i,n] of shots.entries()){
          if(!i||mode==='side'){
            if(fieldCamera.active)fieldCamera.close();
            const first=window.studyMouth;
            const aim=first.clone();
            const eye=aim.clone(),zoom=24;
            if(!i&&mode==='side'&&site==='vallea'){
              const turn=flowers.site.turn+.73;
              eye.x+=Math.sin(turn)*1.08;eye.z+=Math.cos(turn)*1.08;
              eye.y-=.22;
            }else{
              if(i||site==='iris')aim.lerp(model.position,site==='iris'?.27:.4);
              const offset=site==='iris'
                ?aim.clone().set([.76,.67,.41,1][i],[1.32,.49,.35,.39][i],[.11,1,-1,.16][i])
                :aim.clone().set([.41,.13,.41,1][i],[.35,-.07,.35,.27][i],[-1,1,-1,.16][i]);
              const q=body.getWorldQuaternion(body.quaternion.clone());
              if(mode!=='side'){
                // The game camera is stationary. Place it at the same
                // under-bell angle used for the third survey view,
                // before the visitor settles and the downstroke ends.
                const {Quaternion,Euler}=await import('./vendor/three.module.js');
                const vertical=new Quaternion(0,0,1,0);
                const yaw=new Euler().setFromQuaternion(vertical.clone().multiply(model.quaternion),'YXZ').y;
                const pose=vertical.multiply(new Quaternion().setFromEuler(new Euler(.018,yaw,0,'YXZ')));
                aim.copy(first).addScaledVector(first.clone().set(0,-.0157,-.0204).applyQuaternion(pose),-.4*model.scale.x);
                q.copy(pose).multiply(model.children[0].quaternion);
              }
              eye.copy(aim).addScaledVector(offset.normalize().applyQuaternion(q),site==='iris'?.69:.76);
            }
            fieldCamera.open(eye,null,{aimAt:aim,zoom});
          }
          await nextFrame(n,()=>{
            const cols=mode==='side'?2:3;
            ctx.drawImage(viewer,(i%cols)*w,Math.floor(i/cols)*h,w-1,h-1);
            const first=window.studyMouth.clone().project(camera);
            if(!i)tag.eye=[camera.position.toArray(),first.toArray(),flowers.site.form.variant];
            meta.push([flowers.action,flowers.target,+body.children[0].morphTargetInfluences[0].toFixed(3),+body.morphTargetInfluences[2].toFixed(3)]);
          });
        }
        return {tag,meta,bytes:sheet.toDataURL('image/webp',.92).split(',')[1]};
      },{site,mode});
      const path=dest+'/'+stage+'-'+site+'-'+mode+'.webp';
      await writeFile(path,Buffer.from(data.bytes,'base64'));
      console.log(site,JSON.stringify(data.tag),JSON.stringify(data.meta));
      if(errors.length)throw Error(errors.join(', '));
    }catch(e){console.error(site,e,errors.slice(0,5));process.exitCode=1;}
    finally{await page.close();}
  }
}finally{await browser.close();}
