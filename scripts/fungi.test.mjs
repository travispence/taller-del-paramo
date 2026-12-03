import test from 'node:test';
import assert from 'node:assert/strict';
import {bankSubstrate} from '../lab/fungi/bank-substrate.mjs';
import {Color} from '../vendor/three/three.module.js';
import {generateFungi,PRESETS,SUPPORTS} from '../lab/fungi/model.mjs';
import {mountAtHit} from '../lab/fungi/mount.mjs';
import {Euler,Matrix4,Quaternion,Triangle,Vector3} from '../vendor/three/three.module.js';
import {encodeFungiGLB,fungiGeometry} from '../lab/fungi/export.mjs';

test('fungal recipes yield closed, consistently wound, finite meshes for all mounts',()=>{
  for(const preset of Object.keys(PRESETS))for(const support of SUPPORTS){
    const options={preset,support,seed:7619,count:16};
    const close=generateFungi(options), game=generateFungi({...options,lod:'game'});
    assert(close.indices.length>game.indices.length);
    for(const mesh of [close,game]){
      const {positions,indices,colors}=mesh;
      assert.equal(positions.length,colors.length);
      assert(positions.every(Number.isFinite));
      assert(colors.every(v=>v>=0&&v<=1));
      const v=positions.length/3, edges=new Map();
      const edge=(a,b)=>{
        const key=Math.min(a,b)*v+Math.max(a,b), e=edges.get(key)??[0,0];
        e[0]++;e[1]+=a<b?1:-1;edges.set(key,e);
      };
      for(let i=0;i<indices.length;i+=3){
        const [a,b,c]=indices.subarray(i,i+3);
        assert(a<v&&b<v&&c<v&&a!==b&&b!==c&&a!==c);
        edge(a,b);edge(b,c);edge(c,a);
      }
      assert([...edges.values()].every(([n,balance])=>n===2&&balance===0),preset);
      const g=fungiGeometry(mesh);assert(g.attributes.normal.array.every(Number.isFinite));
      if(!['trunk','log'].includes(support))assert.equal(g.boundingBox.min.y,0);
      g.dispose();
    }
  }
});

test('seeds reproduce and export self-contained GLB at metre scale',()=>{
  for(const preset of Object.keys(PRESETS)){
    const options={preset,seed:27,lod:'game'},model=generateFungi(options);
    assert.deepEqual(model,generateFungi(options));
    assert.notDeepEqual(model.positions,generateFungi({...options,seed:87}).positions);
    const b=encodeFungiGLB(model),v=new DataView(b.buffer);
    assert.equal(v.getUint32(0,true),0x46546c67);
    assert.equal(v.getUint32(4,true),2);assert.equal(v.getUint32(8,true),b.length);
    const n=v.getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(b.subarray(20,20+n)));
    assert.equal(v.getUint32(20+n,true),doc.buffers[0].byteLength);
    assert.equal(28+n+doc.buffers[0].byteLength,b.length);
    assert.deepEqual(doc.nodes[0].extras.recipe,model.recipe);
    assert.deepEqual(doc.nodes[0].extras.roots,model.roots);
    assert.equal(doc.nodes[0].extras.units,'metres');
    assert(!doc.buffers[0].uri&&!doc.images);
  }
});

test('puffballs preserve outward winding when mounted on wood',()=>{
  for(const support of SUPPORTS){
    const {positions,indices}=generateFungi({preset:'ash-puffballs', support, count:1,lod:'game'});
    const face=new Triangle(), cross=new Vector3();
    let volume=0;
    for(let i=0;i<indices.length;i+=3){
      face.a.fromArray(positions,3*indices[i]);
      face.b.fromArray(positions,3*indices[i+1]);
      face.c.fromArray(positions,3*indices[i+2]);
      volume+=face.a.dot(cross.crossVectors(face.b,face.c))/6;
    }
    assert(volume>0,support);
  }
});

