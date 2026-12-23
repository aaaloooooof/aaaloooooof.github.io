import { useLayoutEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PortfolioWork, RESUME_SCRIPT } from '../../data/resumeScript';
import { GALLERY_HANDOFF_END, GALLERY_HANDOFF_START, IMPACT, lerp, rangeProgress, smoothstep } from '../../utils/physics';
import { stageLayout } from '../../utils/dominoCamera';
import { contactUV, inkShader } from './dominoInk';
import { pigmentTrail } from './pigmentTrail';
import motion from '../../utils/domino-motion.json';

interface Props {
  progress: number;
  portrait: {x:number; y:number; size:number; transfer:number};
  gallery: RefObject<HTMLDivElement | null>;
  onInspectWork: (work: PortfolioWork, origin?:DOMRect) => void;
}

const {width: W, height: H, depth: D, count, hits, end, poses} = motion;
const works = RESUME_SCRIPT.works;
const selected = [6, 8, 10, 12];
const studies = RESUME_SCRIPT.dominoes;
const room = '/assets/scenes/act1-bedroom-full.jpg';
const field = '/assets/scenes/act3-sunflowers-impasto.jpg';
const sky = '/assets/scenes/act3-tall-scroll-impasto.jpg';
const galleryImageScale = 1.12;
type GalleryTarget = { bounds: DOMRect; ratio: number; shift: number; visible: boolean };
// Each small panel is a different view into one of the paintings.
const details: [number,string,number,number,number][] = [
  [0,studies[1].image,.5,.5,1], [0,works[0].image,.61,.37,.72], [0,room,.78,.61,.9],
  [1,works[1].image,.6,.4,.74], [1,field,.48,.59,.76], [1,works[3].image,.49,.33,.80],
  [0,works[0].image,.5,.5,1], [0,studies[1].image,.5,.5,1],
  [1,works[1].image,.5,.5,1], [1,studies[5].image,.5,.65,.67],
  [2,works[2].image,.5,.5,1], [2,works[2].image,.59,.31,.51],
  [3,works[3].image,.5,.5,1], [3,works[3].image,.82,.87,.47], [3,sky,.22,.5,.47],
  [3,works[3].image,.35,.32,.59], [1,sky,.3,.65,.49], [1,sky,.31,.83,.48],
  [1,works[0].image,.66,.52,.73], [0,'/assets/paintings/act1-wall-portrait-exact.png',.5,.5,1],
];

// The four corners are measured on the bedroom's painted portrait.
// Reuse its actual brush marks around every canvas, including the dark return
// of the frame. The pictures retain their own aspect ratio inside the opening.
function paintedPanel(wood: THREE.Texture, picture: THREE.Texture, i:number) {
  return new THREE.ShaderMaterial({
    transparent:true,
    uniforms: { focusDistance:{value:0}, contact:{value:contactUV(i)}, colour:{value:0}, motif:{value:details[i][0]},
      wood: { value: wood }, picture: { value: picture }, portrait: {value:false}, crop: { value: new THREE.Vector2(1,1) },
      origin: { value: new THREE.Vector2() }, mount: { value: 0 }, light: { value: 0 }, reveal: {value:1} },
    vertexShader: `
      varying vec2 coord;
      varying float viewDepth;
      varying float reverseSide;
      void main() {
        reverseSide=step(1.5,uv.x);
        coord = vec2(uv.x-2.*reverseSide, 1.0-uv.y);
        vec4 cameraPoint = modelViewMatrix * vec4(position,1.0);
        gl_Position = projectionMatrix * cameraPoint;
        viewDepth = -cameraPoint.z;
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying float viewDepth;
      varying float reverseSide;
      uniform float focusDistance;
      uniform sampler2D wood, picture;
      uniform vec2 crop, origin;
      uniform bool portrait;
      uniform float mount, light, reveal;
      ${inkShader}
      void main() {
        // Slightly irregular, brushed edges soften the cut between paint and wood.
        float tooth = sin(coord.y*62.+.2)*.0017 + sin(coord.x*127.)*.0014;
        vec2 rim = vec2(tooth) + mix(vec2(.09,.063),vec2(.035,.028),mount);
        vec2 canvas = (coord-rim)/(1.0-2.0*rim);
        vec2 q = mix(coord,clamp(canvas,0.0,1.0),.015) + vec2(tooth);
        vec2 top = mix(vec2(7.,34.), vec2(67.,8.), q.x);
        vec2 bottom = mix(vec2(23.,125.),vec2(88.,109.),q.x);
        vec2 source = mix(top,bottom,q.y)/vec2(94.,134.);
        vec3 oak = texture2D(wood,vec2(source.x,1.-source.y)).rgb;
        vec2 uv = (canvas-.5)*crop+origin;
        float haze=smoothstep(.9,9.5,viewDepth-focusDistance)*(1.-smoothstep(10.,36.,focusDistance));
        vec3 oil = texture2D(picture, vec2(uv.x,1.-uv.y),2.6*haze).rgb;
        vec2 edge = min(canvas,1.-canvas);
        float distanceToEdge = min(edge.x,edge.y);
        float paint = smoothstep(-.013,.012,distanceToEdge);
        if(!portrait) oil=develop(canvas,oil);
        oil *= mix(.63,1.,smoothstep(.0,.035,distanceToEdge));
        gl_FragColor = vec4((portrait ? oak : mix(oak,oil,paint)) * (1.+light*.35) + vec3(.55,.28,.045) * light * (1.-paint),reveal);
        gl_FragColor.rgb = mix(gl_FragColor.rgb,vec3(.018,.086,.215),.93*haze);
        #include <colorspace_fragment>
      }`,
  });
}

