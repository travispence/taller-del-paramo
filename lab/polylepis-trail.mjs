import * as THREE from '../vendor/three/three.module.js';
import {random} from '../scripts/plant_lsystem3d.mjs';
import {fieldTree} from './polylepis-field.mjs';
import {groveStand, groveCamera, trailNear, ground, track, surfaceNoise} from './polylepis-grove.mjs';
import {surfaceFrames, tubeRing, mossCover, mossPile, prepareBark, trailBarkSkin} from './polylepis-bark.mjs';
import {crownLobes, crownShoots, crownTileScale, spurTile} from './polylepis-leaves.mjs';

const tau=2*Math.PI;
const xyz=p=>p.slice(0,3);

function geometry(positions, indices, uvs) {
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  mesh.setIndex(indices);
  if (uvs) mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  return mesh;
}

export function woodMesh(tree, seed, climate, material, distant=false) {
  const positions=[], indices=[], uvs=[], cover=[], light=[];
  tree.axes.forEach((axis,index)=>{
    if (axis.points.length<2 || (distant && axis.order>2)) return;
    const phase=random((seed>>>0)^Math.imul((axis.sourceIndex??index)+1,0x92d68ca5))()*tau;
    const sides=distant ? 5 : axis.order<=1 ? 12 : axis.order===2 ? 8 : 4;
    const points=!distant && axis.order<3 ? axis.points : axis.points.filter((_,i,a)=>i%2===0 || i===a.length-1);
    const frames=surfaceFrames(points,points.map(xyz),xyz);
    for (const [row,f] of frames.entries()) {
      const collar=axis.parent<0 ? 1 : .03+.97*Math.min(1,f.distance/(f.radius*2.2 || 1));
      for (let j=0;j<=sides;j++) {
        const phi=tau*j/sides;
        const moss=mossCover(f,phi,phase,climate);
        positions.push(...tubeRing(f,j,sides,phase,collar*(1+.32*moss)));
        uvs.push(j/sides,(f.distance/1.37+phase/tau)*.5);
        cover.push(moss);
        const up=f.upU*Math.cos(phi)+f.upV*Math.sin(phi);
        light.push(.62+.27*up+(axis.order>2 ? -.18 : .06));
        if (row && j) {
          const n=cover.length-1, p=n-sides-1;
          indices.push(p-1,p,n-1,p,n,n-1);
        }
      }
    }
  });
  const mesh=geometry(positions,indices,uvs);
  mesh.setAttribute('cover',new THREE.Float32BufferAttribute(cover,1));
  mesh.setAttribute('light',new THREE.Float32BufferAttribute(light,1));
  return new THREE.Mesh(mesh,material);
}

function texture(canvas, repeat=false) {
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  if (repeat) map.wrapS=map.wrapT=THREE.RepeatWrapping;
  return map;
}

