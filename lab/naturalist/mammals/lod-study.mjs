// Inspect the shoulder under magnification as the projected size rises.
// Hold the camera, light and pose still. Feed a progressively narrower
// field of view only to level selection so each pixel remains comparable.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [name='lod',list='culpeo,mountain-coati,mountain-paca,brocket',out='.']=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const browser=await chromium.launch({channel:'chrome',timeout:90000,args:['--use-angle=metal','--disable-gpu-shader-disk-cache']});
try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(root+'data/fauna/models.json');
  const result=await page.evaluate(async ({root,list})=>{
    const T=await import(root+'vendor/three.module.js');
    const {makeMammal}=await import(root+'js/llaviucu/fauna-mammals.js');
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.01,80),choice=camera.clone();
    const hemi=new T.HemisphereLight(0xe2ebff,0x918579,2),sun=new T.DirectionalLight(0xffedcf,2.3);
    sun.position.set(.75,1,.36);
    scene.add(hemi,sun,new T.AmbientLight(0xffffff,.15));
    const ids=list.split(','),w=250,h=176;
    const spans=[.07,.13,.18,.21,.235,.248,.252,.269,.31,.35,.42,.58,.78,1.25,1.65];
    const keep=[.07,.235,.252,.31,.58,1.65];
    const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
    sheet.width=w*keep.length;sheet.height=h*ids.length;
    ctx.fillStyle='#d8dbd4';
    ctx.fillRect(0,0,sheet.width,sheet.height);
    const samples=document.createElement('canvas'),read=samples.getContext('2d',{willReadFrequently:true});
    samples.width=w;samples.height=h;
    renderer.setSize(w,h);
    const stats={};
    for(const [i,id] of ids.entries()){
      const model=makeMammal(id,47);scene.add(model.group);
      model.animate(.43,'Listening');
      const mantle=model.group.getObjectByName('Mantle'),fur=mantle.getObjectByName('Mantle fur');
      const bb=new T.Box3().setFromBufferAttribute(mantle.geometry.attributes.aBind);
      const at=bb.getCenter(new T.Vector3()),width=bb.max.x-bb.min.x;
      at.x-=width*.10;
      camera.position.copy(at);
      camera.position.z+=width*.95;camera.lookAt(at);
      camera.aspect=w/h;camera.updateProjectionMatrix();
      choice.position.copy(camera.position);choice.updateMatrixWorld();
      model.group.traverse(o=>{
        if(!o.isMesh||o.isInstancedMesh||!o.material.uniforms?.uShells)return;
        const select=o.onBeforeRender;
        o.onBeforeRender=(r,s)=>select(r,s,choice);
      });
      let prev=null;stats[id]=[];
      for(const span of spans){
        choice.projectionMatrix.elements[5]=span*choice.position.length()/width;
        renderer.render(scene,camera);
        read.clearRect(0,0,w,h);read.drawImage(renderer.domElement,0,0);
        if(keep.includes(span))ctx.drawImage(renderer.domElement,w*keep.indexOf(span),h*i);
        const img=read.getImageData(0,0,w,h).data;
        let lum=0,delta=0,n=0;
        for(let k=0;k<img.length;k+=4){
          if(img[k+3]<245||prev&&prev[k+3]<245)continue;
          lum+=(img[k]+2*img[k+1]+img[k+2])*.25;
          if(prev)delta+=(Math.abs(img[k]-prev[k])+Math.abs(img[k+1]-prev[k+1])+Math.abs(img[k+2]-prev[k+2]))/3;
          n++;
        }
        prev=img;
        stats[id].push([span,fur.count,renderer.info.render.triangles,+((lum/n).toFixed(2)),+((delta/n).toFixed(2))]);
      }
      model.dispose();
    }
    renderer.dispose();
    return {stats,sheet:sheet.toDataURL('image/webp',.95).split(',')[1]};
  },{root,list});
  if(errors.length)throw Error(errors.join('\n'));
  console.log('Projected diameter, coat layers, submitted triangles, mean 8-bit intensity, mean channel change');
  for(const [id,rows] of Object.entries(result.stats))console.log(id,JSON.stringify(rows));
  await writeFile(out+'/'+name+'-lod.webp',Buffer.from(result.sheet,'base64'));
  await writeFile(out+'/'+name+'-lod.json',JSON.stringify(result.stats,null,2)+'\n');
}finally{await browser.close();}
