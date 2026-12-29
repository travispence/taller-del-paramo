// Private optical regression rig for real Cajas terrain. The only modified
// response is app.js in this Playwright context. Expose already-running
// objects, freeze the main clock, place one subject via the normal manager
// and draw its actual scenery. No changes to shipped code, saves or routes.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='current',list='deer,rabbit',out='.',quality='high',focusMode='none',bearing='.38']=process.argv.slice(2);
const url='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(['before','control'].includes(stage)?'/'+stage:'')+'/experiments/flight/';
const browser=await chromium.launch({channel:'chrome',timeout:55000,args:['--use-angle=metal','--disable-gpu-shader-disk-cache']});
try{
  const page=await browser.newPage({viewport:{width:960,height:600},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/js/app.js*',async route=>{
    const r=await route.fetch();
    const body=(await r.text()).replace("Object.defineProperty(window,'cajasExplorer'",
      "window.bench={world,renderer,camera,scene,fauna}; Object.defineProperty(window,'cajasExplorer'");
    await route.fulfill({response:r,body});
  });
  await page.addInitScript(()=>{
    localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false}));
    let seed=82943;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
    window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
    const frame=requestAnimationFrame;
    window.requestAnimationFrame=fn=>fn.name==='animate'&&window.bench?-1:frame(fn);
  });
  await page.goto(url+'?watch=toreadora-stones',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.bench?.fauna&&window.cajasExplorer?.getState().ready,null,{timeout:70000});
  for(const id of list.split(',')){
    const result=await page.evaluate(async ({id,quality,focusMode,bearing})=>{
      const {world,renderer,camera,scene,fauna}=window.bench;
      const meadow=focusMode==='portrait'?(await import('./js/photo-wildlife.js')).portraitMeadow:null;
      if(focusMode==='portrait'&&!meadow)throw Error('portraitMeadow unavailable in this generation');
      const points={
        // Placement near the corresponding roster entry. Horse is a Lab
        // subject in the same meadow, not a new resident or a sighting.
        deer:[3047,-2552,7,20,.76],rabbit:[3025,-2540,56,7,.17],
        llama:[-1900,30,2,23,.96],bear:[6400,3500,7,24,.58],horse:[3047,-2552,39,29,1.05],
      };
      const [x,z,seed,distance,y]=points[id];
      const member=id==='deer'?{sex:'female',age:'adult',seed}:id==='rabbit'?{seed}:undefined;
      let state=17351;
      Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
      const {animal:a,error}=await fauna.spawn(id,{x,z,seed,member,heading:Math.PI/2,wait:true});
      if(!a||a.loadError)throw Error(error||a?.loadError);
      if(a.providerId==='placeholder')throw Error(id+' did not load');
      const t0=performance.now();
      for(let i=0;i<36;i++)a.visual.update(1/60);
      const ms=(performance.now()-t0)/36;
      const overview=camera.position.clone().set(a.x,a.y+y,a.z);
      const head=a.visual.attachment('head',overview.clone())??overview;
      const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
      const w=440,h=275;
      sheet.width=w*3;sheet.height=h;
      ctx.imageSmoothingQuality='high';
      const stats=[];
      const gl=renderer.getContext(),sample=new Uint8Array(4);
      const timeOne=()=>{
        const start=performance.now();
        renderer.render(scene,camera);
        // Read one pixel back to account for the GPU queue, too. These
        // are serial, readback-inclusive draw times, not gameplay FPS.
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
        return performance.now()-start;
      };
      for(const [i,zoom] of [6,12,24].entries()){
        const angle=Number(bearing);
        const xc=a.x+distance*Math.sin(angle),zc=a.z-distance*Math.cos(angle);
        camera.position.set(xc,world.sampleHeight(xc,zc)+1.63,zc);
        const focus=overview.clone().lerp(head,[0,.35,.91][i]);
        camera.lookAt(focus);
        camera.fov=2*Math.atan(Math.tan(28*Math.PI/180)/zoom)*180/Math.PI;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld(true);
        const state={camera,deferRoster:true,detail:quality,studying:false,frameDt:0};
        fauna.update(0,state);
        const subject=meadow?meadow(camera,world,fauna):focusMode==='target'?a:null;
        for(let j=0;j<3;j++)world.update(0,0,camera,true,0,null,subject);
        const cold=timeOne();
        const times=Array.from({length:5},timeOne);
        const warm=times.sort((a,b)=>a-b)[2];
        ctx.drawImage(renderer.domElement,i*w,0,w,h);
        const r=a.visual.animal?.render;
        stats.push({zoom,pressure:subject?.pressure,provider:a.providerId,eye:r?.eyes[0]?.visible,
          shells:r?.shells?.visible?r.shells.geometry.instanceCount:0,
          cold,warm,triangles:renderer.info.render.triangles,draws:renderer.info.render.calls,
          at:camera.position.toArray(),focus:focus.toArray()});
      }
      const result={id,seed,focusMode,xyz:[a.x,a.y,a.z],ms,stats,sheet:sheet.toDataURL('image/webp',.935).split(',')[1]};
      fauna.remove(a);
      return result;
    },{id,quality,focusMode,bearing});
    const {sheet,...stats}=result;
    console.log(JSON.stringify(stats));
    const name=resolve(out,stage+'-'+id+'-field');
    await writeFile(name+'.webp',Buffer.from(sheet,'base64'));
    await writeFile(name+'.json',JSON.stringify(stats,null,2)+'\n');
  }
  if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
