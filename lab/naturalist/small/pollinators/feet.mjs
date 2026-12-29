// Fit six claws to the optical tepal surfaces.
// Body units are millimetres. Coefficients are hundredths of a millimetre.
// Run after iris.mjs if the flower frames or attached blade profiles change.
import {readFileSync} from 'node:fs';
const root=new URL('../../../../../cajas-expedition/experiments/flight/',import.meta.url);
const T=await import(new URL('vendor/three.module.js',root));
const {flowerVisitor}=await import(new URL('js/flower-visitors.js',root));
const {makeButterflies}=await import(new URL('js/butterflies.js',root));
const {loadPlantGeometry}=await import(new URL('js/plant-geometry.js',root));
const {forms}=JSON.parse(readFileSync(new URL('data/flora/forms.json',root)));

const [rig]=makeButterflies(1);
rig.fold(.6,0,true,1,0,1);
const body=rig.group.children[0].children[0],grip=body.geometry.morphAttributes.position[2];
const tips=[];
for(let i=0;i<grip.count;i++){
  if(grip.getX(i)===0||(i<grip.count-1&&grip.getX(i+1)!==0))continue;
  const mean=new T.Vector3();
  for(let j=i-4;j<=i;j++)mean.add(body.getVertexPosition(j,new T.Vector3()));
  tips.push(mean.divideScalar(5));
}
if(tips.length!==6)throw Error('Expected six leg tips');

for(const form of forms.filter(f=>f.id==='orthrosanthus-fan')){
  const plant=async folder=>{
    const data=readFileSync(new URL('data/flora/'+folder+form.id+'-'+form.variant+'.glb',root));
    const g=await loadPlantGeometry('data:application/octet-stream;base64,'+data.toString('base64'));
    return new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
  };
  const flower=await plant('optical/');
  const site={form,x:0,y:0,z:0,turn:0,scale:1};
  const scene=new T.Group(),eye=new T.Vector3(0,1,1);
  const memory={nectar:[1,1,1],pollen:[0,0,0],visits:0,transfers:0};
  const world={
    plantCuts:{cutAt:()=>false},habitats:{site:()=>memory},
    nearbyBoulders:()=>[],sampleWater:()=>false,sampleBase:()=>0,baseElevation:3200,
    wildFlora:{flowers:()=>[new T.Vector3(),new T.Vector3(),new T.Vector3()],flowerNear:()=>site},
  };
  const visit=flowerVisitor(scene,world);
  for(let n=0;n<300;n++){
    visit.frame(eye,.05,{enabled:true,reduced:false,focus:site});
    if(n%100!==77)continue;
    const model=scene.children[0].children[0].children[0].children[0];
    const vertical=new T.Vector3(0,1,0).applyQuaternion(model.getWorldQuaternion(new T.Quaternion()));
    const heights=tips.map(p=>{
      const above=model.localToWorld(p.clone()).addScaledVector(vertical,.002);
      const ray=new T.Raycaster(above,vertical.clone().negate(),0,.004);
      const hit=ray.intersectObject(flower,false)[0];
      return hit?Math.round((.002-hit.distance)*1e5/.74):null;
    });
    console.log(form.variant,visit.target,JSON.stringify(heights));
  }
}
