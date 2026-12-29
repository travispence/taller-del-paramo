// Render the current optical painter before baking. Orthographic CPU proof,
// no scene occlusion or post effects. The camera follows a selected organ,
// never a bright vertex. Identical frames and lights across revisions.
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {Vector3,Matrix4,BufferGeometry,Float32BufferAttribute} from 'three';
import {plantSettings} from '../../../scripts/plant_lsystem3d_plants.mjs';
import {growPlantDetailV1} from '../../../scripts/plant_lsystem3d_optics.mjs';
import {LSYSTEM_PLANTS} from '../../../scripts/plant_lsystem3d_svg.mjs';

const [label='trial',list='pinguicula,brachyotum,valeriana',directory='/private/tmp/cajas-florets',pick='0']=process.argv.slice(2);
const out=resolve(directory);
const poses=pick.endsWith('.json')?JSON.parse(readFileSync(resolve(pick))):null;
mkdirSync(out,{recursive:true});
const profiles={
 pinguicula:['flower',.021,0,75],brachyotum:['bell',.039,.009,30],
 valeriana:['cluster',.024,.005],lupinus:['flower',.043,.009],
 berberis:['cluster',.042,.014],gentianella:['flower',.04,.011],
 hyssopifolia:['flower',.026,.006],eryngium:['head',.024,.003],
 cerastioides:['flower',.031,.006],orthrosanthus:['flower',.035,.003],
 epidendrum:['flower',.021,.002,60],pedicularis:['flower',.024,.006,-25],
 gaultheria:['urn',.022,.004],chuquiraga:['head',.079,.033],oreocallis:['flower',.059,.013]
};
const ids=list.split(','),W=poses?900:880,H=poses?590:720;
const buffer=Buffer.alloc(W*3*H*ids.length*3);
function raster(g,offset,axis,at,extent,diffuse,camera){
 const X=camera?.side??new Vector3(0,1,0).cross(axis).normalize();
 if(X.lengthSq()<1e-9)X.set(1,0,0);
 const Y=new Vector3().crossVectors(axis,X);
 const light=new Vector3(-.57,.93,.26).normalize(),Z=new Float32Array(W*H).fill(-999);
 const src=new BufferGeometry();
 src.setAttribute('position',new Float32BufferAttribute(g.pos,3));
 src.setIndex(g.idx);src.computeVertexNormals();
 const N=src.attributes.normal;
 const points=Array.from({length:g.pos.length/3},(_,i)=>{
   const p=new Vector3().fromArray(g.pos,3*i).sub(at);
   const normal=new Vector3().fromBufferAttribute(N,i);
   if(normal.dot(axis)<0)normal.negate();
   const l=diffuse?.85+.12*normal.y+.05*normal.dot(light):.72+.12*normal.y+.37*Math.max(0,normal.dot(light));
   const depth=p.dot(axis);
   const scale=camera?H*extent/(-2*depth):H/extent;
   return [W/2+p.dot(X)*scale,H/2-p.dot(Y)*scale,depth,g.col[3*i]*l,g.col[3*i+1]*l,g.col[3*i+2]*l];
 });
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const j=offset+3*(x+3*y*W);buffer[j]=diffuse?77:34;buffer[j+1]=diffuse?90:51;buffer[j+2]=diffuse?82:42;
 }
 for(let k=0;k<g.idx.length;k+=3){
   const a=points[g.idx[k]],b=points[g.idx[k+1]],c=points[g.idx[k+2]];
   if(camera&&Math.max(a[2],b[2],c[2])> -camera.near)continue;
   const [x0,y0]=a,[x1,y1]=b,[x2,y2]=c;
   const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)));
   const top=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),bottom=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)));
   if(left>right||top>bottom)continue;
   const det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
   if(Math.abs(det)<1e-7)continue;
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
     const A=((y1-y2)*(x-x2)+(x2-x1)*(y-y2))/det;
     const B=((y2-y0)*(x-x2)+(x0-x2)*(y-y2))/det;
     const C=1-A-B;
     if(A<0||B<0||C<0)continue;
     const h=a[2]*A+b[2]*B+c[2]*C;
     if(h<Z[x+y*W])continue;
     Z[x+y*W]=h;
     const j=offset+3*(x+3*y*W);
     for(let channel=0;channel<3;channel++){
       const q=channel+3;
       buffer[j+channel]=Math.min(255,a[q]*A+b[q]*B+c[q]*C);
     }
   }
 }
 src.dispose();
}
for(const [row,model] of ids.entries()){
 const {id}=LSYSTEM_PLANTS.find(p=>p.model===model);
 const data=readFileSync(resolve(import.meta.dirname,'../../../../cajas-expedition/examples/plants',id,'model.glb'));
 const {extras}=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12))).meshes[0];
 const o=plantSettings(model,extras.settings);
 const [wanted,span,distance,tilt=0]=profiles[model];
 for(const variant of [0,1]){
   const frames=[];
   const g=growPlantDetailV1(model,{...o,seed:(o.seed+3793*variant)%100000},(name,f,params)=>{
     if(name===wanted)frames.push({f,params});
   });
   if(poses){
     const camera=poses.find(p=>p.id===id).view;
     const basis=new Matrix4().fromArray(camera.mesh).invert().multiply(new Matrix4().fromArray(camera.camera));
     const axis=new Vector3().setFromMatrixColumn(basis,2);
     const eye=new Vector3().setFromMatrixPosition(basis);
     const side=new Vector3().setFromMatrixColumn(basis,0);
     for(let x=0;x<3;x++){
       raster(g,3*W*(x+row*3*H),axis,eye,camera.projection[5]*[.25,.5,1][x],false,{...camera,side});
     }
     console.log(model,variant,g.triangles,g.pos.length/3);
     break;
   }
   frames.sort((a,b)=>b.f.pos[1]-a.f.pos[1]);
   const {f}=frames[Math.min(frames.length-1,Number(pick))];
   const axis=new Vector3(...f.H).applyAxisAngle(new Vector3(...f.L),tilt*Math.PI/180);
   const at=new Vector3(...f.pos).addScaledVector(axis,distance);
   if(model==='pinguicula')at.addScaledVector(axis,.002);
   const perpendicular=new Vector3(0,1,0).cross(axis).normalize();
   if(perpendicular.lengthSq()<1e-9)perpendicular.set(1,0,0);
   const views=variant?[axis.clone().addScaledVector(perpendicular,1.42).normalize()]:
     [axis.clone().addScaledVector(perpendicular,.13).normalize(),axis.clone().multiplyScalar(.12).addScaledVector(perpendicular,-1).normalize()];
   for(const [col,dir] of views.entries()){
     const x=variant?2:col;
     raster(g,3*W*(x+row*3*H),dir,at,span,Boolean(variant));
   }
   console.log(model,variant,g.triangles,g.pos.length/3);
 }
}
execFileSync('magick',['-size',3*W+'x'+H*ids.length,'-depth','8','rgb:-','-resize','50%','-quality','89',resolve(out,label+'.webp')],{input:buffer});
