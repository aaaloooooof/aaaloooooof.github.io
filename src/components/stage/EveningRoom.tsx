import { useEffect, useRef } from 'react';

// Coordinates in the 1344 x 756 painting. Each branch has a separate
// hinge inside the lip of the vase. The heavy head lags the stem.
const head = new Path2D('M1067 231 Q1067 202 1096 190 Q1125 180 1143 216 L1160 215 1164 233 1150 233 1144 252 1134 265 1114 276 1099 275 Q1069 264 1067 231Z');
const stalk = new Path2D('M1134 293 Q1132 273 1113 252 L1128 249 Q1139 270 1140 293Z');
const right = new Path2D('M1135 292 Q1135 265 1148 249 Q1167 233 1197 273 Q1160 276 1151 262 Q1141 264 1142 293Z');
const left = new Path2D('M1135 293 Q1121 282 1117 284 Q1115 300 1082 315 Q1081 266 1117 275 L1136 287Z');
const stars = [[850,21],[931,21],[1021,36],[1052,77],[934,162],[826,136],[775,57]];

function animateFlower(canvas: HTMLCanvasElement, room: HTMLImageElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  // Render only the neighbourhood of the flower. Use adjacent blue
  // brushwork behind the moving edges, leaving the vase and wall fixed.
  const makeLayer = () => {
    const layer = document.createElement('canvas');
    layer.width = 160;
    layer.height = 150;
    return layer.getContext('2d')!;
  };
  const wall = makeLayer();
  // Feather the edge of the exposed wall without softening the paint.
  wall.translate(-1050,-175);
  wall.shadowBlur = 8;
  wall.shadowColor = '#000';
  for (const path of [left,right,head,stalk]) wall.fill(path);
  wall.globalCompositeOperation = 'source-in';
  wall.shadowColor = 'transparent';
  wall.drawImage(room,927,175,133,150,1050,175,160,150);
  const cutout = makeLayer();
  cutout.drawImage(room,1050,175,160,150,0,0,160,150);
  // Separate the cool wall from the warm pigment on the moving pieces.
  const pixels = cutout.getImageData(0,0,160,150);
  for (let i=0; i<pixels.data.length; i+=4) {
    const blue = pixels.data[i+2]-pixels.data[i];
    pixels.data[i+3] = 255*(1-Math.max(0,blue-5)/35);
  }
  cutout.putImageData(pixels,0,0);
  const branch = (mask:Path2D, x:number, y:number, angle:number) => {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.translate(-x,-y);
    ctx.clip(mask);
    ctx.drawImage(cutout.canvas,1050,175);
    ctx.restore();
  };
  let id = 0, previous = -Infinity;
  const frame = (now:number) => {
    id = requestAnimationFrame(frame);
    if (now-previous < 1000/36) return;
    previous = now;
    const t = now/1000;
    const wind = (lag:number) => {
      const time = t-lag;
      return (.7+.25*Math.sin(.74*time))*Math.sin(1.53*time)+.18*Math.sin(3.14*time+.6);
    };
    ctx.setTransform(2,0,0,2,-2100,-350);
    ctx.drawImage(room,1050,175,160,150,1050,175,160,150);
    ctx.drawImage(wall.canvas,1050,175);
    // Restore the rim behind the stems.
    ctx.drawImage(room,1120,287,38,13,1120,287,38,13);
    branch(right,1139,292,.062*wind(.05));
    branch(left,1135,292,.075*wind(.35));
    ctx.save();
    ctx.translate(1137,292);
    ctx.rotate(.093*wind(.17));
    ctx.translate(-1137,-292);
    branch(stalk,1137,292,0);
    branch(head,1122,258,.045*wind(.43));
    ctx.restore();
  };
  id = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(id);
}

export function EveningRoom({motion, scale, onLetter}:{motion:boolean; scale:number; onLetter?:()=>void}) {
  const room = useRef<HTMLImageElement>(null);
  const flower = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const img = room.current, canvas = flower.current;
    if (!motion || !img || !canvas) return;
    let stop: (()=>void) | undefined;
    const start = () => { stop = animateFlower(canvas,img); };
    if (img.complete && img.naturalWidth) start();
    else img.addEventListener('load',start,{once:true});
    return () => {
      img.removeEventListener('load',start);
      stop?.();
    };
  },[motion]);
  return <div className="evening-room pointer-events-none absolute" style={{
    transform:`scale(${scale})`,
  }}>
    <img ref={room} src="/assets/scenes/act5-starry-finale-clean.jpg"
      alt="Starry cobalt room with sunlit yellow empty chair, sunflower vase, and parchment letter"
      className="absolute inset-0 h-full w-full" />
    <button type="button" disabled={!onLetter} onClick={onLetter} data-envelope
      aria-label="Open the letter on the table"
      className="absolute cursor-pointer rounded-full enabled:pointer-events-auto disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-[#fff4c7]"
      style={{left:'75.7%',top:'44.2%',width:'7.7%',height:'8.5%'}}/>
    {motion && <>
      <canvas ref={flower} aria-hidden width={320} height={300} className="absolute" style={{
        left:1050/1344*100+'%',top:175/756*100+'%',width:160/1344*100+'%',height:150/756*100+'%',
      }}/>
      {stars.map(([x,y],i)=><span aria-hidden key={x} className="absolute rounded-full" style={{
        left:x/1344*100+'%',top:y/756*100+'%',width:'2.1%',aspectRatio:'1',transform:'translate(-50%,-50%)',
        background:'radial-gradient(#fff7bacc, #ffdc6744 24%, transparent 68%)',
        animation:`evening-glow ${3.8+i*.41}s ease-in-out ${-i*1.37}s infinite alternate`,
      }}/>)}
    </>}
  </div>;
}