export function DominoThreeStage({progress, portrait, gallery, onInspectWork}: Props) {
  const falling = useRef(portrait);
  const mount = useRef<HTMLDivElement>(null);
  const draw = useRef<(p: number) => void>(() => {});

  useLayoutEffect(() => {
    const root = mount.current!;
    const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = renderer.domElement;
    root.appendChild(canvas);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40,1,.08,150);
    const stage = new THREE.Group();
    scene.add(stage);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80,80),
      new THREE.ShadowMaterial({color:0x051930,opacity:.44,depthWrite:false}));
    floor.receiveShadow = true;
    floor.renderOrder = -1;
    floor.rotation.x = -Math.PI/2;
    const sun = new THREE.DirectionalLight(0xffeed4,2);
    sun.position.set(-5,20,-3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:40});
    sun.shadow.normalBias = .012;
    sun.shadow.radius = 4;
    stage.add(sun,sun.target,floor,new THREE.AmbientLight(0xfff1db,1.7));

    let p = 0, w = 1, h = 1, disposed = false, hover = -1, raf = 0;
    let targets: (GalleryTarget | undefined)[] = [];
    // A cold deep link can arrive before the image decoders. Present the
    // complete set in one pass so uninitialised samplers never flash black.
    let ready=false;
    const manager=new THREE.LoadingManager(()=>{
      if (disposed) return;
      ready=true;
      render();
    });
    const loader = new THREE.TextureLoader(manager);
    const textures = new Map<string, THREE.Texture>();
    function texture(file: string) {
      if (!textures.has(file)) {
        const tex = loader.load(file);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        textures.set(file,tex);
      }
      return textures.get(file)!;
    }
    const wood = texture('/assets/props/wall-portrait-hero.png');
    // A second pass of cobalt brushwork is fixed to the floor. At a grazing
    // angle it fades into the distant painting instead of drawing a horizon.
    const canvasFloor = new THREE.Mesh(floor.geometry,new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{ weave:{value:texture('/assets/scenes/act2-cobalt-backdrop.jpg')}, distanceToEye:{value:0}, weight:{value:0} },
      vertexShader:`
        varying vec2 tile;
        varying float z;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          tile=position.xy/vec2(23.,14.)+.5;
          z=-v.z;
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`
        varying vec2 tile;
        varying float z;
        uniform sampler2D weave;
        uniform float distanceToEye,weight;
        void main(){
          vec2 q=abs(mod(tile,2.)-1.);
          vec3 col=texture2D(weave,q).rgb;
          float rear=smoothstep(.25,8.,z-distanceToEye);
          gl_FragColor=vec4(col*vec3(.72,.80,.86),weight*(1.-rear));
          #include <colorspace_fragment>
        }`,
    }));
    canvasFloor.rotation.copy(floor.rotation);
    canvasFloor.renderOrder=-3;
    stage.add(canvasFloor);
    const trail = pigmentTrail(poses,count,texture(works[1].image));
    stage.add(trail);
    const face = new THREE.PlaneGeometry(1,1);
    // Mark the opposite face without duplicating the texture or shader.
    const verso=face.clone();
    const backUV=verso.getAttribute('uv');
    for(let j=0;j<backUV.count;j++) backUV.setX(j,backUV.getX(j)+2);
    const side = new RoundedBoxGeometry(W,H,D,2,.045);
    const uv = side.getAttribute('uv');
    for (let j=0;j<uv.count;j++) {
      const u = uv.getX(j), v = uv.getY(j);
      uv.setXY(j,(26-16*v+u*3)/94,(12+88*v)/134);
    }
    const edge = new THREE.MeshStandardMaterial({map:wood, color:0xebbc83,roughness:.93});
    const panels: THREE.Mesh[] = [];
    const frames = details.map(([,image,cx,cy,zoom],i) => {
      const frame = new THREE.Group();
      const tex = texture(image);
      const material = paintedPanel(wood,tex,i);
      material.uniforms.portrait.value = i === count;
      const front = new THREE.Mesh(face,material);
      const back = new THREE.Mesh(verso,material);
      front.scale.set(W-.065,H-.065,1);
      back.scale.copy(front.scale);
      front.position.z = D/2+.006;
      back.position.z = -front.position.z;
      back.rotation.y = Math.PI;
      const block = new THREE.Mesh(side, edge.clone());
      block.material.transparent=true;
      block.castShadow = true;
      block.receiveShadow = true;
      for (const mesh of [front,back,block]) {
        mesh.userData.index = i;
        panels.push(mesh);
      }
      frame.add(block,front,back);
      stage.add(frame);
      return { frame,block,material,tex,cx,cy,zoom,slot:selected.indexOf(i),glow:0 };
    });

    const next = new THREE.Quaternion();
    const facing = new THREE.Quaternion();
    const otherFace = new THREE.Quaternion();
    const reverse = new THREE.Quaternion(0,1,0,0);
    const inverse = new THREE.Quaternion();
    const focus = new THREE.Vector3();
    const haze = new THREE.Fog(0x245680,12,26);
    scene.fog=haze;
    function render() {
      if (!ready || disposed || p<.15 || p>=GALLERY_HANDOFF_END || !w || !h) return;
      const {x,y,focal,pitch,yaw,depth,time,wide,focusX,focusY,focusZ} = stageLayout(w,h,p);
      haze.near=depth+2+30*wide;
      haze.far=depth+11+70*wide;
      camera.position.z = depth;
      camera.fov = 2*Math.atan(h/(2*focal))*180/Math.PI;
      camera.aspect = w/h;
      camera.setViewOffset(w,h,w/2-x,h/2-y,w,h);
      stage.rotation.set(pitch,yaw,0,'XYZ');
      focus.set(focusX,focusY,focusZ);
      stage.position.copy(focus).negate().applyQuaternion(stage.quaternion);
      inverse.copy(stage.quaternion).invert();
      facing.copy(inverse);
      otherFace.copy(inverse).multiply(reverse);
      // The chain is present in full before contact. After it settles, the
      // studies recede into the paint and the four originals turn in place.
      const clear = smoothstep(rangeProgress(p,.289,.306));
      const faceUp = smoothstep(rangeProgress(p,.291,.306));
      const align = smoothstep(rangeProgress(p,.296,.317));
      const mount = smoothstep(rangeProgress(p,.306,GALLERY_HANDOFF_START));
      const unmount = smoothstep(rangeProgress(p,.308,GALLERY_HANDOFF_START));
      canvasFloor.material.uniforms.distanceToEye.value=depth;
      canvasFloor.material.uniforms.weight.value=.78*(1.-wide);
      canvasFloor.visible=wide<1;
      floor.material.opacity = .44*(1-clear);
      trail.visible = clear<1;
      trail.material.uniforms.fade.value = 1-clear;
      const pigment = trail.material.uniforms;
      // A skim of pigment on the ground travels with the impact, leaving
      // every frame in place from the start of the shot.
      const approaching=hits.findIndex(t=>t>time);
      const head=approaching<0 ? count : approaching===0 ? 0 :
        approaching-1+rangeProgress(time,hits[approaching-1],hits[approaching]);
      pigment.cursor.value=(head+1.4)/(count+1);
      if (hover>=0) pigment.highlight.value = hover === count ? .04 : (hover+1)/(count+1);
      pigment.strength.value = lerp(pigment.strength.value,hover>=0 ? 1 : 0,.2);
      const stride = (count+1)*7;
      const base = Math.floor(time)*stride;
      const nextBase = Math.min(Math.floor(time)+1,end)*stride;
      const f = time-Math.floor(time);
      let animating = false;
      frames.forEach((panel,i) => {
        const {frame,material,tex,cx,cy,zoom,slot} = panel;
        const striker = i === count;
        const reveal = striker ? (p>=IMPACT ? 1 : falling.current.transfer) : 1;
        const target = targets[slot];
        const opacity = slot < 0 ? reveal*(1-clear) : target?.visible ? 1 : 1-unmount;
        frame.visible = opacity > 0;
        if (!frame.visible) return;
        const a = base+i*7, b = nextBase+i*7;
        frame.position.set(lerp(poses[a],poses[b],f),lerp(poses[a+1],poses[b+1],f),
          lerp(poses[a+2],poses[b+2],f)).multiplyScalar(1/3000);
        frame.quaternion.fromArray(poses,a+3).normalize();
        frame.quaternion.slerp(next.fromArray(poses,b+3).normalize(),f);
        if (striker) {
          frame.scale.set(1.65/W,2.48/H,.19/D);
          if (p < IMPACT) {
            const wall = falling.current;
            const turn = smoothstep(rangeProgress(p,.182,IMPACT));
            // Follow the original projection during free fall. At contact the
            // projection and orientation exactly match sample zero.
            frame.position.sub(focus).applyQuaternion(stage.quaternion);
            const k = focal/(depth-frame.position.z);
            frame.position.x = (wall.x-x)/k;
            frame.position.y = (y-wall.y)/k;
            frame.position.applyQuaternion(inverse).add(focus);
            frame.quaternion.slerp(facing,1-turn);
            frame.scale.x = lerp(wall.size*63/k/W,1.65/W,turn);
            frame.scale.y = lerp(wall.size*99/k/H,2.48/H,turn);
          }
        } else frame.scale.setScalar(1);
        const nextHit = hits[i+1] ?? end;
        material.uniforms.colour.value = striker ? 1 : rangeProgress(time,hits[i],hits[i]+Math.min(12,nextHit-hits[i]));
        material.uniforms.focusDistance.value = depth;
        material.uniforms.reveal.value = opacity;
        panel.block.material.opacity = opacity;
        panel.block.castShadow = opacity>0;
        const lift = slot<0 ? 0 : mount;
        if (target && faceUp>0) {
          // Work in screen coordinates. Resolve the roll first, then space
          // the plates on a common baseline, then enlarge around each centre.
          const closest = Math.abs(frame.quaternion.dot(facing)) >= Math.abs(frame.quaternion.dot(otherFace)) ? facing : otherFace;
          frame.quaternion.slerp(closest,faceUp);
          frame.position.applyQuaternion(stage.quaternion);
          const k = focal/(depth-frame.position.z);
          const z = lerp(frame.position.z,12,faceUp);
          const size = focal/(depth-z);
          const { x: targetX, y: targetY, width, height } = target.bounds;
          const cx = targetX+width/2, cy = targetY+height/2;
          const baseline = lerp(h*.51,cy,mount);
          const rowY = w < 1024 ? cy : baseline;
          frame.position.set(lerp(frame.position.x*k,cx-x,align)/size,
            lerp(frame.position.y*k,y-rowY,align)/size,z).applyQuaternion(inverse);
          const small = Math.min(focal/depth*W*1.25,width*.78);
          const base = lerp(k*W,small,faceUp);
          frame.scale.set(lerp(base,width,mount)/size/W,
            lerp(base*H/W,height,mount)/size/H,1-mount*.62);
        }
        const img = tex.image as HTMLImageElement;
        if (img) {
          const sourceRatio = img.height/img.width;
          const ratio = (striker ? 1.65/2.48 : W/H)*sourceRatio;
          const galleryRatio = (target?.ratio ?? .8)*sourceRatio;
          const u = lerp(Math.min(1,ratio)*zoom, Math.min(1,galleryRatio)/galleryImageScale, lift);
          const v = lerp(Math.min(1,1/ratio)*zoom, Math.min(1,1/galleryRatio)/galleryImageScale, lift);
          material.uniforms.crop.value.set(u,v);
          material.uniforms.origin.value.set(
            Math.max(u/2,Math.min(1-u/2,lerp(cx,.5-(target?.shift ?? 0)*u,lift))),
            Math.max(v/2,Math.min(1-v/2,lerp(cy,.5,lift))),
          );
        }
        const goal = hover < 0 ? 0 : i===hover ? 1 : Math.abs(i-hover)===1 ? .27 : 0;
        panel.glow = lerp(panel.glow,goal,.19);
        if (Math.abs(panel.glow-goal)>.008) animating = true;
        material.uniforms.mount.value = lift;
        material.uniforms.light.value = .55*panel.glow+(striker ? 0 : .23*Math.exp(-((time-hits[i])**2)/32));
      });
      renderer.render(scene,camera);
      if (animating && !raf) raf = requestAnimationFrame(()=>{raf=0;render();});
    }
    const measure = () => {
      targets = works.map(({ id }) => {
        const slot = gallery.current?.querySelector<HTMLElement>(`[data-slot="${CSS.escape(id)}"]`);
        const picture = slot?.querySelector<HTMLElement>('.gallery-image');
        if (!slot || !picture?.clientHeight) return;
        const style = getComputedStyle(slot);
        return {
          bounds: slot.getBoundingClientRect(),
          ratio: picture.clientWidth/picture.clientHeight,
          shift: (parseFloat(style.getPropertyValue('--frame-parallax')) || 0)/100,
          visible: Math.abs(Number(style.getPropertyValue('--frame-offset'))) < 1.7,
        };
      });
      render();
    };
    const resize = () => {
      w = root.clientWidth;
      h = root.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2700000/(w*h))));
      renderer.setSize(w,h);
      measure();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    if (gallery.current) observer.observe(gallery.current);
    window.addEventListener('resize',resize);
    resize();
    draw.current = next => {
      if (next === p && next >= IMPACT) return;
      if (next < IMPACT || next > .295) hover = -1;
      p = next;
      render();
    };
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const hit = (event: MouseEvent): number => {
      mouse.set(2*event.clientX/w-1,1-2*event.clientY/h);
      ray.setFromCamera(mouse,camera);
      return ray.intersectObjects(panels,false).find(r => r.object.parent?.visible && frames[r.object.userData.index].block.material.opacity > .5)?.object.userData.index ?? -1;
    };
    const move = (event: PointerEvent) => {
      const index = hit(event);
      if (hover===index) return;
      hover = index;
      canvas.style.cursor = index >= 0 ? 'pointer' : '';
      render();
    };
    const leave = () => { hover = -1; render(); };
    const click = (event: MouseEvent) => {
      const index = hit(event);
      if (index < 0) return;
      const frame = frames[index].frame;
      const bounds = new THREE.Box2();
      for (const u of [-1,1]) for (const v of [-1,1]) {
        const point = frame.localToWorld(new THREE.Vector3(u*W/2,v*H/2,0)).project(camera);
        bounds.expandByPoint(new THREE.Vector2((point.x+1)*w/2,(1-point.y)*h/2));
      }
      const {min,max} = bounds;
      onInspectWork(works[details[index][0]],new DOMRect(min.x,min.y,max.x-min.x,max.y-min.y));
    };
    canvas.addEventListener('pointermove',move);
    canvas.addEventListener('pointerleave',leave);
    canvas.addEventListener('click',click);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('resize',resize);
      canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('pointerleave',leave);
      canvas.removeEventListener('click',click);
      frames.forEach(({material,block}) => { material.dispose(); block.material.dispose(); });
      sun.shadow.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      canvasFloor.material.dispose();
      trail.geometry.dispose();
      trail.material.dispose();
      face.dispose();
      verso.dispose();
      side.dispose();
      edge.dispose();
      textures.forEach(tex => tex.dispose());
      renderer.dispose();
      canvas.remove();
    };
  }, [gallery,onInspectWork]);
  useLayoutEffect(() => { falling.current = portrait; draw.current(progress); }, [progress, portrait]);
  return <div ref={mount} className="absolute inset-0 z-10" />;
}
