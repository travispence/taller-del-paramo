import * as T from '../vendor/three/three.module.js';
import {sample} from './polylepis-timber.mjs';

const up=new T.Vector3(0,1,0);
export function timberShape(model,spans) {
  const beams=[], centre=new T.Vector3(); let weight=0;
  const thickest=Math.max(...spans.map(s=>sample(model.tree.axes[s.axis].points,s.lo)[3]));
  for(const s of spans){
    const axis=model.tree.axes[s.axis], p=axis.points;
    if(sample(p,s.lo)[3]<Math.min(.045,thickest*.36)) continue;
    for(let lo=s.lo;lo<s.hi;){
      const hi=Math.min(s.hi,lo+6),a=sample(p,lo),b=sample(p,hi);
      const start=new T.Vector3(...a),end=new T.Vector3(...b);
      const radius=Math.max(.014,(a[3]+b[3])*.5);
      const length=start.distanceTo(end), w=length*radius**2;
      if(length>.001){
        const mid=start.clone().lerp(end,.5);
        centre.addScaledVector(mid,w); weight+=w;
        beams.push({start,end,mid,radius,length,axis:s.axis});
      }
      lo=hi;
    }
  }
  if(weight) centre.divideScalar(weight);
  return {beams,centre,mass:Math.max(.08,weight*700)};
}

export function createPhysics(A) {
  const config=new A.btDefaultCollisionConfiguration(),dispatcher=new A.btCollisionDispatcher(config);
  const world=new A.btDiscreteDynamicsWorld(dispatcher,new A.btDbvtBroadphase(),new A.btSequentialImpulseConstraintSolver(),config);
  const vec=new A.btVector3(0,0,0), rot=new A.btQuaternion(0,0,0,1), tr=new A.btTransform();
  const v=(x,y,z)=>{vec.setValue(x,y,z);return vec;};
  world.setGravity(v(0,-9.81,0));
  function transform(p,q){
    tr.setIdentity();tr.setOrigin(v(p.x,p.y,p.z));
    rot.setValue(q.x,q.y,q.z,q.w);tr.setRotation(rot);return tr;
  }
  function body(shape,p,q,mass,id){
    const state=new A.btDefaultMotionState(transform(p,q));
    vec.setValue(0,0,0); if(mass) shape.calculateLocalInertia(mass,vec);
    const info=new A.btRigidBodyConstructionInfo(mass,state,shape,vec);
    const b=new A.btRigidBody(info);A.destroy(info);
    b.setUserIndex(id); b.setFriction(.92); b.setDamping(.22,.46); b.setSleepingThresholds(.14,.18);
    world.addRigidBody(b);return {b,state};
  }
  function solid(data){
    const shape=new A.btCompoundShape(),children=[];
    for(const beam of data.beams){
      const direction=beam.end.clone().sub(beam.start).normalize();
      const q=new T.Quaternion().setFromUnitVectors(up,direction);
      const capsule=new A.btCapsuleShape(beam.radius,Math.max(.001,beam.length-1.15*beam.radius));
      shape.addChildShape(transform(beam.mid.clone().sub(data.centre),q),capsule);
      children.push(capsule);
    }
    return {shape,children};
  }
  function tree(solid,data,origin,q,moving,id){
    return body(solid.shape,data.centre.clone().applyQuaternion(q).add(origin),q,moving?data.mass:0,id);
  }
  function pose(handle,centre,object){
    handle.state.getWorldTransform(tr);
    const p=tr.getOrigin(),q=tr.getRotation();
    object.quaternion.set(q.x(),q.y(),q.z(),q.w());
    object.position.copy(centre).applyQuaternion(object.quaternion).multiplyScalar(-1).add(new T.Vector3(p.x(),p.y(),p.z()));
    object.updateMatrixWorld();
  }
  function box(x,y,z,dx,dy,dz){
    const shape=new A.btBoxShape(v(dx/2,dy/2,dz/2));
    return body(shape,new T.Vector3(x,y,z),new T.Quaternion(),0,0);
  }
  function remove(handle){
    world.removeRigidBody(handle.b);A.destroy(handle.b);A.destroy(handle.state);
  }
  function disposeSolid(s){A.destroy(s.shape);s.children.forEach(x=>A.destroy(x));}
  function velocity(h,linear,angular){
    h.b.activate(); if(linear) h.b.setLinearVelocity(v(...linear.toArray()));
    if(angular) h.b.setAngularVelocity(v(...angular.toArray()));
  }
  function step(dt){
    const before=performance.now();world.stepSimulation(dt,6,1/90);
    let touching=false;
    for(let i=0;i<dispatcher.getNumManifolds();i++){
      const m=dispatcher.getManifoldByIndexInternal(i);
      const a=A.castObject(m.getBody0(),A.btRigidBody).getUserIndex(),b=A.castObject(m.getBody1(),A.btRigidBody).getUserIndex();
      if(!a || !b || Math.abs(a)===Math.abs(b) || (a<0 && b<0)) continue;
      for(let j=0;j<m.getNumContacts();j++) if(m.getContactPoint(j).getDistance()<=.005){touching=true;break;}
      if(touching) break;
    }
    return {ms:performance.now()-before,touching};
  }
  return {solid,tree,pose,box,remove,disposeSolid,velocity,step};
}
