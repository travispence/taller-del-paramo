import * as T from '../../vendor/three/three.module.js';
import {branchingSites,grassAtContact} from './growth.mjs';
import {mineralGrain} from '../rock-surface/mineral-grain.mjs';
import {channel,groundAt,random} from './placement.mjs';

// Use the same diagonal and cell size as PlaneGeometry after rotation.
export function terrainHeight(site,x,z) {
  const step=.25, x0=Math.floor(x/step)*step, z0=Math.floor(z/step)*step;
  const u=(x-x0)/step,v=(z-z0)/step;
  const b=groundAt(site,x0+step,z0),c=groundAt(site,x0,z0+step);
  if(u+v<=1) return (1-u-v)*groundAt(site,x0,z0)+u*b+v*c;
  return (u+v-1)*groundAt(site,x0+step,z0+step)+(1-v)*b+(1-u)*c;
}

export function makeTerrain(site,onLoad) {
  const group=new T.Group(), grid=new T.PlaneGeometry(32,26,128,104);
  grid.rotateX(-Math.PI/2);
  const positions=grid.attributes.position, colors=[], color=new T.Color();
  const turf=new T.Color('#839254'), sediment=new T.Color('#817767');
  for(let i=0;i<positions.count;i++) {
    const x=positions.getX(i),z=positions.getZ(i);
    positions.setY(i,groundAt(site,x,z));
    const soil=site==='bed'?Math.max(0,1-Math.abs(x-channel(z))/1.9):.15;
    const m=.92+.08*Math.sin(x*1.65+z)*Math.cos(z*1.7)+.05*Math.sin(x*4.1-z*2.4);
    color.copy(turf).lerp(sediment,soil).multiplyScalar(m).toArray(colors,3*i);
  }
  grid.setAttribute('color',new T.Float32BufferAttribute(colors,3));grid.computeVertexNormals();
  const tile=site==='bed'?'stoneTile':'turfTile';
  const texture=new T.TextureLoader().load(new URL('../stream-reaches/photos/'+tile+'.webp',import.meta.url).href,onLoad);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(28,23);texture.anisotropy=4;
  const ground=new T.Mesh(grid,new T.MeshStandardMaterial({vertexColors:true,map:texture,roughness:1}));
  // Break up the repeated photographic tile at the wide patch scale.
  ground.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', [
      'vec2 uv=vMapUv;',
      'vec2 shift=.16*vec2(sin(uv.y*.81+uv.x*.33),cos(uv.x*.72-uv.y*.41));',
      'vec4 fine=texture2D(map,uv+shift);',
      'vec4 broad=texture2D(map,mat2(.57,.82,-.82,.57)*uv*.58+shift);',
      'diffuseColor*=mix(fine,broad,.45);',
    ].join('\n'));
  };
  ground.receiveShadow=true;group.add(ground);
  const rng=random(803), vertices=[], shades=[];
  const grass=[new T.Color('#4e6134'),new T.Color('#9eaa5c'),new T.Color('#c4ad70')];
  for(let i=0;i<17500;i++) {
    const x=(rng()-.5)*29,z=(rng()-.5)*24;
    if(site==='bed' && Math.abs(x-channel(z))<1.45 && rng()<.96) continue;
    const h=(.065+rng()**2*.15)*(site==='bed'?1.4:1);
    for(let j=0;j<4;j++) {
      const a=rng()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);
      const bx=x+dx*.045,bz=z+dz*.045,by=terrainHeight(site,bx,bz)-.009,w=h*.048;
      vertices.push(bx-dz*w,by,bz+dx*w,bx+dz*w,by,bz-dx*w,bx+dx*h*.34,by+h,bz+dz*h*.34);
      for(const c of [grass[0],grass[0],grass[rng()<.25?2:1]]) shades.push(c.r,c.g,c.b);
    }
  }
  const blades=new T.BufferGeometry();
  blades.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  blades.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  const cover=new T.Mesh(blades,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  group.add(cover);return group;
}

