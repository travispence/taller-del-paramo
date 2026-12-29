// Run from Taller with Playwright on NODE_PATH. Browser requests are served
// in-process from the sibling checkout. No network or running player needed.
import {createRequire} from 'node:module';
import {writeFile, readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=fileURLToPath(new URL('../../../../cajas-expedition/',import.meta.url));
const [name='preview',...modes]=process.argv.slice(2);
const browser=await chromium.launch({channel:'chrome',timeout:90000,
  args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  const page=await browser.newPage({viewport:{width:960,height:640}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.href==='http://localhost/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Mammal bench</title>'});
    const path=url.pathname.slice(1);
    if(!/^experiments\/flight\/(js|vendor|data\/fauna)\/[a-zA-Z0-9_./-]+$/.test(path))return route.abort();
    const contentType=path.endsWith('.js')?'text/javascript':path.endsWith('.json')?'application/json':'application/octet-stream';
    try{
      const body=process.env.BASELINE?execFileSync('git',['-C',root,'show','1978a4e:'+path],{maxBuffer:25e6}):await readFile(root+path);
      await route.fulfill({contentType,body});
    }catch{await route.fulfill({status:404});}
  });
  await page.goto('http://localhost/');
  const results=await page.evaluate(async modes=>{
    const T=await import('/experiments/flight/vendor/three.module.js');
    const {makeMammal}=await import('/experiments/flight/js/llaviucu/fauna-mammals.js');
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.01,40);
    const hemi=new T.HemisphereLight(0xe2ebff,0x918579,2);
    const sun=new T.DirectionalLight(0xffedcf,2.3);
    sun.position.set(.75,1,.36);
    scene.add(hemi,sun,new T.AmbientLight(0xffffff,.15));
    scene.background=new T.Color(0xd8dbd4);
    const pad=new T.Mesh(new T.PlaneGeometry(50,50),new T.MeshLambertMaterial({color:0xc1c6bb}));
    pad.rotation.x=-Math.PI/2;
    pad.position.y=-.001;
    scene.add(pad);
    const ids=['culpeo','mountain-coati','mountain-paca','brocket'];
    // Camera targets and horizontal spans in centimetres. Match the same
    // benchmark even when a changed silhouette no longer fills its frame.
    const table=[
      [-8,30,152,38,45,49,'Sniffing'],
      [-6,19,85,17,15,31,'Probing'],
      [1,15,76,19,17,35,'Eating fruit'],
      [6,32,140,34,54,52,'Browsing']
    ];
    const out={};
    async function site(index,forage){
      const {visits}=await import('/experiments/flight/js/llaviucu/site.js');
      const {createValleyFauna}=await import('/experiments/flight/js/llaviucu/fauna.js');
      const {x,z,hour,look}=visits[['pasture','coati','paca','log'][index]];
      const focus={x,y:161,z};
      const sampleHeight=(x,z)=>160+.127*(x-look[0])-.071*(z-look[1]);
      const fauna=createValleyFauna({sampleHeight,sampleWater:()=>false,vegetationEnabled:forage});
      scene.add(fauna.group);
      pad.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(-.127,1,.071).normalize());
      pad.position.set(look[0],160-.001,look[1]);
      let frame=0;
      return {
        step(t){
          while(frame<Math.round(t*30)){fauna.update(focus,1/30,hour);frame++;}
          return Array.from(fauna.photoTargets())[0].animal.model;
        },
        yaw:Math.atan2(x-look[0],z-look[1]),
        look,
        dispose(){
          fauna.dispose();
          pad.position.set(0,-.001,0);
          pad.rotation.set(-Math.PI/2,0,0);
        }
      };
    }
    for(const mode of modes){
      const grip=mode==='grip',contact=grip||mode==='contact';
      const portrait=mode==='portrait',bound=mode==='bound',forage=mode==='forage',face=mode==='face'||mode==='head',motion=mode==='motion',optics=mode==='optics';
      const views=contact?[0,1,2,3]:portrait?[.08,.54,1.57,-2.19]:bound?[.05,.23,.4,.63,.85,.94]:forage?[.8,2.94,4.43,13.48]:mode==='site'?[6.25,7.36,10.52,11.12]:motion?[0,Math.PI/2,Math.PI,Math.PI*1.5]:
        optics?[1,6,12,24]:mode==='seed'?[1,47,281]:face?[0,.72,1.57]:mode==='plan'?[0,-1.25,2.15]:[0,.81,-2.44];
      const w=portrait?750:bound?295:views.length>3?380:500,h=portrait?502:bound?242:face?350:mode==='plan'?370:318;
      renderer.setSize(w*2,h*2);
      const sheet=document.createElement('canvas');
      sheet.width=w*(portrait?2:views.length);sheet.height=h*(portrait?2:ids.length);
      const ctx=sheet.getContext('2d');
      ctx.imageSmoothingQuality='high';
      const stats=[];
      for(const [i,id] of ids.entries()){
        if(portrait&&i)break;
        const [x,y,width,hx,hy,hw,feed]=table[i];
        const path=mode==='site'||forage||contact?await site(i,forage||contact):null;
        const sampling=[
          [1.24,1.69,2.61,3.35],
          grip?[2.18,2.41,2.61,3.14]:[2.16,2.36,2.52,3.48],
          grip?[2.38,2.53,2.81,2.98]:[1.43,1.87,2.54,3.14],
          grip?[2.14,2.45,2.68,3.03]:[1.73,2.42,2.64,2.98],
        ][i];
        for(const [j,value] of views.entries()){
          const seed=mode==='seed'?value:1;
          const model=path?path.step(contact?sampling[j]:value):makeMammal(id,seed);
          if(!path)scene.add(model.group);
          const action=motion?'Walking':bound||mode==='retreat'?'Retreating':mode==='feed'?feed:'Listening';
          const phase=bound?value*2*Math.PI:motion||mode==='retreat'?j*Math.PI*.5:.45;
          if(!path)model.animate(bound?value*.28:motion?.25*j:.43,action,phase);
          const zoom=optics?value:1;
          const yaw=path?path.yaw+(grip?[0,.49,.92,-.42][j]:contact?[-.19,.2,.76,-.58][j]:forage?[0,.51,-.36,-.62][j]:0):optics?.18:motion||bound||mode==='retreat'?-.22:mode==='seed'?.52:value;
          const phi=contact?[.02,.19,.24,.11][j]:forage?.24:path?.19:mode==='plan'?(j?1.2:1.55):j===1&&!bound&&!motion&&!optics?.13:.06;
          const horizontal=contact?[25,24,16,21][i]:portrait?43:forage?[74,53,51,64][i]:face?hw:width;
          camera.aspect=w/h;
          camera.fov=optics?2*Math.atan(Math.tan(28*Math.PI/180)/zoom)*180/Math.PI:27;
          camera.updateProjectionMatrix();
          const dist=optics?[10,5,4.4,7][i]:horizontal*.005/Math.tan(13.5*Math.PI/180)/camera.aspect;
          const aim=new T.Vector3((portrait||face||optics&&zoom===24?hx:x)*.01,(portrait||face||optics&&zoom===24?hy:y)*.01,0);
          if(contact){
            model.muzzle(aim);
            if(i===1)aim.lerp(model.paw(new T.Vector3()),.46);
            if(i>=2)aim.lerp(model.forage.grip(new T.Vector3()),.64);
          }else if(forage)aim.set(path.look[0],160+[.145,.112,.116,.178][i],path.look[1]);
          else if(path)aim.set(0,.01*y,0).add(model.group.position);
          camera.position.set(Math.sin(yaw)*Math.cos(phi),Math.sin(phi),Math.cos(yaw)*Math.cos(phi)).multiplyScalar(dist).add(aim);
          camera.lookAt(aim);
          const soft=mode==='cloud' || (!bound&&!motion&&!optics&&j===2&&mode!=='seed');
          sun.intensity=soft?.25:2.3;hemi.intensity=soft?2.75:2;
          renderer.render(scene,camera);
          ctx.drawImage(renderer.domElement,portrait?(j%2)*w:j*w,portrait?(j>>1)*h:i*h,w,h);
          if(!j)stats.push([id,renderer.info.render.triangles-2,renderer.info.render.calls-1]);
          if(!path)model.dispose();
        }
        path?.dispose();
      }
      out[mode]={sheet:sheet.toDataURL('image/webp',.93).split(',')[1],stats};
    }
    renderer.dispose();
    return out;
  },modes.length?modes:['body','face','feed']);
  if(errors.length)throw Error(errors.join('\n'));
  for(const [mode,{sheet,stats}] of Object.entries(results)){
    console.log(mode,stats);
    await writeFile(new URL(name+'-'+mode+'.webp',import.meta.url),Buffer.from(sheet,'base64'));
  }
}finally{await browser.close();}
