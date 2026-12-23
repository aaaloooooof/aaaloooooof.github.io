import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { lerp, rangeProgress, smoothstep } from '../../utils/physics';

const sources = [
  '/assets/scenes/act1-bedroom-base.jpg',
  '/assets/paintings/work-02-chromatic-field.png',
  '/assets/scenes/act3-sunflower-study.png',
];

// Each gust carries one petal. Use the ochre folds of the fallen petals
// on the studio table, staying inside the paint to avoid blue fringes.
const petals = [
  { start:.051, end:.107, y:165, reach:464, lift:49, drop:148, size:22, texture:[64,1083,64,30] },
  { start:.082, end:.146, y:207, reach:315, lift:-38, drop:177, size:19, texture:[28,1035,36,17] },
  { start:.107, end:.171, y:165, reach:443, lift:25, drop:153, size:21, texture:[74,1086,54,25] },
] as const;

function shutter(ctx: CanvasRenderingContext2D, room: HTMLImageElement, p: number, right: boolean) {
  const start = right ? .033 : .023;
  const t = rangeProgress(p,start,start+.046);
  const settle = rangeProgress(p,start+.046,start+.088);
  const angle = (smoothstep(t)*(right ? 113 : 104)
    - 3*(1-Math.exp(-4.3*settle)*Math.cos(9*settle))) * Math.PI/180;
  const hinge = right ? 814 : 676;
  const direction = right ? -1 : 1;
  const span = right ? 62 : 76;
  const tilt = Math.sin(angle);
  // Project vertical strips of the painted leaf around its fixed jamb.
  // The bevel has its own depth, so the leaf remains visible edge-on.
  const project = (u:number) => {
    const k = 455 / (455 - span*u*tilt);
    return {
      x: hinge + direction*span*u*Math.cos(angle)*k,
      y: 198 - (101-u)*k, height: (210+5*u)*k,
    };
  };
  const tip = project(1);
  const lip = direction*5.6*tilt;
  ctx.save();
  ctx.shadowColor = 'rgba(9,22,29,' + (.4*tilt) + ')';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 9*tilt;
  ctx.shadowOffsetX = -direction*9*tilt;
  ctx.beginPath();
  ctx.moveTo(hinge,97);
  ctx.lineTo(tip.x,tip.y);
  ctx.lineTo(tip.x+4,tip.y+tip.height);
  ctx.lineTo(hinge+4,307);
  ctx.closePath();
  ctx.fillStyle = '#152d25';
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.transform(1,0,.018,1,-1.75,0);
  const mirrored = angle > Math.PI/2;
  for (let n=0;n<span;n++) {
    const a = project(n/span), b = project((n+1)/span);
    const sx = hinge+direction*n-(right ? 1 : 0);
    const width = Math.abs(b.x-a.x);
    if (width < .02) continue;
    ctx.drawImage(room,sx,97,1.4,210+5*n/span,Math.min(a.x,b.x),a.y,width+.65,a.height);
  }
  // Chipped green wood on the closing stile catches the grazing light.
  if (Math.abs(lip)>.01) {
    const x = tip.x + (mirrored ? -lip : 0);
    ctx.drawImage(room,741,98,10,210,Math.min(x,x+lip),tip.y,Math.abs(lip)+.6,tip.height);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = .5*tilt;
    ctx.drawImage(room,730,99,4,208,x,tip.y,1.6,tip.height);
  }
  ctx.restore();
}

