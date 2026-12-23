// Adapted from the supplied 走到窗边 scene. Coordinates are in the original 1344 × 756 painting.
import * as React from "react";
import { rangeProgress, smoothstep, lerp } from "../../../utils/physics";
import { AT_WINDOW, UNFOLD, OVERVIEW, LABEL_START, DEPART, STARRY_SKY, JOURNEY, paintings, loadPainting, stripCount, slant, topBar, portraitLayout, artView, skyPosition, skyRim, nightBlend, lastIndex } from "./paintings.js";
import { PORTFOLIO_COLLECTION } from "../../../data/portfolioProjects";
const fieldIndex = 1;
const indices = paintings.map((s, e) => e);
const count = indices.length;
const galleryVertex = `#version 300 es
in vec2 a;out vec2 v;uniform float ar;
void main(){v=vec2(a.x*.5,-a.y*.5/ar);gl_Position=vec4(a,0.,1.);}`;
const galleryFragment = `#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform sampler2D K;uniform sampler2D ${indices.map(s => "T" + s).join(",")};
uniform vec2 mouse;uniform float ar,band,shade,top;
uniform vec4 rect[${count}],view[${count}],state[${count}],edge[${count}],move[${count}];uniform vec3 tint[${count}];uniform float zoom[${count}];
uniform vec3 rim;uniform float gone;

float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec2 uvOf(vec2 p,float r,float ins){vec2 u=vec2(p.x,p.y/r);u=abs(mod(u+1.,2.)-1.);return mix(vec2(ins),vec2(1.-ins),u);}

// MG：屏幕把原图放大了几倍。超过原图精度时改用平滑取样，免得看见方格。
float MG=0.;
vec3 cub(sampler2D s,vec2 u,int L){vec2 z=vec2(textureSize(s,L)),q=u*z-.5,i=floor(q),f=q-i,f2=f*f,f3=f2*f;float l=float(L);
  vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,c0=(i-.5+w1/g0)/z,c1=(i+1.5+w3/g1)/z;
  return (textureLod(s,c0,l).rgb*g0.x+textureLod(s,vec2(c1.x,c0.y),l).rgb*g1.x)*g0.y+(textureLod(s,vec2(c0.x,c1.y),l).rgb*g0.x+textureLod(s,c1,l).rgb*g1.x)*g1.y;}
vec3 smp(sampler2D s,vec2 u,float l){if(MG<1.25||l>.01)return textureLod(s,u,l).rgb;
  float k=smoothstep(2.,3.4,MG);vec3 c=k<1.?cub(s,u,0):vec3(0.);if(k>0.)c=mix(c,cub(s,u,1),k);return mix(textureLod(s,u,0.).rgb,c,smoothstep(1.25,2.2,MG));}
vec3 tx(sampler2D s,vec2 p,float r,float ins,float l){return smp(s,uvOf(p,r,ins),l);}
const vec3 Y=vec3(.299,.587,.114);

// 颜料的起伏：光跟着鼠标走。
vec3 relief(sampler2D s,vec2 p,float r,float ins,float l,float w,float amt){
  vec3 c=tx(s,p,r,ins,l);if(amt<.01)return c;
  float px=w/1500.*max(1.,exp2(l));
  float a=dot(tx(s,p+vec2(px,0),r,ins,l),Y)-dot(tx(s,p-vec2(px,0),r,ins,l),Y);
  float b=dot(tx(s,p+vec2(0,px),r,ins,l),Y)-dot(tx(s,p-vec2(0,px),r,ins,l),Y);
  vec2 dir=mouse-v;float dist=length(dir);vec3 li=normalize(vec3(dir,.32)),n=normalize(vec3(-vec2(a,b)*2.6,1.));
  float df=dot(n,li)-li.z,sp=pow(max(dot(n,normalize(li+vec3(0,0,1))),0.),46.),near=exp(-dist*dist*9.);
  return c*(1.+df*(.50+.75*near)*amt)*(1.+.10*near*amt)+vec3(1.,.93,.78)*max(sp-.72,0.)*.5*near*amt;
}
vec3 cell(int k,vec2 p,float r,float ins,float l,float w,float amt){
${indices.map(s => `  if(k==${s})return relief(T${s},p,r,ins,l,w,amt);`).join(`
`)}
  return vec3(0.);}

// 文字底下宽刷子抹出来的一片颜料。
float bristle(vec2 s){float c=cos(-.33),n=sin(-.33);vec2 q=mat2(c,-n,n,c)*s;q.y+=.022*sin(q.x*3.7+1.3);
  return fbm(vec2(q.x*1.6,q.y*11.))*.50+fbm(vec2(q.x*3.6+7.,q.y*44.))*.32+ns(vec2(q.x*7.,q.y*190.))*.18;}
vec3 wash(vec3 col,vec2 s,float e,vec3 paint){vec2 s0=s;if(ar<1.)s=vec2(-s.y*ar,s.x*ar*1.7);
  float d=e-s.x;if(d<-.56)return col;
  float a=bristle(s),b=bristle(s*1.22+vec2(.71,.33));
  float cl=dot(texture(K,vec2(s0.x*.86+.5,s0.y*1.45+.5)).rgb,Y)/.32;
  float thin=smoothstep(-.30,.12,d+(a-.5)*.46),thick=smoothstep(-.05,.11,d-.080+(b-.5)*.60);
  float li=clamp((dFdy(b)*1.2-dFdx(b)*.5)*5.,-.22,.30);
  col=mix(col,col*(paint*1.9+.10),thin*.86);
  return mix(col,paint*(.50+.50*cl)*(.82+.36*b)*(1.+li),thick*.975);
}
${nightBlend}
// 刮刀缝不是直线：沿着边轻轻抖动。
float wander(float y,float s){return (ns(vec2(y*9.,s*7.3))-.5)*.0060+(ns(vec2(y*42.,s*3.1))-.5)*.0024;}

void main(){
  vec4 sum=vec4(0.);
  for(int k=0;k<${count};k++){
    vec4 R=rect[k],E=edge[k],Q=state[k],M=move[k];
    if(v.x<R.x-.08||v.x>R.z+.08||v.y<R.y-.04||v.y>R.w+.05||R.w-R.y<.0005||R.z-R.x<.0005)continue;
    float fk=float(k),xs=v.x-E.y*v.y;
    float dl=v.x-(R.x+E.x*v.y+wander(v.y,fk)),dr=(R.z+E.y*v.y+wander(v.y,fk+1.))-v.x;
    float dt=v.y-(R.y+wander(v.x,M.x*band+31.)),db=(R.w+wander(v.x,M.x*band+32.))-v.y;
    float dv=min(dl,dr),dh=min(dt,db);
    float sv=ns(vec2(xs*430.,v.y*7.+fk))*.6+ns(vec2(xs*1100.,v.y*15.))*.4,sh=ns(vec2(v.x*7.+fk,v.y*430.))*.6+ns(vec2(v.x*15.,v.y*1100.))*.4;
    float m=smoothstep(0.,.0040,dv+(sv-.55)*.0050)*smoothstep(0.,.0040,dh+(sh-.55)*.0050);
    if(m<.003)continue;
    vec4 V=view[k];vec2 at=V.xy+v/V.z;
    // 离场时的最后一幅：画边化进夜空；走到位时和下一幕里的那幅一模一样。
    float own=.85;
    if(k==${count - 1}&&gone>0.){m*=remain(at,0.,rim,V.w).x;own*=1.-gone;if(m<.003)continue;}
    MG=zoom[k];vec3 c=cell(k,at,V.w,E.w,E.z,1./V.z,own);
    // 没被选中的退到夜色里；选中的，颜色从鼠标进来的地方漫开。
    if(Q.y<.999){float L=dot(c,Y),l2=L*L*(1.6-.6*L);vec3 night=mix(vec3(.012,.050,.150),vec3(.215,.440,.745),mix(L,l2,.55));night=mix(night,c*vec3(.40,.62,1.),.22);
      float D=length(v-Q.zw)*min(1.,ar),n=fbm(vec2(xs*30.,v.y*5.))-.5;c=mix(night,c,smoothstep(-.08,.08,Q.y*1.64-.17-D*1.15-n*.18));}
    float tall=1./ar,g=smoothstep(M.z-tall*.66,M.z-tall*.20,v.y);g=mix(g*.86,smoothstep(.30,-.42,v.x)*.90,band);
    c*=mix(vec3(1.),vec3(.085,.15,.33),g*(1.-Q.x)*shade);
    if(Q.x>.02)c=wash(c,v,mix(M.w-.62,M.w,smoothstep(.1,1.,Q.x)),tint[k]);
    // 缝两边颜料被刮刀挤起来的一道棱。
    {float rv=exp(-pow((dv-.0038)/.0021,2.))*(.25+.75*ns(vec2(v.y*70.,fk*3.))),rh=exp(-pow((dh-.0038)/.0021,2.))*(.25+.75*ns(vec2(v.x*70.,fk*5.)));
      float sd=dl<dr?1.:-1.,su=dt<db?1.:-1.;c*=(1.+rv*sd*.50)*(1.+rh*su*.55);c+=vec3(1.,.95,.85)*(rv*max(sd,0.)+rh*max(su,0.))*.09;}
    sum=sum*(1.-m)+vec4(c*m,m);
  }
  float y=v.y+.5/ar;sum.rgb*=mix(vec3(1.),vec3(.10,.18,.38),(1.-smoothstep(0.,.075,y))*.80*top);
  o=sum;
}`;
const projects = paintings.map(({id}) => PORTFOLIO_COLLECTION.find(project => project.id === id));
const ramp = (s, e, n) => smoothstep(rangeProgress(n, s, e));
const captionStart = LABEL_START + .003;
const captionDelay = 8e-4;
const interactiveAt = LABEL_START + .009;
const sequence = [1.4, 0, 0, 1, 2, 3, 4, 5, 6];
const travel = 3.6;
function useGallery({
  progress: progress,
  reducedMotion: reducedMotion,
  inspected: inspected,
  onInspectWork: onInspectWork
}) {
  const mount = React.useRef(null);
  const renderer = React.useRef(null);
  React.useLayoutEffect(() => {
    const container = mount.current;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false
    });
    if (!gl) return;
    container.prepend(canvas);
    const labels = [...container.querySelectorAll(".strip-name")];
    const details = [...container.querySelectorAll(".strip-copy")];
    const hint = container.querySelector(".strip-hint");
    const program = gl.createProgram();
    for (const [W, Te] of [[gl.VERTEX_SHADER, galleryVertex], [gl.FRAGMENT_SHADER, galleryFragment]]) {
      const Ze = gl.createShader(W);
      gl.shaderSource(Ze, Te);
      gl.compileShader(Ze);
      gl.getShaderParameter(Ze, gl.COMPILE_STATUS) || console.error(gl.getShaderInfoLog(Ze));
      gl.attachShader(program, Ze);
    }
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uniforms = new Map();
    const uniform = W => (uniforms.has(W) || uniforms.set(W, gl.getUniformLocation(program, W)), uniforms.get(W));
    const createTexture = () => {
      const W = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, W);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 50, 110, 255]));
      return {
        id: W,
        width: 1
      };
    };
    const upload = (W, Te) => {
      !alive || Te.naturalWidth <= W.width || (gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, W.id), gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, Te), gl.generateMipmap(gl.TEXTURE_2D), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT), W.width = Te.naturalWidth);
    };
    const attach = (W, Te) => {
      const Ze = new Image();
      Ze.onload = () => upload(Te, Ze);
      Ze.src = W;
      return Te;
    };
    let alive = true;
    const background = attach("/assets/scenes/act2-cobalt-backdrop.jpg", createTexture());
    const panels = paintings.map((W, Te) => ({
      art: W,
      index: Te,
      texture: createTexture(),
      wide: 0,
      speed: 0,
      colour: 1,
      copy: 200,
      box: [0, 0, 0, 0],
      seen: [0, 0, 0, 0]
    }));
    panels.forEach(({texture, index}) => {
      loadPainting(index).then(image => upload(texture, image)).catch(console.error);
    });
    let position = 0;
    let width = 1;
    let height = 1;
    let tall = false;
    let frame = 0;
    let lastTime = 0;
    let unfold = 1;
    const motion = {
      active: -1,
      from: [0, 0],
      open: 0,
      speed: 0,
      opened: false,
      handed: false,
      seen: -1,
      time: 0,
      mouse: [0, 0],
      light: [0, 0]
    };
    let hover = -1;
    let hoverTime = 0;
    let cursor = [0, 0];
    const interactive = () => position >= (reducedMotion ? .235 : interactiveAt) && position <= DEPART + 8e-4;
    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      tall = portraitLayout(width, height);
      container.classList.toggle("is-tall", tall);
      const W = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(width * W);
      canvas.height = Math.round(height * W);
      details.forEach((Te, Ze) => {
        panels[Ze].copy = Te.offsetHeight;
      });
      frame && draw();
    };
    function layout() {
      if (!reducedMotion && position < OVERVIEW) {
        reveal();
        return;
      }
      const zoom = Math.pow(500, motion.open);
      const weight = (tall ? 8.6 : 9.76) * zoom;
      const widest = Math.max(...panels.map(panel => panel.wide));
      const ripple = tall || reducedMotion ? 0 : .075 * (1 - widest) * ramp(interactiveAt, interactiveAt + .004, position) * (1 - ramp(DEPART - .006, DEPART - .001, position));
      const weights = panels.map((panel, index) => 1 + panel.wide * weight + ripple * Math.sin(motion.time * .95 - index * .8));
      const total = weights.reduce((sum, weight) => sum + weight);
      let offset = tall ? topBar : 0;
      panels.forEach((panel, index) => {
        const span = (tall ? height - topBar : width) * weights[index] / total;
        panel.box = panel.seen = tall ? [0, offset, width, span] : [offset, 0, span, height];
        offset += span;
      });
    }
    function reveal() {
      const extent = tall ? height : width;
      const span = (tall ? height - topBar : width) / stripCount;
      const margin = tall ? 14 : slant * height / 2 + 14;
      const beat = (OVERVIEW - UNFOLD) / (Math.max(...sequence) + travel);
      const phases = sequence.map(item => ramp(UNFOLD + item * beat, UNFOLD + (item + travel) * beat, position));
      const sizes = phases.map(item => lerp(-margin, span, item));
      let offset = tall ? topBar * phases[0] : 0;
      sizes[fieldIndex] = extent - offset - sizes.reduce((sum, size, index) => index === fieldIndex ? sum : sum + size, 0);
      panels.forEach((item, index) => {
        const size = sizes[index];
        const start = Math.max(0, offset);
        const end = Math.min(extent, offset + size);
        item.box = tall ? [0, offset, width, size] : [offset, 0, size, height];
        item.seen = index !== fieldIndex ? item.box : tall ? [0, start, width, end - start] : [start, 0, end - start, height];
        offset += size;
      });
      unfold = ((tall ? panels[fieldIndex].seen[3] : panels[fieldIndex].seen[2]) - span) / (extent - span);
    }
    function draw() {
      layout();
      const rects = [];
      const views = [];
      const states = [];
      const edges = [];
      const moves = [];
      const tints = [];
      const zooms = [];
      const aspect = width / height;
      const expand = motion.open * .06;
      const fade = reducedMotion ? 1 : ramp(LABEL_START, interactiveAt, position);
      const pointer = motion.light.map(value => value * fade * (1 - ramp(DEPART - .006, DEPART, position)));
      const departure = reducedMotion ? 0 : ramp(DEPART, STARRY_SKY, position);
      const crops = panels.map(({art, wide, seen: [left, top, w, h]}, index) => {
        // Preserve the bedroom camera crop until the field is a regular strip.
        const opening = index === fieldIndex && !reducedMotion && position < OVERVIEW ? unfold : smoothstep(wide);
        return artView(art, (left + w / 2 - width / 2) / width, (top + h / 2 - height / 2) / width,
          w / width, h / width, tall ? 0 : slant, opening, pointer);
      });
      const lastRect = panels[lastIndex].box;
      const sky = skyPosition(width, height);
      const {
        x: skyX,
        y: skyY,
        size: skySize
      } = crops[lastIndex];
      const slide = tall ? [0, (-.5 / aspect - .03 - (lastRect[1] - height / 2) / width) * departure] : [(-.53 - (lastRect[0] - width / 2) / width) * departure, 0];
      const skyOffset = [(sky.x - .5 + skyX * skySize) * departure, (sky.y - .5 / aspect + skyY * skySize) * departure];
      panels.forEach((panel, index) => {
        const [left, top, w, h] = panel.box;
        const first = tall || index === 0;
        const last = tall || index === stripCount - 1;
        const active = index === motion.active;
        const bleed = active ? expand : 0;
        const x = (left - width / 2) / width + slide[0];
        const y = (top - height / 2) / width + slide[1];
        const span = w / width;
        const depth = h / width;
        const x0 = first ? x - .05 : x - bleed;
        const x1 = last ? x + span + .05 : x + span + bleed;
        const y0 = tall ? y - bleed : y - .03;
        const y1 = tall && index < stripCount - 1 ? y + depth + bleed : y + depth + .03;
        const collapsed = !active && motion.open > .4 && (w < 5 || h < 5);
        const night = departure > 0 && index === lastIndex;
        rects.push(...(collapsed ? [0, 0, 0, 0] : [x0, y0, night ? .6 : x1, night ? .6 / aspect : y1]));
        const opening = smoothstep(panel.wide);
        const tilt = tall ? 0 : slant;
        const {
          x: cropX,
          y: cropY,
          size: size
        } = crops[index];
        const shift = index === lastIndex ? skyOffset : slide;
        views.push(cropX - shift[0] / size, cropY - shift[1] / size, size, panel.art.ratio);
        states.push(opening, panel.colour, motion.from[0], motion.from[1]);
        const density = panel.texture.width / (size * canvas.width);
        edges.push(first ? 0 : tilt, last ? 0 : tilt, Math.max(0, Math.log2(density)), panel.art.inset ?? 0);
        zooms.push(1 / density);
        const zoom = ramp(0, .75, motion.open);
        moves.push(index, 0, y + depth, (tall ? -(y + depth) * aspect + panel.copy / height + .075 : x + .285) - zoom * 1.1);
        tints.push(...panel.art.tint);
      });
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4fv(uniform("rect"), rects);
      gl.uniform4fv(uniform("view"), views);
      gl.uniform4fv(uniform("state"), states);
      gl.uniform4fv(uniform("edge"), edges);
      gl.uniform4fv(uniform("move"), moves);
      gl.uniform3fv(uniform("tint"), tints);
      gl.uniform1fv(uniform("zoom"), zooms);
      gl.uniform2f(uniform("mouse"), motion.light[0] * .5, motion.light[1] * .5 / aspect);
      gl.uniform1f(uniform("ar"), aspect);
      gl.uniform1f(uniform("band"), tall ? 1 : 0);
      const shade = reducedMotion ? 1 : ramp(captionStart, interactiveAt, position) * (1 - ramp(DEPART, DEPART + .004, position));
      gl.uniform1f(uniform("shade"), shade);
      gl.uniform1f(uniform("top"), tall ? 0 : reducedMotion ? 1 : fade * (1 - departure));
      gl.uniform1f(uniform("gone"), departure);
      const [red, green, blue] = skyRim(tall);
      const rim = smoothstep(departure * 2.5);
      gl.uniform3f(uniform("rim"), red * rim, green * rim, blue * rim);
      [background, ...panels.map(he => he.texture)].forEach((he, fe) => {
        gl.activeTexture(gl.TEXTURE0 + fe);
        gl.bindTexture(gl.TEXTURE_2D, he.id);
        gl.uniform1i(uniform(fe === 0 ? "K" : "T" + (fe - 1)), fe);
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      container.style.opacity = String(reducedMotion ? ramp(.205, .235, position) * (1 - ramp(DEPART, .405, position)) : rangeProgress(position, AT_WINDOW + .001, AT_WINDOW + .009) * (1 - rangeProgress(position, JOURNEY - .0025, JOURNEY - 3e-4)));
      const widest = Math.max(...panels.map(panel => panel.wide));
      hint.style.opacity = String(shade * (1 - ramp(0, .3, motion.open)));
      panels.forEach((panel, index) => {
        const [left, top, w, h] = panel.box;
        const labelY = top + h - (tall ? h / 2 : 40);
        const skew = slant * (labelY - height / 2);
        const centerX = left + w / 2 + skew + (index === 0 || index === lastIndex ? -skew / 2 : 0);
        const labelX = tall ? 73 : Math.min(width - 12, Math.max(34, centerX));
        const label = labels[index];
        label.style.transform = `translate(${labelX}px,${labelY}px)`;
        const alpha = reducedMotion ? 1 : ramp(captionStart + captionDelay * (tall ? stripCount - 1 - index : index), captionStart + captionDelay * (tall ? stripCount - 1 - index : index) + .005, position) * (1 - ramp(DEPART, DEPART + .004, position));
        label.style.opacity = String((1 - ramp(.05, .4, panel.wide)) * alpha * (1 - ramp(0, .3, motion.open)));
        label.style.setProperty("--sub", String(1 - ramp(.05, .45, widest)));
        const copy = details[index];
        if (copy.style.visibility = panel.wide < .02 ? "hidden" : "visible", panel.wide < .02) return;
        const center = tall ? top + h - panel.copy / 2 - 20 : top + h / 2;
        copy.style.left = (tall ? 73 : left + (index === 0 ? 70 : 48 + slant * (center - height / 2))) + "px";
        copy.style.top = center + "px";
        copy.style.pointerEvents = panel.wide > .6 && !motion.opened ? "auto" : "none";
        [...copy.children].forEach((line, order) => {
          const reveal = ramp(.42 + order * .055, .72 + order * .055, panel.wide) * (1 - ramp(0, .4, motion.open)) * shade;
          line.style.opacity = String(reveal);
          line.style.transform = `translate3d(${(1 - reveal) * -22}px,0,0)`;
        });
      });
    }
    const activate = (index, x = width / 2, y = height / 2) => {
      index === motion.active || motion.opened || (motion.active = index, motion.from = [(x - width / 2) / width, (y - height / 2) / width]);
    };
    const select = (index, x, y) => {
      hover = index;
      hoverTime = 0;
      activate(index, x, y);
    };
    const inspect = index => {
      index < 0 || motion.opened || (select(index), motion.opened = true, motion.seen = index);
    };
    function update(dt, now) {
      motion.time += dt;
      const damping = 1 - Math.exp(-dt * 5);
      motion.light = motion.light.map((value, index) => value + (motion.mouse[index] - value) * damping);
      motion.speed += ((motion.opened ? 1 : 0) - motion.open) * dt * 70 - motion.speed * dt * 16.2;
      motion.open = Math.max(0, Math.min(1.01, motion.open + motion.speed * dt));
      if (reducedMotion) {
        motion.light = [0, 0];
        motion.open = Number(motion.opened);
      }
      if (!interactive()) {
        hover = -1;
        hoverTime = now - 421;
      }
      !motion.opened && hover !== motion.active && now - hoverTime > (hover < 0 ? 420 : 70) && activate(hover, cursor[0], cursor[1]);
      panels.forEach((panel, index) => {
        const selected = index === motion.active;
        panel.speed += ((selected ? 1 : 0) - panel.wide) * dt * 95 - panel.speed * dt * 18.5;
        panel.wide = Math.max(0, Math.min(1.02, panel.wide + panel.speed * dt));
        panel.colour += ((motion.active < 0 || selected ? 1 : 0) - panel.colour) * (1 - Math.exp(-dt * (selected ? 3.4 : 4.2)));
        if (panel.colour > .9985) panel.colour = 1;
        if (reducedMotion) {
          panel.wide = Number(selected);
          panel.colour = Number(motion.active < 0 || selected);
        }
      });
      motion.opened && !motion.handed && motion.open > .985 && (motion.handed = true, onInspectWork(projects[motion.active], new DOMRect(0, 0, width, height)));
    }
    const animate = now => {
      frame = requestAnimationFrame(animate);
      const elapsed = Math.min(.034, (now - lastTime) / 1e3);
      lastTime = now;
      !(motion.handed && motion.open > .999) && (update(elapsed, now), draw());
    };
    renderer.current = {
      go(next) {
        position = next;
        if (!interactive() && !motion.handed) motion.opened = false;
        const visible = position > (reducedMotion ? .205 : AT_WINDOW + .001) && position < (reducedMotion ? .405 : JOURNEY);
        container.style.visibility = visible ? "visible" : "hidden";
        container.style.pointerEvents = interactive() ? "auto" : "none";
        container.inert = !interactive();
        if (visible && !frame) {
          lastTime = performance.now();
          frame = requestAnimationFrame(animate);
          draw();
        } else if (!visible && frame) {
          cancelAnimationFrame(frame);
          frame = 0;
          hover = motion.active = -1;
          motion.open = motion.speed = 0;
          panels.forEach((panel, index) => {
            panel.wide = panel.speed = 0;
            panel.colour = 1;
            details[index].style.visibility = "hidden";
          });
        }
      },
      inspect(work) {
        if (motion.handed) {
          if (work) {
            motion.seen = projects.indexOf(work);
            return;
          }
          motion.seen !== motion.active && motion.seen >= 0 && (motion.active = motion.seen, panels.forEach((panel, index) => {
            panel.wide = panel.colour = index === motion.active ? 1 : 0;
            panel.speed = 0;
          }));
          motion.handed = motion.opened = false;
          hover = motion.active;
          hoverTime = performance.now() + 500;
        }
      }
    };
    const hitTest = (x, y) => y < topBar || y > height ? -1 : panels.findIndex(({
      box: [left, top, w, h]
    }, index) => {
      if (tall) return y >= top && y < top + h;
      const skew = slant * (y - height / 2);
      return x >= (index ? left + skew : 0) && x < (index < stripCount - 1 ? left + w + skew : width + 1);
    });
    const move = event => {
      if (motion.mouse = [event.clientX / width * 2 - 1, event.clientY / height * 2 - 1], event.pointerType === "touch" || !interactive()) return;
      const index = event.target instanceof Element && container.contains(event.target) ? hitTest(event.clientX, event.clientY) : -1;
      index !== hover && (hover = index, hoverTime = performance.now());
      cursor = [event.clientX, event.clientY];
    };
    const leave = () => {
      hover = -1;
      hoverTime = performance.now();
    };
    const click = event => {
      if (!interactive() || event.target.closest('.strip-hint')) return;
      const button = event.target.closest("[data-strip]");
      const index = button && (event.detail === 0 || button.matches(".strip-open")) ? Number(button.dataset.strip) : hitTest(event.clientX, event.clientY);
      index < 0 || (index === motion.active ? inspect(index) : select(index, event.clientX || void 0, event.clientY || void 0));
    };
    const keyDown = event => {
      if (!interactive() || motion.opened || document.querySelector("dialog[open]")) return;
      const step = {
        ArrowRight: 1,
        ArrowLeft: -1
      }[event.key];
      if (step) {
        event.preventDefault();
        const start = step > 0 ? 0 : stripCount - 1;
        select(motion.active < 0 ? start : (motion.active + step + stripCount) % stripCount);
      } else if (event.key === "Enter" && motion.active >= 0) {
        if (document.activeElement instanceof HTMLButtonElement && !container.contains(document.activeElement)) return;
        event.preventDefault();
        inspect(motion.active);
      } else if (event.key === "Escape") {
        select(-1);
      }
    };
    const focus = event => {
      const button = event.target.closest(".strip-name:focus-visible");
      button && select(Number(button.dataset.strip));
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move);
    window.addEventListener("keydown", keyDown);
    document.documentElement.addEventListener("pointerleave", leave);
    container.addEventListener("click", click);
    container.addEventListener("focusin", focus);
    document.fonts?.ready.then(() => {
      alive && resize();
    });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      renderer.current = null;
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("keydown", keyDown);
      document.documentElement.removeEventListener("pointerleave", leave);
      container.removeEventListener("click", click);
      container.removeEventListener("focusin", focus);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [reducedMotion, onInspectWork]);
  React.useLayoutEffect(() => {
    renderer.current?.go(progress);
  }, [progress, reducedMotion, onInspectWork]);
  React.useLayoutEffect(() => {
    renderer.current?.inspect(inspected);
  }, [inspected]);
  return mount;
}
export { useGallery };
