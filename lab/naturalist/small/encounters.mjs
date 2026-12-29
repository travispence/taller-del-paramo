// Interactive study canvases and field subjects outside the standard
// camera path. Share the seed and stepped RAF protocol in ../tools/field.mjs.
// Run with the naturalist server active and Playwright + Chrome installed.
// node encounters.mjs stage bat,meadow,bf output motion
// node encounters.mjs stage amp,bf output steady
// node encounters.mjs stage meadow,bf output visit
// node encounters.mjs stage bf output portrait
// visit covers a full 9 s bee return and the next flower for the butterfly.
// motion and steady assemble 3×3 sequences. Steady requests reduced
// motion and presses Play explicitly in the paused amphipod study.
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_PATH||'playwright');
const [stage='current',sites='reed',dest='output/naturalist',mode='webgl']=process.argv.slice(2);
const software=mode==='software',visit=mode==='visit',sequence=mode==='motion'||mode==='steady'||visit;
if(!/^[a-z0-9-]+$/.test(stage))throw Error('Use a short stage label');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(stage==='before'?'/before':stage==='control'?'/control':'')+'/experiments/flight/';
const dir=resolve(dest);
await mkdir(dir,{recursive:true});
const width=sequence?900:1280,height=sequence?564:800;
const options={channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache',software?'--disable-webgl':'--use-angle=metal']};
const browser=await chromium.launch(options);
try{
  for(const site of sites.split(',')){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:mode==='motion'||visit?'no-preference':'reduce'});
    const problems=[];
    page.on('pageerror',e=>problems.push(e.message));
    page.on('response',r=>{if(r.status()>=400)problems.push(r.status()+' '+r.url())});
    page.on('console',m=>{
      if(m.type()!=='error')return;
      // --disable-webgl intentionally exercises the Canvas fallback.
      if(software&&/^THREE\.WebGLRenderer: (A WebGL context could not be created|Error creating WebGL context)/.test(m.text()))return;
      problems.push(m.text().slice(0,550));
    });
    try{
      const query={bat:'watch=llaviucu-valley&site=bat',meadow:'watch=llaviucu-valley&site=meadow',caller:'watch=frogs',reed:'watch=reed-bed',bf:'watch=habitats&site=nearby',df:'watch=dragonfly',
        life:'watch=llaviucu-valley&site=lake',amp:'watch=illincocha&site=shallows',trout:'watch=fishing'}[site];
      if(typeof query!=='string')throw Error('Choose bat, meadow, reed, bf, caller, df, life, amp or trout');
      const url=root+'?'+query;
      await page.addInitScript(({site,sequence,visit})=>{
        localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
        let seed=82943;
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
        window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
        const real=window.requestAnimationFrame.bind(window);
        let frame=0,waiter;
        window.requestAnimationFrame=callback=>{
          if(callback.name==='animate'&&window.cajasExplorer){waiter=callback;return -1;}
          return real(callback);
        };
        window.nextFrame=async(n,capture=false)=>{
          let image;
          for(let i=0;i<n;i++)await new Promise((done,fail)=>real(()=>{
            try{
              if(!waiter)throw Error('Missing game callback');
              const draw=waiter;waiter=null;
              const hz=site==='bf'||site==='amp'||site==='trout'?20:sequence&&site==='meadow'?(visit?30:24):60;
              draw(1000+(frame++)*1000/hz);
              window.measureBounds?.();
              if(i===n-1&&capture){
                const c=document.querySelector('#world-canvas');
                const sheet=document.createElement('canvas');
                sheet.width=c.width;sheet.height=c.height;
                sheet.getContext('2d').drawImage(c,0,0);
                image=sheet.toDataURL('image/webp',.91).split(',')[1];
              }
              done();
            }catch(e){fail(e);}
          }));
          return image;
        };
      },{site,sequence,visit});

      if((sequence||mode==='portrait')&&(site==='bf'||visit))await page.route('**/js/app.js*',async route=>{
        const response=await route.fetch(),source=await response.text();
        const body=source.replace("Object.defineProperty(window,'cajasExplorer'",
          "window.bloomQA={camera,scene,flowers,world,fieldCamera};Object.defineProperty(window,'cajasExplorer'");
        await route.fulfill({response,body});
      });
      await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
      await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
      const read=()=>page.evaluate(()=>{
        const s=cajasExplorer.getState();
        return {renderer:s.renderer,triangles:s.triangles,draws:s.drawCalls,
          zoom:window.bloomQA?.fieldCamera?.active?document.getElementById('photo-zoom-value').textContent:
            cajasExplorer.getHabitat()?.zoom??document.getElementById('photo-zoom-value').textContent,
          focus:document.getElementById('focus-caption').innerText};
      });
      const advance=n=>page.evaluate(n=>window.nextFrame(n),n);
      const field=['reed','bf','bat','meadow'].includes(site);
      const canvas=field?'#world-canvas':site==='trout'?'#fish-view':site==='caller'?'#close-up canvas[role="img"]':'#close-up canvas';
      await page.locator(canvas).waitFor({timeout:15000});
      await advance(16);
      await page.waitForTimeout(500);
      const capture=async(id,n)=>{
        const bytes=await page.evaluate(async ({canvas,n,field})=>{
          if(field)return await window.nextFrame(n,true);
          await window.nextFrame(n,false);
          const c=document.querySelector(canvas),copy=document.createElement('canvas');
          copy.width=Math.min(1080,c.width);
          copy.height=c.height*copy.width/c.width;
          copy.getContext('2d').drawImage(c,0,0,copy.width,copy.height);
          return copy.toDataURL('image/webp',.88).split(',')[1];
        },{canvas,n,field});
        await writeFile(dir+'/'+stage+'-'+site+'-'+id+'.webp',Buffer.from(bytes,'base64'));
        const state=await read();
        if(software&&state.renderer==='webgl')throw Error('Expected compatibility path');
        console.log(site,id,state.renderer,state.triangles,state.draws,state.zoom,state.focus);
      };
      if(sequence){
        let steps;
        if(site==='bf'){
          for(let j=0;j<8;j++)await page.keyboard.press('=');
          if(mode==='steady')for(let j=0;j<4;j++)await page.keyboard.press('ArrowLeft');
          steps=visit?[5,9,8,6,6,5,12,15,12,5,8,13,12,11,10,8,7,22]:mode==='steady'?[35,12,12,12,8,6,6,8,8]:[12,6,6,6,5,6,6,6,15];
        }else if(site==='amp'){
          // t=1.9 initially and the first crossing lands at t=8.
          if(mode==='steady')await page.locator('#close-up button[aria-keyshortcuts="Space"]').click();
          steps=[mode==='steady'?91:76,14,15,8,4,3,2,3,6];
        }else if(site==='meadow'||site==='bat'){
          await page.keyboard.press('p');await advance(3);
          const z=site==='bat'?6:24;
          await page.locator('[data-photo-zoom="'+z+'"]').evaluate(el=>el.click());
          steps=visit?[5,26,42,40,36,6,4,6,8,11,12,11,9,8,5,5,9,30]:site==='bat'?[10,1,1,1,1,1,1,1,1]:[10,4,4,4,4,4,4,4,4];
        }else throw Error('Sequence requires bf, amp, bat or meadow');
        const tile=await page.evaluate(async({steps,canvas,field,site})=>{
          const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
          const w=steps.length>9?385:440,h=Math.round(w*564/900);
          sheet.width=3*w;sheet.height=steps.length/3*h;
          ctx.fillStyle='#142623';ctx.fillRect(0,0,sheet.width,sheet.height);
          ctx.imageSmoothingQuality='high';
          const bounds=[];
          if(window.bloomQA&&site==='bf'){
            const {camera,scene}=bloomQA,point=camera.position.clone();
            let hi=-1,lo=1,clipped=0,frames=0;
            window.measureBounds=()=>{
              let outside=false;
              const m=scene.getObjectByName('Flower visitors').children[0];
              m.traverseVisible(o=>{
                if(!o.isMesh)return;
                for(let i=0;i<o.geometry.attributes.position.count;i++){
                  o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld).project(camera);
                  lo=Math.min(lo,point.y);hi=Math.max(hi,point.y);
                  if(Math.max(Math.abs(point.x),Math.abs(point.y))>1)outside=true;
                }
              });
              clipped+=Number(outside);frames++;
              window.range={lo,hi,clipped,frames};
            };
          }
          for(const [i,n] of steps.entries()){
            const bytes=await window.nextFrame(n,field);
            let source=document.querySelector(canvas);
            if(field){source=new Image();source.src='data:image/webp;base64,'+bytes;await source.decode();}
            ctx.drawImage(source,(i%3)*w,Math.floor(i/3)*h,w-1,h-1);
            if(window.bloomQA&&site==='meadow'){
              const {world,camera}=bloomQA;
              const x=Array.from(world.valleyFauna.photoTargets()).find(r=>r.species.id==='red-bumblebee');
              const host=world.valleyForest.prepare().meadow[0],p=host.flowers[0];
              if(!x)throw Error('Missing meadow worker');
              const m=x.animal.model.group,v=camera.position.clone();
              let peak=-1,low=1;
              m.traverseVisible(o=>{
                if(!o.isMesh)return;
                for(let j=0;j<o.geometry.attributes.position.count;j++){
                  o.getVertexPosition(j,v).applyMatrix4(o.matrixWorld).project(camera);
                  peak=Math.max(v.y,peak);low=Math.min(v.y,low);
                }
              });
              if(!i)bounds.push([host.turn,m.scale.x]);
              bounds.push([x.activity,+x.animal.time.toFixed(3),+low.toFixed(3),+peak.toFixed(3)]);
            }else if(window.bloomQA){
              const {camera,flowers,scene,world}=bloomQA;
              const v=camera.position.clone();
              let min=1,max=-1,left=1,right=-1;
              scene.getObjectByName('Flower visitors').children[0].traverseVisible(m=>{
                if(!m.isMesh)return;
                for(let k=0;k<m.geometry.attributes.position.count;k++){
                  m.getVertexPosition(k,v).applyMatrix4(m.matrixWorld).project(camera);
                  min=Math.min(min,v.y);max=Math.max(max,v.y);
                  left=Math.min(left,v.x);right=Math.max(right,v.x);
                }
              });
              const site=flowers.site;
              const plant=world.wildFlora.visible.find(s=>s.x===site.x&&s.z===site.z);
              const mouth=scene.getObjectByName('Flower visitors').children[1+flowers.target*2].position;
              let gap=Infinity;
              if(plant?.mesh?.isInstancedMesh){
                const m=plant.mesh,p=m.geometry.attributes.position;
                const mat=camera.matrixWorld.clone();
                m.getMatrixAt(plant.instance,mat);
                for(let j=0;j<p.count;j++){
                  v.fromBufferAttribute(p,j).applyMatrix4(mat);
                  gap=Math.min(gap,v.distanceToSquared(mouth));
                }
              }
              if(!i)bounds.push([site.form.id,site.form.variant,site.turn,site.scale]);
              bounds.push([flowers.action,flowers.target,...[left,right,min,max].map(x=>+x.toFixed(3)),
                plant?.mesh?.name??'absent',+(Math.sqrt(gap)*1000).toFixed(2),
                plant?.mesh?.geometry?.attributes.position.count,
                +((mouth.y-site.y)/site.scale/site.form.side).toFixed(4),plant?.instance]);
            }
          }
          if(window.range)bounds.push(window.range);
          window.wingBounds=bounds;
          return sheet.toDataURL('image/webp',.92).split(',')[1];
        },{steps,canvas,field,site});
        await writeFile(dir+'/'+stage+'-'+site+'-'+mode+'.webp',Buffer.from(tile,'base64'));
        console.log(site,mode,steps,await read(),await page.evaluate(()=>window.wingBounds));
      }else if(site==='bf'&&mode==='portrait'){
        const turns=Number(process.env.IRIS_TURN??10);
        for(let i=0;i<5;i++)await page.keyboard.press('ArrowDown');
        for(let i=0;i<Math.abs(turns);i++)await page.keyboard.press(turns<0?'ArrowLeft':'ArrowRight');
        for(let i=0;i<8;i++)await page.keyboard.press('=');
        await advance(81);
        await page.keyboard.press('p');
        await advance(3);
        // Aim at the middle of the gap between the proboscis and head.
        // Use the same screen-point mechanism as a tap through the finder.
        console.log('portrait',await page.evaluate(()=>{
          const {camera,flowers,scene,fieldCamera}=bloomQA;
          const target=scene.getObjectByName('Flower visitors').children[1+flowers.target*2];
          const point=target.position.clone().lerp(flowers.position,.22);
          const v=point.clone().project(camera);
          const rect=document.querySelector('#world-canvas').getBoundingClientRect();
          fieldCamera.aimAt(rect.left+(1+v.x)*rect.width/2,rect.top+(1-v.y)*rect.height/2);
          // A tap can snap to a labelled plant. Use two short pan gestures
          // to frame the feeding tube at this magnification.
          for(let j=0;j<3;j++){
            const n=point.clone().project(camera);
            fieldCamera.panPixels(n.x*rect.width/2,-n.y*rect.height/2);
          }
          return [flowers.site.form.id,flowers.action,v.toArray()];
        }));
        for(const z of [3,6,12,24]){
          await page.locator('[data-photo-zoom="'+z+'"]').evaluate(el=>el.click());
          await capture('portrait-'+z+'x',4);
        }
      }else if(site==='reed'){
        for(const z of (software?[24]:[6,12,24])){
          await page.locator('[data-photo-zoom="'+z+'"]').evaluate(el=>el.click());
          await capture(z+'x',9);
        }
      }else if(site==='bf'){
        console.log(await page.locator('#habitat-site').innerText());
        await capture('nearby',44);
        for(let j=0;j<7;j++){
          if(await page.evaluate(()=>window.cajasExplorer.getHabitat()?.patch?.visits))break;
          await advance(18);
        }
        console.log(await page.evaluate(()=>window.cajasExplorer.getHabitat()?.patch?.visits));
        await capture('feeding',5);
        for(let j=0;j<8;j++)await page.keyboard.press('=');
        await capture('max',6);
        console.log(await page.evaluate(()=>window.cajasExplorer.getHabitat()?.zoom));
        for(let i=0;i<4;i++)await page.keyboard.press('ArrowDown');
        for(let i=0;i<4;i++)await page.keyboard.press('ArrowLeft');
        await capture('angled',6);
      }else if(site==='life'){
        const ids=['rainbow-trout','prenadilla','andesiops','helicopsyche','potamogeton','daphnia','bosmina','boeckella'];
        for(const id of ids){
          await capture(id,2);
          console.log(id,await page.locator('#close-up canvas').getAttribute('aria-label'));
          if(id!==ids.at(-1))await page.getByRole('button',{name:'Next clue'}).click();
        }
      }else if(site==='amp'){
        await capture('rest',2);
        await page.locator('#close-up button[aria-keyshortcuts="Space"]').click();
        await capture('swimming',98);
      }else if(site==='trout'){
        const state=()=>page.evaluate(()=>window.cajasExplorer.getFishing());
        const wait=async phase=>{
          for(let n=0;n<140;n++){
            const s=await state();
            if(s.phase===phase)return;
            if(s.phase==='miss')throw Error('Miss '+s.reason);
            await advance(3);
          }
          throw Error('Waiting for '+phase+', found '+(await state()).phase);
        };
        for(let lane=0;lane<2;lane++){
          await wait('aim');
          if(lane)await page.locator('#fish-lanes button').last().click();
          await page.locator('#fish-action').focus();
          await page.keyboard.press('Space');await wait('bite');
          await page.keyboard.down('Space');
          let held=true;
          for(let i=0;i<130;i++){
            await advance(3);
            const {phase,ease}=await state();
            if(phase!=='fight')break;
            if(ease===held){
              if(held)await page.keyboard.up('Space');else await page.keyboard.down('Space');
              held=!held;
            }
          }
          if(held)await page.keyboard.up('Space');
          await wait('landed');
          await capture((await state()).kind,3);
          await page.keyboard.press('Space');
          if(!lane){
            await wait('spot');
            while((await state()).time<.85)await advance(2);
            await page.keyboard.press('Space');await wait('portrait');
            await capture('prenadilla',2);
            await page.keyboard.press('Space');
          }
        }
      }else await capture('view',29);
      if(problems.length)throw Error(problems.join('\n'));
    }catch(e){
      console.error(site,problems.slice(0,4),e.message);
      await page.screenshot({path:dir+'/'+stage+'-'+site+'-error.jpg',quality:80});
      process.exitCode=1;break;
    }finally{await page.close()}
  }
}finally{await browser.close()}
