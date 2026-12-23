import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { crest } from '../../utils/dissolve';

// Only sample ink for the flecks. The intact paper, type, grid, scroll position
// and figure remain live DOM and are cut out together by the paper mask.
function captureInk(paper: HTMLElement, w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, w, h);
  const fig = paper.querySelector('img');
  if (fig?.naturalWidth) {
    const rect = fig.getBoundingClientRect();
    const width = Math.min(rect.width, rect.height * fig.naturalWidth / fig.naturalHeight);
    ctx.drawImage(fig, rect.x + (rect.width - width) / 2, rect.y, width, rect.height);
  }
  const walker = document.createTreeWalker(paper, NodeFilter.SHOW_TEXT);
  const range = new Range();
  ctx.textBaseline = 'middle';
  while (walker.nextNode()) {
    const text = walker.currentNode;
    if (!text.textContent?.trim()) continue;
    const parent = text.parentElement!;
    const style = getComputedStyle(parent);
    const scroll = parent.closest('.overflow-y-auto')?.getBoundingClientRect();
    ctx.fillStyle = style.color;
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    // Word bounds account for wrapped publications and the selected filter.
    for (const word of text.textContent.matchAll(/\S+/g)) {
      range.setStart(text, word.index);
      range.setEnd(text, word.index + word[0].length);
      const box = range.getBoundingClientRect();
      if (!box.width || (scroll && (box.top < scroll.top || box.bottom > scroll.bottom))) continue;
      ctx.fillText(word[0], box.left, box.top + box.height / 2, box.width);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

const vertexShader = /* glsl */ `
  uniform float sweep;
  uniform float dpr;
  uniform sampler2D ink;
  attribute vec3 seed;
  varying vec4 tint;

  void main() {
    // Each grain has a fixed time of release, origin on the mask and velocity.
    // Its entire trajectory, including eddies, is a function of scroll alone.
    float phase = sweep * 6.0 + position.y;
    float age = fract(phase);
    float birth = sweep - age / 6.0;
    float x = position.x;
    float y = 1.2 - 1.4 * birth + position.z + (seed.x - 0.5) * 0.056;
    vec3 pigment = texture2D(ink, vec2(x, 1.0 - y)).rgb;
    float dark = 1.0 - smoothstep(0.36, 0.88, pigment.r);
    float eddy = sin(x * 26.0 + y * 16.0 + 3.5 * age);
    float drift = (0.03 + 0.032 * eddy + (seed.z - 0.5) * 0.089) * age;
    float rise = age * (0.034 + seed.y * seed.y * 0.232 + eddy * 0.031);
    vec2 pos = vec2(x + drift, y - rise);
    gl_Position = vec4(pos.x * 2.0 - 1.0, 1.0 - pos.y * 2.0, 0.0, 1.0);
    gl_PointSize = dpr * (0.75 + 1.75 * seed.z + dark) * (1.0 - age * 0.48);
    vec3 paper = mix(pigment, vec3(0.97,0.72,0.33), smoothstep(0.90,1.0,seed.x));
    vec3 color = mix(paper, vec3(0.12,0.30,0.52), smoothstep(0.74,1.0,seed.y));
    float alpha = smoothstep(0.0,0.09,age) * (1.0 - smoothstep(0.21,1.0,age));
    tint = vec4(mix(color,pigment,dark), alpha * (0.55 + 0.45 * seed.z));
  }
`;

const fragmentShader = /* glsl */ `
  varying vec4 tint;
  void main() {
    float edge = length((gl_PointCoord - 0.5) * vec2(0.92,1.1));
    gl_FragColor = vec4(tint.rgb, tint.a * (1.0 - smoothstep(0.19,0.5,edge)));
  }
`;

export function ParticleDissolveCanvas({ progress, ready }: { progress: number; ready: boolean }) {
  const mount = useRef<HTMLDivElement>(null);
  const draw = useRef<(value: number, ready: boolean) => void>(() => {});

  useLayoutEffect(() => {
    const renderer = new THREE.WebGLRenderer({ alpha: true });
    const root = mount.current!;
    root.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    const geometry = new THREE.BufferGeometry();
    const count = 42000;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    let state = 1888;
    const random = () => (state = state * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < count * 3; i += 3) {
      const x = random() * 1.12 - 0.06;
      positions.set([x, random(), crest(x)], i);
      seeds.set([random(), random(), random()], i);
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 3));
    const uniforms = {
      ink: { value: null as THREE.Texture | null }, sweep: { value: 0 }, dpr: { value: 1 },
    };
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, depthTest: false,
    });
    const particles = new THREE.Points(geometry, material);
    particles.frustumCulled = false;
    scene.add(particles);
    function resize() {
      const w = window.innerWidth, h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      geometry.setDrawRange(0, Math.min(count, w * 23));
      uniforms.dpr.value = dpr;
      if (prepared) samplePaper();
      renderer.render(scene, camera);
    }
    // Pre-render while the opaque archive still covers the stage. Refresh
    // the pigment sample if the visitor scrolls the list or changes a filter.
    let prepared = false;
    let dirty = true;
    const invalidate = () => { dirty = true; };
    const changes = new MutationObserver(invalidate);
    function samplePaper() {
      const paper = document.querySelector<HTMLElement>('[data-blueprint]');
      changes.disconnect();
      if (!paper) return;
      changes.observe(paper, {childList: true, subtree: true});
      uniforms.ink.value?.dispose();
      uniforms.ink.value = captureInk(paper, innerWidth, innerHeight);
      dirty = false;
    }
    const onScroll = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-blueprint]')) invalidate();
    };
    document.addEventListener('scroll', onScroll, true);
    draw.current = (value, ready) => {
      if (!ready || value === 1) {
        prepared = false;
        changes.disconnect();
        return;
      }
      if (!prepared || dirty) samplePaper();
      prepared = true;
      uniforms.sweep.value = value || 0.5;
      renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    resize();
    return () => {
      observer.disconnect();
      changes.disconnect();
      document.removeEventListener('scroll', onScroll, true);
      uniforms.ink.value?.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  useLayoutEffect(() => draw.current(progress, ready), [progress, ready]);
  return <div ref={mount} aria-hidden style={{visibility: ready && progress < 1 ? 'visible' : 'hidden', zIndex: progress > 0 ? 35 : 27}}
    className="pointer-events-none fixed inset-0 h-full w-full" />;
}
