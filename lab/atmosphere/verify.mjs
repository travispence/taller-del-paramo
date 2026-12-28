// Local authoring check. Run with the lab server and Playwright available.
// Supply an output directory to capture all matched pairs outside the app.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=new URL(process.env.TALLER_URL||'http://127.0.0.1:8788/lab/atmosphere/');
if(!['localhost','127.0.0.1'].includes(base.hostname))throw Error('Use local Taller');
const dir=process.argv[2];
if(dir)await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:process.env.CAJAS_BROWSER_CHANNEL||undefined});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1500))});
  await page.route(base.href,r=>r.fulfill({contentType:'text/html',body:
    '<!doctype html><html><head><link rel="icon" href="data:,"></head><body><canvas style="width:1440px;height:900px"></canvas></body></html>'}));
  await page.goto(base.href);
  await page.evaluate(async()=>{
    const {createViewer}=await import('./viewer.mjs');
    const {loadSequence}=await import('../terrain/cajas/experiments/flight/js/satellite-weather.js');
    const canvas=document.querySelector('canvas');
    const viewer=await createViewer(canvas,()=>{});
    const gl=canvas.getContext('webgl2');
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    window.gpu=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown';
    let sequence;
    window.capture=async({name,view,reference,quality='high'})=>{
      if(sequence?.name!==name){sequence?.dispose();sequence=await loadSequence(name);}
      const input={sequence,view,seconds:30,reference,quality};
      const pose=viewer.draw(input);
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL draw failed');
      return {pose,webp:canvas.toDataURL('image/webp',.92).split(',')[1]};
    };
    window.benchmark=async (quality,reference)=>{
      const draw=seconds=>viewer.draw({sequence,view:'shore',seconds,reference,quality,
        yaw:Math.sin((seconds-30)*1.55)*.17});
      const raf=()=>new Promise(requestAnimationFrame);
      let previous,dt=[];
      for(let i=0;i<55;i++){
        draw(29+i/30);
        const now=await raf();
        if(i>=10)dt.push(now-previous);
        previous=now;
      }
      dt.sort((a,b)=>a-b);
      return {quality,reference,width:canvas.width,height:canvas.height,p50:+dt[22].toFixed(1),
        p90:+dt[40].toFixed(1),fps:+(dt.length*1000/dt.reduce((a,b)=>a+b)).toFixed(1)};
    };
  });
  console.log(await page.evaluate(()=>window.gpu));
  for(const name of ['morning','ridge','inversion','storm','sunset']){
    for(const view of ['shore','ridge','clouds']){
      for(const reference of [false,true]){
        const {webp}=await page.evaluate(input=>window.capture(input),{name,view,reference});
        if(errors.length)throw Error(errors.join('\n'));
        if(dir)await writeFile(join(dir,name+'-'+view+(reference?'-original':'')+'.webp'),Buffer.from(webp,'base64'));
      }
    }
    console.log(name,'ok');
  }
  for(const quality of ['low','medium','high']){
    for(const reference of [true,false,false,true]){
      console.log(await page.evaluate(args=>window.benchmark(...args),[quality,reference]));
    }
  }
  if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
