// Open a stock notebook entry, watch the bird and save the actual game canvas.
// The first bird opens through the notebook UI. Follow-up studies use
// the same prepareBirdCamera action. Behaviour buttons dispatch the
// original trigger. Run intermediate simulation steps between stills.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const [run='study',sites='teal,grebe',rng='1589',out='/tmp/cajas-cove',modes='normal']=process.argv.slice(2);
if(!/^[\w-]+$/.test(run)||!/^\d+$/.test(rng)||!/^[-\w+]+$/.test(modes))throw Error('Use a label, integer seed and capture mode');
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
  for(const [n,variant] of modes.split('+').entries()){
    const label=n?run+'-'+variant:run;
    const first=sites.split(',')[0];
    const page=await browser.newPage({viewport:{width:1032,height:672},deviceScaleFactor:1,reducedMotion:variant.includes('reduce')?'reduce':'no-preference'});
    const errors=[];
    if(process.env.OLD_WILDLIFE){
      const body=await readFile(process.env.OLD_WILDLIFE,'utf8');
      await page.route('**/js/wildlife.js*',r=>r.fulfill({contentType:'text/javascript',body}));
    }
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.route('**/js/app.js*',async route=>{
      const response=await route.fetch(),code=await response.text();
      const marker="Object.defineProperty(window,'cajasExplorer'";
      if(!code.includes(marker))throw Error('Missing game observability hook');
      await route.fulfill({response,body:code.replace('const {target,plant}=study, view=birds.viewing(target);',
        'if (Number.isFinite(window.orient[entry.id])) study.target.heading=window.orient[entry.id]; const {target,plant}=study, view=birds.viewing(target);').replace(marker,
        'window.readTrial=()=>({camera,target:birdStudy?.target,source:wildlife??trailBirds,THREE,world,renderer,scene,atmosphere}); '+
        'window.openBird=(id)=>prepareBirdCamera(birdById.get(id),()=>"Journal trial")(); '+
        'window.advanceWildlife=(n)=>{for(let i=0;i<n;i++)updateWildlife(1/60)}; '+marker)});
    });
    await page.addInitScript(({seed,hz,orient})=>{
      window.orient=orient;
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
            if(window.recordFrame)window.recordFrame();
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
    },{seed,hz,orient});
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
        if(variant.includes('mist'))await page.evaluate(()=>window.readTrial().atmosphere('mist',false));
        if(variant.includes('dusk'))await page.evaluate(()=>window.readTrial().atmosphere('golden',false));
        if(variant.includes('live')){
          await capture('port',6);
          const action=await page.evaluate(()=>{
            const {target,renderer,world}=window.readTrial(),snap=document.createElement('canvas');
            snap.width=416;snap.height=271;
            const ctx=snap.getContext('2d');
            const lake=world.waterGroup.children.find(m=>m.material?.uniforms?.uMilfoilRow)?.material.uniforms;
            window.recording=[];
            window.recordFrame=()=>{
              ctx.drawImage(renderer.domElement,0,0,snap.width,snap.height);
              window.recording.push({...window.measureTrial(),clock:lake?.uTime.value,image:snap.toDataURL('image/webp',.77).split(',')[1]});
            };
            return target.sp.dives?'dive':target.kind==='gull'?'swim':'dabble';
          });
          await trigger(action);
          await step(frame+=action==='dive'?88:120);
          const rows=await page.evaluate(()=>{window.recordFrame=null;return window.recording});
          for(const [i,row] of rows.entries()){
            await writeFile(path+'-live-'+String(i).padStart(3,'0')+'.webp',Buffer.from(row.image,'base64'));
            delete row.image;
            log.push(row);
          }
          console.log(action,'journal',rows[0].actT,rows.at(-1).act,rows.at(-1).actT);
          await writeFile(path+'.json',JSON.stringify(log)+'\n');
          continue;
        }
        await capture('port',6,15);
        if(variant.includes('survey'))await capture('flank',12);
        await capture('cut',24);
        await page.evaluate(()=>{
          const {target,camera,renderer,scene,THREE:T,world,source}=window.readTrial();
          const lake=world.waterGroup.children.find(m=>m.material?.uniforms?.uMilfoilRow)?.material.uniforms;
          const base=lake?.uTime.value;
          const sample=document.createElement('canvas');
          sample.width=456;sample.height=297;
          const ctx=sample.getContext('2d'),L=target.sp.length;
          let tick=0;
          const start=target.heading;
          window.sampleSurface=({dt,action,angle})=>{
            window.advanceWildlife(dt);
            tick+=dt;
            const b=target,views=[];
            const y=b.wy;
            if(lake&& !matchMedia('(prefers-reduced-motion:reduce)').matches)lake.uTime.value=base+tick/60;
            const yaw=b.heading;
            for(const [view,side,elev,width,offset,height] of [
              ['side',1.51,.211,1.65,.08,.048],
              ['aft',.44,.611,1.81,.29,.063],
              ['edge',1.836,.252,.786,.021,.018]
            ]){
              if(!angle.includes(view))continue;
              const lens=camera.clone(),look=new T.Vector3(b.x-offset*L*Math.sin(yaw),y+height*L,b.z+offset*L*Math.cos(yaw));
              const dir=new T.Vector3(Math.sin(side-yaw),elev,Math.cos(side-yaw)).normalize();
              const distance=L*width/(2*lens.aspect*Math.tan(lens.fov*Math.PI/360));
              lens.position.copy(look).addScaledVector(dir,distance);lens.lookAt(look);
              renderer.render(scene,lens);
              ctx.drawImage(renderer.domElement,0,0,sample.width,sample.height);
              views.push({view,eye:lens.position.toArray(),aim:look.toArray(),image:sample.toDataURL('image/webp',.86).split(',')[1]});
            }
            const wave=[];
            scene.traverseVisible(m=>{
              if(m.name==='Water ring'||m.name.startsWith('Bird water'))wave.push([m.name,m.geometry.instanceCount??1]);
            });
            return {action,tick,start,views,wave,waterClock:lake?.uTime.value,mode:b.mode,act:b.act,t:b.actT,p:b.pose.bodyPitch,phase:b.pose.paddlePhase,
              pos:[b.x,b.y,b.z],water:y,h:b.heading,fov:camera.fov,scale:source.timeScale};
          };
        });
        const quick=variant.includes('quick')||variant.includes('survey');
        const active=variant.includes('motion');
        const series=async(action,frames)=>{
          if(action!=='still')await trigger(action);
          let previous=0;
          for(const tick of frames){
            const angle=active?['side']:quick && !variant.includes('survey')?['side','edge']:['side','aft','edge'];
            const record=await page.evaluate(m=>window.sampleSurface(m),{action,dt:tick-previous,angle});
            previous=tick;
            for(const shot of record.views){
              await writeFile(path+'-'+action+'-'+tick+'-'+shot.view+'.webp',Buffer.from(shot.image,'base64'));
              delete shot.image;
            }
            log.push(record);
          }
          console.log(label,site,action,log.at(-1).act,log.at(-1).t,log.at(-1).wave);
        };
        // These birds are usually swimming as Watch opens. Only a rest
        // command gives a settled static test without residual travel.
        await series('still',[0]);
        if(variant.includes('survey')&&site!=='gull')await series('rest',[50,116]);
        const motion=n=>Array.from({length:n},(_,i)=>i*2+1);
        await series('swim',active?motion(36):quick?[47,82]:[17,34,47,63,82,105]);
        if(['grebe','andean-coot','andean-duck'].includes(site)){
          await series('dive',active?motion(26):quick?[10,18,29,45]:[5,10,14,18,23,29,45,70]);
          await series('surface',active?motion(21):quick?[8,17,34]:[4,8,13,17,22,34,48]);
        }else if(site!=='gull'){
          await series('dabble',active?motion(42):quick?[20,37,58,97]:[9,16,20,28,37,58,97,158,212,232]);
        }
        await writeFile(path+'.json',JSON.stringify(log)+'\n');
      }
      if(errors.length)throw Error(errors.join('\n'));
    }finally{await page.close()}
  }
}finally{await browser.close()}
