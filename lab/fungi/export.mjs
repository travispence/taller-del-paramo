import {BufferAttribute, BufferGeometry} from '../../vendor/three/three.module.js';
import {PRESETS, VERSION} from './model.mjs';

export function fungiGeometry(model) {
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(model.positions,3));
  geometry.setAttribute('color',new BufferAttribute(model.colors,3));
  geometry.setIndex(new BufferAttribute(model.indices,1));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return geometry;
}

export function encodeFungiGLB(model) {
  const geometry=fungiGeometry(model);
  const arrays=[model.positions,geometry.attributes.normal.array,model.colors,model.indices];
  const align=n=>Math.ceil(n/4)*4;
  let size=0;
  const bufferViews=arrays.map((a,i)=>{
    const view={buffer:0,byteOffset:size,byteLength:a.byteLength,target:i===3?34963:34962};
    size+=align(a.byteLength);
    return view;
  });
  const recipe=model.recipe;
  const doc={
    asset:{version:'2.0',generator:`Taller del Páramo Fungi v${VERSION}`},
    scene:0, scenes:[{nodes:[0]}],
    nodes:[{mesh:0,name:PRESETS[recipe.preset].name,extras:{
      recipe, version:VERSION, units:'metres', roots:model.roots,
      anchor:['trunk','log'].includes(recipe.support)?'origin on bark; +Z outward; +Y up':'origin on contact plane; +Y outward',
      provenance:'Photo-inspired procedural form. Dimensions and habitat are illustrative; no reference photos are embedded.',
    }}],
    meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0}]}],
    materials:[{pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.86}}],
    buffers:[{byteLength:size}],bufferViews,
    accessors:arrays.map((a,i)=>({bufferView:i,componentType:i===3?(a.BYTES_PER_ELEMENT===4?5125:5123):5126,
      count:i===3?a.length:a.length/3,type:i===3?'SCALAR':'VEC3',
      ...(i===0?{min:geometry.boundingBox.min.toArray(),max:geometry.boundingBox.max.toArray()}:{}),
    })),
  };
  geometry.dispose();
  const json=new TextEncoder().encode(JSON.stringify(doc)), n=align(json.length), start=28+n;
  const result=new Uint8Array(start+size), view=new DataView(result.buffer);
  [0x46546c67,2,result.length,n,0x4e4f534a].forEach((v,i)=>view.setUint32(i*4,v,true));
  result.fill(0x20,20,20+n);result.set(json,20);
  view.setUint32(20+n,size,true); view.setUint32(24+n,0x004e4942,true);
  arrays.forEach((array,i)=>array.forEach((v,j)=>{
    const offset=start+bufferViews[i].byteOffset+j*array.BYTES_PER_ELEMENT;
    if(i!==3)view.setFloat32(offset,v,true);
    else if(array.BYTES_PER_ELEMENT===4)view.setUint32(offset,v,true);
    else view.setUint16(offset,v,true);
  }));
  return result;
}
