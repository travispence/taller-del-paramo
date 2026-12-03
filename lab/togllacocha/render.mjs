import {makeShoreline,views} from './bend.mjs';

// Render both plates from the same geometry in the unexaggerated Cajas basin.
export async function renderViews(){
  const T=await import('../../vendor/three/three.module.js');
  const data=await (await fetch(new URL('basin.json',import.meta.url))).json();
  const scene=new T.Scene(),sky=new T.Color('#d4dede');
  scene.background=sky;scene.fog=new T.FogExp2('#bacaca',.00056);
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(1152,648);
  // Sample just the nearby fitted terrain triangles for the mainland join.
  const cells=new Map();
  const cellKey=(ix,iz)=>ix+','+iz;
  for(let i=0;i<data.land.length;i+=3){
    const triangle=data.land.slice(i,i+3).map(n=>data.points.slice(3*n,3*n+3));
    const xs=triangle.map(p=>Math.floor(p[0]/40)),zs=triangle.map(p=>Math.floor(p[2]/40));
    if(Math.min(...xs)>9 || Math.max(...xs)<-7 || Math.min(...zs)>6 || Math.max(...zs)<-8)continue;
    for(let ix=Math.min(...xs);ix<=Math.max(...xs);ix++)for(let iz=Math.min(...zs);iz<=Math.max(...zs);iz++){
      const key=cellKey(ix,iz);if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(triangle);
    }
  }
  function dryGround(x,z){
    for(const [a,b,c] of cells.get(cellKey(Math.floor(x/40),Math.floor(z/40)))??[]){
      const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-uz*vx;
      if(Math.abs(det)<1e-7)continue;
      const s=((x-a[0])*vz-(z-a[2])*vx)/det,t=(ux*(z-a[2])-uz*(x-a[0]))/det;
      if(s>=0 && t>=0 && s+t<=1)return a[1]+s*(b[1]-a[1])+t*(c[1]-a[1]);
    }
  }
  // Native terrain and waterway clearances sampled on the shared model grid.
  const clearance=new Map(data.corridorClearanceCm);
  const bankClearance=data.bankClearanceCm.map(entries=>new Map(entries));
  const {patches,heightAt}=makeShoreline(T,0,{
    groundAt:(x,z,id)=>id===undefined?(dryGround(x,z)??0):data.matGroundCm[id]/100,
    clearanceAt:(x,z,id)=>(clearance.get(id)??Infinity)/100,
    bankOptions:{groundAt:(x,z)=>dryGround(x,z)??0,
      clearanceAt:(x,z,id,patch)=>(bankClearance[patch-1].get(id)??Infinity)/100}
  });
  for(const p of patches)scene.add(p.mat,p.detail);
  scene.add(new T.HemisphereLight('#f9fbec','#a09978',1.85));
  const sun=new T.DirectionalLight('#fff3d0',1.22);sun.position.set(-35,50,-12);scene.add(sun);
  const positions=new T.Float32BufferAttribute(data.points,3),colors=[],color=new T.Color();
  for(let i=0;i<data.colors.length;i+=3){
    color.setRGB(data.colors[i]/255,data.colors[i+1]/255,data.colors[i+2]/255,T.SRGBColorSpace);
    colors.push(color.r,color.g,color.b);
  }
  function basin(indices,material){
    const g=new T.BufferGeometry();g.setAttribute('position',positions);
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeVertexNormals();scene.add(new T.Mesh(g,material));return g;
  }
  const grain=`
    float hash2(vec2 p){return fract(sin(dot(mod(p,317.),vec2(41.71,197.3)))*13457.43);}
    float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);}
  `;
  const land=new T.MeshLambertMaterial({vertexColors:true});
  basin(data.land,land);
  const grass=await new T.TextureLoader().loadAsync(new URL('../stream-reaches/photos/turfTile.webp',import.meta.url).href);
  grass.wrapS=grass.wrapT=T.RepeatWrapping;
  land.onBeforeCompile=shader=>{
    shader.uniforms.turf={value:grass};
    shader.vertexShader='varying vec3 basinPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbasinPoint=position;');
    shader.fragmentShader='uniform sampler2D turf; varying vec3 basinPoint;\n'+grain+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=basinPoint.xz;float m=noise2(p*.037)+.52*noise2(p*.081)+.20*noise2(p*.28);
      float grassA=texture2D(turf,p/11.+vec2(m*.13,0.)).g;
      float grassB=texture2D(turf,mat2(.6,-.8,.8,.6)*p/24.).g;
      diffuseColor.rgb*=(.71+.35*m)*(.66+.53*grassA+.31*grassB);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.145,.14),
        clamp((basinPoint.y*.0019+.15)*(.48+.55*m),0.,.70));`);
  };
  const cloud=new T.Mesh(new T.SphereGeometry(2550,40,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:grain+`varying vec3 p;void main(){vec3 dir=normalize(p);vec2 q=dir.xz/(.16+max(0.,dir.y))*2.;
      float cloud=noise2(q)+.52*noise2(q*2.1)+.25*noise2(q*4.3)+.12*noise2(q*9.);
      vec3 c=mix(vec3(.36,.50,.60),vec3(.81,.82,.78),smoothstep(.45,1.25,cloud));
      gl_FragColor=vec4(mix(vec3(.67,.73,.72),c,smoothstep(-.04,.3,dir.y)),1.);
      #include <colorspace_fragment>
    }`}));
  scene.add(cloud);
  const water=new T.ShaderMaterial({vertexShader:`
    varying vec3 point;void main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:grain+`varying vec3 point;void main(){
      vec3 dir=normalize(cameraPosition-point);
      float horizon=pow(1.-abs(dir.y),2.2);
      float wave=sin(point.z*11.+1.9*sin(point.x*2.7))+sin(point.z*19.+point.x*2.+sin(point.x*4.));
      float fine=1.-smoothstep(.25,2.5,fwidth(point.z*12.));
      vec3 col=mix(vec3(.15,.22,.20),vec3(.47,.55,.55),.40+.60*horizon);
      float wind=noise2(point.xz*vec2(.18,.62))+ .4*noise2(point.xz*.051);
      float reflection=smoothstep(.60,.96,wind);
      col=mix(col,vec3(.085,.15,.15),.13*reflection);col+=vec3(.025)*wave*fine;gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`});
  basin(data.water,water);
  const images={};
  for(const [name,{eye,look,above,fov,lookHeight}] of Object.entries(views)){
    const camera=new T.PerspectiveCamera(fov,16/9,.035,3500);
    camera.position.set(eye[0],Math.max(heightAt(...eye)??-Infinity,dryGround(...eye)??0)+above,eye[1]);camera.lookAt(look[0],lookHeight,look[1]);
    renderer.render(scene,camera);images[name]=await new Promise(resolve=>renderer.domElement.toBlob(resolve,'image/webp',.95));
  }
  grass.dispose();patches[0].mat.material.map.dispose();
  scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();return images;
}

const renderButton=document.querySelector('#render');
const studyUrls=new Map();
renderButton?.addEventListener('click',async()=>{
  const status=document.querySelector('#status-note');
  renderButton.disabled=true;status.textContent='Rendering the bend…';
  try{
    const images=await renderViews();
    for(const [name,blob] of Object.entries(images)){
      const img=document.getElementById(name),url=URL.createObjectURL(blob);
      img.src=url;img.parentElement.href=url;
      if(studyUrls.has(name))URL.revokeObjectURL(studyUrls.get(name));
      studyUrls.set(name,url);
    }
    status.textContent='Both views updated.';
  }catch{status.textContent='Live rendering is unavailable. The saved views are shown.'}
  finally{renderButton.disabled=false}
});
