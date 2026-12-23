import { lerp, rangeProgress, smoothstep } from './physics';

// Pan to the small carving, then match its hub to the workbench hub.
export const workshopTurn = (p: number) => smoothstep(rangeProgress(p, .646, .674));

export function workshopView(w: number, h: number, p: number) {
  const compact = w < 1024 && h >= 600;
  const side = Math.min(h * (compact ? .52 : .74), w * (w >= 1024 ? .48 : .86));
  const descent = smoothstep(rangeProgress(p,.619,.645));
  const focus = smoothstep(rangeProgress(p,.645,.660));
  const change = workshopTurn(p);
  const pullback = smoothstep(rangeProgress(p,.665,.695));
  const start = Math.max(w*1.01,h/.88);
  // Follow the flower in the painting. Translate in screen space, so the
  // flower never runs ahead of the fingers as the camera moves closer.
  const flowerX=609/1254, flowerY=855/1254;
  const startX=Math.max(.39,w/start*.5+.004);
  const startY=Math.min(.983-h/(2*start),.515);
  const scale=start*Math.pow(2.42,smoothstep(rangeProgress(p,.644,.665)));
  const hubX=.5+(flowerX-startX)*start/w*(1-focus);
  const hubY=.5+(flowerY-startY)*start/h*(1-focus);
  const x=flowerX-(hubX-.5)*w/scale;
  const y=flowerY-(hubY-.5)*h/scale;
  // Keep both centres and the petal tips registered through the focus shift.
  // The full workbench only moves once the hand has left the frame.
  const radius=scale*23/1254;
  const close=radius*1254/96;
  const size = close*Math.pow(side/close,pullback);
  const drift = smoothstep(pullback);
  const left = lerp(w*hubX-size*620/1254, (w>=1024 ? .295 : .5)*w-size*.5, drift);
  const top = lerp(h*hubY-size*550/1254, (compact ? .56 : .5)*h-size*.5, drift);
  // The reveal shader and the actual table share one registration in screen space.
  const study = {pan:descent, x, y, width:scale/w, change, hubX, hubY, radius:radius/w};
  return {side, size, compact, left, top, pullback, study};
}

export const dissolveAt = (p: number) => smoothstep(rangeProgress(p, 0.855, 0.945));

// Screen coordinates, y grows downward. The mask is 240% of the viewport.
// Its middle travels 140vh while all grain positions stay fixed to the wave.
export function crest(x: number) {
  return 0.055 * Math.sin(6.8 * x - 0.7) + 0.032 * Math.sin(13.6 * x + 1)
    + 0.014 * Math.sin(26 * x) + 0.008 * Math.sin(57 * x + 2)
    + 0.004 * Math.sin(157 * x + 0.6);
}

export const front = (t: number, x: number) => 1.2 - 1.4 * t + crest(x);

let url: string | undefined;
export function paperMask() {
  if (url) return url;
  const canvas = document.createElement('canvas');
  const w = canvas.width = 1728;
  const h = canvas.height = 2304;
  const ctx = canvas.getContext('2d')!;
  ctx.fillRect(0, 0, w, h / 2 - 192);
  const band = ctx.createImageData(w, 384);
  let seed = 1888;
  for (let x = 0; x < w; x++) {
    const center = 192 + crest(x / w) * 960;
    for (let y = 0; y < 384; y++) {
      seed = seed * 16807 % 2147483647;
      const fiber = 4 * Math.sin(x * 0.12 + y * 0.2) + 2 * Math.cos(x * 0.42 - y * 0.27);
      const chance = smoothstep(0.5 + (center - y + fiber) / 86);
      band.data[(y * w + x) * 4 + 3] = 255 * smoothstep((chance - (0.1 + 0.8 * seed / 2147483647)) * 5 + 0.5);
    }
  }
  ctx.putImageData(band, 0, h / 2 - 192);
  url = 'url(' + canvas.toDataURL() + ')';
  return url;
}
