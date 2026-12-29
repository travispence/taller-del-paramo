// Open a stock notebook entry, watch the bird and save the actual game canvas.
// No second camera, actor manipulation or habitat changes.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const [label='study',sites='plain-colored-seedeater,agile-tit-tyrant',rng='82943',ticks='29,64',out='/tmp/cajas-finch',offset='0']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label)||!/^\d+$/.test(rng))throw Error('Use a label and integer seed');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const seed=Number(rng),hz=24;
const dest=resolve(out);
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  for(const site of sites.split(',')){
    const path=dest+'/'+label+'-'+site+'-'+rng;
    const page=await browser.newPage({viewport:{width:1032,height:672},deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.route('**/js/app.js*',async route=>{
      const response=await route.fetch(),code=await response.text();
      const marker="Object.defineProperty(window,'cajasExplorer'";
      if(!code.includes(marker))throw Error('Missing game observability hook');
      await route.fulfill({response,body:code.replace(marker,
        'window.readTrial=()=>({camera,target:birdStudy?.target}); '+marker)});
    });
    await page.addInitScript(({seed,hz})=>{
      localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
      // A changed number of Three UUID allocations can change the
      // heading of a ground bird. Permit a small, declared alignment
      // of the test stream before pressing Watch. Never write a pose.
      const recent=new Uint32Array(64);
      let cursor=0;
      Math.random=()=>{
        recent[cursor++%64]=seed;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/4294967296;
      };
      window.alignTrial=count=>{
        if(!Number.isInteger(count)||count>64||count<1||cursor<count)throw Error('Bad alignment');
        cursor-=count;
        seed=recent[cursor%64];
      };
      const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
      window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
      const real=window.requestAnimationFrame.bind(window);
      let f=0,waiter;
      window.requestAnimationFrame=cb=>{
        if(cb.name==='animate'&&window.cajasExplorer){waiter=cb;return -1;}
        return real(cb);
      };
      window.toFrame=async end=>{
        while(f<end)await new Promise((done,fail)=>real(()=>{
          try{
            if(!waiter||document.hidden)throw Error('Game clock unavailable');
            const draw=waiter;waiter=null;
            draw(1000+(f++)*1000/hz);
            done();
          }catch(e){fail(e)}
        }));
      };
      window.measureTrial=()=>{
        const {camera,target}=window.readTrial();
        const {kind,mode,act,actT,heading,model}=target;
        const round=x=>+x.toFixed(6);
        return {f,kind,mode,act,actT,heading,eye:camera.position.toArray().map(round),
          gaze:camera.quaternion.toArray().map(round),bird:model.group.position.toArray().map(round),fov:camera.fov};
      };
    },{seed,hz});
    try{
      await page.goto(root+'?notebook='+site,{waitUntil:'domcontentloaded',timeout:120000});
      await page.bringToFront();
      await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
      const step=f=>page.evaluate(n=>window.toFrame(n),f);
      await step(12);
      await page.waitForTimeout(280);
      if(offset!=='0')await page.evaluate(n=>window.alignTrial(n),Number(offset));
      await page.locator('#notebook-watch').click({timeout:8000});
      await page.locator('#photo-shutter').waitFor({timeout:12000});
      const log=[];
      for(const [i,f] of ticks.split(',').map(Number).entries()){
        const zoom=i===0?3:6;
        await page.locator('[data-photo-zoom="'+zoom+'"]').evaluate(el=>el.click());
        await step(f);
        const sample=await page.evaluate(()=>window.measureTrial());
        if(sample.kind!==site)throw Error('Unexpected subject '+sample.kind);
        await page.locator('#world-canvas').screenshot({path:path+'-'+f+'.png'});
        log.push(sample);
        console.log(label,site,f,sample.kind,sample.mode,sample.act,sample.fov);
      }
      await writeFile(path+'.json',JSON.stringify(log,null,1)+'\n');
      if(errors.length)throw Error(errors.join('\n'));
    }finally{await page.close()}
  }
}finally{await browser.close()}
