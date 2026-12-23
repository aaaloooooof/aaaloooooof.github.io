// Draw in 500 × 580 paper coordinates at twice the display resolution.
const W = 500, H = 580;
const PI = Math.PI;
type Pen = CanvasRenderingContext2D;

// A pen study in the margin. Vary pressure, hatching and the length of each petal.
function study(c:Pen, rand:()=>number) {
  c.save();
  c.translate(394,427);
  c.rotate(.22);
  c.strokeStyle = '#353f47';
  c.fillStyle = '#353f47';
  const line = (d:string) => {
    c.globalAlpha = .48+rand()*.42;
    c.lineWidth = .38+rand()*.57;
    c.stroke(new Path2D(d));
  };
  line('M-2 15 Q 9 37 2 65 T 6 109 M2 18 Q12 38 5 65 T9 108');
  for (const side of [1,-1]) {
    c.save();
    c.translate(5,side===1?52:73);
    c.scale(side,1);
    c.rotate(side*.27);
    line('M0 0 Q24 -39 53 -8 Q36 -12 25 -2 Q8 8 0 0 M0 0 Q21 -18 48 -10');
    for(let j=0;j<15;j++) {
      const x=j*2.75;
      line('M'+x+' '+(-Math.sin(x/27)*12)+'l'+(3+rand()*6)+' '+(-2-rand()*6));
    }
    c.restore();
  }
  for (let i=0;i<35;i++) {
    c.rotate(PI*2/35);
    const r = 32+rand()*21, dx = rand()*16-8;
    line('M-2 18 Q-10 28 '+dx+' '+r+' Q10 26 3 18');
    line('M0 17 Q-4 24 '+dx+' '+(r-4));
    if(i%3) line('M2 17L3 30');
  }
  for (let i=0;i<790;i++) {
    const a=i*2.4,r=21*Math.sqrt(rand());
    c.globalAlpha= .25+rand()*.6;
    c.fillRect(Math.cos(a)*r,Math.sin(a)*r,.5+rand(),r>11?2:1);
  }
  c.restore();
}

export function makePaper(canvas:HTMLCanvasElement,petal:HTMLImageElement) {
  let seed=112;
  const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const paper=canvas.getContext('2d')!;
  paper.setTransform(2,0,0,2,0,0);
  const bitmap=paper.createImageData(2*W,2*H);
  const bytes=bitmap.data;
  for(let y=0;y<2*H;y++) for(let x=0;x<2*W;x++){
    const i=(y*2*W+x)*4;
    const d=Math.min(x,2*W-x,y,2*H-y);
    const light= (rand()-.5)*20 + 2*Math.sin(y*2.2)+1.3*Math.sin(x*1.3)
      + 2*Math.cos(y*.047+x*.025) + 5*x/1000-4*y/1160-26*Math.exp(-d/18);
    bytes[i]=244+light;
    bytes[i+1]=231+light;
    bytes[i+2]=199+light;
    bytes[i+3]=d<2+rand()*3+Math.sin((x+y)*.057)*1.6?0:255;
  }
  paper.putImageData(bitmap,0,0);
  paper.globalCompositeOperation='source-atop';
  for(let i=0;i<8000;i++){
    paper.fillStyle=i%2?'#71471b13':'#fffcdd5c';
    paper.fillRect(rand()*W,rand()*H,.3+rand()*5,.2+rand()*.6);
  }
  for(const y of [H*.28,H*.69]) {
    const g=paper.createLinearGradient(0,y-7,0,y+7);
    g.addColorStop(0,'#80521900');g.addColorStop(.48,'#633b111c');
    g.addColorStop(.53,'#fffced98');g.addColorStop(1,'#fffced00');
    paper.fillStyle=g;paper.fillRect(0,y-7,W,14);
  }
  if(petal.naturalWidth){
    // The same pressed petal that drifted through the open casement.
    paper.save();
    paper.translate(35,62);paper.rotate(-.52);
    const silhouette=new Path2D('M0 10 C15 10 23 0 38 2 Q53 4 60 0 C47 16 43 23 26 21 Q12 20 0 10');
    paper.shadowColor='#63411a85';paper.shadowBlur=7;paper.shadowOffsetY=6;
    paper.fillStyle='#c1892b';paper.fill(silhouette);
    paper.shadowColor='transparent';paper.clip(silhouette);
    paper.drawImage(petal,64,1083,64,30,0,0,60,24);
    paper.restore();
  }
  paper.fillStyle='#263c54';
  paper.font='26px Caveat, cursive';
  paper.fillText('Arles, 1888',343,63);
  paper.font='36px Caveat, cursive';
  paper.fillText('Dear Jingyi,',47,120);
  paper.font='27px Caveat, cursive';
  paper.fillText('Yours,',49,431);
  study(paper,rand);
  paper.fillStyle='#47526738';
  for(let i=0;i<5;i++) paper.fillRect(49,198+i*34,402,.65);
  paper.fillRect(49,477,217,.7);
  paper.fillRect(49,515,217,.7);
}

// Brief filtered rustle as the sheet settles back onto the desk.
export function playPaperSound(audio: AudioContext) {
  const duration=.42;
  const noise=audio.createBuffer(1,Math.floor(duration*audio.sampleRate),audio.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++) {
    const t=i/audio.sampleRate;
    samples[i]=(Math.random()-.5)*.065*Math.sin(PI*t/duration)**2*(1+.33*Math.sin(70*t));
  }
  const sound=audio.createBufferSource(),filter=audio.createBiquadFilter();
  const start=audio.currentTime+.48;
  sound.buffer=noise;
  filter.type='bandpass';
  filter.frequency.setValueAtTime(3100,start);
  filter.frequency.exponentialRampToValueAtTime(930,start+duration);
  sound.connect(filter).connect(audio.destination);
  sound.start(start);
}
