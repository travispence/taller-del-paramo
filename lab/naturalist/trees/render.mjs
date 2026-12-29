// Fixed specimen plates. Read only the game's own asset manifest. Requests
// are fulfilled in the test browser, without mounting either repository.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||
  homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const game=fileURLToPath(new URL('../../../../cajas-expedition/',import.meta.url));
const [stage='current',sets='habit,shoot',out='.']=process.argv.slice(2);
const baseline=stage==='00';
const bytes=path=>baseline?execFileSync('git',['show','1978a4e:'+path],{cwd:game,maxBuffer:8000000}):readFileSync(resolve(game,path));
const files=new Set(JSON.parse(bytes('files.json')));
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
const page=await browser.newPage();
const failures=[];
page.on('pageerror',e=>failures.push(e.message));
page.on('console',m=>{if(m.type()==='error') failures.push(m.text());});
try{
  await page.route('**/*',route=>{
    const {pathname,origin}=new URL(route.request().url());
    if(origin!=='http://127.0.0.1')return route.abort();
    if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Canopy</title>'});
    if(!files.has(pathname)&&!/^\/experiments\/flight\/js\/(montane|llaviucu)\/(arbor|botany)-[a-z-]+\.js$/.test(pathname)){
      failures.push(pathname);return route.abort();
    }
    let body=bytes(pathname.slice(1));
    const prior=process.env.BRANCH_REFERENCE;
    if(prior&&/\/llaviucu\/(arbor-[a-z-]+|flora-canopy)\.js$/.test(pathname)&&existsSync(resolve(prior,pathname.split('/').at(-1)))){
      body=readFileSync(resolve(prior,pathname.split('/').at(-1)));
    }
    if(baseline&&pathname.endsWith('/llaviucu/forest.js')){
      body=Buffer.concat([body,Buffer.from('\nexport {forestMaterial,wrapBark};')]);
    }
    const contentType=({webp:'image/webp',gltf:'model/gltf+json',bin:'application/octet-stream'})[pathname.split('.').pop()]||'text/javascript';
    return route.fulfill({contentType,body});
  });
  await page.goto('http://127.0.0.1/');
  await page.evaluate(async (baseline)=>{
    const root='/experiments/flight/';
    const load=name=>import(root+'js/'+name+'.js');
    const [T,flora,trees,montane,forest,art,polylepis]=await Promise.all([
      import(root+'vendor/three.module.js'),...['llaviucu/flora','illincocha/wood','montane/trees','llaviucu/forest','plant-art','polylepis'].map(load)]);
    const woodProfile=baseline?null:await load('llaviucu/arbor-growth');
    const atlas=art.createLandscapePlants(true).texture;
    const tree=await polylepis.loadPolylepis();
    const world={lightPlants:m=>m,barkMaps:tree.barkMaps};
    const paint=forest.forestMaterial(world,atlas);
    // Approximate changing light on this neutral specimen stage. Final
    // habitat reviews use the real game, including shadows, weather and fog.
    const oc={value:0};
    const shade=paint.onBeforeCompile;
    paint.onBeforeCompile=function(s){
      shade(s);
      s.uniforms.sheetSky=oc;
      s.vertexShader='varying float key; uniform float sheetSky;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nkey=mix(.87+.44*dot(normal,normalize(vec3(-.35,.8,.58))),.89+.18*normal.y,sheetSky);');
      s.fragmentShader='varying float key;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight*=key;\n#include <opaque_fragment>');
    };
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    const camera=new T.PerspectiveCamera(56,1,.005,90);
    const scene=new T.Scene();
    const plane=new T.Mesh(new T.PlaneGeometry(70,70),new T.MeshBasicMaterial({color:0xc6c4ac,side:T.DoubleSide}));
    plane.rotation.x=-Math.PI/2;
    scene.add(plane);
    const accent=new T.MeshBasicMaterial({color:0x8f6948,side:T.DoubleSide});
    const ids=['myrcianthes','ocotea','prumnopitys','miconia','weinmannia','hedyosmum','cornus','vallea'];
    const heights=Object.fromEntries(flora.valleyFlora.map(p=>[p.id,p.height]));
    const hill={sampleWater:()=>false,sampleHeight:()=>0,sampleBase:()=>0};
    const locations=trees.woodPlan(hill).plan;
    const adults=['myrcianthes','ocotea','weinmannia'];
    const tall=['ocotea','weinmannia'];
    const sets={
      cuffs:tall.flatMap(id=>[155,526,897].map(seed=>({id,seed,view:'cuff',yaw:id==='ocotea'?2.445:2.371}))),
      rootside:tall.flatMap(id=>[155,526,897].map((seed,i)=>({id,seed,view:'lowfork',yaw:[2.445,-.653,1.441][i]}))),
      rest:tall.flatMap(id=>[155,526,897].map((seed,i)=>({id,seed,view:'rest',yaw:[.796,1.471,2.445][i]}))),
      flank:tall.flatMap(id=>[155,526,897].map(seed=>({id,seed,view:'elbow',yaw:id==='ocotea'?2.445:2.371}))),
      elbows:tall.flatMap(id=>[155,526,897,1268].map(seed=>({id,seed,view:'elbow',yaw:-1.39}))),
      knuckles:tall.flatMap(id=>[155,526,897].map((seed,i)=>({id,seed,view:'knuckle',yaw:[-.48,.88,-1.39][i]}))),
      runs:tall.flatMap(id=>[155,526,897].map((seed,i)=>({id,seed,view:'riser',yaw:[1.35,-.47,2.36][i]}))),
      shoulder:tall.flatMap(id=>[155,526,897].map((seed,i)=>({id,seed,d:2,view:'shoulder',yaw:[-.33,2.81,.77][i]}))),
      leaders:tall.flatMap(id=>[155,526,897].map((seed,i)=>({id,seed,d:3,view:'arms',yaw:[-.33,2.81,.77][i]}))),
      rhythm:tall.flatMap(id=>[155,526,897,1268].map(seed=>({id,seed,d:1,yaw:.91}))),
      role:tall.flatMap(id=>[1,2,3].map(d=>({id,d,view:'elbow',yaw:-1.39}))),
      slant:tall.flatMap(id=>[155,897].map(seed=>({id,seed,view:'elbow',yaw:.51}))),
      trunk:adults.flatMap(id=>[155,526,897].map((seed,i)=>({id,seed,view:'detail',yaw:[-.38,2.36,4.82][i],cloud:i===1}))),
      bend:[155,526,897].flatMap(seed=>[-.42,1.24,4.83].map(yaw=>({id:'myrcianthes',seed,yaw,view:'bend'}))),
      margin:adults.flatMap(id=>[155,526,1268].map((seed,i)=>({id,seed,yaw:[-.71,1.93,-2.01][i],view:'margin'}))),
      cut:adults.flatMap(id=>[155,526,897].map((seed,i)=>({id,seed,yaw:[-.17,.4,.83][i],view:'cut'}))),
      tier:adults.flatMap(id=>[155,526].map((seed,i)=>({id,seed,yaw:[-.71,2.34][i],view:'tier'}))),
      feet:adults.flatMap(id=>[155,526].map((seed,i)=>({id,seed,view:'root',yaw:[-.38,2.36][i]}))),
      junction:adults.flatMap(id=>[155,897,1268].map((seed,i)=>({id,seed,yaw:[-.32,2.17,5.2][i],view:'upfork'}))),
      limb:adults.flatMap(id=>[155,897].map((seed,i)=>({id,seed,yaw:[-.32,2.17][i],view:'arm'}))),
      under:adults.flatMap(id=>[155,897].map((seed,i)=>({id,seed,yaw:[-.38,2.39][i],view:'under'}))),
      gap:adults.flatMap(id=>[1,2,3].map((d,i)=>({id,seed:155,d,yaw:-.38,view:'gap',cloud:i===1}))),
      crown:ids.map(id=>({id,view:'crown'})),
      habit:ids.map(id=>({id})),
      shoot:ids.map(id=>({id,view:'leaf'})),
      tips:ids.map(id=>({id,view:'above'})),
      backs:ids.map(id=>({id,view:'below'})),
      tank:[0,.27,-.22,.56].map(yaw=>({view:'tank',yaw})),
      trogon:[-.34,0,.39,.8].map(yaw=>({id:'ocotea',yaw,view:'shade'})),
      backlight:[155,526,897,1268].map(seed=>({id:'miconia',seed,view:'backlight'})),
      seat:['miconia','myrcianthes','prumnopitys','ocotea','weinmannia','hedyosmum','cornus','vallea'].map(id=>({id,view:'seat'})),
      panicle:[155,526,897].flatMap(seed=>[.35,-1.49].map(yaw=>({id:'miconia',seed,view:'panicle',yaw}))),
      pluck:[155,526].flatMap(seed=>[.35,1.46,3.76].map(yaw=>({id:'miconia',seed,view:'pluck',yaw}))),
      opposite:[155,526,897].flatMap(seed=>[3.06,4.52].map(yaw=>({id:'miconia',seed,view:'opposite',yaw}))),
      bouquet:[155,526].flatMap(seed=>[1,2,3].map(d=>({id:'miconia',seed,view:'bouquet',yaw:.35,d}))),
      feeding:['miconia','vallea'].flatMap(id=>[.11,1.98,3.41].map(yaw=>({id,view:'feeding',yaw}))),
      timber:[.08,1.65,3.51].flatMap(yaw=>['myrcianthes','ocotea'].map(id=>({id,yaw,view:'trunk'}))),
      watch:['orchid','bromeliad','lichen','moss'].map(view=>({view})),
      contact:['mount','fork','garden','trunk','heal','root'].map(view=>({view})),
      trials:[155,526,897,1268].flatMap(seed=>[.12,1.8].map(yaw=>({seed,yaw}))),
      reserve:[3869,7641,19007,82094].flatMap((seed,i)=>[.72,2.28].map(yaw=>({id:ids[i],seed,yaw,cloud:true}))),
      arms:ids.map(id=>({id,view:'arms'})),
      levels:['myrcianthes','ocotea','prumnopitys'].flatMap(id=>[0,1,2,3].map(d=>({id,d}))),
      optics:['myrcianthes','miconia','weinmannia'].flatMap(id=>[1,6,12,24].map(zoom=>({id,view:'optics',zoom}))),
      solid:ids.map(id=>({id,d:1,software:true})),
      logs:['whole','end','moss','join'].map(view=>({id:'fallen-log',view})),
      old:['Sarar','Arrayán'].flatMap(id=>[.26,1.84].map(yaw=>({id,yaw}))),
      wood:['tucshi','trunk','scrub','quishuar'].flatMap(id=>['full','perch'].map(view=>({id,view}))),
      cone:[2.31,3.14,3.58,4.3].map(yaw=>({id:'trunk',yaw,view:'cone'})),
      floret:['tucshi','quishuar'].flatMap(id=>[3.33,2.56].map(yaw=>({id,yaw,view:'floret'}))),
      spur:['tucshi','trunk','scrub','quishuar'].flatMap(id=>[2.4,3.15].map(yaw=>({id,yaw,view:'lens'}))),
      edge:['gynoxys','quishuar'].flatMap(id=>[false,true].map(near=>({id,near,seed:15}))),
      grove:[15,61,127,57].flatMap(seed=>[false,true].map(near=>({id:seed===57?'quishuar':'gynoxys',seed,near}))),
    };
    window.render=async name=>{
      const rows=sets[name];
      const cols=rows.length%4?3:rows.length>4?4:2;
      const width=rows.length>4?402:556,height=width;
      const canvas=document.createElement('canvas');
      canvas.width=cols*width;canvas.height=(height+30)*Math.ceil(rows.length/cols);
      renderer.setSize(width,height,false);
      const ctx=canvas.getContext('2d');
      const report=[];
      for(const [i,{id='myrcianthes',seed=155,d=3,software=false,view='whole',yaw=.28,cloud=false,zoom=1,near}] of rows.entries()){
        const detail=baseline?Math.min(2,d):d;
        const h=heights[id];
        const label=[id,(['wood','spur','cone','floret'].includes(name))?'focal':name==='old'?'fixed':seed,view==='whole'?Math.round(yaw*180/Math.PI)+'°':view];
        const group=new T.Group();
        scene.add(group);
        const mesh=(geometry,m=paint,p=null)=>{
          if(m===paint)forest.wrapBark(geometry);
          const node=new T.Mesh(geometry,m);
          if(p)node.position.copy(p);
          group.add(node);return node;
        };
        const v=(...a)=>new T.Vector3(...a);
        const look=(aim,dist,angle,pitch=0,z=1)=>{
          camera.position.set(dist*Math.sin(angle)*Math.cos(pitch),dist*Math.sin(pitch),dist*Math.cos(angle)*Math.cos(pitch)).add(v(...aim));
          camera.lookAt(...aim);camera.zoom=z; camera.updateProjectionMatrix();
        };
        let g;
        if(['wood','spur','cone','floret'].includes(name)){
          const t=locations.find(t=>t.id===id);
          g=trees.focalTree(t);
          mesh(g);
          plane.position.y=-t.y;
          if(view==='full')look([-.61,1.63-t.y,.75],4.67,3.04);
          else if(view==='cone')look([.136,.102,0],8,yaw,-.24,24);
          else if(view==='floret')look(id==='tucshi'?[.14,.17,.11]:[.14,.143,.054],5.27,yaw,.46,24);
          else if(view==='lens')look([.02,.095,.01],4.92,yaw,.14,24);
          else look([.07,.08,.025],9,3.23,.06,24);
        }else if(name==='edge'||name==='grove'){
          g=trees.canopy(id,seed,near);
          mesh(g);look([0,1.8,0],4.86,yaw);
          label[2]=near?'near':'far';
        }else if(name==='old'){
          const {parts}=montane.forestTree(Number(id==='Arrayán'));
          for(const [j,part] of parts.entries())mesh(part,[tree.wood,tree.crown,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})][j]).scale.setScalar(9);
          look([0,4.5,0],11,yaw,-.07);
        }else{
          const model=flora.makeValleyPlant(id,seed,detail,software);
          g=model.geometry;
          if(view==='arms'){
            const uv=g.attributes.uv,keep=[];
            for(let j=0;j<g.index.count;j+=3){
              if(uv.getX(g.index.getX(j))>.125&&uv.getX(g.index.getX(j))<1.76)keep.push(...g.index.array.slice(j,j+3));
            }
            g.setIndex(keep);
          }
          mesh(g,view==='arms'?accent:paint);
          if(name==='watch'||['mount','garden','tank'].includes(view))for(const [index,organ] of [[0,'moss'],[2,'lichen'],[1,'bromeliad'],[0,'orchid']]){
            mesh(flora.makeValleyPlant(organ,seed,2).geometry,paint,model.forks[index]);
          }
          look([0,h*.49,0],h*1.23,yaw,-.12);
          if(view==='crown')look([0,.735*h,0],h*.66,yaw,-.3);
          if(name==='watch'){
            const aims={orchid:[-.28,1.94,.42],bromeliad:[.51,2.67,.31],lichen:[.33,2.67,-.47],moss:[-.42,1.66,.29]};
            camera.position.set(-3.84,3.83,1.52);camera.lookAt(...aims[view]);
            camera.zoom=9;camera.updateProjectionMatrix();
          }
          if(view==='cuff')look([.63,2.19,.39],2.37,yaw,-.08,3.04);
          if(view==='lowfork')look([-.12,1.51,.18],2.29,yaw,-.083,1.92);
          if(view==='rest')look([1.22,2.66,.69],3.15,yaw,-.04,4.29);
          if(view==='elbow')look([.03,2.46,-.14],5.7,yaw,-.116,1.81);
          if(view==='knuckle')look([.83,2.34,.52],2.34,yaw,-.06,2.08);
          if(view==='shoulder')look([0,h*.53,0],h*.45,yaw,-.51,1.21);
          if(view==='riser')look([.25,2.86,-.57],2.95,yaw,-.246,1.66);
          if(view==='detail')look([0,1.14,0],1.32,yaw,.022,1.85);
          if(view==='bend')look([.07,2.21,.04],2.97,yaw,-.25,1.73);
          if(view==='tier')look([0,.46*h,0],2.21,yaw,-.43,1.2);
          if(view==='margin'&&woodProfile){
            let state=seed;
            const plan=woodProfile.scaffold(flora.valleyFlora.find(t=>t.id===id),()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296));
            const arm=plan.arms[0],start=arm.nodes[0],elbow=arm.nodes[1];
            const d=start.distanceTo(elbow);
            const takeoff=Math.min(.36*d,.36*arm.growth[3].base.distanceTo(elbow),.13);
            const base=arm.neck??start.clone().lerp(elbow,.68*(1-takeoff/d));
            const theta=arm.b+1.66+.46*Math.sin(arm.b*2.8);
            look([base.x+.18*Math.cos(theta),base.y-.075,base.z+.18*Math.sin(theta)],.46,Math.PI/2-theta+yaw,-.67,1.42);
          }
          if(view==='cut'&&woodProfile){
            let state=seed;
            const plan=woodProfile.scaffold(flora.valleyFlora.find(t=>t.id===id),()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296));
            const t=plan.a+2.52,base=woodProfile.onStem(plan.axes[0],.62+.61*plan.age);
            look([base.x+plan.r*1.46*Math.cos(t),base.y+.082,base.z+plan.r*1.46*Math.sin(t)],.63,Math.PI/2-t+yaw,.14,1.7);
          }
          if(view==='arm')look([.38,2.48,-.41],2.12,yaw,-.37,2.93);
          if(view==='under')look([.08,.44*h,0],.42*h,yaw,-1.1,1.3);
          if(view==='upfork')look([0,id==='myrcianthes'?2.4:id==='weinmannia'?3.55:5.24,0],id==='myrcianthes'?2.23:3.2,yaw,-.92,1.51);
          if(view==='gap')look([-.02,1.66,.03],[9,4,1.55][d-1],yaw,-.035,[2.1,1.66,1][d-1]);
          if(view==='trunk')look([-.08,1.58,.06],2.16,yaw,.04);
          if(view==='fork')look([-.42,1.68,.29],3.6,-.47,.03,6);
          if(view==='mount')look([-.04,2.1,.2],2.05,-.45,-.18);
          if(view==='garden')look([-.36,1.76,.31],3.68,-.68,.03,6);
          if(view==='heal')look([.03,2.38,.02],1.07,.28,.24);
          if(view==='root')look([0,.36,0],1.44,name==='feet'?yaw:-.48,.39);
          if(view==='leaf')look([1.58,2.6,.61],6,.21,.48,12);
          if(view==='tank'){
            const aim=v(.51,2.67,.31),axis=v(-3.84,3.83,1.52).sub(aim);
            camera.position.copy(axis.applyAxisAngle(v(0,1,0),yaw).add(aim));camera.lookAt(aim);
            camera.zoom=3.22;camera.updateProjectionMatrix();
          }
          if(view==='shade'){
            const offset=v(12.95-1.22,2.22-2.81,12.18-.69).applyAxisAngle(v(0,1,0),yaw);
            camera.position.copy(offset.add(v(1.22,2.81,.69)));camera.lookAt(1.22,2.81,.69);
            camera.zoom=24;camera.updateProjectionMatrix();
          }
          if(view==='backlight'){
            camera.position.set(6.55,.8,18.17);camera.lookAt(1.22,2.81,.69);
            camera.zoom=24;camera.updateProjectionMatrix();
          }
          if(view==='seat')look([1.22,2.65,.69],11.7,.3,-.08,24);
          if(view==='above')look([1.58,2.56,.61],6,.53,1.03,24);
          if(view==='below')look([1.58,2.56,.61],3,.53,-.84,12);
          if(view==='panicle')look([1.47,2.745,.69],.41,yaw,yaw>.3?-.11:.31,2.94);
          if(view==='pluck')look([1.49,2.645,.66],.78,yaw,yaw>1?.51:-.1,1.327);
          if(view==='opposite')look([-1.35,3.265,.45],.37,yaw,.31,2.03);
          if(view==='bouquet')look([1.37,2.64,.65],6.23,yaw,-.07,6);
          if(view==='feeding')look(id==='miconia'?[1.47,2.77,.69]:[1.51,2.53,.69],id==='miconia'?3.48:1.07,yaw,-.49,24);
          if(view==='optics'){look([1.52,2.61,.63],7.4,.39,.25,zoom);label[2]=zoom+'×';}
          if(id==='fallen-log'){
            if(view==='whole')look([0,.28,0],3.68,.29,.24);
            if(view==='end')look([1.53,.161,.04],.61,1.25,.21);
            if(view==='moss')look([-.3,.31,.03],.56,0,.46);
            if(view==='join')look([.67,.28,-.03],.76,.34,.18);
          }
        }
        oc.value=Number(cloud);
        const x=i%cols*width,y=Math.floor(i/cols)*(height+30);
        renderer.setClearColor(cloud?0xd2dadd:0xedece6);
        renderer.render(scene,camera);
        ctx.drawImage(renderer.domElement,x,y);
        const n=renderer.info.render.triangles-2;
        report.push(n);
        ctx.fillStyle='#243429';ctx.fillRect(x,y+height,width,30);
        ctx.fillStyle='#fff';ctx.font='15px system-ui';
        if(!['wood','old','edge','grove','spur','floret','cone'].includes(name))label.push(software?'solid':'L'+detail);
        label.push(n.toLocaleString('en-US')+' △');
        ctx.fillText(label.join('  ·  '),x+11,y+height+20);
        scene.remove(group);for(const m of group.children)m.geometry.dispose();
        plane.position.y=0;
      }
      return [canvas.toDataURL('image/webp',.9).split(',')[1],report];
    };
  },baseline);
  mkdirSync(out,{recursive:true});
  for(const set of sets.split(',')){
    const [data,counts]=await page.evaluate(name=>window.render(name),set);
    if(failures.length)throw new Error(failures.join('\n'));
    writeFileSync(resolve(out,stage+'-'+set+'.webp'),Buffer.from(data,'base64'));
    console.log(stage,set,counts.join(' '));
  }
}finally{await browser.close();}
