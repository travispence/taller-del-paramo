// Open a stock notebook entry, watch the bird and save the actual game canvas.
// The first bird opens through the notebook UI. Follow-up studies use
// the same prepareBirdCamera action. Behaviour buttons dispatch the
// original trigger. Run intermediate simulation steps between stills.
import {createRequire} from 'node:module';

import {execFileSync} from 'node:child_process';
const encode={env:{...process.env,MAGICK_THREAD_LIMIT:'1'},timeout:8000,killSignal:'SIGKILL'};
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const [label='study',sites='crimson-woodpecker,bar-bellied-woodpecker,powerful-woodpecker',rng='1589',out='/tmp/cajas-snag',variant='normal']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label)||!/^\d+$/.test(rng))throw Error('Use a label and integer seed');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const seed=Number(rng),hz=24;
const dest=resolve(out);
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  {
    const first=sites.split(',')[0];
    const page=await browser.newPage({viewport:{width:1032,height:672},deviceScaleFactor:1,reducedMotion:variant==='reduced'?'reduce':'no-preference'});
    const errors=[];
    if(process.env.SNAG_CONTROL){
      const base=resolve(process.env.SNAG_CONTROL);
      for(const file of ['birds.js','wildlife.js','avifauna/forest.js','avifauna/bough.js']){
        let body=await readFile(resolve(base,file),'utf8');
        // Leave the bird untouched. Permit the earlier figure to be
        // studied from the same side of the snag as its successor.
        if(file==='wildlife.js')body=body.replace('t.slot?.bark ? 1.02 :',
          "t.slot?.bark ? (t.source==='study' && sp.guide===64 ? -1.52:1.02) :");
        await page.route('**/flight/js/'+file+'*',route=>route.fulfill({contentType:'text/javascript',body}));
      }
    }

    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.route('**/js/app.js*',async route=>{
      const response=await route.fetch(),code=await response.text();
      const marker="Object.defineProperty(window,'cajasExplorer'";
      if(!code.includes(marker))throw Error('Missing game observability hook');
      await route.fulfill({response,body:code.replace(marker,
        'window.readTrial=()=>({camera,fieldCamera,target:birdStudy?.target,source:wildlife??trailBirds,THREE,world,renderer,scene}); '+
        'window.openBird=(id)=>prepareBirdCamera(birdById.get(id),()=>"Journal trial")(); '+
        'window.advanceWildlife=(n)=>{for(let i=0;i<n;i++)updateWildlife(1/60)}; '+marker)});
    });
    await page.addInitScript(({seed,hz,variant})=>{

      localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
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
        return {f,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,kind,mode,act,actT,heading,clearance:camera.position.y-world.sampleHeight(camera.position.x,camera.position.z),level:target.wy,height:world.sampleHeight(target.x,target.z),pitch:target.pose.bodyPitch,hitch:target.pose.hitch,release:target.pose.release,blink:target.pose.blink,eye:camera.position.toArray().map(round),
          gaze:camera.quaternion.toArray().map(round),bird:model.group.position.toArray().map(round),fov:camera.fov};
      };
    },{seed,hz,variant});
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
          execFileSync('magick',['png:-','-quality','86',path+'-'+name+'.webp'],{...encode,input});
          log.push({name,...row});
          console.log(label,site,name,row.mode,row.act,row.actT.toFixed(3),row.pitch.toFixed(3));
        };
        await capture('study',3);
        await capture('profile',6);
        // Save in a disposable browser context, using the same control
        // a player would press after opening this bird in the notebook.
        if(variant==='record'||variant==='finder'){
          if(variant==='finder'){
            await capture('mantle',12);
            await capture('back',24);
            const tripod=log[0].eye;
            if(log.some(row=>row.eye.some((c,i)=>c!==tripod[i])))throw Error('Tripod moved');
          }
          await page.locator('#photo-shutter').click();
          await page.waitForFunction(()=>document.getElementById('photo-shutter').getAttribute('aria-disabled')!=='true');
          const receipt=await page.evaluate(()=>({
            status:document.getElementById('photo-status').textContent,
            saved:!!document.getElementById('camera-notebook').dataset.photo,
            target:window.readTrial().target.sp.name,
          }));
          console.log(receipt);
          if(!receipt.saved||!receipt.status.includes(receipt.target))throw Error('Entry missing '+site);
          if(variant==='record'&&log.some(row=>row.clearance<.5))throw Error('Check the viewing position');
          log.push(receipt);
          await writeFile(path+'.json',JSON.stringify(log,null,1)+'\n');
          continue;
        }
        if(process.env.SNAG_SWEEP){
          const tests=await page.evaluate(()=>{
            const {camera,target,renderer,scene,world,THREE:T}=window.readTrial();
            const m=target.model.group, q=m.getWorldQuaternion(new T.Quaternion());
            const origin=m.worldToLocal(camera.position.clone());
            const axis=camera.getWorldDirection(new T.Vector3()).applyQuaternion(q.clone().invert());
            const d=Math.hypot(origin.x,origin.z);
            const aim=origin.clone().addScaledVector(axis,d/Math.hypot(axis.x,axis.z));
            const views=[];
            for(const yaw of [-1.94,-1.73,-1.62,-1.52,-1.43,-1.3,-1.2,-1,-.8,.8,1.02,1.52]){
              const local=new T.Vector3(-d*Math.sin(yaw),origin.y,d*Math.cos(yaw));
              const lens=camera.clone();lens.position.copy(m.localToWorld(local));
              lens.lookAt(m.localToWorld(aim.clone()));
              renderer.render(scene,lens);
              const {x,y,z}=lens.position;
              const sample=document.createElement('canvas');sample.width=352;sample.height=229;
              sample.getContext('2d').drawImage(renderer.domElement,0,0,352,229);
              views.push({yaw,height:y-world.sampleHeight(x,z),data:sample.toDataURL('image/webp',.85).split(',')[1]});
            }
            return views;
          });
          for(const [i,test] of tests.entries()){
            console.log(i,test.yaw,test.height);
            await writeFile(path+'-'+String(i).padStart(2,'0')+'.webp',Buffer.from(test.data,'base64'));
          }
          continue;
        }
        await capture('mantle',12);
        await capture('back',24);
        await page.evaluate(()=>{
          const {target,source}=window.readTrial();
          if(!target.slot?.bark||!source.trigger(target,'peck'))throw Error('Bark slot unavailable');
          window.snagViews=()=>{
            const {target,THREE:T,camera,renderer,scene}=window.readTrial();
            const {group}=target.model,L=target.sp.length,plane=target.sp.barkReach;
            const shots=[];
            for(const [name,yaw,pitch,y,z,width] of [
                ['full',1.48,.05,.229,.145,1.45],
                ['face',-1.781,.11,.513,.144,.60],
                ['toes',1.342,-.11,.182,.063,.465],
                ['tail',-1.37,-.184,.036,.075,.67],
                ['dorsal',.291,.27,.24,.14,1.48],
                ['chisel',1.547,.021,.571,.106,.584],
                ['whole',1.51,.056,.298,.137,1.841],
                ['nail',1.57,-.063,.231,.054,.546]]){
              // Keep a fixed tripod through the full timed sequence.
              if(!['whole','chisel','nail'].includes(name) && Math.abs(target.actT-.333)>.01)continue;
              const aim=group.localToWorld(new T.Vector3(0,y*L,z*L-plane));
              const distance=L*width/(2*camera.aspect*Math.tan(camera.fov*Math.PI/360));
              const eye=new T.Vector3(Math.sin(yaw),pitch,Math.cos(yaw)).normalize().applyQuaternion(group.quaternion);
              const lens=camera.clone();
              lens.position.copy(eye.multiplyScalar(distance).add(aim));lens.lookAt(aim);
              renderer.render(scene,lens);
              const cnv=document.createElement('canvas');cnv.width=528;cnv.height=344;
              cnv.getContext('2d').drawImage(renderer.domElement,0,0,528,344);
              shots.push({name,image:cnv.toDataURL('image/webp',.89).split(',')[1],eye:lens.position.toArray(),aim:aim.toArray()});
            }
            return shots;
          };
        });
        for(const [time,ticks] of [[.10,6],[.3333,14],[.45,7],[1.25,48],[1.58,20]]){
          const [row,shots]=await page.evaluate(n=>{
            window.advanceWildlife(n);
            return [window.measureTrial(),window.snagViews()];
          },ticks);
          if(variant==='reduced' && (!row.reduced||row.hitch||row.blink||row.release))throw Error('Unexpected reduced-motion pose');
          if(row.act!=='peck')throw Error('Lost the probe at '+time);
          const name='p'+Math.round(1000*time);
          for(const shot of shots){
            await writeFile(path+'-'+name+'-'+shot.name+'.webp',Buffer.from(shot.image,'base64'));
            delete shot.image;
          }
          log.push({name,...row,shots});
          console.log(site,name,row.actT.toFixed(3),row.pitch.toFixed(3));
        }
        await writeFile(path+'.json',JSON.stringify(log,null,1)+'\n');
      }
      if(errors.length)throw Error(errors.join('\n'));
    }finally{await page.close()}
  }
}finally{await browser.close()}
