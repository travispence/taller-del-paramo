// Exercise an actual module worker and compare every transferred attribute.
// Uses the same import map as Free Explore, without loading world tiles.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(!r.ok())errors.push(r.status()+' '+r.url());});
  await page.goto('http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/js/wildlife.js');
  const result=await page.evaluate(async()=>{
    const T=await import('../vendor/three.module.js');
    const {createThicket,thicketDetail}=await import('./avifauna/thickets.js');
    const {createNectarPlant,nectarDetail,growthForm}=await import('./avifauna/nectar.js');
    const {observeShrubs,disposeShrubLens}=await import('./avifauna/shrub-lens.js');
    const check=(ok,hint)=>{if(!ok)throw Error(hint);};
    const update=()=>observeShrubs(group,camera);
    const group=new T.Group(),camera=new T.PerspectiveCamera(19,1.6,.05,160);
    const log=[];
    const entries=new Map();
    for(const factory of [createThicket,createNectarPlant])for(const elevation of [3210,3500,3850])for(let i=1;i<=13;i++){
      const item=factory(i,{elevation});
      if(!entries.has(item.mesh.geometry))entries.set(item.mesh.geometry,{i,factory,elevation,mesh:item.mesh});
    }
    const delay=ms=>new Promise(done=>setTimeout(done,ms));
    const first=entries.values().next().value.mesh;
    group.add(first);
    const far=first.geometry;
    first.position.z=-3;camera.position.y=1;
    update();
    check(!first.geometry.attributes.lamina,'Worker request blocked the first frame');
    camera.lookAt(0,1,14);update();
    await delay(290);
    check(first.geometry===far,'A stale reply changed the plant');
    group.remove(first);
    camera.lookAt(0,1,-5);
    try{
      for(const [base,{i,factory,elevation,mesh}] of entries){
        group.add(mesh);mesh.position.z=-2.41;
        camera.position.y=base.boundingSphere.center.y*mesh.scale.y;
        const start=performance.now();
        update();
        let step=performance.now()-start;
        while(mesh.geometry===base&&performance.now()-start<4000){
          await delay(7);
          const then=performance.now();
          update();step=Math.max(step,performance.now()-then);
        }
        check(mesh.geometry!==base,'Promotion timed out for '+mesh.name);
        const g=mesh.geometry;
        const load=performance.now()-start;
        const name=mesh.userData.nectarPlant??(elevation===3210?'ranas':elevation===3500?'miconia':'casha');
        const variant=mesh.userData.nectarPlant?i%2:i%3;
        const key=name+variant;
        const ref=mesh.userData.nectarPlant?nectarDetail(name,variant,2,growthForm(i)):thicketDetail(name,variant,2);
        const match=(a,b)=>{
          check(a.normalized===b.normalized&&a.itemSize===b.itemSize&&a.count===b.count,'Format changed');
          check(a.array.every((x,i)=>x===b.array[i]),'Positions, normals, colour or seed changed');
        };
        check(g.boundingSphere.equals(ref.boundingSphere),'Sphere changed');
        match(g.index,ref.index);
        for(const [k,a] of Object.entries(ref.attributes))match(a,g.attributes[k]);
        ref.dispose();
        check(g.attributes.lamina.normalized,'Lost normalized tissue coordinates');
        log.push([key,g.index.count/3,Math.round(load),+step.toFixed(2)]);
        mesh.visible=false;update();
        check(mesh.geometry===base,'Hidden plant retained its detail');
        group.remove(mesh);
      }
      return log;
    }finally{disposeShrubLens();}
  });
  if(errors.length)throw Error(errors.join('\n'));
  console.log(result);
}finally{await browser.close();}

