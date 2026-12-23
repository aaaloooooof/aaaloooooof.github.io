import { count, end, hits, poses } from './domino-motion.json';
import { IMPACT, chainTime, clamp01, dropTravel, lerp, rangeProgress, smoothstep } from './physics';

// The tracking shot follows the feet of the frames, not their rotating centres.
// Interpolate in simulation time so the lens and the sound follow the same hit.
const path = hits.map((t, i) => ({t, x:poses[i*7]/3000, z:poses[i*7+2]/3000}));
function follow(time:number, key:'x'|'z') {
  let i=0;
  while(i<count-2 && time>hits[i+1]) i++;
  const a=path[Math.max(0,i-1)], b=path[i], c=path[i+1], d=path[Math.min(count-1,i+2)];
  const u=clamp01((time-b.t)/(c.t-b.t));
  const startSlope=(c[key]-a[key])/(c.t-a.t);
  const endSlope=(d[key]-b[key])/(d.t-b.t);
  return lerp(b[key],c[key],smoothstep(u)) +
    (c.t-b.t)*u*(1-u)*((1-u)*startSlope-u*endSlope);
}

export function stageLayout(w:number,h:number,p:number) {
  const time=chainTime(p)*end;
  const phase=(a:number,b:number)=>smoothstep(rangeProgress(time,a,b));
  const mobile=w/h<1.22;
  const descend=1-smoothstep(rangeProgress(p,.172,IMPACT));
  const duck=phase(0,23);
  const corner=phase(26,84);
  const crane=phase(38,154);
  const wide=phase(86,178);
  const aim=time+.8*duck;
  const focusX=follow(aim,'x')*(1-wide);
  const focusZ=follow(aim,'z')*(1-wide);
  const focusY=lerp(2.67,1.27,duck)*(1-wide);
  const yaw=-1.07-.155*descend-.06*phase(1,22)+1.31*corner-.92*phase(84,168);
  const pitch=.15-.10*descend+.132*duck+.098*phase(25,61)+.395*crane;
  // Move the eye down the track with a relatively wide lens first. A rising
  // dolly move finishes at the original exhibition's exact projection.
  const closeUnit=lerp(Math.min(h*.154,w*.204),Math.min(h*.20,w*.295),duck);
  const wideUnit=Math.min(w*(mobile ? .051:.038),h*(mobile ? .04:.054));
  const unit=closeUnit*Math.pow(wideUnit/closeUnit,crane);
  const distance=lerp(lerp(8.25,6.85,duck),54,crane*crane);
  const anchorX=lerp(w*(mobile ? .51:.53),mobile ? w*.528+10:w*.65,wide);
  const anchorY=lerp(h*(mobile ? .545:.527),h*(mobile ? .581:.515),wide);
  // Project both the tracking point and the falling portrait with the same
  // XYZ rotation as the stage. At impact the DOM and the rigid body meet.
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const x=anchorX;
  const y=anchorY+h*.94*(1-dropTravel(p));
  const focal=unit*distance;
  const offset=count*7;
  const sx=poses[offset]/3000,sh=poses[offset+1]/3000,sz=poses[offset+2]/3000;
  const strikeZ=(sz-focusZ)*cy-(sx-focusX)*sy;
  const scale=focal/(distance-strikeZ*cp-(sh-focusY)*sp);
  const hitX=x+scale*((sx-focusX)*cy+(sz-focusZ)*sy);
  const hitY=y-scale*((sh-focusY)*cp-strikeZ*sp);
  return {x,y,pitch,yaw,depth:distance,focal,scale,hitX,hitY,time,wide,focusX,focusY,focusZ};
}
