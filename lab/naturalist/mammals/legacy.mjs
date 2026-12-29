// The five earlier mammal providers in the same bench lights as capture.mjs.
// Use the local comparison server and Playwright via NODE_PATH.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [name='old-00',list='llama,bear,rabbit,deer,horse',...modes]=process.argv.slice(2);
const before=name.startsWith('old-00');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+(before?'/before':'')+'/experiments/flight/';
const browser=await chromium.launch({channel:'chrome',timeout:90000,args:['--use-angle=metal','--disable-gpu-shader-disk-cache']});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());else if(m.type()==='log')console.log(m.text());});
  await page.goto(root+'data/fauna/models.json');
  for(const mode of modes.length?modes:['body']){
  const sheet=await page.evaluate(async ({root,list,mode})=>{
    let state=3749; Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    const T=await import(root+'vendor/three.module.js');
    const {createVisual}=await import(root+'js/fauna/visuals.js');
    const base=root+'data/fauna/',book=await (await fetch(base+'models.json')).json();
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.01,80);
    const hemi=new T.HemisphereLight(0xe2ebff,0x918579,2);
    const sun=new T.DirectionalLight(0xffedcf,2.3);
    sun.position.set(.36,1,-.75);
    scene.add(hemi,sun,new T.AmbientLight(0xffffff,.15));
    scene.background=new T.Color(0xd8dbd4);
    const pad=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshLambertMaterial({color:0xc1c6bb}));
    pad.rotation.x=-Math.PI/2;pad.position.y=-.001;scene.add(pad);
    const ids=list.split(',');
    // Body mid-height, horizontal span, seed.
    const table={llama:[.96,3.85,2],horse:[1.15,4.55,39],bear:[.63,2.9,7],deer:[.72,2.72,7],rabbit:[.17,.71,56]};
    const w=456,h=274,sheet=document.createElement('canvas');
    sheet.width=w*3;sheet.height=h*ids.length;
    const ctx=sheet.getContext('2d');ctx.imageSmoothingQuality='high';
    renderer.setSize(w*2,h*2);
    for(const [i,specimen] of ids.entries()){
      const [id,customSeed,variant]=specimen.split(':');
      const config=book[id].providers[book[id].default], [height,width,defaultSeed]=table[id];
      const seed=customSeed?Number(customSeed):defaultSeed;
      const member=id==='deer'?{sex:variant==='buck'||variant==='stag'?'male':'female',
        age:variant==='fawn'?'juvenile':'adult',variant:variant==='winter'||variant==='stag'?'winter':undefined}:undefined;
      const model=createVisual(config,{base,seed,position:{x:0,y:0,z:0},heading:0,member,
        meshQuality:member||id==='rabbit'?'medium':'low',quality:'low',ground:()=>0,water:()=>null});
      await model.ready;
      scene.add(model.object);
      model.setTransform?.(0,0,0,0);
      model.setQuality('low');
      for(let k=0;k<28;k++)model.update(1/60);
      const pt=model.attachment('head',new T.Vector3())||model.attachment('mouth',new T.Vector3());
      console.log(id,JSON.stringify({pt,stats:model.stats()}));
      for(let j=0;j<3;j++){
        const mane=mode==='mane',iris=mode==='iris',muzzle=mode==='muzzle',pose=mode==='specimen',head=iris||mode==='face'||mode==='photo'||pose&&j===1;
        const feed=mode==='feed'||pose&&j===2;
        const yaw=mane?[0,Math.PI,.67][j]:muzzle?[0,.78,1.46][j]:iris?(id==='bear'?.98:.5):pose?[.24,.92,-.37][j]:feed?.63:[0,.78,head?1.57:-2.31][j];
        const angle=mane?.16:muzzle?[.08,-.22,-.07][j]:feed?.07:.11;
        const quality=iris?(j===1?'low':'crowd'):mode==='photo'||muzzle||mane?'crowd':mode==='tier'?['crowd','low','medium'][j]:'low';
        model.setQuality(quality,iris?(j===0?50000:j===1?0:350000):mode==='photo'||muzzle||mane?350000:0);
        if(feed){
          if(!j||pose)model.act('graze',{target:new T.Vector3(0,0,-width*.31)});
          for(let k=0;k<(pose?78:47);k++)model.update(1/60);
        }
        const dist=(mane?.26:muzzle?.095:iris?.105:head?.39:1)*width*.5/Math.tan(13.5*Math.PI/180)/(w/h);
        camera.aspect=w/h;
        camera.updateProjectionMatrix();
        const sk=model.animal?.render.skeleton;
        const base=mane&&sk.bones[sk.index.neck1].getWorldPosition(new T.Vector3());
        const aim=mane?base.lerp(pt,.57).add(new T.Vector3(0,.19,0)):muzzle?model.attachment('mouth',new T.Vector3()):iris?new T.Vector3().setFromMatrixPosition(model.animal.render.eyes[1].matrixWorld):head&&pt?pt.clone().add(new T.Vector3(0,id==='rabbit'?.035:.018,0)):new T.Vector3(0,height,0);
        camera.position.set(Math.cos(yaw)*Math.cos(angle),Math.sin(angle),-Math.sin(yaw)*Math.cos(angle)).multiplyScalar(dist).add(aim);
        camera.lookAt(aim);
        sun.intensity=j===2&&!feed&&!iris?.25:2.3;hemi.intensity=j===2&&!feed&&!iris?2.75:2;
        renderer.render(scene,camera);
        console.log(quality,renderer.info.render.triangles-2,renderer.info.render.calls-1);
        ctx.drawImage(renderer.domElement,j*w,i*h,w,h);
      }
      model.dispose();
    }
    renderer.dispose();
    return sheet.toDataURL('image/webp',.94).split(',')[1];
  },{root,list,mode});
  if(errors.length)throw Error(errors.join('\n'));
  await writeFile(new URL(name+'-'+mode+'.webp',import.meta.url),Buffer.from(sheet,'base64'));
  }
}finally{await browser.close();}
