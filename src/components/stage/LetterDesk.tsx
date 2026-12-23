import { useLayoutEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, ArrowLeft, Send, Copy } from 'lucide-react';
import { makePaper, playPaperSound } from './letterPaper';
import { RESUME_SCRIPT } from '../../data/resumeScript';
import './letter.css';

export type Draft = {name:string;email:string;message:string};
interface DeskProps {
  draft:Draft;
  update:(draft:Draft)=>void;
  onClose:()=>void;
  reduced:boolean;
}

export function LetterDesk({draft,update,onClose,reduced}:DeskProps) {
  const modal=useRef<HTMLDialogElement>(null);
  const frame=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const audio=useRef<AudioContext|null>(null);
  const [sound,setSound]=useState(false);
  const [notice, setNotice] = useState('');
  const [sending, setSending] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const recipient = RESUME_SCRIPT.brand.email;
  const signature = [draft.name.trim(), draft.email.trim()].filter(Boolean).join(' · ');
  const body = [draft.message.trim(), signature].filter(Boolean).join('\n\n');
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (!draft.message.trim()) {
      setNotice('请先写下正文。');
      event.currentTarget.querySelector('textarea')?.focus();
      return;
    }
    const fields = new FormData(event.currentTarget);
    if (fields.get('_honeypot')) return;
    fields.set('message', draft.message.trim());
    fields.set('name', draft.name.trim() || '匿名访客');
    if (!draft.email.trim()) fields.delete('email');
    fields.set('_email', recipient);
    fields.set('subject', '来自黄房子作品集的信');

    const request = new AbortController();
    pending.current = request;
    setSending(true);
    setNotice('正在提交信件，请稍候。');
    const timeout = window.setTimeout(() => request.abort(), 30000);
    try {
      const response = await fetch('https://formsend.co/functions/handleSubmission', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: fields,
        signal: request.signal,
      });
      const result = await response.json();
      if (!response.ok || !(result.success === true || result.success === 'true')) {
        throw new Error('Submission not confirmed');
      }
      setNotice('信件已提交，谢谢你写信给我。');
      update({ name: '', email: '', message: '' });
    } catch {
      setNotice('未能确认提交，信件已保留。可重试或复制信件。');
    } finally {
      window.clearTimeout(timeout);
      pending.current = null;
      setSending(false);
    }
  }

  async function copy(part: 'recipient' | 'body') {
    try {
      await navigator.clipboard.writeText(part === 'body' ? body : recipient);
      setNotice(part === 'body' ? '已复制正文和署名，请粘贴到邮箱发送。' : '已复制收件邮箱。');
    } catch {
      setNotice('无法访问剪贴板，请手动选中并复制。');
    }
  }

  const camera=useRef<Animation[]>([]);
  const closing=useRef(false);

  useLayoutEffect(()=>{
    const dialog=modal.current!;
    dialog.showModal();
    const view=document.querySelector<HTMLElement>('[data-room-view]')!;
    const anchor=view.querySelector<HTMLElement>('[data-envelope]')!.getBoundingClientRect();
    const art=view.querySelector<HTMLElement>('.evening-room')!.getBoundingClientRect();
    const x=anchor.x+anchor.width/2,y=anchor.y+anchor.height/2;
    const sheet=frame.current!.getBoundingClientRect();
    const dx=x-(sheet.left+sheet.width/2),dy=y-(sheet.top+sheet.height/2);
    const scale=anchor.width/sheet.width;
    const wide=innerWidth>=innerHeight*1.2;
    const zoom=Math.max(1.1,innerHeight*2.12/art.height,innerWidth*2.18/art.width);
    const roomX=innerWidth*(wide ? .69 : .58)-x,roomY=innerHeight*(wide ? .655 : .62)-y;
    const timing:KeyframeAnimationOptions={duration:reduced?1:1220,easing:'cubic-bezier(.45,0,.28,1)',fill:'both'};
    view.style.transformOrigin=x+'px '+y+'px';
    camera.current=[
      view.animate([{transform:'none'},{transform:'translate('+roomX+'px,'+roomY+'px) scale('+zoom+')'}],timing),
      dialog.animate([{background:'transparent'},{background:'rgba(4,19,42,.21)'}],timing),
      frame.current!.animate([
        {transform:'perspective(950px) translate('+dx+'px,'+dy+'px) rotateX(62deg) rotateZ(-18deg) scale('+scale+')',opacity:0},
        {transform:`perspective(950px) translate(${dx+roomX*.16}px,${dy+roomY*.16-5}px) rotateX(58deg) rotateZ(-16deg) scale(${scale*(1+(zoom-1)*.16)})`,opacity:.94,offset:.16},
        {transform:`perspective(950px) translate(${dx*.53}px,${dy*.53-28}px) rotateX(25deg) rotateZ(-6deg) scale(${.52+scale*.48})`,opacity:1,offset:.55},
        {transform:'perspective(950px) translate(0,0) rotateX(0deg) rotateZ(0deg) scale(1)',opacity:1}
      ],timing),
    ];
    let alive=true;
    const petal=new Image();
    petal.src='/assets/scenes/act3-sunflower-study.png';
    function paint(){
      if(alive) makePaper(canvas.current!,petal);
    }
    paint();
    petal.onload=paint;
    if(!document.fonts.check('30px Caveat')) void document.fonts.load('30px Caveat').then(paint);
    return ()=>{
      alive=false;
      pending.current?.abort();
      petal.onload=null;
      camera.current.forEach(a=>a.cancel());
      view.style.transformOrigin='';
      dialog.close();
      void audio.current?.close();
    };
  },[]);

  function leave() {
    if(closing.current)return;
    closing.current=true;
    modal.current!.classList.add('leaving');
    modal.current!.inert=true;
    if(reduced || !camera.current[0].currentTime){onClose();return;}
    if(audio.current && sound) playPaperSound(audio.current);
    for(const a of camera.current) a.reverse();
    camera.current[0].onfinish=onClose;
  }
  function ink(key:keyof Draft,value:string,field:HTMLElement){
    setNotice('');
    update({...draft,[key]:value});
    if(!reduced){
      field.getAnimations().forEach(a=>a.cancel());
      field.animate([{textShadow:'0 0 1.5px #12325688',color:'#102849'},{textShadow:'0 0 0 transparent',color:'#243c5b'}],{duration:420});
    }
  }
  return <dialog ref={modal} data-lenis-prevent className="letter-desk" aria-label="Write to the Yellow House"
    onCancel={e=>{e.preventDefault();leave();}}>
    <div className="desk-shade" aria-hidden/>
    <div className="desk-nav">
      <button type="button" onClick={leave}><ArrowLeft size={16}/> 回到房间</button>
      {window.AudioContext && <button type="button" aria-label="Letter sound" aria-pressed={sound} onClick={()=>{
        const instance=audio.current??=new AudioContext();
        if(!sound)void instance.resume();
        else void instance.suspend();
        setSound(!sound);
      }}>{sound?<Volume2 size={16}/>:<VolumeX size={16}/>} Sound {sound?'on':'off'}</button>}
    </div>
    <div className="desk-frame" ref={frame}>
      <div className="desk-leaf">
        <canvas width="1000" height="1160" className="desk-paper" ref={canvas} aria-hidden/>
        <form id="letter-draft" className="desk-fields" onSubmit={send} aria-busy={sending}>
          <input type="text" name="_honeypot" hidden tabIndex={-1} autoComplete="off" aria-hidden="true"/>
          <textarea required name="message" maxLength={5000} readOnly={sending} aria-label="信件正文" placeholder="想和你聊聊……" value={draft.message}
            onChange={e=>ink('message',e.target.value,e.target)} />
          <input type="text" name="name" maxLength={80} readOnly={sending} aria-label="你的名字" autoComplete="name" placeholder="你的名字" value={draft.name}
            onChange={e=>ink('name',e.target.value,e.target)}/>
          <input type="email" name="email" maxLength={254} readOnly={sending} autoComplete="email" aria-label="你的邮箱" placeholder="回信邮箱（选填）" value={draft.email}
            onChange={e=>ink('email',e.target.value,e.target)}/>
        </form>
      </div>
    </div>
    <div className="desk-actions">
      <div className="desk-tools">
        <button type="button" disabled={sending || !draft.message.trim()} onClick={() => copy('body')}>复制信件</button>
        <button type="submit" form="letter-draft" disabled={sending}>{sending ? '寄送中…' : '寄出信件'} <Send size={15}/></button>
      </div>
      <button type="button" disabled={sending} className="desk-address" onClick={() => copy('recipient')} title="复制收件邮箱">
        <span>收件人</span> {recipient} <Copy size={12} aria-hidden/>
      </button>
      <p role="status">{notice || '信件由 FormSend 保存并转寄，请勿填写敏感信息。'}</p>
    </div>
  </dialog>;
}
