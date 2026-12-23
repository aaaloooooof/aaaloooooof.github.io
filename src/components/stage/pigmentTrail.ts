import * as THREE from 'three';

// Sweep bristles along the same ground coordinates as the collision bake.
// The uneven edge stays attached to the canvas as the camera travels.
export function pigmentTrail(poses: number[],count: number,paint:THREE.Texture) {
  const points = Array.from({length:count},(_,i)=>new THREE.Vector3(poses[7*i]/3000,0,poses[7*i+2]/3000));
  points.unshift(points[0].clone().lerp(points[1],-1.45));
  points.push(points[count].clone().lerp(points[count-1],-1.7));
  const line = new THREE.CatmullRomCurve3(points);
  const strip = new THREE.PlaneGeometry(1,1,280,1);
  const pos = strip.getAttribute('position');
  for (let i=0;i<=280;i++) {
    const a = line.getPoint(i/280), d = line.getTangent(i/280);
    const width = 1.85 + .15*Math.sin(i/14);
    pos.setXYZ(i,a.x+d.z*width,-.015,a.z-d.x*width);
    pos.setXYZ(i+281,a.x-d.z*width,-.015,a.z+d.x*width);
  }
  const ink = new THREE.ShaderMaterial({
    uniforms:{ paint:{value:paint}, fade:{value:1},cursor:{value:0}, highlight:{value:-1}, strength:{value:0} },
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 v;
      void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float cursor, highlight, strength, fade;
      uniform sampler2D paint;
      float hash(float x){ return fract(sin(x*13.12)*3941.86); }
      void main(){
        float s=v.x, t=v.y+.022*sin(s*38.)+.012*sin(s*85.+v.y*4.);
        float bristle = hash(floor(t*112.));
        float grain = hash(floor(t*216.));
        float lead = cursor-s+.04*(bristle-.5);
        float pressure = smoothstep(-.025,.04,lead)*smoothstep(.005,.083,s)*(1.-smoothstep(.933,1.,s+bristle*.021));
        float rim = smoothstep(.48,.50,abs(t-.5)+.08*grain);
        float load = smoothstep(.0,.32,.5-abs(t-.5)-.13*bristle);
        float stripe = pow(max(0.,cos(39.*t+sin(s*49.)*.32)),14.);
        float focus = exp(-pow(abs(s-highlight)*15.,2.))*strength;
        float wet = max(focus,1.-smoothstep(.01,.16,abs(lead)));
        vec3 field = texture2D(paint,vec2(.5+.48*sin(s*15.),.17+.47*t)).rgb;
        vec3 oil = mix(vec3(.024,.155,.31),vec3(.32,.61,.66),.14+.36*load+.28*grain);
        float gold = clamp(.12+bristle*.34+stripe*.42+.49*wet,0.,1.);
        vec3 hue = mix(oil,field*vec3(1.32,1.06,.72),gold);
        hue += vec3(.81,.48,.082)*wet*(stripe*.48+.17);
        float alpha = pressure*(1.-rim)*(.07+.51*load+.23*stripe+.25*wet)*(.48+bristle*.52);
        gl_FragColor = vec4(hue,fade*clamp(alpha,0.,1.));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(strip,ink);
  mesh.renderOrder = -2;
  return mesh;
}
