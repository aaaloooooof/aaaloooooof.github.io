import FRAGMENT_SHADER from './window/night.glsl?raw';
import { skyPosition, skyRim, paintings, lastIndex, loadPainting } from './window/paintings.js';
import React, { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';

interface HalftoneScrapeCanvasProps {
  /** 0 = viewing top Starry Night cosmos, 1 = descended fully to bottom Sunflowers & Van Gogh */
  scrollPan: number;
  interactive: boolean;
  painted: {on: number; melt: number};
  view: {x:number; y:number; width:number; pan:number; change:number; hubX:number; hubY:number; radius:number} | null;
  /** 0 = full monochrome Pointillism halftone sunflowers, 1 = fully scraped blazing golden impasto */
  scrapeProgress: number;
  /** 1 -> 0 atomic dot condensation entrance from Act II */
  atomizeProgress: number;
  /** Subtle mouse parallax (-1..1) */
  pointer: { x: number; y: number };
  /** Visibility opacity (0..1) */
  visibility: number;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Tall Vertical Scroll Painting (长卷) + Live GLSL Halftone-to-Impasto Scrape Shader:
 * - Samples a tall 1344x1496 continuous Van Gogh painting (Starry Night cosmos above -> Giant Sunflowers & Van Gogh below).
 * - Smoothly pans the viewing window from top cosmos (uScrollPan = 0) down to the sunflowers & painter (uScrollPan = 1).
 * - Applies crisp 32-deg Neo-Impressionist halftone dots strictly on the sunflower bouquet (uMaskTex),
 *   then sweeps an organic sculpted golden impasto brushstroke frontier upward as you descend past Van Gogh's palette knife!
 */
export const HalftoneScrapeCanvas: React.FC<HalftoneScrapeCanvasProps> = ({
  scrollPan,
  interactive,
  painted,
  view,
  scrapeProgress,
  atomizeProgress,
  pointer,
  visibility,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const strokes = useRef(Array.from({length:7},()=>new THREE.Vector3()));
  const draw = useRef<() => void>(()=>{});
  const stateRef = useRef({
    scrollPan,
    view,
    scrapeProgress,
    atomizeProgress,
    pointer,
    painted,
    visibility,
  });
  stateRef.current = { scrollPan, view, scrapeProgress, atomizeProgress, pointer, painted, visibility };

  useLayoutEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const loader = new THREE.TextureLoader();
    const impastoTex = loader.load('/assets/scenes/act3-tall-scroll-impasto.jpg', () => draw.current());
    impastoTex.minFilter = THREE.LinearFilter;
    impastoTex.magFilter = THREE.LinearFilter;
    impastoTex.wrapS = THREE.ClampToEdgeWrapping;
    impastoTex.wrapT = THREE.ClampToEdgeWrapping;

    const studyTex = loader.load('/assets/scenes/act3-sunflower-study.png', () => draw.current());
    const maskTex = loader.load('/assets/scenes/act3-tall-scroll-mask.png', () => draw.current());
    maskTex.minFilter = THREE.LinearFilter;
    maskTex.magFilter = THREE.LinearFilter;
    maskTex.wrapS = THREE.ClampToEdgeWrapping;
    maskTex.wrapT = THREE.ClampToEdgeWrapping;

    const uniforms = {
      uArt: { value: null as THREE.Texture | null },
      uArtAt: { value: new THREE.Vector4(0,0,1,paintings[lastIndex].ratio) },
      uArtRim: { value: new THREE.Vector3() },
      uArtOn: { value: new THREE.Vector4() },
      uImpastoTex: { value: impastoTex },
      uMaskTex: { value: maskTex },
      uStudy: { value: studyTex },
      uBrush: { value: strokes.current },
      uChange: { value: 0 },
      uRelief: { value: new THREE.Vector3() },
      uResolution: {
        value: new THREE.Vector2(
          container.clientWidth * Math.min(window.devicePixelRatio || 1, 2),
          container.clientHeight * Math.min(window.devicePixelRatio || 1, 2)
        ),
      },
      uImageSize: { value: new THREE.Vector2(1344, 1496) },
      uView: { value: new THREE.Vector4() },
      uScrollPan: { value: 0.0 },
      uScrape: { value: 0.0 },
      uAtomize: { value: 0.0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };

    let disposed = false;
    loadPainting(lastIndex).then((img: HTMLImageElement) => {
      if (disposed) return;
      const art = new THREE.Texture(img);
      art.anisotropy = 4;
      art.needsUpdate = true;
      uniforms.uArt.value = art;
      uniforms.uArtOn.value.x = 1;
      draw.current();
    }).catch(console.error);

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(quad);

    const onResize = () => {
      if (!container) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
      draw.current();
    };
    window.addEventListener('resize', onResize);

    draw.current = () => {
      const st = stateRef.current;
      if (st.visibility <= 0.004) return;

      const v = st.view;
      uniforms.uChange.value = v?.change ?? 0;
      if (v) {
        uniforms.uView.value.set(v.x,v.y,v.width,v.pan);
        uniforms.uRelief.value.set(v.hubX,1-v.hubY,v.radius);
      }
      else uniforms.uView.value.set(0,0,0,0);
      uniforms.uScrollPan.value = st.scrollPan;
      uniforms.uScrape.value = st.scrapeProgress;
      uniforms.uAtomize.value = st.atomizeProgress;
      uniforms.uPointer.value.set(st.pointer.x, st.pointer.y);

      const {x:w, y:h} = uniforms.uResolution.value;
      const pos = skyPosition(w / renderer.getPixelRatio(), h / renderer.getPixelRatio());
      const scale = Math.min(1/1.035, .78 * (1496/1344) / (h/w));
      const center = Math.max(.317, scale * .5 + .017);
      const at = uniforms.uArtAt.value.set((pos.x-.5)*scale+center, pos.y*scale, pos.size*scale, paintings[lastIndex].ratio);
      uniforms.uArtRim.value.fromArray(skyRim(w < h));
      const art = uniforms.uArtOn.value;
      art.y = st.painted.on;
      art.z = st.painted.melt;
      art.w = Math.hypot((.287-at.x)/at.z-.25, (.132-at.y)/at.z-.24) < .3 ? 1 : 0;
      renderer.render(scene, camera);
    };


    return () => {
      draw.current = () => {};
      window.removeEventListener('resize', onResize);
      disposed = true;
      uniforms.uArt.value?.dispose();
      renderer.dispose();
      material.dispose();
      quad.geometry.dispose();
      impastoTex.dispose();
      maskTex.dispose();
      studyTex.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useLayoutEffect(() => { draw.current(); }, [scrollPan, scrapeProgress, atomizeProgress, pointer, painted, visibility, view]);

  useLayoutEffect(()=>{
    if (!interactive) return;
    const surface = mountRef.current!;
    const path = strokes.current;
    const times = path.map(()=>-Infinity);
    let frame = 0;
    const tick = () => {
      const now = performance.now();
      path.forEach((v,i)=>{
        const age = Math.min(1,Math.max(0,(now-times[i]-240)/930));
        v.z = (1-age*age*(3-2*age))*(1-i*.095);
      });
      draw.current();
      frame = path[0].z>0 ? requestAnimationFrame(tick) : 0;
    };
    const trace = (e:PointerEvent)=>{
      const x = e.clientX/window.innerWidth, y = 1-e.clientY/window.innerHeight;
      if (window.innerWidth>=1024 && x>.615) return;
      if (Math.hypot(path[0].x-x,path[0].y-y)>.014) {
        for (let i=path.length-1;i>0;i--) {
          path[i].copy(path[i-1]);
          times[i]=times[i-1];
        }
      }
      path[0].set(x,y,1);
      times[0]=performance.now();
      if (!frame) frame=requestAnimationFrame(tick);
    };
    surface.addEventListener('pointermove',trace);
    surface.addEventListener('pointerdown',trace);
    return ()=>{
      surface.removeEventListener('pointermove',trace);
      surface.removeEventListener('pointerdown',trace);
      cancelAnimationFrame(frame);
      path.forEach(v=>v.z=0);
      draw.current();
    };
  },[interactive]);

  return <div ref={mountRef} className="h-full w-full" />;
};
