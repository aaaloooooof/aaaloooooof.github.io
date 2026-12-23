import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { rangeProgress, smoothstep } from '../../utils/physics';

// Synthesised locally and only after a gesture. No looping sound file or
// autoplay.
function createRoom() {
  const audio = new AudioContext();
  const noise = audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1;
  const air = audio.createBufferSource();
  air.buffer = noise;
  air.loop = true;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  const gain = audio.createGain();
  gain.gain.value = 0;
  air.connect(filter).connect(gain).connect(audio.destination);
  air.start();

  function wood(frequency:number,volume:number) {
    const t = audio.currentTime;
    for (const ratio of [1,2.73,4.1]) {
      const tone = audio.createOscillator();
      const env = audio.createGain();
      tone.frequency.value = frequency*ratio;
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(volume/ratio,t+.003);
      env.gain.exponentialRampToValueAtTime(.00001,t+.14/Math.sqrt(ratio));
      tone.connect(env).connect(audio.destination);
      tone.start(t);
      tone.stop(t+.16);
    }
  }
  let previous = -1;
  return {
    audio,
    update(p:number) {
      const gust = smoothstep(rangeProgress(p,.028,.085))*(1-.45*smoothstep(rangeProgress(p,.12,.17)))*(1-smoothstep(rangeProgress(p,.25,.31)));
      const t = audio.currentTime;
      gain.gain.setTargetAtTime(.087*gust,t,.12);
      filter.frequency.setTargetAtTime(200+470*gust+80*Math.sin(p*115),t,.08);
      if (previous >= 0 && previous < .061 && p >= .061 && p - previous < .016) wood(212,.032);
      if (previous >= 0 && p - previous < .016) {
        [.17,.31,.44,.56,.68,.8].forEach((step, i) => {
          const at = .094 + step * (.236 - .094);
          if (previous < at && p >= at) wood(i % 2 ? 71 : 78, .04);
        });
      }
      previous = p;
    },
  };
}

export function RoomSound({progress}:{progress:number}) {
  const room = useRef<ReturnType<typeof createRoom> | null>(null);
  const [enabled,setEnabled] = useState(false);
  useEffect(()=>()=>{ void room.current?.audio.close(); },[]);
  useEffect(()=>{
    const instance = room.current;
    if (!instance || !enabled) return;
    instance.update(progress);
    if (progress>.32 && instance.audio.state==='running') void instance.audio.suspend();
    if (progress<=.32 && instance.audio.state==='suspended') void instance.audio.resume();
  },[progress,enabled]);
  if (progress>.31 || !window.AudioContext) return null;
  return <button type="button" aria-label="Room sound" aria-pressed={enabled}
    title={enabled?'Mute room':'Listen to the room'}
    className="pointer-events-auto absolute bottom-[23px] left-3 grid size-9 cursor-pointer place-items-center text-white/80 hover:text-white"
    onClick={()=>{
      const instance = room.current ??= createRoom();
      if (enabled) void instance.audio.suspend();
      else void instance.audio.resume();
      setEnabled(!enabled);
    }}>
    {enabled ? <Volume2 size={16}/> : <VolumeX size={16}/>}
  </button>;
}
