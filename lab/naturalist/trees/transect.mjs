import {boughRays} from './bough-rays.mjs';
// Place a survey tripod above the game's own sampled terrain. Only the
// private Playwright page sees the handles. Never modify the game on disk.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||
  homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='current',path='.',set='stand']=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(stage==='00'?'/before':'')+'/experiments/flight/';
const shots={
  // Viewer X/Z, metres AGL and target X/Z, metres AGL in Expedition coordinates.
  stand:[
    ['path',9242,4517,1.63,9165,4502,8,1],
    ['bend',9134,4493,1.63,9065,4460,7,1],
    ['meadow',9424,4557,1.63,9341,4547,6,1],
    ['bank',9454,4541,1.63,9412,4484,8,1],
    ['high',9265,4454,15,9242,4517,6,1],
    ['roof',9194,4460,18,9125,4491,6,1],
    ['edge',9538,4568,1.63,9462,4539,5,1],
    ['near',9242,4517,1.63,9257,4554,8,1],
  ],
  under:[
    ['epiphyte',9592.9,4625.9,1.63,null,null,0,24],
    ['branch',9592.9,4625.9,1.63,null,null,0,6],
    ['toward',9242.3,4517.4,1.63,9248,4502,3.12,1],
    ['shade',9242.3,4517.4,1.63,9248,4502,2.84,6],
    ['along',9242.3,4517.4,1.63,9165,4502,8,1],
    ['beneath',9247,4504,1.63,9248.4,4502,8.6,1],
    ['aside',9252.3,4497.6,1.63,9246,4501,6.2,1],
    ['low',9245.6,4500.3,1.63,9248,4502,2.78,3],
    ['rise',9265,4454,15,9242,4517,6,1],
    ['feeding',10085.8,4650.2,1.63,10069,4643,2.81,24],
  ],
  trunks:[],
  joints:[],
  gaps:[],
  tank:[['tank',9592.9,4625.9,1.63,null,null,0,6]],
};
shots.check=[...shots.stand,...shots.tank];
mkdirSync(path,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache','--use-angle=metal','--mute-audio']});
try{
  const page=await browser.newPage({viewport:{width:1216,height:760},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const reference=process.env.BRANCH_REFERENCE;
  if(reference)for(const file of ['arbor-shoots','flora-canopy','arbor-fruit','arbor-forks','arbor-growth','arbor-bark']){
    const name=resolve(reference,file+'.js');
    if(existsSync(name))await page.route('**/js/llaviucu/'+file+'.js*',route=>route.fulfill({contentType:'text/javascript',body:readFileSync(name)}));
  }
  await page.route('**/js/app.js*',async route=>{
    const response=await route.fetch(),script=await response.text();
    await route.fulfill({response,body:script.replace("Object.defineProperty(window,'cajasExplorer'",
      "window.survey={camera,scene,world,fieldCamera};Object.defineProperty(window,'cajasExplorer'")});
  });
  await page.addInitScript(({seed,month})=>{
    if(month){
      const Native=Date,instant=Date.parse('2026-'+month+'-29T15:00:00Z');
      window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
    }
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
  },{seed:set==='under'?61461:82943,month:set==='under'?'06':null});
  await page.goto(root+'?watch=llaviucu-valley&site='+(set==='tank'?'epiphyte&view=plant:bromeliad':'shade'),{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:150000});
  if(['trunks','gaps','joints'].includes(set))shots[set]=await page.evaluate(set=>{
    const {world}=window.survey;
    const plants=world.valleyForest.prepare(),frames=[];
    for(const key of ['shade','flock','epiphyte']){
      const p=plants[key][0],label=p.id;
      const exposures=[[2.6,-.45,1.42,3],[5.6,1.3,2.29,3],[11,-1.61,3.8,1]];
      exposures.forEach(([dist,turn,height,zoom],i)=>{
        const x=p.x+Math.sin(turn)*dist,z=p.z+Math.cos(turn)*dist;
        frames.push([label+i,x,z,1.63,p.x,p.z,height,zoom]);
      });
    }
    if(set==='joints')return [
      frames[1],frames[2],frames[4],frames[5],
      ['toward',9242.3,4517.4,1.63,9248,4502,3.12,1],
      ['cross',9242.3,4517.4,1.63,9248,4502,2.84,6],
      ['dark',9252.3,4497.6,1.63,9246,4501,6.2,1],
    ];
    if(set==='gaps')frames.push(
      ['bright',9247,4504,1.63,9248.4,4502,8.6,1],
      ['cross',9242.3,4517.4,1.63,9248,4502,2.84,6],
      ['dark',9252.3,4497.6,1.63,9246,4501,6.2,1],
    );
    return frames;
  },set);
  const records=[];
  for(const [label,...p] of shots[set]){
    const view=await page.evaluate(([x,z,h,a,b,y,zoom])=>{
      const {camera,world,fieldCamera}=window.survey;
      const eye=camera.position.clone().set(x,world.sampleHeight(x,z)+h,z);
      const aim=a===null?world.valleyForest.prepare().epiphyte.find(p=>p.id==='bromeliad').aim:
        eye.clone().set(a,world.sampleBase(a,b)+y,b);
      fieldCamera.open(eye,null,{aimAt:aim,zoom});
      return {eye:eye.toArray(),aim:aim.toArray(),distance:eye.distanceTo(aim)};
    },p);
    await page.mouse.move(14,714);
    await page.waitForTimeout(1250);
    const result=await page.evaluate(async()=>{
      const {camera}=window.survey,stats=cajasExplorer.getLlaviucu();
      const {drawCalls,triangles,buffer}=cajasExplorer.getState();
      const {instances,draws,triangles:stand,plants,inspection}=stats;
      const bytes=await new Promise(done=>requestAnimationFrame(()=>{
        const c=document.querySelector('#world-canvas');
        done(c.toDataURL('image/webp',.9).split(',')[1]);
      }));
      return {eye:camera.position.toArray(),fov:camera.fov,drawCalls,triangles,buffer,instances,draws,stand,plants,inspection,bytes};
    });
    const {bytes,...info}=result;
    const filename=resolve(path,stage+'-'+label+'.webp');
    if(bytes.length<15000)await page.screenshot({path:filename+'.jpg',quality:92});
    else writeFileSync(filename,Buffer.from(bytes,'base64'));
    console.log(label,view.distance.toFixed(1),info.instances,info.draws,info.stand,info.inspection,bytes.length);
    if(process.env.BOUGH_RAYS&&label==='weinmannia2'){
      info.layers=await page.evaluate(boughRays,[[432,625],[681,277],[660,526],[482,338],[822,491],[942,378]]);
      console.log('far wood',JSON.stringify(info.layers));
    }
    records.push({label,...view,...info});
    await page.keyboard.press('Escape');
    await page.locator('#photo-shutter').waitFor({state:'hidden'});
  }
  if(errors.length)throw Error(errors.join('\n'));
  writeFileSync(resolve(path,stage+'-'+set+'.json'),JSON.stringify(records,null,2));
}finally{await browser.close();}
