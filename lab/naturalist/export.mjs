import * as T from '/experiments/flight/vendor/three.module.js';
import {covering,skinReader} from './skin-reader.mjs';
import {staticBark} from './static-bark.mjs';
import {GLTFExporter} from '/assets/GLTFExporter.js';

// Capture a portable *static* pose. Leave joint matrices, seasonal shaders,
// procedural textures and instancing state with the source generator.
export async function toGLB(object,e,o){
  object.updateMatrixWorld(true);
  const tree=new T.Group();
  tree.name=e.name;
  tree.userData={species:e.id,model:o.kind,seed:o.seed,variant:o.variant,level:o.level,
    source:'Cajas Expedition · Taller del Páramo',pose:o.motion,time:o.time};
  const p=new T.Vector3(),n=new T.Vector3(),temps=[];
  object.traverseVisible(mesh=>{
    if(!(mesh.isMesh||mesh.isLine)||!mesh.geometry?.attributes?.position||covering(mesh)||mesh.material.visible===false)return;
    const g=mesh.geometry.clone();
    const wood=mesh.material.userData?.studioWood?staticBark(mesh,g,temps):undefined;
    const sample=skinReader(mesh);
    if(sample){
      const {position,normal,aTint}=g.attributes;
      const pigment=new T.Float32BufferAttribute(new Float32Array(position.count*3),3);
      for(let i=0;i<position.count;i++){
        sample(i,p,n);position.setXYZ(i,p.x,p.y,p.z);
        if(normal)normal.setXYZ(i,n.x,n.y,n.z);
        if(aTint){
          const v=k=>Math.min(1,Math.max(0,aTint.getComponent(i,k)));
          pigment.setXYZ(i,v(0),v(1),v(2));
        }
      }
      if(aTint)g.setAttribute('color',pigment);
      g.boundingBox=null;g.boundingSphere=null;
    }
    for(const name of Object.keys(g.attributes))if(!['position','normal','color','uv'].includes(name))g.deleteAttribute(name);
    if(!sample&&(mesh.isSkinnedMesh||mesh.morphTargetInfluences)){
      mesh.skeleton?.update();
      const a=g.attributes.position;
      for(let i=0;i<a.count;i++){
        mesh.getVertexPosition(i,p);a.setXYZ(i,p.x,p.y,p.z);
      }
      g.morphAttributes={};g.deleteAttribute('normal');
    }
    if(!mesh.isLine&&!g.attributes.normal)g.computeVertexNormals();
    g.applyMatrix4(mesh.matrixWorld);
    const material=m=>{
      let map=wood!==undefined?wood:m.map&&g.attributes.uv?m.map:null;
      if(map&&wood===undefined){
        const uv=g.attributes.uv;
        for(let i=0;i<uv.count;i++){
          if(uv.getX(i)<0||uv.getX(i)>1||uv.getY(i)<0||uv.getY(i)>1){map=null;break;}
        }
      }
      const iris=/^eye[0-9]+$/.test(mesh.name)&&mesh.userData.socketQ;
      const color=iris?0x382419:m.color??0xffffff;
      const params={color,vertexColors:!!g.attributes.color,side:T.DoubleSide,
        map,transparent:!!m.transparent,opacity:m.opacity??1,alphaTest:map?m.alphaTest??0:0};
      const standard=mesh.isLine?new T.LineBasicMaterial({color,vertexColors:!!g.attributes.color}):
        m.isMeshBasicMaterial?new T.MeshBasicMaterial(params):
        new T.MeshStandardMaterial({...params,roughness:m.roughness??.94});
      temps.push(standard);
      return standard;
    };
    const Shape=mesh.isLineSegments?T.LineSegments:mesh.isLine?T.Line:T.Mesh;
    const part=new Shape(g,Array.isArray(mesh.material)?mesh.material.map(material):material(mesh.material));
    temps.push(g);part.name=mesh.name??'';tree.add(part);
  });
  if(!tree.children.length)throw Error('This study has no exportable 3D mesh.');
  try{
    return await new GLTFExporter().parseAsync(tree,{binary:true,onlyVisible:true,trs:false});
  }finally{for(const v of temps)v.dispose();}
}
