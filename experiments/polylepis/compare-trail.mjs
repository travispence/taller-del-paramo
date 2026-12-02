// Start the workshop first. Set PLAYWRIGHT_MODULE and CHROME_CHANNEL if needed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL});
const url=new URL('/lab/polylepis.html',process.argv[2] || 'http://127.0.0.1:8789');
url.search=new URLSearchParams({stage:34,seed:405879763,habit:'leaning',age:.83,exposure:.55,view:'woodland',walk:0,yaw:0});
try {
  const page=await browser.newPage({viewport:{width:1280,height:850},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',msg=>{if(msg.type()==='error' && !msg.location().url.endsWith('/favicon.ico')) errors.push(msg.text());});
  // Count draws to the visible surface once per animation tick. Counting rAF
  // alone would incorrectly award the Canvas worker a frame while it is busy.
  await page.addInitScript(()=>{
    let tick=0,last=-1;
    const clock=()=>{tick++;requestAnimationFrame(clock);};
    requestAnimationFrame(clock);
    window.trailDraws=[];
    function observe(prototype,method,id) {
      const original=prototype[method];
      prototype[method]=function(...args) {
        const result=original.apply(this,args);
        if(this.canvas.id===id && tick!==last && !this.canvas.hidden) {
          last=tick;window.trailDraws.push(performance.now());
        }
        return result;
      };
    }
    observe(CanvasRenderingContext2D.prototype,'drawImage','field');
    for(const name of ['drawElements','drawElementsInstanced','drawArrays'])
      observe(WebGL2RenderingContext.prototype,name,'trail-gpu');
  });
  await page.goto(url.href);
  for(const mode of ['canvas','three']) {
    await page.selectOption('#trail-renderer',mode);
    await page.waitForFunction(mode=>window.fieldReady && document.getElementById('trail-gpu').hidden===(mode==='canvas'),mode);
    const result=await page.evaluate(async mode=>{
      const walk=document.getElementById('walk'),yaw=document.getElementById('yaw');
      const set=(input,value)=>{input.value=value;input.dispatchEvent(new Event('input'));};
      const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      async function replay(duration) {
        const start=performance.now();
        window.trailDraws.length=0;
        await new Promise(resolve=>{
          function frame(now) {
            const t=Math.min(1,Math.max(0,(now-start)/duration));
            set(walk,15*t);set(yaw,Math.round(65*Math.sin(t*Math.PI*3)));
            if(t<1) requestAnimationFrame(frame); else resolve();
          }
          requestAnimationFrame(frame);
        });
        return [...window.trailDraws];
      }
      const runs=[];
      for(let pass=0;pass<2;pass++) {
        set(walk,0);set(yaw,0);
        await delay(250);
        const deadline=performance.now()+20000;
        while(!window.fieldReady) {
          if(performance.now()>deadline) throw Error('Trail did not settle');
          await delay(16);
        }
        const times=await replay(6500);
        const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
        runs.push({updates:times.length,updatesPerSecond:+(times.length/6.5).toFixed(1),
          medianMs:Math.round(gaps[Math.floor(gaps.length*.5)]),p95Ms:Math.round(gaps[Math.floor(gaps.length*.95)])});
      }
      const canvas=document.getElementById('trail-gpu'), gl=mode==='three' && canvas.getContext('webgl2');
      const debug=gl && gl.getExtension('WEBGL_debug_renderer_info');
      return {runs,adapter:debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)};
    },mode);
    assert.ok(result.runs.every(run=>run.updates>1));
    console.log(mode,JSON.stringify(result));
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