test('mounted axes follow a stretched host face and keep a metre of length',()=>{
  const host = new Matrix4().compose(new Vector3(13,2,-34),
    new Quaternion().setFromEuler(new Euler(.2,.8,-.1)),new Vector3(2,3,.4));
  const a=new Vector3(1,0,0), b=new Vector3(0,1,1), c=new Vector3(0,0,0);
  const normal=new Triangle(a,b,c).getNormal(new Vector3());
  const worldNormal=new Triangle(...[a,b,c].map(v=>v.clone().applyMatrix4(host))).getNormal(new Vector3());
  const point=a.clone().applyMatrix4(host);
  for(const support of ['trunk','rock']){
    const frame=mountAtHit({face:{normal},point},support,worldNormal.clone().negate(),host);
    const axis=support==='trunk' ? new Vector3(0,0,1) : new Vector3(0,1,0);
    assert(axis.applyMatrix4(frame).distanceTo(point.clone().add(worldNormal))<1e-6);
    assert(new Vector3().setFromMatrixPosition(frame).distanceTo(point)<1e-6);
  }
});

test('large flecked colonies retain their full indices in the GLB export',()=>{
  const model=generateFungi({preset:'brown-ground',count:16,seed:4182,lod:'detail'});
  assert(model.indices instanceof Uint32Array);
  const bytes=encodeFungiGLB(model),file=new DataView(bytes.buffer);
  const jsonLength=file.getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonLength)));
  const index=doc.accessors[doc.meshes[0].primitives[0].indices];
  assert.equal(index.componentType,5125);
  const buffer=doc.bufferViews[index.bufferView];
  assert.equal(buffer.byteLength,model.indices.byteLength);
  const last=model.indices.findIndex(i=>i>65535);
  assert(last>=0);
  assert.equal(file.getUint32(28+jsonLength+buffer.byteOffset+4*last,true),model.indices[last]);
});

test('colony cover follows bank grade and fades before the edge of the floor',()=>{
  const grade=(x,z)=>.23*x-.11*z,bankColor=new Color('#7f7959');
  const geometry=(preset,height)=>bankSubstrate('floor',4182,height,'game',{preset,bankColor});
  const flat=geometry('brown-ground',()=>0),slope=geometry('brown-ground',grade);
  const red=geometry('red-litter',grade);
  const a=flat.attributes.position,b=slope.attributes.position;
  const faces=slope.userData.hostFaces;
  assert.deepEqual(slope.index.array.slice(0,3*faces),red.index.array.slice(0,3*faces));
  const hostCount=Math.max(...slope.index.array.subarray(0,3*faces))+1;
  assert.deepEqual(b.array.slice(0,hostCount*3),red.attributes.position.array.slice(0,hostCount*3));
  assert.notEqual(b.count,red.attributes.position.count);
  const colors=slope.attributes.color;
  assert.equal(colors.itemSize,4);
  let fading=0,clear=0;
  for(let i=0;i<b.count;i++){
    assert(Math.abs(b.getY(i)-a.getY(i)-grade(b.getX(i),b.getZ(i)))<1e-6);
    if(i<hostCount){fading+=colors.getW(i)>.04 && colors.getW(i)<.6;clear+=colors.getW(i)===0;}
    else assert.equal(colors.getW(i),1);
  }
  assert(fading>0 && clear>0);
  for(const g of [flat,slope,red])g.dispose();
});

test('stem positions guide the colony cover without changing the mushroom contact surface',()=>{
  const build=stems=>bankSubstrate('floor',4182,()=>0,'game',{preset:'red-litter',stems});
  const a=build([[0,0]]),b=build([[.05,-.04]]),repeat=build([[0,0]]);
  const end=a.userData.hostFaces*3;
  assert.equal(b.userData.hostFaces,a.userData.hostFaces);
  const indices=a.index.array.subarray(0,end);
  assert.deepEqual(indices,b.index.array.subarray(0,end));
  const coords=(1+Math.max(...indices))*3;
  const positions=g=>g.attributes.position.array;
  assert.deepEqual(positions(a).subarray(0,coords),positions(b).subarray(0,coords));
  assert.notDeepEqual(positions(a).subarray(coords),positions(b).subarray(coords));
  assert.deepEqual(positions(a),positions(repeat));
  for(const g of [a,b,repeat])g.dispose();
});
