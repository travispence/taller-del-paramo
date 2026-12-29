// Open a stock notebook entry, watch the bird and save the actual game canvas.
// The first bird opens through the notebook UI. Follow-up studies use
// the same prepareBirdCamera action. Behaviour buttons dispatch the
// original trigger. Run intermediate simulation steps between stills.
import {createRequire} from 'node:module';
import {comparison} from './control.mjs';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const [label='study',sites='grebe,andean-coot,andean-duck',rng='1589',out='/tmp/cajas-water',variant='normal']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label)||!/^\d+$/.test(rng))throw Error('Use a label and integer seed');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const seed=Number(rng),hz=24;
const dest=resolve(out);
const orient={};
// Model construction also consumes random numbers for generated UUIDs.
// Reuse the stock initial bearing to let the real journal set the same
// tripod again. Every subsequent choice, turn and translation is live.
const reference=process.env.WATER_TRIPOD;
if(reference){
  if(!/^[\w-]+$/.test(reference))throw Error('Choose a control label');
  for(const id of sites.split(',')){
    const file=resolve(dest,reference+'-'+id+'.json');
    orient[id]=JSON.parse(await readFile(file,'utf8'))[0].heading;
  }
}
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  {
    const first=sites.split(',')[0];
    const page=await browser.newPage({viewport:{width:1032,height:672},deviceScaleFactor:1});
    const errors=[];
    await comparison(page);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.route('**/js/app.js*',async route=>{
      const response=await route.fetch(),code=await response.text();
      const marker="Object.defineProperty(window,'cajasExplorer'";
      if(!code.includes(marker))throw Error('Missing game observability hook');
      await route.fulfill({response,body:code.replace('const {target,plant}=study, view=birds.viewing(target);',
        'if (Number.isFinite(window.orient[entry.id])) study.target.heading=window.orient[entry.id]; const {target,plant}=study, view=birds.viewing(target);').replace(marker,
        'window.readTrial=()=>({camera,target:birdStudy?.target,source:wildlife??trailBirds,THREE,world,renderer,scene}); '+
        'window.openBird=(id)=>prepareBirdCamera(birdById.get(id),()=>"Journal trial")(); '+
        'window.advanceWildlife=(n)=>{for(let i=0;i<n;i++)updateWildlife(1/60)}; '+marker)});
    });
    await page.addInitScript(({seed,hz,variant,orient})=>{
      window.orient=orient;
      localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',reducedMotion:variant==='reduced',sound:false,soundCaptions:false}));
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      window.newRoll=(n)=>{seed=n};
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
        const {camera,target,world}=window.readTrial();
        const {kind,mode,act,actT,heading,model}=target;
        const round=x=>+x.toFixed(6);
        return {f,kind,mode,act,actT,heading,level:target.wy,height:world.sampleHeight(target.x,target.z),pitch:target.pose.bodyPitch,eye:camera.position.toArray().map(round),
          gaze:camera.quaternion.toArray().map(round),bird:model.group.position.toArray().map(round),fov:camera.fov};
      };
    },{seed,hz,variant,orient});
    try{
      await page.goto(root+'?notebook='+first,{waitUntil:'domcontentloaded',timeout:120000});
      await page.bringToFront();
      await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
      const step=f=>page.evaluate(n=>window.toFrame(n),f);
      await step(12);
      await page.waitForTimeout(280);
      await page.locator('#notebook-watch').click({timeout:8000});
      await page.locator('#photo-shutter').waitFor({timeout:12000});
      let frame=12;
      for(const site of sites.split(',')){
        await page.evaluate(seed=>window.newRoll(seed),seed);
        if(site!==first)await page.evaluate(id=>window.openBird(id),site);
        const path=dest+'/'+label+'-'+site;
        const log=[];
        const capture=async(name,zoom,ticks=0)=>{
          await page.evaluate(({zoom,ticks})=>{
            document.querySelector('[data-photo-zoom="'+zoom+'"]').click();
            if(ticks)window.advanceWildlife(ticks);
          },{zoom,ticks});
          await step(frame+=name==='study'?14:3);
          const row=await page.evaluate(()=>window.measureTrial());
          if(row.kind!==site)throw Error('Unexpected subject '+row.kind);
          const input=await page.locator('#world-canvas').screenshot();
          execFileSync('magick',['png:-','-quality','90',path+'-'+name+'.webp'],{input});
          log.push({name,...row});
          console.log(label,site,name,row.mode,row.act,row.actT.toFixed(3),row.pitch.toFixed(3));
        };
        const trigger=async(name)=>{
          const ok=await page.evaluate(name=>{
            const {source,target}=window.readTrial();
            // Hold the first randomly chosen swim destination near the
            // intended transect. The real wet-site sampler may reject it.
            window.newRoll(804 + name.length);
            const rng=Math.random;
            if(name==='swim'||name==='dive')Math.random=()=>{
              Math.random=rng;
              return ((target.heading-Math.PI/2)/(2*Math.PI)+4)%1;
            };
            try{return source.trigger(target,name)}
            finally{Math.random=rng}
          },name);
          if(!ok)throw Error(site+' has no '+name);
        };
        await capture('study',3);
        await capture('profile',6,12);
        if(variant!=='brief'){
          await capture('flank',12);
          await capture('feathers',24);
        }
        const state=await page.evaluate(()=>{
          const {source,target}=window.readTrial();
          return {actions:source.behaviours(target).map(a=>a.id),swims:target.mode==='water'};
        });
        if(state.swims&&state.actions.includes('preen')){
          await trigger('preen');
          await capture('preen',3,68);
          if(state.actions.includes('rest')){
            await trigger('rest');
            await capture('rest',3,103);
          }
          await trigger('swim');
          await capture('travel',3,7);
          // Click the same species in the notebook to re-centre the tripod
          // just before the dive. Leave the tripod fixed through entry.
          await page.evaluate(id=>window.openBird(id),site);
          if(state.actions.includes('dive')){
            await trigger('dive');
            await capture('approach',3,6);
            await capture('entry',3,5);
            await capture('down',3,5);
            await capture('under',3,10);
            await trigger('surface');
            await page.evaluate(n=>window.advanceWildlife(n),18);
            await page.evaluate(id=>window.openBird(id),site);
            await capture('up',3,5);
            await capture('emerge',3,5);
            await capture('settle',3,6);
          }else if(state.actions.includes('dabble')){
            await trigger('dabble');
            await capture('tip',3,26);
            await capture('upend',3,34);
            await capture('hold',3,47);
            await capture('level',3,132);
          }
        }else if(state.actions.includes('peck')){
          await trigger('peck');
          const firstPick={'bairds-sandpiper':16,'andean-snipe':25,lapwing:13}[site]??13;
          await capture('peck',3,firstPick);
          await capture('feed',3,17);
          await trigger('forage');
          await capture('step',3,20);
        }
        if(reference){
          const prior=JSON.parse(await readFile(resolve(dest,reference+'-'+site+'.json'),'utf8'));
          const tide=log;
          for(const row of tide){
            const match=prior.find(r=>r.name===row.name);
            const equal=key=>row[key].every((v,i)=>Math.abs(v-match[key][i])<.00001);
            if(!match||!equal('eye')||!equal('gaze')||Math.abs(match.fov-row.fov)>.0001)
              throw Error(site+' camera moved at '+row.name);
          }
        }
        await writeFile(path+'.json',JSON.stringify(log,null,1)+'\n');
      }
      if(errors.length)throw Error(errors.join('\n'));
    }finally{await page.close()}
  }
}finally{await browser.close()}
