// Adapted from the supplied 走到窗边 scene. Coordinates are in the original 1344 × 756 painting.
import { rangeProgress, smoothstep, lerp } from "../../../utils/physics";
const WALK_START = .094;
const AT_WINDOW = .236;
const UNFOLD = .248;
const OVERVIEW = .31;
const LABEL_START = .314;
const GALLERY_STOP = .336;
const DEPART = .366;
const STARRY_SKY = .393;
const JOURNEY = .397;
const MELT_END = .456;
const paintings = [{
  id: "work-01",
  base: "#dfa231",
  url: "/assets/paintings/gallery-yellow.jpg",
  ratio: .77577,
  focus: [.515, .52],
  wide: [.6, .47],
  tint: [.045, .13, .32],
  title: ["AI 整卷批改"],
  group: "教育 AI",
  result: "批改与登分从 3 小时降到约 30 分钟。",
  role: "独立产品负责人 · 每天 13 位教师使用"
}, {
  id: "work-02",
  base: "#c98a2b",
  url: "/assets/window/harvest.jpg",
  ratio: .78973,
  focus: [.52, .45],
  wide: [.6, .42],
  tint: [.05, .17, .25],
  title: ["LearnLoop"],
  group: "教育 AI",
  status: "可演示 MVP",
  result: "把分散的资料排成每天能完成的任务。",
  role: "学习路径设计"
}, {
  id: "project-5",
  base: "#5c8a35",
  url: "/assets/window/garden.jpg",
  ratio: .79393,
  focus: [.8, .36],
  wide: [.62, .42],
  tint: [.04, .17, .15],
  title: ["MirrorCampus", "校园治理"],
  group: "教育 AI",
  status: "可演示原型",
  result: "用 AI 辅助探究，把校园治理做成项目制学习。",
  role: "产品定义与原型开发"
}, {
  id: "project-6",
  base: "#8fa35a",
  inset: .026,
  url: "/assets/window/fishing.jpg",
  ratio: .83674,
  focus: [.385, .5],
  wide: [.6, .45],
  tint: [.05, .17, .26],
  title: ["AI 教育政策", "新闻稿"],
  group: "教育 AI",
  status: "自动化工作流",
  result: "每周三定时投递，累计留档 34 篇。",
  role: "工作流设计与平台选型"
}, {
  id: "revisedesk",
  stand: [.5, .36],
  base: "#2f6468",
  url: "/assets/window/portrait.jpg",
  ratio: 1.26832,
  focus: [.485, .42],
  wide: [.4, .46],
  tint: [.03, .14, .19],
  title: ["ReviseDesk", "科研工作台"],
  group: "研究与业务工作流",
  status: "已开源",
  result: "把审稿意见定位到原文并逐条处理。",
  role: "产品设计与开发"
}, {
  id: "work-03",
  base: "#c9722a",
  url: "/assets/paintings/gallery-bridge.jpg",
  ratio: .76856,
  focus: [.555, .52],
  wide: [.6, .45],
  tint: [.03, .19, .26],
  title: ["五金公司 ERP"],
  group: "研究与业务工作流",
  status: "付费交付",
  result: "4 天交付，客户投入日常使用。",
  role: "FDE · 需求梳理、开发与上线交付"
}, {
  id: "project-9",
  stand: [.5, .42],
  base: "#a9b0d6",
  url: "/assets/window/lamps.jpg",
  ratio: 1.32431,
  focus: [.17, .45],
  wide: [.4, .4],
  tint: [.1, .17, .27],
  title: ["TimeLume", "时留"],
  group: "研究与业务工作流",
  status: "在线原型",
  result: "用一句话记时间，按周期复盘。",
  role: "产品与交互设计"
}, {
  id: "obsidian-job-copilot",
  base: "#b9a0cf",
  url: "/assets/window/fruit.jpg",
  ratio: .828,
  focus: [.4, .6],
  wide: [.55, .48],
  tint: [.13, .13, .31],
  title: ["Obsidian", "求职助手"],
  group: "个人工作流",
  status: "已开源",
  result: "外挂个人经历库，从读 JD 到模拟面试一次跑完。",
  role: "流程设计与开源二次开发"
}, {
  id: "work-04",
  stand: [.5, .27],
  base: "#3a6aa8",
  url: "/assets/paintings/gallery-road.jpg",
  ratio: 1.26021,
  focus: [.4, .4],
  wide: [.36, .4],
  tint: [.035, .11, .29],
  title: ["MILOU", "迷楼镜中人"],
  group: "数字展厅",
  status: "H5 已上线",
  result: "让线下展览可扫码访问，首轮 123 名访客。",
  role: "数字导览设计与访问分析 · 移动端占 80%"
}];
const cache = new Map();
function loadImage(url) {
  if (!cache.has(url)) cache.set(url, new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      cache.delete(url);
      reject(new Error('Missing painting ' + url));
    };
    image.src = url;
  }));
  return cache.get(url);
}
function loadPainting(index) {
  return loadImage(paintings[index].url);
}
const stripCount = paintings.length;
const slant = .075;
const topBar = 76;
const portraitLayout = (s, e) => s < e;
function artView({
  ratio: ratio,
  focus: focus,
  wide: wide
}, cx, cy, width, height, skew, open = 0, pointer = [0, 0]) {
  const span = width + skew * height + .004;
  const size = Math.max(span, height / ratio) * 1.012;
  const focusX = focus[0] + (wide[0] - focus[0]) * open + pointer[0] * .006;
  const focusY = (focus[1] + (wide[1] - focus[1]) * open) * ratio + pointer[1] * .006;
  const halfW = span / 2 / size;
  const halfH = height / 2 / size;
  const x = Math.max(halfW, Math.min(Math.max(halfW, 1 - halfW), focusX));
  const y = Math.max(halfH, Math.min(Math.max(halfH, ratio - halfH), focusY));
  return {
    x: x - cx / size,
    y: y - cy / size,
    size: size
  };
}
function stripView(s, e, n, a) {
  if (portraitLayout(n, a)) {
    const r = (a - topBar) / stripCount;
    return artView(s, 0, (topBar + r * (e + .5) - a / 2) / n, 1, r / n, 0);
  }
  return artView(s, (e + .5) / stripCount - .5, 0, 1 / stripCount, a / n, slant);
}
const lastIndex = stripCount - 1;
function skyPosition(s, e) {
  const {
    size: n
  } = stripView(paintings[lastIndex], lastIndex, s, e);
  return portraitLayout(s, e) ? {
    x: (1 - n) / 2,
    y: (topBar - 10) / s,
    size: n
  } : {
    x: -.006,
    y: 0,
    size: n
  };
}
const skyRim = s => s ? [0, .13, .3] : [.3, 0, 0];
const nightBlend = `
  const vec2 STAR=vec2(.25,.24),SMALL=vec2(.055,.41),MOON=vec2(.70,.085);
  float sh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+1.),f.x),f.y);}
  // 一圈圈绕着星星、月亮走的笔触。
  float ring(vec2 d){float r=length(d);vec2 u=d/max(r,.0001);return sn(vec2(r*30.,3.)+u*2.6)*.58+sn(vec2(r*84.,9.)+u*6.)*.42;}
  float arcs(vec2 p){vec2 a=p-STAR,b=p-MOON;return mix(ring(a),ring(b),smoothstep(-.06,.06,length(a)/1.5-length(b)));}
  vec2 remain(vec2 p,float melt,vec3 rim,float ratio){
    float n=arcs(p),d=min(length(p-STAR)/.180,min(length(p-MOON)/.118,length(p-SMALL)/.046));
    float q=d*(1.+1.05*(n-.5)),t=exp(mix(3.0,.0,melt));
    float left=1.-smoothstep(t*.72,t*1.26,q);
    vec3 e=mix(vec3(9.),vec3(1.-p.x,p.y,ratio-p.y)/max(rim,vec3(.0001)),step(.0005,rim));
    left*=smoothstep(.12,.88,min(e.x,min(e.y,e.z))+(n-.5)*.6+(sn(p*vec2(2.3,3.4)+7.)-.5)*.9);
    return vec2(left,smoothstep(max(t*.26,.86),max(t*.74,1.22),q)*smoothstep(0.,.16,melt));
  }
  // 染成夜色：越暗越靠近夜空的蓝，柏树的黑枝叶最先化掉。
  vec3 dusk(vec3 c,float melt,float blue){
    float l=dot(c,vec3(.299,.587,.114));
    blue=max(blue,(1.-smoothstep(.10,.30,l))*smoothstep(.45,1.,melt));
    return mix(c,mix(vec3(.040,.180,.385),vec3(.300,.520,.800),smoothstep(.12,1.,l)),blue);
  }`;
export { WALK_START, AT_WINDOW, UNFOLD, OVERVIEW, LABEL_START, GALLERY_STOP, DEPART, STARRY_SKY, JOURNEY, MELT_END, paintings, loadImage, loadPainting, stripCount, slant, topBar, portraitLayout, artView, skyPosition, skyRim, nightBlend, lastIndex };
