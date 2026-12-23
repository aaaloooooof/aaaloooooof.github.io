import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef, type Dispatch, type SetStateAction } from 'react';

// The workshop proof and the sketch on the letter share the exact same
// contours. Sample the room once per mount, never during a drag.
export function RoomStudy({className=''}:{className?:string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const source = new Image();
    source.onload = ()=>{
      const {width:w,height:h} = canvas;
      ctx.drawImage(source,0,0,w,h);
      const print = ctx.getImageData(0,0,w,h);
      const data = print.data;
      const value = new Float32Array(w*h);
      for (let i=0; i<value.length; i++)
        value[i]=(data[4*i]+2*data[4*i+1]+data[4*i+2])/4;
      for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
        const i = y*w+x;
        const line = Math.max(0, value[i-2]+value[i+2]+value[i-2*w]+value[i+2*w]-4*value[i] || 0);
        const hatch = (x+2*y)%7 < 2 ? Math.max(0,155-value[i])*.38 : 0;
        const ink = Math.min(175, .84*line+hatch+.28*(210-value[i]));
        data[i*4] = 247-ink;
        data[i*4+1] = 237-ink;
        data[i*4+2] = 211-.9*ink;
      }
      ctx.putImageData(print,0,0);
    };
    source.src='/assets/scenes/act1-bedroom-full.jpg';
    return ()=>{source.onload=null;};
  },[]);
  return <canvas ref={ref} aria-hidden width={640} height={360} className={className}/>;
}

// One stationary brush profile for both directions of the drag. The extra
// width runs the full bristle edge off the paper at each end of the range.
function brushMask() {
  const mask=document.createElement('canvas');
  mask.width=880;
  mask.height=360;
  const ctx=mask.getContext('2d')!;
  for(let y=0;y<mask.height;y++) {
    const edge=440+12*Math.sin(y*.038)+6*Math.sin(y*.107)
      +13*Math.sin(y*.011)+4*Math.sin(y*.725)+5*Math.sin(y*16.97);
    const wash=ctx.createLinearGradient(edge-27,0,edge+27,0);
    wash.addColorStop(0,'#000');
    wash.addColorStop(.48,'#000b');
    wash.addColorStop(1,'#0000');
    ctx.fillStyle=wash;
    ctx.fillRect(0,y,mask.width,1);
  }
  return 'url('+mask.toDataURL()+')';
}

interface ProofProps {
  opacity:number;
  reducedMotion:boolean;
  split:number|null;
  setSplit:Dispatch<SetStateAction<number|null>>;
}

export function PerspectiveProof({opacity,reducedMotion,split,setSplit}:ProofProps) {
  const initialSplit=useRef(split);
  const paper=useRef<HTMLDivElement>(null);
  const paint=useRef<HTMLImageElement>(null);
  const reveal=useRef<gsap.core.Timeline|null>(null);
  const active=split!==null;
  const enabled=opacity>.8;
  useLayoutEffect(()=>{
    const sheet=paper.current!, oil=paint.current!;
    oil.style.maskImage=brushMask();
    const sequence=gsap.timeline({paused:true})
      .fromTo(sheet,{'--spread':'0%',opacity:0},
        {'--spread':'132%',opacity:1,duration:.86,ease:'sine.inOut'})
      .fromTo(oil,{opacity:0},{opacity:1,duration:.56,ease:'sine.inOut'},.32);
    // Returning from Research restores the brush position without replaying.
    if(initialSplit.current!==null){
      oil.style.setProperty('--edge',(100-initialSplit.current)+'%');
      sequence.progress(1);
    }
    reveal.current=sequence;
    return ()=>{sequence.kill();reveal.current=null;};
  },[]);
  useEffect(()=>{
    const sequence=reveal.current!;
    if(reducedMotion) sequence.pause().progress(active?1:0);
    else if(active) sequence.play();
    else sequence.reverse();
  },[active,reducedMotion]);
  useEffect(()=>{
    if(split===null)return;
    const sweep=gsap.to(paint.current,{
      '--edge':(100-split)+'%',duration:reducedMotion?0:.2,ease:'power2.out',
    });
    return ()=>{sweep.kill();};
  },[split,reducedMotion]);

  return <div className="proof absolute inset-0" style={{opacity,pointerEvents:'none'}}>
    <div className="absolute overflow-hidden" style={{
      top:'29.25%',left:'33.5%',width:'32.1%',height:'29.65%',transform:'rotate(1.6deg) skewX(-2deg)',
    }}>
      <div ref={paper} className="absolute inset-0 bg-[#f3e5c6]" style={{opacity:0,
        clipPath:'polygon(1.8% 0,98% 0,100% 100%,0 100%)',
        maskImage:'radial-gradient(ellipse closest-corner at 50% 50%, black calc(var(--spread,0%) - 28%), transparent var(--spread,0%))',
      }}>
        <RoomStudy className="h-full w-full object-cover object-[74%_center]"/>
        <img ref={paint} alt="" src="/assets/scenes/act1-bedroom-full.jpg"
          className="absolute inset-0 h-full w-full object-cover object-[74%_center]"
          style={{maskSize:'220% 100%',maskPosition:'var(--edge,50%) center',maskRepeat:'no-repeat'}}/>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path d="M0 0L100 100M0 100L100 0M0 50H100M50 0V100" stroke="#4b2e15" fill="none" strokeWidth=".84" opacity=".52"/>
          <path d="M0 0L100 100M0 100L100 0M0 50H100M50 0V100" stroke="#ffe0a0" fill="none" strokeWidth=".32" opacity=".8"/>
        </svg>
        <div className="absolute inset-0" style={{boxShadow:'inset 1px 3px 8px #27170ac4, inset 0 0 2px #3b260b'}}/>
      </div>
      <input className="proof-control absolute inset-0 m-0 h-full w-full cursor-ew-resize opacity-0"
        style={{pointerEvents:enabled?'auto':'none',touchAction:'pan-y'}}
        type="range" min={0} max={100} value={split??50} aria-label="Compare the bedroom in paint and ink"
        aria-valuetext={active?split+'% paint':'Wooden sunflower'} disabled={!enabled}
        onPointerDown={()=>setSplit(s=>s??50)}
        onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))setSplit(s=>s??50);}}
        onChange={e=>setSplit(e.currentTarget.valueAsNumber)}
        onKeyDown={e=>{if(e.key==='Escape')setSplit(null);}} />
    </div>
    <button className="absolute left-1/2 top-[62%] w-[108px] -translate-x-1/2 cursor-pointer whitespace-nowrap bg-[#302517] py-1.5 font-mono text-[9px] tracking-[.12em] text-[#fff2cb] shadow-md"
      style={{pointerEvents:enabled?'auto':'none'}} type="button" disabled={!enabled} onClick={()=>setSplit(active?null:50)}>
      {active?'↺  RESET FRAME':'↔  DRAG FRAME'}
    </button>
  </div>;
}
