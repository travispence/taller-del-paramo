// The live visit at its usual site, with no fauna, framing or material
// overrides. Expose the current animal's time and anchors to measure the
// rendered result. Reach the second side of a feeding arc, walk and turn.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [label='visit',site='paca',out='.',mode='route']=process.argv.slice(2);
if(!['paca','log','coati','pasture'].includes(site))throw Error('Use a valley mammal landmark');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const browser=await chromium.launch({channel:'chrome',timeout:90000,
  args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
const detailed=mode==='bite';
const width=detailed?1024:768,height=width*.625;
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
try{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))});
  await page.route('**/js/app.js*',async route=>{
    const response=await route.fetch(),source=await response.text();
    const marker="Object.defineProperty(window,'cajasExplorer'";
    if(!source.includes(marker))throw Error('Unavailable measurement point');
    await route.fulfill({response,body:source.replace(marker,'window.observeVisit=()=>({camera,world,renderer});'+marker)});
  });
  await page.addInitScript(({detailed,full})=>{
    localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
    let seed=82943;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
    window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
    const real=requestAnimationFrame.bind(window);
    let next,tick=0;
    const hz=detailed?20:10,w=detailed?512:384,h=w*.625;
    const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
    sheet.width=4*w;sheet.height=(full?5:4)*h;
    const rows=[];
    window.requestAnimationFrame=cb=>{
      if(cb.name==='animate'&&window.cajasExplorer){next=cb;return -1;}
      return real(cb);
    };
    const round=v=>+v.toFixed(3);
    window.to=async(end,cell=-1)=>{
      for(;tick<end;)await new Promise((resolve,reject)=>real(()=>{
        try{
          const {camera,world,renderer}=observeVisit();
          const fn=next;next=null;
          const start=performance.now();
          fn(1000+tick++*1000/hz);
          const stop=performance.now();
          const target=Array.from(world.valleyFauna.photoTargets(camera)).find(o=>o.animal.model.muzzle);
          const v=camera.position.clone(),animal=target?.animal;
          if(!animal)throw Error('No animal, tick '+tick);
          animal.model.muzzle(v);
          const noseHeight=v.y-world.sampleHeight(v.x,v.z);
          const ndc=v.clone().project(camera);
          const fruit=world.valleyFauna.group.getObjectByName('Held fruit');
          let away,near,angle,tip,paw;
          const patch=world.valleyFauna.group.getObjectByName('Llaviucu · Leaf litter');
          if(animal.model.paw){
            const p=animal.model.paw(v.clone());
            const ground=world.sampleHeight(p.x,p.z);
            const points=patch.children[1].geometry.attributes.position,q=v.clone();
            p.sub(patch.position);
            paw=[p.x,p.y+patch.position.y-ground,p.z].map(d=>round(d*1000));
            let d=Infinity;
            for(let j=0;j<points.count;j++)d=Math.min(d,p.distanceToSquared(q.fromBufferAttribute(points,j)));
            tip=round(Math.sqrt(d)*1000);
          }
          const forage=animal.model.forage;
          if(forage){
            const p=forage.grip(v.clone());
            const diff=patch.children.slice(2).map(m=>p.clone().sub(m.getWorldPosition(v.clone()))).sort((a,b)=>a.lengthSq()-b.lengthSq())[0];
            if(diff)near=diff.toArray().map(round);
            angle=round(animal.model.group.rotation.z);
            if(!forage.fruit){
              const points=patch.children[1].geometry.attributes.position,q=v.clone();
              p.sub(patch.position);
              let d=Infinity;
              for(let j=0;j<points.count;j++)d=Math.min(d,p.distanceToSquared(q.fromBufferAttribute(points,j)));
              tip=round(Math.sqrt(d)*1000);
            }
          }
          if(fruit?.visible){
            const centre=fruit.getWorldPosition(camera.position.clone());
            away=round(centre.distanceTo(v)*1000);
          }
          const lens=document.getElementById('photo-zoom-value').innerText;
          const elapsed=round(animal.time);
          rows.push({tick,elapsed,action:animal.activity,zoom:lens,near,angle,tip,paw,noseH:round(noseHeight),aim:[round(ndc.x),round(ndc.y)],away,
            submit:round(stop-start),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
          if(tick===end&&cell>=0){
            const x=(cell%4)*w,y=(cell>>2)*h;
            ctx.drawImage(document.querySelector('#world-canvas'),x,y,w,h);
            ctx.fillStyle='rgba(17,24,17,.82)';ctx.fillRect(x,y+h-18,176,18);
            ctx.fillStyle='white';ctx.font='12px system-ui';
            ctx.fillText(elapsed.toFixed(2)+' s   '+lens+'   '+animal.activity,x+5,y+h-5);
          }
          resolve();
        }catch(e){reject(e);}
      }));
    };
    window.result=()=>({rows,image:sheet.toDataURL('image/webp',.92).split(',')[1]});
  },{detailed,full:mode==='full'});
  await page.goto(root+'?watch=llaviucu-valley&site='+site,{waitUntil:'domcontentloaded',timeout:100000});
  await page.bringToFront();
  await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:110000});
  const go=(t,j)=>page.evaluate(([t,j])=>window.to(t,j),[t,j]);
  await go(3);await page.locator('#world-canvas').focus();await page.keyboard.press('p');
  await go(5);await page.locator('#photo-shutter').waitFor();
  const times=detailed&&site==='coati'?[26,31,35,39,43,45,47,49,51,53,55,57,61,65,71,77]:
    detailed?[20,24,29,33,35,37,40,43,46,49,52,56,61,66,71,77]:
    [10,16,19,22,26,33,38,46,64,81,103,114,129,140,150,164];
  if(mode==='full')times.push(181,201,225,242);
  for(const [j,t] of times.entries()){
    const key=detailed?(j===0?'5':null):({0:'5',7:'3',11:'4',16:'3'})[j];
    if(key)await page.keyboard.press(key);
    if(detailed&&!j){
      await page.keyboard.down('ArrowDown');await go(site==='log'?18:13);
      await page.keyboard.up('ArrowDown');
    }
    await go(t,j);
  }
  if(!detailed)await go(242);
  const {rows,image}=await page.evaluate(()=>window.result());
  if(errors.length)throw Error(errors.join('\n'));
  const path=out+'/'+label+'-'+site+'-'+mode;
  await writeFile(path+'.webp',Buffer.from(image,'base64'));
  await writeFile(path+'.json',JSON.stringify(rows));
  console.log(site,times.map(t=>[rows[t-1].elapsed,rows[t-1].zoom,rows[t-1].noseH,rows[t-1].away??rows[t-1].tip]));
}finally{await browser.close();}
