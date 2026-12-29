// Matched real Free Explore frames, not a reconstructed habitat. Only the
// private browser context receives fixed seed/time and a stepped game clock.
import {flowerFlight} from './flower-flight.mjs';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='current',sites='fruit,epiphyte,nectar,stream,coati,pasture,shade,bark',dest='output/naturalist',mode='plate']=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(stage==='before'?'/before':stage==='control'?'/control':'')+'/experiments/flight/';
const dir=resolve(dest);
await mkdir(dir,{recursive:true});
const clip=mode==='motion';
const clipOptions=clip?JSON.parse(process.env.FLOWER_FLIGHT||'{}'):{};
const wall=mode==='timing';
const layers=mode==='layers'||mode==='grass';
const software=mode==='software';
const width=1280,height=800;
const options={channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache',software?'--disable-webgl':'--use-angle=metal']};
const browser=await chromium.launch(options);
try{
  for(const name of sites.split(',')){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:clip?'no-preference':'reduce'});
    const problems=[];
    page.on('pageerror',e=>problems.push(e.message));
    page.on('response',r=>{if(r.status()>=400)problems.push(r.status()+' '+r.url())});
    page.on('console',m=>{if(m.type()==='error')problems.push(m.text().slice(0,1150))});
    try{
      const [site,plant]=name.split('.');
      const trail=['leaves','turf','flowers','dusk','bark','mist','thicket','ridge','shallows'].includes(site)?'illincocha':'llaviucu-valley';
      const shrub=site==='shrub';
      const query=shrub?'notebook=plant:'+plant:site==='polylepis'?'practice=polylepis&walkView=first':'watch='+trail+'&site='+site+(plant?'&view=plant:'+plant:'');
      const url=root+'?'+query;
      // From revision d0654fa only the orchid had a fixed flower aim. For
      // this one comparison align both visits to the present bromeliad tip.
      const matchedAim=site==='epiphyte'&&plant==='bromeliad'&&!wall;
      if(matchedAim&&['control','before'].includes(stage)){
        await page.route('**/js/llaviucu/forest-plan.js*',async route=>{
          const response=await route.fetch();
          const code=await response.text();
          const line="if(id==='orchid')host.aim=plant.aim=plant.flowers[0];";
          const body=code.replace(line,line+"if(id==='bromeliad')plant.aim=plant.flowers[0];");
          await route.fulfill({response,body});
        });
      }
      if(shrub&&!wall&&(!clip||clipOptions.match)&&mode!=='bloom'&&!['before','control'].includes(stage)){
        // The notebook tries several openings and selects the clearest.
        // Reuse that decision from the control even if new leaves would
        // cause it to choose another angle. Retain the living scene.
        const match=JSON.parse(await readFile(dir+'/'+(clipOptions.match??'control')+'-'+name+'.json','utf8'));
        const {yaw,pitch}=match.frames[0];
        const pose=JSON.stringify({yaw,pitch,eye:match.target.eye});
        await page.route('**/js/field-camera.js*',async route=>{
          const response=await route.fetch();
          const body=(await response.text()).replace('function findOpeningAngle() {',
            'function findOpeningAngle() { if(view.studyId?.startsWith("plant:")){'+
            'const pose='+pose+';view.openingTarget=null;view.position.fromArray(pose.eye);'+
            'view.heading=pose.yaw;view.pitch=pose.pitch;view.offset.copy(view.position).sub(view.anchor);'+
            'apply();redraw();return;}');
          await route.fulfill({response,body});
        });
      }
      {
        // Record the actual eye for ordinary visits too. The pilot can
        // be several metres from the viewfinder on a guided approach.
        // Test handles exist in this isolated Playwright context only. Read
        // actual tree positions, then point the game's own tripod at one.
        for(const name of ['world','app'])await page.route('**/js/'+name+'.js*',async route=>{
          const response=await route.fetch();
          const code=await response.text();
          const body=name==='world'
            ?code.replace('const fieldCandidates = [];','const fieldCandidates = []; window.localRoots=()=>fieldCandidates;')
            :code.replace("Object.defineProperty(window,'cajasExplorer'", "window.localView={camera,fieldCamera,world,scene,renderer,focusedAnimal,wildlife,updateWildlife,study:()=>birdStudy}; Object.defineProperty(window,'cajasExplorer'");
          await route.fulfill({response,body});
        });
      }
      await page.addInitScript(({wall})=>{
        localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
        let seed=82943;
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
        window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
        if(wall)return;
        const real=window.requestAnimationFrame.bind(window);
        let frame=0,waiter,t=1000;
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
              draw(t);frame++;
              t=window.motionFPS?t+1000/window.motionFPS:1000+frame*1000/60;
              if(i===n-1&&capture){
                const c=document.querySelector('#world-canvas');
                if(document.hidden)throw Error('Capture tab went to background');
                const sheet=document.createElement('canvas');
                sheet.width=c.width;sheet.height=c.height;
                sheet.getContext('2d').drawImage(c,0,0);
                image=(capture==='jpeg'?sheet.toDataURL('image/jpeg',.968):sheet.toDataURL('image/webp',.91)).split(',')[1];
              }
              done();
            }catch(e){fail(e);}
          }));
          return image;
        };
      },{wall});

      if(mode==='visit'){
        // The lab's ordinary Hover action chooses both a plant and a flower.
        // Pick the same two from the live options on each run. All movement,
        // posture, bloom, camera and journal logic stays in the game.
        await page.route('**/js/wildlife.js*',async route=>{
          const response=await route.fetch();
          const body=(await response.text()).replace('const pick = list => list[Math.floor(Math.random() * list.length)];',
            'const pick = list => { const v=list[Math.floor(Math.random() * list.length)];'+
            'return window.selectedSpray && list.includes(window.selectedSpray)?window.selectedSpray:'+
            'window.selectedBell && list.includes(window.selectedBell)?window.selectedBell:v; };');
          await route.fulfill({response,body});
        });
      }

      if(mode==='turf-check'){
        await page.route('**/js/hydrology/hummocks.js*',async route=>{
          const response=await route.fetch();
          const body=(await response.text()).replace('parent.add(display);',
            'parent.add(display);window.turfPair={mesh,display};');
          await route.fulfill({response,body});
        });
      }
      if(mode==='inspect-light'){
        await page.route('**/js/habitat-optics.js*',async route=>{
          const response=await route.fetch();
          const body=(await response.text()).replace('renderer.render(scene,camera);',`renderer.render(scene,camera);
            if(window.naturalistInspect){
              const notes=[];
              const read=(name)=>{
                const pixels=new Uint16Array(4*w*h);
                renderer.readRenderTargetPixels(view,0,0,w,h,pixels);
                let count=0,coords=[];
                for(let k=0;k<pixels.length;k+=4)if([0,1,2].some(i=>(pixels[k+i]&31744)===31744)){
                  if(count<5)coords.push([k/4%w,h-1-Math.floor(k/4/w),pixels[k],pixels[k+1],pixels[k+2]]);count++;
                }
                notes.push({name,count,coords});
              };
              read('view');
              const probe=[];
              scene.traverseVisible(o=>{if(o.isMesh)probe.push(o)});
              let set=probe;
              while(set.length>1&&notes[0].count){
                const half=Math.ceil(set.length/2),off=set.slice(0,half);
                for(const m of off)m.visible=false;
                renderer.render(scene,camera);read('bisect'+half);
                for(const m of off)m.visible=true;
                const q=notes.at(-1),pt=notes[0].coords[0];
                set=q.coords.some(b=>b[0]===pt[0]&&b[1]===pt[1])?set.slice(half):off;
              }
              if(set.length===1){
                const obj=set[0],names=[];
                for(let o=obj;o;o=o.parent)names.unshift(o.name||o.type);
                obj.visible=false;renderer.render(scene,camera);read(names.join(' – ')+' ('+Object.keys(obj.geometry.attributes).join(',')+')');
                obj.visible=true;
              }
              const p=window.localView.study()?.plant;
              if(p){
                p.visible=false;renderer.render(scene,camera);read('hidden');p.visible=true;
                const save=p.material;
                p.material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9});
                renderer.render(scene,camera);read('stock');p.material.dispose();
                p.material=save;
                const band=p.geometry.attributes.lamina;
                const copy=band.array.slice();band.array.fill(0);band.needsUpdate=true;
                renderer.render(scene,camera);read('noBand');band.array.set(copy);band.needsUpdate=true;
                renderer.render(scene,camera);read('restored');
              }
              window.naturalistReport=notes;
              window.naturalistInspect=false;
            }`);
          await route.fulfill({response,body});
        });
      }

      await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
      await page.bringToFront();
      // Do not hold the shared capture queue for the whole loading
      // timeout if a module failed during page navigation.
      if(problems.length)throw Error(problems.join('\n'));
      await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
      const read=()=>page.evaluate(()=>{const e=cajasExplorer,s=e.getState(),l=e.getLlaviucu();return {
        xyz:window.localView?.camera.position.toArray()??[s.x,s.y,s.z],yaw:e.getView().yaw,pitch:e.getView().pitch,renderer:s.renderer,buffer:s.buffer,
        triangles:s.triangles,draws:s.drawCalls,stand:l&&{instances:l.instances,draws:l.draws,triangles:l.triangles,inspection:l.inspection},
        zoom:document.getElementById('photo-zoom-value').textContent,focus:document.getElementById('focus-caption').innerText,
        portrait:window.localView?.fieldCamera?.portrait?
          (({focus,band,amount})=>({focus,band,amount}))(window.localView.fieldCamera.portrait):null,
        distance:window.localView?.fieldCamera?.focusDistance?.(),hour:e.getWeather()?.hour,illincocha:e.getIllincocha?.()?.inspection,paper:s.renderSettings.nearbyVegetation?.paperwood
      }});
      const advance=n=>page.evaluate(n=>window.nextFrame(n),n);
      const result={query,seed:82943,mode,stage,matchedAim,frames:[]};
      const shot=async(label,n)=>{
        const path=dir+'/'+stage+'-'+name+'-'+label;
        if(wall){
          const times=await page.evaluate(async()=>{
            const t=[];await new Promise(done=>{
              function sample(time){t.push(time);if(t.length<162)requestAnimationFrame(sample);else done();}
              requestAnimationFrame(sample);
            });return t.slice(42).map((a,i)=>+(a-t[41+i]).toFixed(3));
          });
          const sorted=times.slice().sort((a,b)=>a-b);
          const mean=times.reduce((a,b)=>a+b)/times.length;
          result.frames.push({label,...await read(),fps:+(1000/mean).toFixed(1),p50:sorted[59],p95:sorted[113],times});
        }else{
          const bytes=await page.evaluate(n=>window.nextFrame(n,true),n);
          await writeFile(path+'.webp',Buffer.from(bytes,'base64'));
          const frame={label,...await read()};
          if(/^\d+x$/.test(label)&&frame.zoom!==label.replace('x','×'))throw Error('Zoom did not settle at '+label+' (read '+frame.zoom+')');
          result.frames.push(frame);
          if(mode==='turf-check'){
            const stat=frame.hummocks=await page.evaluate(()=>{
              const {scene,camera,renderer}=localView;
              const {mesh,display}=turfPair;
              const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
              const sample=()=>{
                renderer.render(scene,camera);
                const a=new Uint8Array(w*h*4);
                gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
                return a;
              };
              const compact=sample();
              // Render both alternatives in precisely the same sort slot,
              // after ordinary view selection. Keep the actual matrices and
              // colours. Avoid changing gameplay or advancing the simulation.
              // The full source has never had a WebGL upload. Write its
              // instances into the same live attributes before traversal.
              const count=display.count;
              const attributes=['instanceMatrix','instanceColor'];
              const back=attributes.map(key=>display[key].array.slice());
              function fill(data,n){
                display.count=n;
                for(const [i,key] of attributes.entries()){
                  const a=display[key];
                  a.array.set(data[i]);
                  a.clearUpdateRanges();
                  a.needsUpdate=true;
                }
              }
              let full;
              try{
                fill(attributes.map(key=>mesh[key].array),mesh.count);
                full=sample();
              }finally{fill(back,count);}
              const again=sample();
              let difference=0,max=0,big=0,temporal=0;
              for(let i=0;i<full.length;i++){
                const d=Math.abs(full[i]-compact[i]);
                if(d){difference++;max=Math.max(max,d);if(d>3)big++;}
                if(compact[i]!==again[i])temporal++;
              }
              return {roots:mesh.count,shown:display.count,difference,max,big,temporal};
            });
            console.log(name,label,JSON.stringify(stat));
          }
          if(mode==='breakdown'){
            frame.submissions=await page.evaluate(async()=>{
              const {renderer,camera}=window.localView;
              const original=renderer.renderBufferDirect;
              const list=[];
              renderer.renderBufferDirect=function(cam,scene,geometry,material,object,group){
                const {calls,triangles}=this.info.render;
                const r=original.apply(this,arguments);
                if(cam===camera&&this.info.render.calls>calls){
                  const names=[];
                  for(let x=object;x;x=x.parent)if(x.name)names.unshift(x.name);
                  const count=geometry.isInstancedBufferGeometry?geometry.instanceCount:object.count??1;
                  list.push({name:names.join('/')||object.type,shader:material.name||material.type,
                    count,triangles:this.info.render.triangles-triangles});
                }
                return r;
              };
              try{await window.nextFrame(1);}finally{renderer.renderBufferDirect=original;}
              return list.sort((a,b)=>b.triangles-a.triangles).slice(0,60);
            });
          }
          if(layers&&label===(mode==='grass'?'24x':'12x')){
            const details=await page.evaluate(mode=>{
              const {world,camera,scene,renderer,focusedAnimal}=window.localView;
              const log=[],nodes=[];
              const stamp=o=>{
                const parts=[o.name||o.type];
                for(let q=o.parent;q;q=q.parent)if(q.name)parts.unshift(q.name);
                return parts.join(' / ');
              };
              scene.traverseVisible(o=>{
                if(!o.isMesh)return;
                const g=o.geometry;
                if(!o.frustumCulled||o.count===undefined||o.count>0){
                  const n=g.isInstancedBufferGeometry?g.instanceCount:o.count??1;
                  nodes.push({o,name:stamp(o),tri:Math.round(n*Math.min(g.index?.count??g.attributes.position.count,g.drawRange.count)/3),n});
                }
              });
              const c=renderer.domElement;
              const canv=document.createElement('canvas');
              canv.width=832;canv.height=520;
              const g=canv.getContext('2d');
              for(const [k,filter] of mode==='grass'?[
                ['fans',/Páramo tufts|Young tussocks/],['hummocks',/Peat hummocks/],['tussock',/Close tussocks/],
                ['meadow',/Windblown grass|Meadow seed/],['fine',/Meadow shoots|Threadlike grasses|Wetland rushes/],
                ['cards',/Hillside grass|ground plants|Shore tussocks|Wild páramo/]
              ]:[['blades',/blade|tussock|tuft|shoots|grass|seed head|rush|flowering|páramo|meadow/i],
                ['flora',/flower|flora|plant|llaviucu|cushion|mire|turf|moss|peat|botanic|epiphyte|fern/i],['stone',/outcrop|crag|rock|boulder|stone|lodgement|bedrock/i]]){
                const hidden=nodes.filter(q=>filter.test(q.name)).map(({o})=>[o,o.layers.mask]);
                for(const [o] of hidden)o.layers.mask=0;
                renderer.render(scene,camera);
                g.drawImage(c,0,0,canv.width,canv.height);
                log.push([k,canv.toDataURL('image/webp',.88).split(',')[1]]);
                for(const [o,m] of hidden)o.layers.mask=m;
              }
              const subject=focusedAnimal();
              return {log,summary:world.vegetation.batches().filter(b=>b.submitted),target:subject?.kind==='portrait'?subject:subject?.kind,
                visible:nodes.map(({name,tri,n})=>({name,tri,n})).filter(m=>m.n>1).sort((a,b)=>b.tri-a.tri).slice(0,36)};
            },mode);
            for(const [k,image] of details.log)await writeFile(path+'-without-'+k+'.webp',Buffer.from(image,'base64'));
            const {summary,visible,target}=details;result.layers={summary,visible,target};
          }
          if(mode==='ui'&&(label==='walk'||label==='12x'))await page.screenshot({path:path+'.jpg',quality:90});
        }
      };
      if(!wall){await advance(24);await page.waitForTimeout(320);}
      if(shrub){
        await page.locator('#notebook-entry').waitFor();
        await page.locator('#notebook-watch').click();
        if(!wall)await advance(22);
        const active=await page.evaluate(()=>cajasExplorer.getBirds().study);
        if(active!==('plant:'+plant))throw Error('Guide could not find '+plant);
        if(mode==='inspect-light'){
          await advance(16);
          await page.evaluate(()=>window.naturalistInspect=true);
          await shot('finder',1);
          result.light=await page.evaluate(()=>window.naturalistReport);
          console.log(JSON.stringify(result.light));
        }else await shot('finder',17);
        if(!wall){
          result.target=await page.evaluate(id=>{
            const {camera,fieldCamera,study}=window.localView;
            const {target,plant:p}=study();
            const home=target.home?.shrubs?.find(s=>s.mesh===p);
            let at;
            if(home){
              // The nearest accessible mouth in front of the crown.
              at=home.flowers.slice().sort((a,b)=>camera.position.distanceTo(a)-camera.position.distanceTo(b))[0];
            }else{
              const heights={'miconia-salicifolia':1.64,'viburnum-triphyllum':2.08,'hesperomeles-obtusifolia':1.22};
              if(!heights[id])throw Error('Missing flower stations for '+id);
              // End of the first fertile shoot beyond the bare perch.
              at=p.localToWorld(camera.position.clone().set(.416,heights[id]-(id==='viburnum-triphyllum'?.006:.049),.003));
            }
            const ray=at.clone().sub(camera.position).normalize();
            const heading=Math.atan2(ray.x,-ray.z),pitch=Math.asin(ray.y);
            fieldCamera.setZoom(1);
            fieldCamera.turn(heading+camera.rotation.y,pitch-camera.rotation.x);
            return {point:at.toArray(),eye:camera.position.toArray(),heading,pitch,root:p.position.toArray(),name:p.name};
          },plant);
          if(!clip && mode!=='bloom'&&!['before','control'].includes(stage)){
            const ref=JSON.parse(await readFile(dir+'/control-'+name+'.json','utf8'));
            for(const key of ['eye','root','point'])if(result.target[key].some((x,i)=>Math.abs(x-ref.target[key][i])>.0001))
              throw Error('Mismatched shrub '+key);
          }
          if(mode==='visit'||mode==='bloom'){
            result.visit=await page.evaluate(async({index,aim,automatic})=>{
              const {study,updateWildlife,wildlife,camera,fieldCamera}=window.localView;
              const {target:b,plant:p}=study();
              const active=b.home.shrubs.filter(s=>!s.cut);
              const home=active.find(s=>s.mesh===p);
              const options=home.flowers.map((at,i)=>{
                const d=camera.position.distanceTo(at);
                const a=home.axes?.[i]??at.clone().sub(p.position).setY(-.21).normalize();
                const dot=a.dot(camera.position.clone().sub(at).normalize());
                return {i,d,dot,merit:d+.33*Math.abs(dot-.55)};
              });
              let at=index??options.slice().sort((a,b)=>a.merit-b.merit)[0].i;
              if(automatic){
                // Allow the first natural action to run. Do not set a
                // target or call the behaviour trigger in this mode.
                for(let i=0;b.mode==='perch'&&i<110;i++)updateWildlife(1/60);
                at=home.flowers.indexOf(b.target?.flower);
                if(at<0)throw Error('First visit missed the watched shrub');
              }else{
                window.selectedSpray=home;window.selectedBell=home.flowers[at];
                try{
                  if(!wildlife.trigger(b,'hover'))throw Error('No flower flight for '+b.kind);
                }finally{window.selectedSpray=window.selectedBell=null}
              }
              const {flower,shrub}=b.target;
              if(shrub!==home || home.flowers[at]!==flower)throw Error('Probe missed selected flower');
              let i=0;
              while(b.mode!=='hover' && i++<440)updateWildlife(1/60);
              if(b.mode!=='hover')throw Error('No hover');
              const axis=home.axes?.[at];
              const extent=(automatic?.48:.61)*b.sp.probe.reach;
              const center=aim?flower.clone().fromArray(aim):flower.clone().addScaledVector(axis,extent);
              const ray=center.clone().sub(camera.position).normalize();
              fieldCamera.setZoom(1);
              fieldCamera.turn(Math.atan2(ray.x,-ray.z)+camera.rotation.y,Math.asin(ray.y)-camera.rotation.x);
              return {bird:b.kind,from:home.flowers.indexOf(flower),index:at,aim:center.toArray(),flower:flower.toArray(),options};
            },['before','control'].includes(stage)?
              JSON.parse(await readFile(dir+'/visit-'+name+'.json','utf8')).visit:{automatic:mode==='bloom'});
            console.log('Visit',result.visit.bird,result.visit.index,result.visit.aim);
          }
        }
      }else await shot('walk',18);
      if(clip&&shrub){
        result.clip=await flowerFlight(page,dir+'/'+stage+'-'+name,plant,clipOptions);
        console.log(result.clip);
      }else if(!['mist','ridge'].includes(site)){
        await page.locator('#world-canvas').focus();
        if(!shrub)await page.keyboard.press('p');
        if(!wall)await advance(3);
        await page.locator('#photo-shutter').waitFor({timeout:10000});
        if(site==='polylepis'&&!wall){
          result.tripods=await page.evaluate(()=>{
            const {camera,fieldCamera,world}=window.localView;
            const eye=camera.position.clone();
            const aims=window.localRoots().filter(q=>q.habit<3).map(q=>{
              const pt=eye.clone().set(...(q.habit===2?[-.42,.15,.11]:[.025,.254,.025])).applyMatrix4(q.matrix);
              const ray=pt.clone().sub(eye),dist=ray.length();
              let gap=Infinity;
              for(let j=1;j<12;j++){
                const p=eye.clone().lerp(pt,j/12);
                gap=Math.min(gap,p.y-world.sampleHeight(p.x,p.z));
              }
              ray.normalize();
              const heading=Math.atan2(ray.x,-ray.z),pitch=Math.asin(ray.y);
              return {xyz:pt.toArray(),habit:q.habit,heading,pitch,gap,dist,h:q.matrix.elements[5],root:[q.x,q.y,q.z]};
            }).filter(q=>q.dist>3&&q.dist<31&&q.gap>.19).sort((a,b)=>a.dist-b.dist);
            window.aimRoot=i=>{
              const q=aims[i];
              fieldCamera.setZoom(1);
              fieldCamera.turn(q.heading+camera.rotation.y,q.pitch-camera.rotation.x);
            };
            return aims.slice(0,14);
          });
          if(!result.tripods.length)throw Error('No unobstructed tree in camera range');
          const k=Number(plant??0);
          await page.evaluate(i=>window.aimRoot(i),k);
          await advance(15);
          await page.waitForTimeout(225);
          await shot('tree',6);
          if(mode==='scan'){
            for(let i=0;i<Math.min(10,result.tripods.length);i++){
              await page.evaluate(i=>window.aimRoot(i),i);
              await page.locator('[data-photo-zoom="6"]').evaluate(el=>el.click());
              await advance(6);
              await page.waitForTimeout(160);
              await shot('site'+i,15);
            }
            await page.evaluate(i=>window.aimRoot(i),k);
          }
        }
        if(mode==='visit'||mode==='bloom'){
          for(const [time,z] of [[.065,6],[.254,12],[.539,12],[.673,24]]){
            await page.locator('[data-photo-zoom="'+z+'"]').evaluate(el=>el.click());
            await page.evaluate(t=>{
              const {study,updateWildlife}=window.localView;
              for(let i=0;study().target.actT<t&&i<90;i++)updateWildlife(1/60);
            },time);
            const label='t'+Math.round(time*1000);
            await shot(label,5);
            result.frames.at(-1).actT=await page.evaluate(()=>localView.study().target.actT);
            if(z===24){
              if(mode==='bloom'){
                await page.locator('[data-photo-zoom="12"]').evaluate(el=>el.click());
                await advance(6);
              }
              await page.keyboard.press('Space');
              await page.waitForFunction(()=>document.getElementById('camera-count').innerText==='1/500',null,{timeout:8000});
              result.notebook=await page.evaluate(async()=>{
                const {listPhotos,notebookIds}=await import('./js/photo-storage.js');
                const [photo]=await listPhotos();
                return {ids:[...await notebookIds()],zoom:photo.zoom,subjects:photo.subjects};
              });
              console.log('Photo',result.notebook.ids);
              await page.screenshot({path:dir+'/'+stage+'-'+name+'-photo.jpg',quality:90});
            }
          }
        }else for(const zoom of wall?[12]:[6,12,24]){
          await page.locator('[data-photo-zoom="'+zoom+'"]').evaluate(el=>el.click());
          await shot(zoom+'x',mode==='portraits'||mode==='settled'?19:8);
          if((shrub&&zoom===24&&mode==='record')||(zoom===24&&mode==='portraits')){
            await page.keyboard.press('Space');
            await page.waitForFunction(()=>document.getElementById('camera-count').innerText==='1/500',null,{timeout:7000});
            const notes=await page.evaluate(async()=>{
              const {listPhotos,notebookIds}=await import('./js/photo-storage.js');
              const [photo]=await listPhotos();
              return {ids:[...await notebookIds()],zoom:photo.zoom,subjects:photo.subjects};
            });
            result.notebook=notes;
            console.log('Shutter',notes.ids,notes.zoom,notes.subjects?.map(s=>s.stars));
            await page.screenshot({path:dir+'/'+stage+'-'+name+'-photo.jpg',quality:90});
            if(shrub&&!notes.ids.includes('plant:'+plant))problems.push('Close crop did not record '+plant);
          }
        }
      }
      await writeFile(dir+'/'+stage+'-'+name+'.json',JSON.stringify(result,null,2)+'\n');
      console.log(name,result.frames.map(f=>[f.label,f.triangles,f.draws,f.stand?.triangles,f.fps??f.focus]));
      if(problems.length)throw Error(problems.join('\n'));
    }catch(e){
      await writeFile(dir+'/'+stage+'-'+name+'-error.txt',[...problems,e.message].join('\n'));
      console.error(name,problems.slice(0,4),e.message);
      await page.screenshot({path:dir+'/'+stage+'-'+name+'-error.jpg',quality:80});
      process.exitCode=1;break;
    }finally{await page.close()}
  }
}finally{await browser.close()}
