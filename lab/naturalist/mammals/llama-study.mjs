// A paired gait and expression inspection using the packaged glTF and
// Cajas visual adapter. The analytic hillside is also sampled under
// every foot. The ground grid is 20 cm between fine lines.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [label='trial',folder='.',...modes]=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const browser=await chromium.launch({channel:'chrome',timeout:90000,args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))});
  await page.goto(root+'data/fauna/models.json');
  for(const mode of modes.length?modes:['walk','graze','faces']){
    const {plate,stats}=await page.evaluate(async ({root,mode})=>{
      const T=await import(root+'vendor/three.module.js');
      const {createVisual}=await import(root+'js/fauna/visuals.js');
      const base=root+'data/fauna/',book=await fetch(base+'models.json').then(r=>r.json());
      const config=book.llama.providers[book.llama.default];
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(20,1,.05,100);
      const hemi=new T.HemisphereLight(0xe2ebff,0x918579,2);
      const sun=new T.DirectionalLight(0xffedcf,2.3);
      sun.position.set(.53,1,-.65);
      scene.add(hemi,sun,new T.AmbientLight(0xffffff,.15));
      scene.background=new T.Color(0xbec8ca);
      const turn=mode==='turn',crown=mode==='crown',stop=mode==='stop',slow=mode==='slow',walk=turn||['walk','feet','slow'].includes(mode);
      const face=['faces','lips'].includes(mode)||crown,mouth=mode==='lips';
      const width=face?504:436,height=face?320:280;
      const grid=new T.GridHelper(14,70,0x78807a,0xa3aaa4);
      const groundMesh=new T.Mesh(new T.PlaneGeometry(14,14,70,70).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0xa2aa96}));
      scene.add(grid,groundMesh);
      const times=turn?Array.from({length:12},(_,j)=>1+j*.145):stop?[1.26,1.47,1.68,1.82,1.95,2.11,2.27,2.63,3.27,3.63,3.85,4.22]:walk?[.34,.75,1.21,1.54,1.87,2.14,2.36,2.56,2.88,3.15,3.37,3.58]:
        mode==='graze'?[.33,.52,.71,.94,1.25,1.64,1.97,2.28,2.83,3.17,3.47,3.82]:
        mode==='slope'||mode==='variety'?[1.51,2.02,2.47,2.83]:mouth?[1.34,1.57,1.8,2.03]:[.2,.4,.6,.8];
      const seeds=crown||mode==="variety"?[1,28,5]:times.length===4?[2,12,21]:[2];
      const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
      sheet.width=4*width;sheet.height=3*height;
      ctx.imageSmoothingQuality='high';
      renderer.setSize(2*width,2*height);
      camera.aspect=width/height;camera.updateProjectionMatrix();
      const stats=[];
      for(const [row,seed] of seeds.entries()){
        const slope=slow?-.16:walk||stop?.135:mode==='slope'||mouth?[0,.19,-.19][row]:0;
        const across=slope?.087:0;
        const ground=(x,z)=>-slope*z+across*x+(slope?.021*Math.sin(z*5+x*3):0);
        for(const o of [groundMesh,grid]){
          const {position:p}=o.geometry.attributes;
          for(let i=0;i<p.count;i++)p.setY(i,ground(p.getX(i),p.getZ(i))-(o===grid?0:.002));
          p.needsUpdate=true;
          if(o===groundMesh)o.geometry.computeVertexNormals();
        }
        grid.visible=!slope&&!face;
        const m=createVisual(config,{base,seed,ground});
        await m.ready;scene.add(m.object);
        let frame=0,cx=0,z=0,distance=0;
        const head=new T.Vector3(),lip=new T.Vector3();
        for(const [j,t] of times.entries()){
          while(frame<Math.round(t*60)){
            const u=frame++/60;
            const speed=turn?Math.min(.67,u*2):stop?Math.max(0,Math.min(1,u*1.8,(1.75-u)*1.65)):walk?Math.min(slow?.37:1,u*2):0;
            const act=stop?(u<1.6?'idle':u<3.45?'graze':'alert'):walk?'idle':face&&!mouth?'idle':u<.33?'idle':u<3?'graze':'alert';
            const yaw=turn?Math.max(0,Math.min(Math.PI,(u-1)*2)):0,fx=Math.sin(yaw),fz=-Math.cos(yaw);
            cx+=fx*speed/60;z+=fz*speed/60;distance+=speed/60;
            const pitch=Math.atan2(ground(cx+.65*fx,z+.65*fz)-ground(cx-.65*fx,z-.65*fz),1.3);
            const roll=.6*Math.atan2(ground(cx+.4*fz,z-.4*fx)-ground(cx-.4*fz,z+.4*fx),.8);
            m.act(act);m.setGait(speed);m.setTransform(cx,ground(cx,z),z,yaw,pitch,roll);
            m.update(1/60);
          }
          m.object.updateMatrixWorld(true);
          m.attachment('mouth',lip);m.attachment('head',head);
          const aim=crown?head.clone().lerp(lip,.28).add(new T.Vector3(0,.09,0)):mouth?lip.clone().lerp(head,.38):face?head.clone().lerp(lip,.28):
            new T.Vector3(cx,ground(cx,z)+(mode==='feet'?.295:.91),z-.11);
          if(mode==='variety')aim.z-=.11;
          const span=crown?.92:mouth?.56:face?.83:mode==='feet'?2.2:3.54;
          const theta=face?[0,.72,1.57,-.52][j]:mode==='slope'||mode==='variety'?[.07,.73,1.51,-.64][j]:slow?1.22:walk?.22:stop?.31:.065;
          const phi=face?.095:mode==='feet'?.072:.09;
          const dist=span*.5/Math.tan(camera.fov*Math.PI/360)/camera.aspect;
          camera.position.set(Math.cos(theta)*Math.cos(phi),Math.sin(phi),-Math.sin(theta)*Math.cos(phi)).multiplyScalar(dist).add(aim);
          camera.lookAt(aim);
          sun.intensity=row===2?.3:2.3;hemi.intensity=row===2?2.76:2;
          renderer.render(scene,camera);
          const x=(j%4)*width,y=(row+(j>>2))*height;
          ctx.drawImage(renderer.domElement,x,y,width,height);
          const clearance=Math.round((lip.y-ground(lip.x,lip.z))*1000);
          ctx.fillStyle='rgba(16,27,29,.8)';ctx.fillRect(x,y+height-18,153,18);
          ctx.fillStyle='#fff';ctx.font='12px system-ui';
          ctx.fillText('s'+seed+'   '+t.toFixed(2)+' s   '+(walk?distance.toFixed(2)+' m':clearance+' mm'),x+6,y+height-5);
          stats.push({t,seed,clearance,triangles:renderer.info.render.triangles-9800,draws:renderer.info.render.calls});
        }
        m.dispose();
      }
      renderer.dispose();
      return {stats,plate:sheet.toDataURL('image/webp',.865).split(',')[1]};
    },{root,mode});
    if(errors.length)throw Error(errors.join('\n'));
    await writeFile(folder+'/'+label+'-'+mode+'.webp',Buffer.from(plate,'base64'));
    console.log(mode,stats[0].triangles,stats.map(q=>q.clearance).join(' '));
  }
}finally{await browser.close();}
