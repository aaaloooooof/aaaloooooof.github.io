// Run with node scripts/bake-domino.mjs. Rapier stays out of the browser.
// Dimensions are expressed in decimetres, time in seconds.
import RAPIER from '@dimforge/rapier3d-compat';
import * as T from 'three';
import { writeFileSync } from 'node:fs';
await RAPIER.init();
const world = new RAPIER.World({x:0,y:-98.1,z:0});
world.timestep = 1/480;
world.numSolverIterations = 12;
const width = 1.92, height = 2.55, depth = .165, count = 19;
world.createCollider(RAPIER.ColliderDesc.cuboid(40,.5,40).setTranslation(0,-.5,0).setFriction(.98));
const curve = new T.CatmullRomCurve3([
  [6.5,5.7], [2.5,6.65], [-1.9,6.2], [-4.55,4.15], [-4.35,1.7], [-2.6,.6],
  [0,0], [2.6,-.6], [4.35,-1.7], [4.55,-4.15], [1.9,-6.2], [-2.5,-6.65], [-6.5,-5.7]
].map(([x,z])=>new T.Vector3(x,0,z)));
function body(pos,q,w=width,h=height,d=depth) {
  const rb = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(pos.x,pos.y,pos.z).setRotation(q).setCcdEnabled(true));
  world.createCollider(RAPIER.ColliderDesc.roundCuboid(w/2-.014,h/2-.014,d/2-.014,.014)
    .setFriction(.82).setRestitution(.025),rb);
  return rb;
}
const items = Array.from({length:count},(_,i)=>{
  const t = i/(count-1);
  const v = curve.getTangentAt(t);
  const pos = curve.getPointAt(t);
  pos.y = height/2;
  return body(pos,new T.Quaternion().setFromEuler(new T.Euler(0,Math.atan2(v.x,v.z) - (i === 7 ? .32 : i === 11 ? -.4 : 0),0)));
});
const portrait = body(new T.Vector3(7.53,3.905,5.61),new T.Quaternion().setFromEuler(new T.Euler(-.19,.21,-.22)),1.65,2.48,.19);
portrait.setLinvel({x:-3.25,y:-17,z:.3},true);
portrait.setAngvel({x:-1.8,y:.5,z:.5},true);
items.push(portrait);
const hits = [], frames = [], fps = 60;
for (let n=0;n<=480*4;n++) {
  if (n%(480/fps) === 0) {
    const pose = [];
    items.forEach((b,i)=>{
      const {x,y,z}=b.translation(),q=b.rotation();
      if (hits[i] == null && 1-2*(q.x*q.x+q.z*q.z)<.999) hits[i]=frames.length;
      pose.push(x,y,z,q.x,q.y,q.z,q.w);
    });
    frames.push(pose);
  }
  world.step();
}
console.log('pitch',curve.getLength()/(count-1),'frames',hits.join(','));
console.log(items.map(b=>[b.translation().x,b.translation().y,b.translation().z].map(x=>x.toFixed(2)).join(' ')));
if (items.slice(0,count).some((b,i)=>b.translation().y>.85 || !hits[i] || (i>0 && hits[i]<=hits[i-1]))) {
  throw new Error('Incomplete chain');
}
const end = Math.min(hits[count-1]+35,frames.length-1);
const poses = frames.slice(0,end+1).flat().map(x=>Math.round(x*3000));
writeFileSync(new URL('../src/utils/domino-motion.json',import.meta.url),
  JSON.stringify({width,height,depth,count,fps,end,hits:hits.slice(0,count),poses}));
world.free();
