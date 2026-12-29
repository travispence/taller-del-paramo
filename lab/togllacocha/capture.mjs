// Local research capture. Instrument only the isolated browser, never a save or the served app.
import { createRequire } from 'node:module';
import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { stations } from './stations.mjs';

const [url,out] = process.argv.slice(2);
assert(out && ['localhost','127.0.0.1'].includes(new URL(url).hostname), 'Supply local flight URL and output directory');
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({channel:process.env.CAJAS_BROWSER_CHANNEL || undefined});
try {
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({
    atmosphere:'daylight',groundStyle:'illustrated',quality:'high',viewDistance:14000,forestDistance:1000,
    walkFirstPerson:true,chase:false,vegetation:true,wildlife:false,labels:false,sound:false,
    wildlifeCalls:false,streamSounds:false,workbenchPlants:false
  })));
  function instrument(){
    window.observe=({x,z,heading,pitch,fov})=>{
      if(world.sampleWater(x,z)) throw Error('Station under water');
      if(!document.body.classList.contains('cinematic'))cleanView(true);
      window.studyLens=fov;
      placePilot({mode:'walk',x,y:world.sampleHeight(x,z)+1.85,z,heading:heading*Math.PI/180,pitch:pitch*Math.PI/180});
    };
    window.measureBasin=()=>{
      const {x,y,z}=camera.position, level=world.togllacocha.level;
      // Project the unobstructed lake plane along vertical screen sections.
      // Opaque terrain and raised peat occlude water. Ignore moving plants and wildlife.
      const columns=[],skyline=[];
      for(let u=0;u<1280;u+=10){
        const dir=new THREE.Vector3(u/640-1,0,.5).unproject(camera).sub(camera.position);
        dir.divideScalar(Math.hypot(dir.x,dir.z));
        let high=-Infinity, near=null, far=null;
        for(let r=1;r<=600;r++){
          const xx=x+r*dir.x, zz=z+r*dir.z;
          if(world.sampleWater(xx,zz) && (level-y)/r>high){
            const hit=new THREE.Vector3(xx,level,zz).project(camera);
            const point=[Math.round((hit.x+1)*640),Math.round((1-hit.y)*360)];
            near??=point;
            far=point;
          }
          high=Math.max(high,(world.sampleHeight(xx,zz)-y)/r);
        }
        columns.push({near,far});
        // The green-margin camera is level. Its projected x is constant along
        // the ray. Stop just behind the eastern ridge and omit foreground plants.
        if(window.studyLens===46){
          for(let r=602;r<=1750;r+=2){
            high=Math.max(high,(world.sampleHeight(x+r*dir.x,z+r*dir.z)-y)/r);
          }
          const top=new THREE.Vector3(x+dir.x,y+high,z+dir.z).project(camera);
          skyline.push([u,Math.round((1-top.y)*360)]);
        }
      }
      return {x,y,z,level,fov:camera.fov,columns,skyline};
    };
  }
  await page.route('**/js/app.js*',async route=>{
    const response=await route.fetch(), code=await response.text();
    assert(code.includes('camera.fov=65;'));
    await route.fulfill({response,body:code.replace('camera.fov=65;','camera.fov=window.studyLens || 65;')+
      '\n;('+instrument.toString()+')();'});
  });
  await page.goto(url+'?explore&watch=togllacocha',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.cajasExplorer?.getState().ready || document.querySelector('#fatal-error')?.hidden===false,null,{timeout:240000});
  if(await page.locator('#fatal-error').isVisible())throw Error(await page.locator('#fatal-error').innerText());
  assert.equal(await page.evaluate(()=>window.cajasExplorer.getState().renderer),'webgl');
  await page.addStyleTag({content:'#exit-clean-view{visibility:hidden!important}'});
  await mkdir(out,{recursive:true});
  for(const [name,station] of Object.entries(stations)){
    await page.evaluate(s=>window.observe(s),station);
    await page.evaluate(async()=>{for(let i=0;i<18;i++)await new Promise(requestAnimationFrame)});
    const data=await page.evaluate(()=>window.measureBasin());
    assert(Math.hypot(data.x-station.x,data.z-station.z)<.01 && data.fov===station.fov);
    console.log(name,data.y-data.level,data.columns.filter(c=>c.near).length,data.columns[64]);
    await writeFile(join(out,name+'.json'),JSON.stringify({...station,...data}));
    await page.screenshot({path:join(out,name+'.png')});
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close()}