export function makeGrowthMeshes() {
  const up=new T.Vector3(0,1,0);
  // Low, broken mats with a dark skirt and small yellow-green tips.
  const cushionShape=new T.IcosahedronGeometry(1,3), tuft=cushionShape.attributes.position;
  const tips=[];
  for(let i=0;i<tuft.count;i++) {
    const x=tuft.getX(i),y=tuft.getY(i),z=tuft.getZ(i);
    const ripple=Math.sin(x*23+z*11)*Math.cos(z*29-y*17);
    const lobes=1+.14*Math.cos(x*6.5-z*3)+.10*ripple;
    tuft.setXYZ(i,x*lobes,y*(.81+.35*ripple),z*lobes);
    const value=.57+.25*y+.17*ripple;
    tips.push(value,value,value*.87);
  }
  const points=Array.from(tuft.array), shoots=random(6103);
  for(let i=0;i<55;i++) {
    const a=shoots()*Math.PI*2,r=Math.sqrt(shoots())*.93;
    const x=r*Math.cos(a),z=r*Math.sin(a),y=Math.sqrt(1-r*r)*.84;
    const angle=shoots()*Math.PI*2, dx=Math.cos(angle),dz=Math.sin(angle);
    const h=.25+.56*shoots(),w=.032+.040*shoots(),lean=.08+.18*shoots();
    const left=[x-w*dz,y-.12,z+w*dx],right=[x+w*dz,y-.12,z-w*dx];
    const mid=[x+dx*lean*.29,y+h*.47,z+dz*lean*.29];
    const tip=[x+dx*lean,y+h,z+dz*lean];
    points.push(...left,...mid,...right,...left,...tip,...mid,...mid,...tip,...right);
    const base=[.32,.40,.21],fold=[.73,.83,.45],end=[1.16,1.12,.66];
    for(const c of [base,fold,base,base,end,fold,fold,end,base]) tips.push(...c);
  }
  cushionShape.setAttribute('position',new T.Float32BufferAttribute(points,3));
  cushionShape.deleteAttribute('uv');
  cushionShape.deleteAttribute('normal');
  cushionShape.setAttribute('color',new T.Float32BufferAttribute(tips,3));cushionShape.computeVertexNormals();
  const cushionMat=mineralGrain(new T.MeshStandardMaterial({roughness:1,vertexColors:true}));

  const grassMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  function cushions(sites) {
    const moss=new T.InstancedMesh(cushionShape,cushionMat,sites.length);
    const matrix=new T.Object3D(), green=new T.Color('#445128'),tip=new T.Color('#a7aa55');
    sites.forEach(({point,normal,radius,tone,angle,spread,thickness},i)=>{
      matrix.position.fromArray(point);
      const axis=new T.Vector3(...normal).normalize();
      matrix.position.addScaledVector(axis,-radius*.09);
      matrix.quaternion.setFromUnitVectors(up,axis);
      matrix.rotateY(angle);matrix.scale.set(radius*spread,radius*thickness,radius*.93);
      matrix.updateMatrix();moss.setMatrixAt(i,matrix.matrix);
      moss.setColorAt(i,green.clone().lerp(tip,tone));
    });
    moss.receiveShadow=true;
    return moss;
  }
  // A tuft is several uneven lobed stalks. Share the mesh across all surface sites.
  const branchVertices=[],branchColors=[],branchRng=random(8971);
  function segment(a,b,r1,r2) {
    const ring=(p,r,i)=>[p[0]+r*Math.cos(i*2*Math.PI/5),p[1],p[2]+r*Math.sin(i*2*Math.PI/5)];
    for(let i=0;i<5;i++) {
      const base=ring(a,r1,i),next=ring(a,r1,i+1),tip=ring(b,r2,i),end=ring(b,r2,i+1);
      for(const point of [base,tip,next,next,tip,end]) {
        branchVertices.push(...point);
        const shade=.37+.34*point[1];
        branchColors.push(shade*.97,shade,shade*.90);
      }
    }
  }
  for(let i=0;i<13;i++) {
    const a=branchRng()*Math.PI*2,r=Math.sqrt(branchRng())*.45,h=.36+branchRng()*.68;
    const x=r*Math.cos(a),z=r*Math.sin(a);
    const fork=[x*1.22,h*.52,z*1.22], top=[fork[0]+.06*Math.cos(a),h,fork[2]+.06*Math.sin(a)];
    segment([x,-.13,z],fork,.052,.039);
    segment(fork,top,.039,.021);
    for(let j=0;j<4;j++) {
      const phi=a+j*2.4,t=.35+.15*j;
      const base=[x+(top[0]-x)*t,h*t,z+(top[2]-z)*t];
      const end=[base[0]+.13*Math.cos(phi),base[1]+.13,base[2]+.13*Math.sin(phi)];
      segment(base,end,.034,.022);
      // Short swollen side lobes break up the smooth main axes.
      const bud=[end[0]+.037*Math.cos(phi),end[1]+.030,end[2]+.037*Math.sin(phi)];
      segment(end,bud,.022,.034);
      segment(bud,[bud[0]+.012,bud[1]+.035,bud[2]],.034,.005);
      segment(end,[end[0]-.044*Math.sin(phi),end[1]+.07,end[2]+.044*Math.cos(phi)],.019,.005);
    }
  }
  const branches=new T.BufferGeometry();
  branches.setAttribute('position',new T.Float32BufferAttribute(branchVertices,3));
  branches.setAttribute('color',new T.Float32BufferAttribute(branchColors,3));
  branches.computeVertexNormals();
  function lichens(model,growth,seed,visible=()=>true) {
    const sites=branchingSites(model,growth,seed).filter(({point})=>visible(point));
    if(!sites.length) return null;
    const tufts=new T.InstancedMesh(branches,grassMaterial,sites.length), matrix=new T.Object3D();
    tufts.name='Branching lichen';
    tufts.userData.inspectionSite=sites.reduce((best,site)=>site.height>best.height ? site : best);
    sites.forEach(({point,normal,angle,height,width},i)=>{
      matrix.position.fromArray(point);
      const axis=new T.Vector3(...normal);
      matrix.position.addScaledVector(axis,-.0015);
      matrix.quaternion.setFromUnitVectors(up,axis);
      matrix.rotateY(angle);matrix.scale.set(width,height,width);matrix.updateMatrix();
      tufts.setMatrixAt(i,matrix.matrix);
    });
    return tufts;
  }
  function grass(model,pose,growth,terrain,usable) {
    const contacts=grassAtContact(model,pose,growth,usable);
    const rng=random(pose.seed^0x78cde9),p=[],colors=[];
    const root=new T.Color('#344627'), mid=new T.Color('#738044'), tip=new T.Color('#a9a35d');
    for(const {x,z,dx,dz,len,patch} of contacts) {
      const count=Math.ceil(len*42*patch);
      for(let i=0;i<count;i++) {
        const spread=.015+rng()**1.5*.155;
        const tx=x+dx*spread+(rng()-.5)*len,tz=z+dz*spread+(rng()-.5)*len;
        if(usable && !usable(tx,tz)) continue;
        const by=terrain(tx,tz)-.008,baseHeight=(.07+.24*patch)*(.65+rng()*.46);
        for(let j=0;j<6;j++) {
          const phi=rng()*Math.PI*2,ax=Math.cos(phi),az=Math.sin(phi),h=baseHeight*(.45+.65*rng());
          const w=.002+h*.017,lean=.025+.52*h*rng();
          const bx=tx+ax*.018,bz=tz+az*.018;
          const left=[bx-az*w,by,bz+ax*w],right=[bx+az*w,by,bz-ax*w];
          const mx=bx+ax*lean*.28,mz=bz+az*lean*.28,my=by+h*.67;
          const l=[mx-az*w*.60,my,mz+ax*w*.60],r=[mx+az*w*.60,my,mz-ax*w*.60];
          p.push(...left,...right,...l,...right,...r,...l,...l,...r,bx+ax*lean-.14*h*dx,by+h,bz+az*lean-.14*h*dz);
          for(const color of [root,root,mid,root,mid,mid,mid,mid,tip]) colors.push(color.r,color.g,color.b);
        }
      }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
    const blades=new T.Mesh(geom,grassMaterial);blades.receiveShadow=true;return blades;
  }
  return {cushions,lichens,grass};
}