function paint(ctx: CanvasRenderingContext2D, images: HTMLImageElement[], p: number, approach: number) {
  const [room,field,flowers] = images;
  ctx.clearRect(580,40,752,600);
  const opening = p + Math.max(0,.030-p)*approach;
  if (opening<=.023) return;
  ctx.save();
  ctx.clip(new Path2D('M675 97L813 98 817 307 754 313 679 308Z'));
  const crop = field.height*.636;
  ctx.drawImage(field,(field.width-crop)/2,0,crop,field.height,680,99,135,211);
  const shade = ctx.createLinearGradient(677,0,816,0);
  shade.addColorStop(0,'#122b28'); shade.addColorStop(.095,'#19302944');
  shade.addColorStop(.36,'#ffe99714'); shade.addColorStop(.88,'#f3dc8409');
  shade.addColorStop(1,'#122d28');
  ctx.fillStyle=shade;
  ctx.fillRect(675,96,143,218);
  ctx.drawImage(room,678,98,137,5,678,97,136,6);
  ctx.drawImage(room,694,299,48,6,680,304,136,9);
  ctx.restore();
  shutter(ctx,room,opening,false);
  shutter(ctx,room,opening,true);
  // A fold of linen lifts just after the shutters swing. Keep the edge
  // under the pillow and the part tucked into the bed pinned in place.
  const wind = smoothstep(rangeProgress(p,.052,.084))*(1-smoothstep(rangeProgress(p,.127,.168)));
  if (wind) {
    ctx.save();
    ctx.clip(new Path2D('M892 396 Q914 352 973 361 L975 380 Q928 386 892 419Z'));
    for (let x=892;x<976;x++) {
      const u=(x-892)/84;
      const dy=wind*Math.sin(Math.PI*u)*(-2.5+2.5*Math.sin(p*180-u*5));
      ctx.drawImage(room,x,350,1.5,75,x,350+dy,1.5,75);
    }
    ctx.restore();
  }
  petals.forEach(({start,end,y,reach,lift,drop,size,texture},i)=>{
    const t = rangeProgress(p,start,end);
    if (t<=0 || t>=1) return;
    const phase = t*6.2+i*.7;
    // The initial gust carries the petal out. Drag slows its horizontal
    // travel while it rocks about its long axis and settles.
    const drift = t*(1.48-.48*t);
    const wave = Math.sin(t*5.9);
    const roll = Math.cos(phase*1.45);
    const length = size*(.72+.49*t);
    const curl = 5*Math.sin(phase);
    ctx.save();
    ctx.translate(740+reach*drift+13*wave, y+drop*t*t-lift*wave+11*Math.sin(phase*2));
    ctx.rotate(.23+.86*Math.sin(phase-.8)+.55*t+i*.38);
    ctx.scale(length/60,length/60*(.77+.31*Math.abs(roll)));
    ctx.translate(-30,-12);
    const edge = new Path2D();
    edge.moveTo(0,10);
    edge.bezierCurveTo(15,10+curl,23,0,38,2);
    edge.quadraticCurveTo(53,4,60,0);
    edge.bezierCurveTo(47,16,43,23,26,21);
    edge.quadraticCurveTo(12,20+curl,0,10);
    ctx.clip(edge);
    ctx.globalAlpha = .9*smoothstep(t*5)*smoothstep((1-t)*4);
    const [sx,sy,sw,sh] = texture;
    ctx.drawImage(flowers,sx,sy,sw,sh,0,0,60,24);
    ctx.globalAlpha *= .23+.14*roll;
    ctx.fillStyle = '#ffe799';
    ctx.fillRect(0,0,60,24);
    ctx.restore();
  });
}

export function Casement({progress,cover,approach}:{progress:number;cover:number;approach:number}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [art,setArt] = useState<HTMLImageElement[]>([]);
  const density = Math.min(2,Math.max(1,window.devicePixelRatio*cover/1344));
  useEffect(()=>{
    let active = true;
    const images = sources.map(src=>{const img = new Image(); img.src = src; return img;});
    Promise.all(images.map(i=>i.decode())).then(()=>{if(active) setArt(images);}).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  useLayoutEffect(()=>{
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !art.length) return;
    ctx.setTransform(density,0,0,density,-580*density,-40*density);
    paint(ctx,art,progress,approach);
  },[progress,density,art,approach]);
  const air = smoothstep(rangeProgress(progress,.036,.079));
  return <>
    <canvas aria-hidden ref={canvas} width={Math.ceil(752*density)} height={Math.ceil(600*density)}
      className="absolute z-[1]" style={{left:'43.15476%',top:'5.291%',width:'55.95238%',height:'79.365%',
        opacity:smoothstep(rangeProgress(progress+Math.max(0,.030-progress)*approach,.018,.026))}}/>
    <div className="absolute inset-0 mix-blend-soft-light" style={{
      background:'radial-gradient(ellipse 24% 46% at 57% 45%,#ffe792,transparent), radial-gradient(ellipse 19% 23% at 64% 85%,#ffd970,transparent)',
      opacity:lerp(0,.84,air),
    }}/>
  </>;
}
