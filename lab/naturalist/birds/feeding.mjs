// Run against the local Naturalist server. Use the real site and camera
// controls, a fixed simulation clock and an isolated profile. The page hook
// below only reads transforms that are unavailable in exported diagnostics.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [label='candidate',sites='nectar,fruit',motion='normal',out='/tmp/cajas-feeding']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label)||!['normal','reduce'].includes(motion))throw Error('Use a label and normal or reduce');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(label==='before'?'/before':label==='control'?'/control':'')+'/experiments/flight/';
const dest=resolve(out);
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  for(const site of sites.split(',')){
    if(!['fruit','nectar'].includes(site))throw Error('Use fruit or nectar');
    const path=dest+'/'+label+'-'+site+'-'+motion;
    const reduce=motion==='reduce';
    const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:reduce?'reduce':'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.route('**/js/app.js*',async route=>{
      const response=await route.fetch(),code=await response.text();
      const marker="Object.defineProperty(window,'cajasExplorer'";
      if(!code.includes(marker))throw Error('Missing game observability hook');
      await route.fulfill({response,body:code.replace(marker,
        'window.readPerch=()=>({camera,birds:wildlife.birds,motionPref}); '+marker)});
    });
    const seed=82943,hz=24;
    await page.addInitScript(({site,seed,hz})=>{
      localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
      window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
      const real=window.requestAnimationFrame.bind(window);
      let f=0,waiter;
      window.requestAnimationFrame=cb=>{
        if(cb.name==='animate'&&window.cajasExplorer){waiter=cb;return -1;}
        return real(cb);
      };
      const measure=()=>{
        const {camera,birds,motionPref}=window.readPerch();
        const bird=[...birds].find(b=>b.home.valley===site);
        if(!bird)return {f};
        const {model,home,slot,heading,mode,act,actT,target}=bird;
        const head=model.group.getObjectByName('Head').children[0],v=head.geometry.attributes.position;
        let i=0;
        for(let j=1;j<v.count;j++)if(v.getZ(j)<v.getZ(i))i=j;
        const tip=head.getVertexPosition(i,head.position.clone()).applyMatrix4(head.matrixWorld);
        const anchor=slot?.fruit??target?.flower??home.shrubs?.[0].flowers[0];
        const offset=anchor&&tip.clone().sub(anchor);
        const axis=site==='nectar'?-(target?.shrub??home.shrubs[0]).turn:slot?.heading;
        const reach=offset?.x*Math.sin(axis)-offset?.z*Math.cos(axis);
        const round=x=>+x.toFixed(5);
        const eye=camera.position.toArray().map(round);
        return {f,sec:+((f-1)/hz).toFixed(3),motionPref,act,actT:round(actT),mode,
          eye,look:camera.quaternion.toArray().map(round),fov:camera.fov,
          plant:slot?.crown??target?.sector??0,heading:round(heading),probed:target?.probed??false,
          tip:tip.toArray().map(round),target:anchor&&[anchor.x,anchor.y,anchor.z].map(round),
          mm:offset&&round(1000*offset.length()),depthMm:site==='nectar'&&offset?
            round(1000*(.105*offset.y+.034*reach)/Math.hypot(.105,.034)):undefined};
      };
      window.toFrame=async(end,shoot)=>{
        const samples=[];let image;
        while(f<end)await new Promise((done,fail)=>real(()=>{
          try{
            if(!waiter||document.hidden)throw Error('Game clock unavailable');
            const draw=waiter;waiter=null;
            draw(1000+(f++)*1000/hz);
            samples.push(measure());
            if(f===end&&shoot){
              const c=document.getElementById('world-canvas'),s=document.createElement('canvas');
              s.width=c.width;s.height=c.height;
              s.getContext('2d').drawImage(c,0,0);
              image=s.toDataURL('image/webp',.93).split(',')[1];
            }
            done();
          }catch(e){fail(e)}
        }));
        return {samples,image};
      };
    },{site,seed,hz});
    try{
      const query='?watch=llaviucu-valley&site='+site;
      await page.goto(root+query,{waitUntil:'domcontentloaded',timeout:120000});
      await page.bringToFront();
      await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
      const log={label,query,seed,hz,motion,shots:[],samples:[]};
      const step=async(f,shoot=false)=>{
        const {samples,image}=await page.evaluate(([f,shoot])=>window.toFrame(f,shoot),[f,shoot]);
        log.samples.push(...samples);
        if(!shoot)return;
        const shot=samples.at(-1);
        const zoom=await page.locator('#photo-zoom-value').innerText();
        if(!image||shot.motionPref!==reduce||zoom!=='24×')throw Error('Invalid capture at '+f+': '+zoom);
        log.shots.push(shot);
        await writeFile(path+'-'+f+'.webp',Buffer.from(image,'base64'));
        console.log(site,motion,f,shot.sec,shot.act,shot.actT,shot.mm,shot.depthMm);
      };
      await step(12);
      await page.waitForTimeout(330);
      await page.locator('#world-canvas').focus();
      await page.keyboard.press('p');await step(15);
      await page.locator('#photo-shutter').waitFor({timeout:12000});
      await page.locator('[data-photo-zoom="24"]').evaluate(el=>el.click());
      // These are frame numbers with the first draw at t=0.
      const frames=process.env.BIRD_FRAMES?.split(',').map(Number)??
        (site==='nectar'?[29,53,62,72,82,89,97,104,112,122]:[29,51,62,67,73,80,85,92,99,112]);
      for(const f of frames)await step(f,true);
      await writeFile(path+'.json',JSON.stringify(log,null,1)+'\n');
      if(errors.length)throw Error(errors.join('\n'));
    }finally{await page.close()}
  }
}finally{await browser.close()}
