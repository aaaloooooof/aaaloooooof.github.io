import { useLayoutEffect, useRef, useState } from 'react';
import { type PortfolioProject } from '../../data/resumeScript';
import { hasWorkDemo, WorkDemo } from './WorkDemo';

interface WorkInspectModalProps {
  work: PortfolioProject | null;
  origin: DOMRect | null;
  reducedMotion: boolean;
  onClose: () => void;
  onSelectWork: (work: PortfolioProject) => void;
  allWorks: PortfolioProject[];
}

export function WorkInspectModal({work, ...props}: WorkInspectModalProps) {
  return work ? <InsidePainting {...props} work={work}/> : null;
}

function InsidePainting({work, origin, reducedMotion, allWorks, onSelectWork, onClose}:
  WorkInspectModalProps & {work:PortfolioProject}) {
  const [mobileDemoOpen, setMobileDemoOpen] = useState(false);
  const demoAvailable = hasWorkDemo(work);
  const dialog = useRef<HTMLDialogElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const notes = useRef<HTMLDivElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLImageElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const closing = useRef(false);
  const initial = useRef(work.id);
  const lastFocused = useRef<string | null>(null);
  const travel = useRef<Animation[]>([]);
  const next = allWorks[(allWorks.findIndex(({ id }) => id === work.id) + 1) % allWorks.length];

  useLayoutEffect(()=>{
    const el = dialog.current!;
    el.showModal();
    const start = origin ? {
      left:origin.left+'px',top:origin.top+'px',width:origin.width+'px',height:origin.height+'px',
    } : {opacity:0};
    const printed = cover.current?.getBoundingClientRect();
    const finish = printed?.width
      ? { opacity: 0, left: printed.left + 'px', top: printed.top + 'px', width: printed.width + 'px', height: printed.height + 'px' }
      : { opacity: 0 };
    const duration = reducedMotion ? 0 : origin ? 760 : 340;
    travel.current = [
      art.current!.animate([start,finish],{duration,easing:'cubic-bezier(.48,.04,.14,1)',fill:'both'}),
      notes.current!.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],
        {delay:duration*.48,duration:duration*.52,easing:'ease-out',fill:'both'}),
    ];
    return ()=>{
      travel.current.forEach(a=>a.cancel());
      el.close();
    };
  },[origin,reducedMotion]);

  useLayoutEffect(() => {
    if (lastFocused.current !== work.id) {
      if (reader.current) reader.current.scrollTop = 0;
      heading.current?.focus({ preventScroll: true });
      lastFocused.current = work.id;
    }
  }, [work.id]);

  const leave = () => {
    if (closing.current) return;
    closing.current = true;
    const el = dialog.current!;
    if (reducedMotion) { onClose(); return; }
    if (initial.current !== work.id || !origin) {
      el.animate([{opacity:1},{opacity:0}],{duration:220}).onfinish = onClose;
      return;
    }
    travel.current.forEach(a=>{ a.playbackRate=-1.36; a.play(); });
    travel.current[0].onfinish = onClose;
  };

  return (
    <dialog ref={dialog} onCancel={(event) => { event.preventDefault(); leave(); }}
      aria-labelledby="case-title"
      className={'inside-painting fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden backdrop:bg-transparent' + (mobileDemoOpen ? ' case-demo-open' : '')}>
      <div ref={art} className="case-art absolute overflow-hidden pointer-events-none" aria-hidden="true">
        {work.image && <img key={work.id} className="h-full w-full object-cover" src={work.image} alt="" />}
      </div>
      <div ref={notes} className="work-notes absolute inset-0">
        <div className="case-toolbar">
          <button type="button" className="case-back" onClick={leave}>
            <span aria-hidden="true">←</span> 返回展墙
          </button>
          {demoAvailable && (
            <div className="case-view-switch" aria-label="切换项目视图">
              <button type="button" aria-pressed={!mobileDemoOpen} onClick={() => setMobileDemoOpen(false)}>案例</button>
              <button type="button" aria-pressed={mobileDemoOpen} onClick={() => {
                if (reader.current) reader.current.scrollTop = 0;
                setMobileDemoOpen(true);
              }}>试玩</button>
            </div>
          )}
        </div>
        <div className="work-reader" data-lenis-prevent ref={reader}>
          <div key={work.id}>
            <header className="case-lead" data-work={work.id}>
              {work.image && (
                <img className="case-lead-art" src={work.image} alt={work.imageAlt ?? ''} />
              )}
              <div className="case-lead-inner">
                <div className="case-header">
                  <h2 ref={heading} tabIndex={-1} id="case-title">{work.title}</h2>
                  <p className="case-summary">{work.summary}</p>
                  <p className="case-role"><strong>我的角色</strong> {work.role}</p>
                  {work.liveUrl && !demoAvailable && !work.demoUnavailable && (
                    <a className="case-visit" target="_blank" rel="noreferrer" href={work.liveUrl}>
                      {work.linkLabel ?? '查看项目'} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  {work.sourceUrl && (
                    <a className="case-visit" target="_blank" rel="noreferrer" href={work.sourceUrl}>
                      GitHub 源码 <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
                {work.metrics && (
                  <dl className="case-metrics">
                    {work.metrics.map(({ label, value }) => (
                      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                )}
              </div>
            </header>
            <div className="case-layout">
              <aside className="case-evidence" aria-label={demoAvailable ? `${work.title} 试玩` : '项目画框'}>
                {demoAvailable ? (
                  <WorkDemo work={work} />
                ) : (
                  <figure className="case-cover">
                    {work.image && <img ref={cover} src={work.image} alt="" />}
                    {work.demoUnavailable && <figcaption>在线试玩暂不可用</figcaption>}
                  </figure>
                )}
              </aside>
              <article className="case-sheet">
                <section className="case-section">
                  <h3>缘起</h3>
                  <p>{work.problem}</p>
                </section>
                <section className="case-section">
                  <h3>关键取舍</h3>
                  <p>{work.decision}</p>
                </section>
                <section className="case-section case-process">
                  <h3>{work.processTitle ?? '怎么做'}</h3>
                  <ol className="case-steps">
                    {work.steps.map(({ title, description }) => (
                      <li key={title}><h4>{title}</h4><p>{description}</p></li>
                    ))}
                  </ol>
                </section>
                <section className="case-section case-outcome">
                  <h3>结果与验证</h3>
                  <p>{work.outcome}</p>
                </section>
                <button type="button" className="case-next"
                  onClick={() => {
                    if (closing.current) return;
                    setMobileDemoOpen(false);
                    onSelectWork(next);
                  }}>
                  <span>下一项目</span><strong>{next.title}</strong><span aria-hidden="true">→</span>
                </button>
              </article>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
