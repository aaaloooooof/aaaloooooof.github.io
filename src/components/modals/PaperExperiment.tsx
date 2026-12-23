import { useEffect, useRef, useState } from 'react';
import { clamp01 } from '../../utils/physics';
import motion from '../../utils/domino-motion.json';

const studies:Record<string,string> = {
  'pub-01':'Halftone spacing', 'pub-02':'Vanishing point', 'pub-03':'Ochre / cobalt',
  'pub-04':'Impact timeline', 'pub-05':'Paper erosion', 'pub-06':'Image detail',
};

const W = 880, H = 192;
function illustrate(ctx:CanvasRenderingContext2D, id:string, t:number, source:ImageData) {
  const pixels = source.data;
  ctx.fillStyle='#e5d6b9';
  ctx.fillRect(0,0,W,H);
  if (id==='pub-01') {
    const pitch = Math.round(3+15*t);
    ctx.fillStyle='#1d3550';
    for (let y=0;y<H;y+=pitch) for(let x=y%(2*pitch)?Math.floor(pitch/2):0;x<W;x+=pitch) {
      const k = 4*(y*W+x);
      const weight = 1-(pixels[k]+2*pixels[k+1]+pixels[k+2])/1020;
      ctx.beginPath();
      ctx.arc(x,y,pitch*.56*weight,0,Math.PI*2);
      ctx.fill();
    }
  } else if (id==='pub-02') {
    ctx.putImageData(source,0,0);
    const focus = W*(.1+.8*t);
    ctx.strokeStyle='#ffedc0';
    ctx.lineWidth=1.7;
    ctx.beginPath();
    for(let x=0;x<=W;x+=W/8) {
      ctx.moveTo(x,0);ctx.lineTo(focus,H*.54);ctx.lineTo(x,H);
    }
    ctx.moveTo(0,H*.54);ctx.lineTo(W,H*.54);
    ctx.stroke();
    ctx.fillStyle='#ffc844';
    ctx.beginPath();ctx.arc(focus,H*.54,7,0,Math.PI*2);ctx.fill();
  } else if (id==='pub-04') {
    // Read the exact same poses as Act II, projected onto the chain's path.
    const frame = Math.round(t*motion.end);
    const gap = (W-100)/motion.count;
    for(let i=motion.count-1;i>=0;i--) {
      const k = (frame*(motion.count+1)+i)*7;
      const {poses} = motion;
      const angle = Math.acos(Math.max(-1,Math.min(1,1-2*((poses[k+3]/3000)**2+(poses[k+5]/3000)**2))));
      ctx.save();
      ctx.translate(34+gap*i,H-19-poses[k+1]/3000*47);
      ctx.rotate(angle);
      ctx.fillStyle=frame>=motion.hits[i]?'#ae6623':'#254661';
      ctx.fillRect(-5,-60,10,120);
      ctx.restore();
    }
  } else {
    const print=ctx.createImageData(W,H);
    const n=Math.round(1+40*(1-t)**3);
    for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
      const k=4*(y*W+x);
      if (id==='pub-05') {
        const grain=Math.sin(x*381.72+y*14.1)*4345.57;
        const cut=.67*(x/W)+.23*(grain-Math.floor(grain))+.05+.05*Math.sin(y*.08+x*.021);
        if(t>cut) continue;
      }
      const from=id==='pub-06'?4*((y-y%n)*W+x-x%n):k;
      for(let c=0;c<3;c++) {
        // Optical density model with a thin layer of the original field showing through.
        const dye = id==='pub-03' ? [241,172,51][c]**(1-t)*[26,92,162][c]**t : 255;
        print.data[k+c]=pixels[from+c]*dye/255;
      }
      print.data[k+3]=255;
    }
    ctx.clearRect(0,0,W,H);
    ctx.putImageData(print,0,0);
  }
}

export function PaperExperiment({id}:{id:string}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const [source,setSource]=useState<ImageData>();
  const [value,setValue]=useState(43);
  useEffect(()=>{
    const img=new Image();
    img.onload=()=>{
      const ctx=ref.current?.getContext('2d');
      if(!ctx)return;
      const width = id==='pub-02'?img.width:588;
      const crop=width*H/W;
      ctx.drawImage(img,0,id==='pub-02'?(img.height-crop)*.53:125,width,crop,0,0,W,H);
      setSource(ctx.getImageData(0,0,W,H));
    };
    img.src=id==='pub-02'?'/assets/scenes/act1-bedroom-full.jpg':'/assets/scenes/act3-sunflower-study.png';
    return ()=>{img.onload=null;};
  },[id]);
  useEffect(()=>{
    const ctx=ref.current?.getContext('2d');
    if (source && ctx) illustrate(ctx,id,clamp01(value/100),source);
  },[source,value,id]);
  if (!studies[id]) return null;
  return <label className="mt-5 block border-y border-[#453218]/25 py-3">
    <span className="flex justify-between font-mono text-[10px] uppercase tracking-wider">
      <span>Study · {studies[id]}</span>
      <span>{value}%</span>
    </span>
    <canvas ref={ref} width={W} height={H} className="mt-2 w-full bg-[#e5d6b9]" aria-hidden/>
    <input aria-label={studies[id]} type="range" className="mt-1 block h-6 w-full cursor-ew-resize accent-[#7b4b1f]"
      value={value} onChange={e=>setValue(e.currentTarget.valueAsNumber)}/>
  </label>;
}