export function materials() {
  const bark=texture(trailBarkSkin(),true), moss=texture(mossPile(),true);
  const wood=new THREE.MeshBasicMaterial({map:bark,side:THREE.DoubleSide});
  wood.onBeforeCompile=shader=>{
    shader.uniforms.mossMap={value:moss};
    shader.vertexShader='attribute float cover, light; varying float vCover, vLight;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCover=cover; vLight=light;');
    shader.fragmentShader='uniform sampler2D mossMap; varying float vCover, vLight;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 pile=texture2D(mossMap,vMapUv*vec2(2.,7.)).rgb;
        float mask=smoothstep(.18,.78,vCover+(pile.g-.15)*.6);
        diffuseColor.rgb=mix(diffuseColor.rgb,pile,mask)*vLight;
      `);
  };
  // Each cell has a transparent border around its spray. The same atlas is
  // shared by every crown, including the twig-shaped openings in the silhouette.
  const atlas=document.createElement('canvas');
  atlas.width=12*80; atlas.height=9*80;
  const brush=atlas.getContext('2d');
  for(let shade=0;shade<9;shade++) for(let variant=0;variant<12;variant++)
    brush.drawImage(spurTile(shade,variant),variant*80+4,shade*80+4);
  const canopy=new THREE.MeshBasicMaterial({map:texture(atlas),side:THREE.DoubleSide,alphaTest:.2});
  return {wood,canopy};
}

export function crownMesh(tree, settings, material, distant=false, lobes=crownLobes(tree,settings.seed,settings.age,settings.exposure,settings.stage)) {
  const positions=[], indices=[], uvs=[];
  for(const lobe of lobes) {
    const shoots=crownShoots(lobe);
    const tileScale=lobe.fan ? crownTileScale(lobe) : null;
    for(let i=0;i<shoots.length;i+=distant ? 4 : 1) {
      const shoot=shoots[i];
      const rng=random(shoot.seed), axis=new THREE.Vector3(...shoot.axis);
      const w=lobe.r*(.68+.36*rng())*(distant ? 1.62 : 1)*(tileScale?.[0] ?? 1);
      const h=w*(.96+.54*rng())*(tileScale?.[1] ?? 1);
      const light=.63*axis.y-.48*axis.x+.18*axis.z;
      const tone=THREE.MathUtils.clamp(Math.round(shoot.tone+light*1.55-lobe.shade*.65),0,8);
      const u=Math.floor(rng()*12)/12, v=(8-tone)/9;
      // Keep the actual shoot axis and attachment fixed as the player turns.
      const angle=rng()*tau, right=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
      right.addScaledVector(axis,-axis.dot(right)).normalize();
      const origin=new THREE.Vector3(...shoot.end), base=positions.length/3;
      for(const [x,y] of [[-.5,-.36],[.5,-.36],[.5,.64],[-.5,.64]])
        positions.push(...origin.clone().addScaledVector(right,x*w).addScaledVector(axis,y*h).toArray());
      uvs.push(u,v,u+1/12,v,u+1/12,v+1/9,u,v+1/9);
      indices.push(base,base+1,base+2,base,base+2,base+3);
    }
  }
  return new THREE.Mesh(geometry(positions,indices,uvs),material);
}

export function terrain(seed,stand,width=40,depth=44) {
  const noise=surfaceNoise(seed);
  const mesh=new THREE.PlaneGeometry(width,depth,Math.round(width*4),Math.round(depth*4));
  mesh.rotateX(-Math.PI/2);
  mesh.translate(0,0,-2);
  const pts=mesh.attributes.position;
  for(let i=0;i<pts.count;i++) pts.setY(i,ground(pts.getX(i),pts.getZ(i)));
  const tile=document.createElement('canvas');
  tile.width=tile.height=768;
  const ctx=tile.getContext('2d'), img=ctx.createImageData(tile.width,tile.height);
  for(let j=0;j<tile.height;j++) for(let i=0;i<tile.width;i++) {
    const x=((i+.5)/tile.width-.5)*width,z=((j+.5)/tile.height-.5)*depth-2;
    const coarse=noise(x*.9,z*.9), path=Math.abs(x-track(z))<.71+coarse*.43;
    let l=coarse*23+noise(x*13,z*13)*19+noise(x*85,z*85)*14+noise(x*3,z*3)*13;
    for(const {position:p} of stand) {
      const d=(x-p[0])**2+(z-p[2])**2;
      if(d<5) l-=24*Math.exp(-d*1.1)+26*Math.exp(-d*18);
    }
    const n=(i+j*tile.width)*4;
    img.data[n]=(path?83:59)+l; img.data[n+1]=(path?76:65)+l;
    img.data[n+2]=(path?64:43)+.76*l; img.data[n+3]=255;
  }
  ctx.putImageData(img,0,0);
  return new THREE.Mesh(mesh,new THREE.MeshBasicMaterial({map:texture(tile)}));
}

export function banks(seed,extent=1) {
  const group=new THREE.Group(), placements=[];
  for (let i=0;i<360*extent;i++) {
    const rng=random((seed+1883)^Math.imul(i+1,0x359bf137));
    const x=(rng()*16-8)*extent,z=(rng()*20-10)*extent-1,size=.09+.4*rng()**3;
    if(Math.abs(x-track(z))<.88) continue;
    const stone=new THREE.Object3D();
    stone.position.set(x,ground(x,z),z);
    stone.scale.set(size,size*(.32+.45*rng()),size*.79);
    stone.rotation.y=rng()*tau; stone.updateMatrix();
    placements.push(stone.matrix);
  }
  const rocks=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),
    new THREE.MeshLambertMaterial({color:0x747650,flatShading:true}),placements.length);
  placements.forEach((matrix,i)=>rocks.setMatrixAt(i,matrix));
  group.add(rocks);
  const verts=[], faces=[], noise=surfaceNoise(seed);
  for(let i=0;i<1650*extent;i++) {
    const rng=random((seed+3827)^Math.imul(i+1,0x359bf137));
    const x=(rng()-.5)*18*extent,z=(rng()*17-8.5)*extent-.5,patch=noise(x*1.3,z*.9);
    if(patch<.29 || Math.abs(x-track(z))<.61+patch*.63) continue;
    const length=(.035+.30*rng()**2)*(.57+.85*patch), y=ground(x,z)-.005;
    for(let k=0;k<7;k++) {
      const a=rng()*tau, dx=Math.cos(a), dz=Math.sin(a), w=length*.06, n=verts.length/3;
      verts.push(x-w*dz,y,z+w*dx,x+w*dz,y,z-w*dx,
        x+length*.65*dx,y+length*(.4+.6*rng()),z+length*.65*dz);
      faces.push(n,n+1,n+2);
    }
  }
  group.add(new THREE.Mesh(geometry(verts,faces),new THREE.MeshBasicMaterial({color:0x52603a,side:THREE.DoubleSide})));
  return group;
}

export async function createTrail(canvas) {
  await prepareBark(34);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera();
  scene.background=new THREE.Color(0xc9cfbe);
  scene.fog=new THREE.FogExp2(0xc9cfbe,.043);
  scene.add(new THREE.HemisphereLight(0xfff9dc,0x63674a,1.7));
  const sun=new THREE.DirectionalLight(0xffe7ca,1.2);
  sun.position.set(-4,8,2); scene.add(sun);
  const shared=materials();
  let grove,signature;
  function rebuild(options) {
    if(grove) {
      scene.remove(grove);
      grove.traverse(obj=>{
        obj.geometry?.dispose();
        if (obj.isInstancedMesh) obj.dispose();
        if (obj.material && obj.material!==shared.wood && obj.material!==shared.canopy) {
          obj.material.map?.dispose(); obj.material.dispose();
        }
      });
    }
    grove=new THREE.Group();
    const stand=groveStand(options.seed,options.stage>=33);
    grove.add(terrain(options.seed,stand),banks(options.seed));
    for(const item of stand) {
      const settings={...options,seed:item.seed,age:item.age??options.age,habit:item.habit??options.habit};
      const tree=fieldTree(item.seed,settings), group=new THREE.Group();
      group.add(woodMesh(tree,item.seed,settings.age*.34-settings.exposure*.33,shared.wood),
        crownMesh(tree,settings,shared.canopy));
      group.position.fromArray(item.position); group.scale.setScalar(item.size);
      group.rotation.y=-item.turn; grove.add(group);
    }
    scene.add(grove);
  }
  return function draw(options,{width,height,density}) {
    const key=[options.stage,options.seed,options.habit,options.age,options.exposure].join('/');
    if(key!==signature) {rebuild(options);signature=key;}
    if (canvas.width!==Math.floor(width*density) || canvas.height!==Math.floor(height*density)) {
      renderer.setDrawingBufferSize(width,height,density);
    }
    const eye=groveCamera(options.yaw,width,height,options);
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(height/(2*eye.focal)));
    camera.aspect=width/height; camera.near=trailNear; camera.far=65;
    camera.position.set(eye.x,eye.y,eye.z);
    camera.rotation.y=options.yaw*Math.PI/180;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=2*eye.horizon/height-1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    renderer.render(scene,camera);
  };
}
