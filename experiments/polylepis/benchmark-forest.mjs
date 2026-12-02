// With the local workshop running, use PLAYWRIGHT_MODULE and CHROME_CHANNEL
// to select the installed Playwright and browser if needed. Pass the base URL
// and a comma-separated list of densities. FOREST_ROUTE=entrance uses a short
// walk and pan; the default uses the same off-trail inputs at each density,
// so collisions can change the actual route. FOREST_HEADED=1 shows Chrome.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL,headless:process.env.FOREST_HEADED!=='1'});
const url=new URL('/lab/polylepis-forest.html?seed=405879763&count=144',process.argv[2] || 'http://127.0.0.1:8789');
try {
  const page=await browser.newPage({viewport:{width:1280,height:850},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text());});
  await page.goto(url.href);
  await page.waitForFunction(()=>document.querySelector('canvas').dataset.visible>0);
  console.log(await page.evaluate(()=>{
    const c=document.querySelector('canvas'),gl=c.getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info');
    return {pixels:[c.width,c.height],gpu:info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),firstFrameMs:Math.round(performance.now())};
  }));
  const selected=process.argv[3]?.split(',').map(Number) ?? [288,500,750,1000];
  for(const count of selected) {
    await page.selectOption('#count',String(count));
    for(let run=0;run<Number(process.env.FOREST_RUNS || 2);run++) {
      await page.click('#reset');
      const entrance=process.env.FOREST_ROUTE==='entrance';
      const result=await page.evaluate(async entrance=>{
        const c=document.querySelector('canvas'),times=[],visible=[],positions=[];
        // Position is published once after each WebGL render, including turns.
        const gl=c.getContext('webgl2'),pending=[];
        let maxQueue=0;
        function retire() {
          while(pending.length) {
            const status=gl.clientWaitSync(pending[0],0,0);
            if(status===gl.TIMEOUT_EXPIRED) break;
            if(status===gl.WAIT_FAILED) throw Error('GPU fence failed');
            gl.deleteSync(pending.shift());
          }
        }
        const watch=new MutationObserver(()=>{
          retire();
          pending.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0));
          gl.flush();
          maxQueue=Math.max(maxQueue,pending.length);
          times.push(performance.now());visible.push(+c.dataset.visible);
          positions.push(c.dataset.position.split(',').map(Number));
        });
        const keyboard=(type,code)=>c.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
        const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
        await wait(120);
        watch.observe(c,{attributeFilter:['data-position']});
        const start=performance.now();
        if(entrance) {
          // Remain in the common entrance, then pan across the widest view.
          keyboard('keydown','KeyW');await wait(950);keyboard('keyup','KeyW');
          keyboard('keydown','ArrowLeft');await wait(500);keyboard('keyup','ArrowLeft');
          keyboard('keydown','ArrowRight');await wait(1100);keyboard('keyup','ArrowRight');
          keyboard('keydown','ArrowLeft');await wait(600);keyboard('keyup','ArrowLeft');
          keyboard('keydown','KeyS');await wait(950);keyboard('keyup','KeyS');
        } else {
          keyboard('keydown','ShiftLeft');keyboard('keydown','KeyD');await wait(1500);
          keyboard('keydown','KeyW');await wait(1900);
          keyboard('keyup','KeyW');keyboard('keydown','ArrowLeft');await wait(950);
          keyboard('keyup','KeyD');keyboard('keyup','ArrowLeft');keyboard('keydown','KeyW');await wait(1800);
          keyboard('keydown','ArrowRight');await wait(900);
          keyboard('keyup','ArrowRight');keyboard('keyup','KeyW');keyboard('keyup','ShiftLeft');
        }
        watch.disconnect();
        const deadline=performance.now()+15000;
        while(pending.length) {
          if(performance.now()>deadline) throw Error('GPU did not finish');
          retire();
          if(pending.length) await wait(1);
        }
        const duration=performance.now()-start;
        const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
        return {fps:+(times.length*1000/duration).toFixed(1),
          medianMs:+gaps[Math.floor(gaps.length*.5)].toFixed(1),p95Ms:+gaps[Math.floor(gaps.length*.95)].toFixed(1),
          longFramePct:+(100*gaps.filter(g=>g>25).length/gaps.length).toFixed(1),maxQueue,
          minZ:Math.min(...positions.map(p=>p[1])),visible:[Math.min(...visible),Math.max(...visible)],maxX:Math.max(...positions.map(p=>p[0])),end:positions.at(-1)};
      },entrance);
      assert.ok(entrance ? result.minZ<7.7 : result.maxX>.5,'the camera must move during the walk');
      assert.ok(result.end.every(Number.isFinite));
      console.log(count,run+1,JSON.stringify(result));
    }
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
