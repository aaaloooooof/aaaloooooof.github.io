import * as THREE from 'three';
import { count, width, height, hits, poses } from '../../utils/domino-motion.json';

// The first strike comes from above. For each later strike find the leading
// upper corner of the previous frame in the new frame's local coordinates.
export function contactUV(i:number) {
  if(i===count)return new THREE.Vector2();
  const offset=(hits[i]*(count+1)+i)*7;
  const prev=i ? offset-7 : offset+count*7;
  const inverse=new THREE.Quaternion().fromArray(poses,offset+3).normalize().invert();
  const orientation=new THREE.Quaternion().fromArray(poses,prev+3).normalize();
  const delta=new THREE.Vector3().fromArray(poses,prev)
    .sub(new THREE.Vector3().fromArray(poses,offset)).multiplyScalar(1/3000);
  const corner=(side:number)=>new THREE.Vector3(side*(i?width:1.65)/2,i?height/2:-2.48/2,0)
    .applyQuaternion(orientation).add(delta).applyQuaternion(inverse);
  const a=corner(-1),b=corner(1);
  const tip=Math.abs(a.z)<Math.abs(b.z)?a:b;
  return new THREE.Vector2(.5+tip.x/width,.5-tip.y/height).clampScalar(.015,.985);
}

export const inkShader=/* glsl */`
  uniform vec2 contact;
  uniform float colour, motif;
  float paperGrain(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  vec3 develop(vec2 point, vec3 oil) {
    // Warm rag stock and indigo ink. Integrate the dots into a continuous
    // tone as the plate recedes, to keep distant frames free from moiré.
    float value=sqrt(dot(oil,vec3(.2126,.7152,.0722)));
    vec2 paper=point*vec2(1.,1.375);
    vec2 grid=mat2(.848,.53,-.53,.848)*paper*38.;
    float footprint=max(length(dFdx(grid)),length(dFdy(grid)));
    float feather=clamp(.54*footprint,.035,.34);
    float grey=.1+.83*smoothstep(.015,.97,value);
    float radius=sqrt(1.-grey)*.588;
    float dots=smoothstep(radius-feather,radius+feather,length(fract(grid)-.5));
    float grain=paperGrain(floor(paper*390.))-.5;
    float density=mix(dots,grey,.13+.87*smoothstep(.25,.68,footprint));
    vec3 proof=mix(vec3(.009,.017,.032),vec3(.94,.845,.655),density);
    proof*=.84+.24*grey+.095*grain;
    if(colour<=0.)return proof;
    if(colour>=1.)return oil;

    vec2 delta=vec2(mix(point.x,1.-point.x,reverseSide),point.y)-contact;
    vec2 span=max(contact,1.-contact);
    float travel=length(delta)/length(span);
    float across=delta.y-.22*delta.x;
    if(motif<.5) {
      // The windows and lights take the pigment first.
      travel+=.14*(.5-value)+.033*sin(delta.x*21.);
    } else if(motif<1.5) {
      travel+=.066*sin(12.*across+delta.x*3.)+.034*sin(35.*across);
    } else if(motif<2.5) {
      travel=mix(travel,max(abs(delta.x)/span.x,abs(delta.y)/span.y),.67);
      across=min(abs(delta.x),abs(delta.y));
    } else {
      float theta=atan(delta.y,delta.x+.0001);
      across=length(delta)+theta*.055;
      travel+=.068*sin(4.*theta-13.*length(delta))+.14*(.5-value);
    }
    // Unequal bristles follow the weave and the local paint values.
    float brush=paperGrain(vec2(floor(across*140.),floor(travel*5.)))-.5;
    float edge=travel+.085*brush+.025*grain-.095*value;
    float front=mix(-.22,1.22,colour);
    float wet=1.-smoothstep(.0,.066,abs(edge-front));
    vec3 pigment=mix(proof,oil,smoothstep(-.063,.038,front-edge));
    return mix(pigment,vec3(1.,.533,.083),wet*(.41+.48*brush+.25*value));
  }
`;
