// Use the running Expedition camera and real, procedurally scattered sites.
// Read-only QA handles exist only in the isolated Playwright context.
import path from 'node:path';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const [name='montane',list='forest-fern,vallea,salvia,barnadesia',levels='6,12,24',out='/private/tmp/cajas-florets']=process.argv.slice(2);
// Set WATCH to a game query such as 'watch=cushions' or 'practice=polylepis&walkView=first'.
// A row is id[:rank[:yawOffsetInRadians[:radiusBeforeScale[:verticalOffset]]]].
// Rank zero is the nearest primary site. Use 1 as a zoom level for the full plant.
const watch=process.env.WATCH||'watch=montane';
const base='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(name.startsWith('00-')?'/before':'')+'/experiments/flight/';
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  await mkdir(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:1080,height:672},reducedMotion:'reduce'});
  page.on('pageerror',e=>console.error(e.message));
  page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,500));});
  await page.addInitScript(()=>{
    localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
    let seed=82943;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
    window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
  });
  for(const file of ['app','wild-flora'])await page.route('**/js/'+file+'.js*',async route=>{
    const response=await route.fetch(),s=await response.text();
    const body=file==='app'?s.replace("Object.defineProperty(window,'cajasExplorer'",
      "window.localStudy={world,fieldCamera,camera};Object.defineProperty(window,'cajasExplorer'"):
      s.replace('function scatterSites(x,z) {','window.localSites=()=>sites;function scatterSites(x,z) {');
    await route.fulfill({response,body});
  });
  await page.goto(base+'?'+watch,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.cajasExplorer?.getState().ready&&window.localSites?.().length,null,{timeout:120000});
  console.log(await page.evaluate(()=>{
    const {camera}=localStudy;
    window.plants=localSites().filter(s=>!s.landscape&&!s.shoot).map(({x,y,z,form,turn,scale})=>({x,y,z,form,turn,scale}))
      .sort((a,b)=>camera.position.distanceTo(a)-camera.position.distanceTo(b));
    return [camera.position.toArray(),...new Set(plants.map(s=>s.form.id))];
  }));
  for(const item of list.split(',')){
    const [id,index='0',offset='0',radiusOverride,drop]=item.split(':');
    const anchor=await page.evaluate(async({id,index,offset,radiusOverride,drop})=>{
      const {fieldCamera,world,camera}=localStudy;
      if(fieldCamera.active)fieldCamera.close();
      const root=plants.filter(s=>s.form.id===id)[Number(index)];
      if(!root)return;
      const {x,y,z,form,turn,scale}=root;
      const {loadPlantGeometry}=await import('./js/plant-geometry.js');
      const uri=form.file?'./data/flora/'+form.file:form.variant?'./data/flora/'+form.id+'.glb':'../../examples/plants/'+form.id+'/model.glb';
      const g=await loadPlantGeometry(uri);
      const point=camera.position.clone().set(.018,.669,.026);
      if(id!=='forest-fern'){
        const {position,color}=g.attributes;
        let high=-Infinity;
        for(let i=0;i<position.count;i++){
          const r=color.getX(i),green=color.getY(i),b=color.getZ(i);
          const score=position.getY(i)/g.boundingBox.max.y+Math.min(1.4,2.5*Math.max(b-green,r-green,.5*Math.min(r,green,b)));
          if(score>high){high=score;point.fromBufferAttribute(position,i);}
        }
        point.y-=Number(drop??Math.min(.017,.075*form.side));
      }
      g.dispose();
      const up=point.clone().set(0,1,0);
      point.applyAxisAngle(up,turn);
      if(form.side<.65||id==='plantago-rigida'){
        const normal=point.clone().set(world.sampleHeight(x-.1,z)-world.sampleHeight(x+.1,z),.2,world.sampleHeight(x,z-.1)-world.sampleHeight(x,z+.1)).normalize();
        point.applyQuaternion(camera.quaternion.clone().setFromUnitVectors(up,normal));
      }
      point.multiplyScalar(scale).add(root);
      const radius=Number(radiusOverride??(id==='forest-fern'?4:Math.max(1.03,Math.min(2.6,form.side*2.45))))*scale,eye=point.clone();
      const yaw=turn+Number(offset)+(id==='forest-fern'?2.42:.73);
      eye.x+=Math.sin(yaw)*radius;eye.z+=Math.cos(yaw)*radius;
      eye.y=Math.max(world.sampleHeight(eye.x,eye.z)+.37,point.y+radius*(id==='vallea'?-.16:.23));
      fieldCamera.open(eye,null,{aimAt:point,zoom:1});
      return [form.id,form.variant,[x,y,z],point.toArray(),eye.toArray()];
    },{id,index,offset,radiusOverride,drop});
    console.log(item,anchor);
    if(!anchor)continue;
    await page.waitForTimeout(420);
    for(const level of levels.split(',')){
      await page.evaluate(n=>localStudy.fieldCamera.setZoom(n),Number(level));
      await page.waitForTimeout(level==='24'?1120:730);
      await page.screenshot({path:path.join(out,name+'-'+id+'-'+level+'.jpg'),quality:90});
      console.log(level,await page.locator('#focus-caption').innerText(),await page.evaluate(([id,variant,[x,y,z]])=>{
        const flora=localStudy.world.wildFlora;
        const site=flora.visible.find(s=>s.x===x&&s.z===z);
        const seen=flora.visible.find(s=>s.mesh?.name==='Flower under observation'&&s.instance===0);
        return [flora.stats().inspection,site?.mesh?.name,seen&&Math.hypot(seen.x-x,seen.z-z)];
      },anchor));
    }
  }
}finally{await browser.close();}
