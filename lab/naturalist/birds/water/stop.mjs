// Field camera and a level 24× section through the real reed or duck stops.
import {createRequire} from 'node:module';
import {comparison} from './control.mjs';
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const [label='study',site='reed',rng='1589',out='/tmp/cajas-water',variant='normal']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label)||!/^\d+$/.test(rng))throw Error('Use a label and integer seed');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const seed=Number(rng),hz=24;
const dest=resolve(out);
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  {
    const path=resolve(out,label+'-'+site);
    const page=await browser.newPage({viewport:{width:1032,height:672},deviceScaleFactor:1});
    const errors=[];
    await comparison(page);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.route('**/js/app.js*',async route=>{
      const response=await route.fetch(),code=await response.text();
      const marker="Object.defineProperty(window,'cajasExplorer'";
      if(!code.includes(marker))throw Error('Missing game observability hook');
      await route.fulfill({response,body:code.replace(marker,
        'window.readTrial=()=>({camera,target:birdStudy?.target,source:wildlife??trailBirds,THREE,world,renderer,scene}); '+
        'window.advanceWildlife=(n)=>{for(let i=0;i<n;i++)updateWildlife(1/60)}; '+marker)});
    });
    await page.addInitScript(({seed,hz,variant})=>{
      localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',reducedMotion:variant==='reduced',sound:false,soundCaptions:false}));
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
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
      window.measureStop=(site)=>{
        const {source,world,renderer,scene,camera,THREE}=window.readTrial();
        const birds=Array.from(source.birds).filter(t=>t.home.valley===site);
        if(!birds.length)throw Error('No resident at '+site);
        const result=birds.map(t=>{
          const anchor=t.home.bank;
          const level=anchor?.level??t.wy;
          const model=t.model.group;
          const eye=model.getObjectByName('Head');
          const mesh=eye.children[0],pos=mesh.geometry.attributes.position;
          const tip=new THREE.Vector3(),v=new THREE.Vector3();
          let n=0,best=Infinity;
          for(let i=0;i<pos.count;i++){
            if(pos.getZ(i)<best-.0001){best=pos.getZ(i);tip.set(0,0,0);n=0;}
            if(Math.abs(pos.getZ(i)-best)<.0001){
              tip.add(mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld));n++;
            }
          }
          tip.multiplyScalar(1/n);
          return {mode:t.mode,act:t.act,time:t.actT,heading:t.heading,x:t.x,y:t.y,z:t.z,level,anchor,
            tip:tip.toArray(),wet:world.sampleWater(tip.x,tip.z),clearance:tip.y-level,
            distance:anchor?Math.hypot(tip.x-anchor.wx,tip.z-anchor.wz):null};
        });
        // In addition to the normal field view, inspect two fixed bearings.
        const b=birds[0],a=b.home.bank;
        const aim=a?new THREE.Vector3(a.x,a.level+.191,a.z):new THREE.Vector3(b.x,b.wy+.066,b.z);
        const sections=[];
        for(const side of (site==='reed' && result[0].clearance<.045?[-1,1,0]:[-1,1])){
          const lens=camera.clone();
          const distance=(a?.94:.756)/(2*lens.aspect*Math.tan(lens.fov*Math.PI/360));
          const toward=a?b.heading:1.22;
          const delta=side?new THREE.Vector3(side*Math.cos(toward),a?.05:.075,side*Math.sin(toward)):
            new THREE.Vector3(-.42*Math.cos(toward),1,-.42*Math.sin(toward));
          lens.position.copy(aim).addScaledVector(delta.normalize(),distance);
          lens.lookAt(aim);
          renderer.render(scene,lens);
          sections.push(renderer.domElement.toDataURL('image/webp',.91).split(',')[1]);
        }
        return {f,results:result,sections};
      };
    },{seed,hz,variant});
    try{
      await page.goto(root+'?watch=llaviucu-valley&site='+site,{waitUntil:'domcontentloaded',timeout:120000});
      await page.bringToFront();
      await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
      const step=f=>page.evaluate(n=>window.toFrame(n),f);
      await step(12);await page.waitForTimeout(280);
      await page.locator('#world-canvas').focus();await page.keyboard.press('p');
      await step(15);
      await page.locator('#photo-shutter').waitFor({timeout:12000});
      await page.locator('[data-photo-zoom="24"]').evaluate(el=>el.click());
      const log=[];
      let frame=15;
      const capture=async name=>{
        await step(++frame);
        const input=await page.locator('#world-canvas').screenshot();
        execFileSync('magick',['png:-','-quality','90',path+'-'+name+'.webp'],{input});
        const {sections,results,f}=await page.evaluate(site=>window.measureStop(site),site);
        for(const [i,data] of sections.entries())await writeFile(path+'-'+name+'-'+i+'.webp',Buffer.from(data,'base64'));
        log.push({name,results,f});
        const a=results[0];
        console.log(label,name,a.mode,a.act,a.time.toFixed(3),a.clearance.toFixed(4),a.distance?.toFixed(4),a.wet);
      };
      await capture('start');
      const skip=async n=>page.evaluate(n=>window.advanceWildlife(n),n);
      await page.evaluate(site=>{
        const {source}=window.readTrial();
        const b=Array.from(source.birds).find(t=>t.home.valley===site);
        const act=site==='reed'?'strike':'dive';
        for(let i=0;i<1600;i++){
          if(b.act===act&&b.actT<.05)return;
          window.advanceWildlife(1);
        }
        throw Error('Did not reach '+act);
      },site);
      await capture('ready');
      const times=site==='reed'?[1.52,1.72,1.83,1.91,2.03,2.24,2.53,2.9,3.16]:[.15,.26,.354,.48,.9];
      let count=1;
      for(let i=0;i<times.length;i++){
        const target=times[i];
        const last=log.at(-1).results[0];
        if(last.act!==log[1].results[0].act)break;
        await skip(Math.max(0,Math.round(60*(target-last.time-1/hz))));
        await capture('s'+count++);
      }
      await writeFile(path+'.json',JSON.stringify(log,null,1)+'\n');
      if(errors.length)throw Error(errors.join('\n'));
    }finally{await page.close()}
  }
}finally{await browser.close()}
