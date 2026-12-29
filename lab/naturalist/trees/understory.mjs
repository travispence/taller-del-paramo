import {boughRays} from './bough-rays.mjs';
// Reproduce feeding frames and classify the contributing geometry in a
// private browser context. Instrumented masks never reach the shipping game.
import {createRequire} from 'node:module';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {homedir} from 'node:os';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||
  homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='candidate',list='nectar,fruit',folder='.',mode='compare',seed='82943',month='12']=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal','--mute-audio']});
try{
  for(const key of list.split(',')){
    const [site,plant]=key.split('.');
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450));});
    const save=(id,img)=>writeFile(resolve(folder,stage+'-'+key+'-'+id+'.webp'),Buffer.from(img,'base64'));
    // Optional local source snapshot. These inputs are never copied into the game.
    const reference=process.env.STAND_REFERENCE;
    const branch=process.env.BRANCH_REFERENCE;
    const modules=branch?['arbor-shoots','flora-canopy','arbor-fruit','arbor-forks','arbor-growth','arbor-bark'].filter(x=>existsSync(resolve(branch,x+'.js'))):['arbor-shoots','flora-canopy','flora-bloom'];
    if(branch||reference)for(const file of modules){
      await page.route('**/js/llaviucu/'+file+'.js*',async route=>{
        await route.fulfill({contentType:'text/javascript',body:await readFile(resolve(branch||reference,file+'.js'))});
      });
    }
    if(mode==='mask')await page.route('**/js/foliar-material.js*',async route=>{
      const response=await route.fetch();
      const shader=reference?await readFile(resolve(reference,'foliar-material.js'),'utf8'):await response.text();
      const body=shader.replace("      let bark='';",`
      shader.uniforms.uLayer=window.uLayer??={value:0};
      shader.fragmentShader='uniform float uLayer;\\n'+shader.fragmentShader.replace('#include <dithering_fragment>',
        '#include <dithering_fragment>\\n if(uLayer>.5){ gl_FragColor.rgb=vMapUv.x<0.?vec3(0.,1.,0.):vMapUv.x<.125?vec3(1.,0.,0.):vMapUv.x>3.75?vec3(0.,1.,1.):vMapUv.x>1.75?vec3(0.,.27,1.):vec3(1.,.93,0.); }');
      let bark='';`);
      await route.fulfill({response,body});
    });
    await page.route('**/js/app.js*',async route=>{
      const response=await route.fetch();
      const marker="Object.defineProperty(window,'cajasExplorer'";
      const body=(await response.text()).replace(marker,'window.transect={camera,renderer,scene,world};'+marker);
      await route.fulfill({response,body});
    });
    await page.addInitScript(({seed,month})=>{
      localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const Native=Date,instant=Date.parse('2026-'+month+'-29T15:00:00Z');
      window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
      const real=window.requestAnimationFrame.bind(window);
      let frame=0,waiter;
      window.requestAnimationFrame=cb=>{
        if(cb.name==='animate'&&window.cajasExplorer){waiter=cb;return -1;}
        return real(cb);
      };
      window.toFrame=async(end,shoot)=>{
        let result;
        while(frame<end)await new Promise((done,fail)=>real(()=>{
          try{
            const draw=waiter;waiter=null;
            draw(1000+(frame++)*1000/24);
            if(frame===end&&shoot){
              const c=document.querySelector('#world-canvas');
              const {triangles,drawCalls}=cajasExplorer.getState(),s=cajasExplorer.getLlaviucu();
              result={frame,triangles,drawCalls,inspection:s.inspection,stand:s.triangles,draws:s.draws,instances:s.instances,
                image:c.toDataURL('image/webp',.93).split(',')[1]};
            }
            done();
          }catch(e){fail(e);}
        }));
        return result;
      };
    },{seed:Number(seed),month});
    await page.goto(root+'?watch=llaviucu-valley&site='+site+(plant?'&view=plant:'+plant:''),{waitUntil:'domcontentloaded',timeout:120000});
    await page.bringToFront();
    await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
    const step=async(frame,id)=>{
      const result=await page.evaluate(([f,shoot])=>window.toFrame(f,shoot),[frame,!!id]);
      if(!id)return;
      const {image,...rest}=result;
      await save(id,image);
      console.log(key,id,JSON.stringify(rest));
    };
    await step(12,'walk');
    await page.waitForTimeout(335);
    await page.locator('#world-canvas').focus();
    await page.keyboard.press('p');await step(15);
    await page.locator('#photo-shutter').waitFor({timeout:12000});
    const fast=mode==='isolate'||mode==='check'||mode==='probe';
    const feeding=mode==='visits'||mode==='feeding';
    const frames=mode==='perches'?[[6,30],[12,46],[24,63]]:feeding?[[12,34],[24,53]]:fast?[[6,23],[24,33]]:mode==='sweep'?[[1,24],[6,37],[12,53],[24,85]]:[[24,site==='fruit'?73:89]];
    for(const [zoom,frame] of frames){
      await page.locator('[data-photo-zoom="'+zoom+'"]').evaluate(el=>el.click());
      await step(frame,zoom+'x');
    }
    if(process.env.BOUGH_RAYS&&site==='shade'){
      console.log('behind trogon',JSON.stringify(await page.evaluate(boughRays,
        [[665,150],[713,377],[523,191],[906,296],[198,487],[394,291],[806,560]])));
    }
    if(feeding)await step(73,'bite');
    if(mode==='feeding'){
      await page.locator('#photo-zoom').evaluate(el=>{
        el.value='100';
        el.dispatchEvent(new Event('input',{bubbles:true}));
      });
      await step(94,'36x');
    }
    if(site==='nectar'&&mode==='isolate'){
      const surfaces=await page.evaluate(async()=>{
        const {world,camera}=window.transect;
        const {Raycaster,Vector2}=await import('./vendor/three.module.js');
        const ray=new Raycaster();
        const nodes=world.valleyForest.group.children.filter(m=>m.visible);
        return [[823,340],[99,244],[126,467],[311,570],[542,511],[661,401],[780,222],[1052,625]].map(([x,y])=>{
          ray.setFromCamera(new Vector2(x/640-1,1-y/400),camera);
          return [[x,y],...ray.intersectObjects(nodes,false).filter(h=>h.uv.x<1.75&&!(h.uv.x>0&&h.uv.x<.125)).slice(0,3)
            .map(h=>[h.object.name,h.distance.toFixed(2),h.uv.x.toFixed(3),h.faceIndex])];
        });
      });
      console.log('nectar right',JSON.stringify(surfaces));
    }
    if(mode==='probe'||(process.env.BOUGH_RAYS&&site==='flock')){
      const readings=await page.evaluate(site=>{
        const {scene,camera,renderer}=window.transect;
        const layers=new Map();
        scene.traverseVisible(o=>{
          if(!o.isMesh)return;
          const img=o.material?.map?.image;
          const composite=[o.parent?.name,o.name].filter(Boolean).join('/')||o.material?.name||'unnamed';
          const tag=composite+' '+(img?img.width+'x'+img.height:o.material?.type);
          if(!layers.has(tag))layers.set(tag,[]);
          layers.get(tag).push([o,o.layers.mask]);
        });
        const c=renderer.domElement,buf=document.createElement('canvas');
        buf.width=buf.height=1;
        const ctx=buf.getContext('2d',{willReadFrequently:true});
        const draw=targets=>{
          renderer.render(scene,camera);
          return targets.map(([x,y])=>{
            ctx.drawImage(c,x,y,1,1,0,0,1,1);
            return [...ctx.getImageData(0,0,1,1).data.slice(0,3)];
          });
        };
        const targets=site==='flock'?[[608,369],[615,379],[622,378],[627,376],[632,370],[620,399],[666,436],[668,490],[882,464]]:site==='nectar'?[[99,244],[126,467],[311,570],[415,488],[542,511],[510,256],[661,401],[735,314],[940,320],[1052,625]]:site==='fruit'?[[957,481],[992,535],[866,313],[848,241],[675,542],[624,692]]:[[114,138],[355,145],[944,293],[1016,340],[1170,475],[1137,515],[978,518],[862,418],[1165,558]];
        const before=draw(targets),rows=[...layers],ids=targets.map(()=>0);
        for(let bit=1;bit<=rows.length;bit*=2){
          for(const [i,[,members]] of rows.entries())if((i+1)&bit)for(const [node] of members)node.layers.mask=0;
          const pixels=draw(targets);
          pixels.forEach((rgb,j)=>{if(rgb.some((v,k)=>Math.abs(v-before[j][k])>4))ids[j]|=bit;});
          for(const [,members] of rows)for(const [node,mask] of members)node.layers.mask=mask;
        }
        const details=ids.map((key,i)=>[targets[i],before[i],rows[key-1]?.[0],key]);
        const plates=[];
        for(const key of new Set(ids)){
          if(!key||!rows[key-1])continue;
          const [,members]=rows[key-1];
          for(const [node] of members)node.layers.mask=0;
          renderer.render(scene,camera);
          plates.push([key,c.toDataURL('image/webp',.9).split(',')[1]]);
          for(const [node,mask] of members)node.layers.mask=mask;
        }
        return {details,plates};
      },site);
      for(const [id,bytes] of readings.plates)await save('without-'+id,bytes);
      await writeFile(resolve(folder,stage+'-'+key+'-sources.json'),JSON.stringify(readings.details));
      console.log('source',JSON.stringify(readings.details));
    }
    if(mode==='mask'){
      const masks=await page.evaluate(()=>{
        const {world,camera,scene,renderer}=window.transect;
        const group=world.valleyForest.group;
        const snap=()=>{
          renderer.render(scene,camera);
          return renderer.domElement.toDataURL('image/webp',.9).split(',')[1];
        };
        window.uLayer.value=1;
        const full=snap();
        for(const mesh of group.children)if(mesh.visible&&mesh.count&&mesh.geometry.index.count>9000)mesh.layers.mask=0;
        const low=snap();
        group.visible=false;
        const none=snap();
        return {full,low,none};
      });
      for(const [name,image] of Object.entries(masks))await save(name,image);
    }
    if(errors.length)throw Error(errors.join('\n'));
    await page.close();
  }
}finally{await browser.close();}
