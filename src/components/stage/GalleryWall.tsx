import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, LayoutGrid } from 'lucide-react';
import { PORTFOLIO_COLLECTION as works } from '../../data/portfolioProjects';
import { type PortfolioProject } from '../../data/resumeScript';
import { rangeProgress, smoothstep } from '../../utils/physics';
import './gallery.css';

interface GalleryWallProps {
  progress: number;
  reducedMotion: boolean;
  onInspectWork: (work: PortfolioProject, origin?: DOMRect) => void;
}

// Use large originals for the full-height crops. Keep the case study artwork independent.
const art: Record<string, [string, string]> = {
  'work-01': ['gallery-yellow.jpg', '48%'],
  'work-02': ['learnloop-harvest.webp', '53%'],
  'project-5': ['gallery-poets-garden.jpg', '52%'],
  'project-6': ['gallery-spring-fishing.jpg', '40%'],
  'revisedesk': ['gallery-self-portrait.jpg', '41%'],
  'work-03': ['gallery-bridge.jpg', '55%'],
  'project-9': ['gallery-montmartre.jpg', '43%'],
  'obsidian-job-copilot': ['gallery-fruit-still-life.jpg', '62%'],
  'work-04': ['gallery-road.jpg', '31%'],
};

export function GalleryWall({ progress, reducedMotion, onInspectWork }: GalleryWallProps) {
  const [active, setActive] = useState<number | null>(null);
  const pending = useRef<{ index: number; timer: number } | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const exit = smoothstep(rangeProgress(progress, .384, .415));
  const ready = progress >= (reducedMotion ? .205 : .259) && progress <= .388;
  const fade = reducedMotion ? smoothstep(rangeProgress(progress, .14, .205)) : 1;
  const header = reducedMotion ? 1 : smoothstep(rangeProgress(progress, .22, .26));
  const count = works.length;

  function cancelHover() {
    if (pending.current) window.clearTimeout(pending.current.timer);
    pending.current = null;
  }

  function select(index: number | null) {
    cancelHover();
    setActive(index);
  }

  useEffect(() => {
    if (!ready) setActive(null);
    return cancelHover;
  }, [ready]);

  // Only actual mouse movement should open a panel. Scrolling the wall underneath
  // a resting pointer or moving a boundary during expansion must not switch works.
  function preview(event: PointerEvent, index: number) {
    if (!ready || event.pointerType !== 'mouse' || pending.current?.index === index) return;
    cancelHover();
    if (index === active || event.clientY < 76) return;
    pending.current = { index, timer: window.setTimeout(() => select(index), 115) };
  }

  function step(index: number, focus = false) {
    const target = (index + count) % count;
    select(target);
    if (focus) rail.current?.querySelectorAll('button')[target]?.focus({preventScroll:true});
  }

  return (
    <section className="exhibition absolute inset-0 z-25" inert={!ready} aria-label="项目选集"
      style={{ opacity: fade * (1 - exit), visibility: progress > .105 ? 'visible' : 'hidden' }}
      onPointerLeave={event => {
        cancelHover();
        if (event.pointerType === 'mouse' && !document.querySelector('dialog[open]')) setActive(null);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') select(null);
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          const focused = Array.from(rail.current?.querySelectorAll('button') ?? []).findIndex(el => el === event.target);
          const current = focused >= 0 ? focused : (active ?? 0);
          step(current + (event.key === 'ArrowRight' ? 1 : -1), true);
        }
      }}>
      <header className="gallery-heading" style={{ opacity: header }} onPointerMove={cancelHover}>
        <h2>项目选集</h2>
        {active !== null && (
          <div className="gallery-nav">
            <button type="button" onClick={() => select(null)}><LayoutGrid size={14}/>总览</button>
            <button type="button" aria-label="上一个项目" onClick={() => step(active - 1)}><ArrowLeft size={17}/></button>
            <button type="button" aria-label="下一个项目" onClick={() => step(active + 1)}><ArrowRight size={17}/></button>
          </div>
        )}
      </header>
      <div ref={rail} className="gallery-wall" data-open={active !== null}>
        {works.map((work, i) => {
          const open = active === i;
          const phase = i / (count - 1);
          const start = .108 + phase * .063;
          const rise = reducedMotion ? 1 : smoothstep(rangeProgress(progress, start, start + .081));
          const caption = reducedMotion ? 1 : smoothstep(rangeProgress(progress, .218 + phase * .014, .245 + phase * .014));
          const [file, position] = art[work.id];
          return (
            <div className="gallery-slot" key={work.id} data-active={open}>
              <button type="button" className="gallery-panel" aria-expanded={open}
                style={{ '--rise': `${(1 - rise) * 100}%` } as CSSProperties}
                aria-label={work.title + (open ? '，查看案例' : '，展开项目')}
                onPointerMove={event => preview(event, i)}
                onPointerLeave={cancelHover}
                onFocus={event => { if (event.currentTarget.matches(':focus-visible')) select(i); }}
                onClick={event => {
                  const touch = (event.nativeEvent as PointerEvent['nativeEvent']).pointerType === 'touch';
                  if (!open && event.detail > 0 && (touch || !window.matchMedia('(hover: hover)').matches)) select(i);
                  else {
                    select(i);
                    onInspectWork(work);
                  }
                }}>
                <span className="gallery-canvas">
                  <img src={'/assets/paintings/' + file} style={{objectPosition:position}} alt="" draggable={false}/>
                  <span className="gallery-light"/>
                  <span className="gallery-label" style={{opacity: caption, transform: `translateY(${(1-caption)*22}px)`}}>
                    <span className="gallery-short">{work.indexNote}</span>
                    <span className="gallery-title">{work.title}</span>
                  </span>
                  <span className="gallery-detail">
                    <span className="gallery-stage-name">{work.galleryGroup}{work.stage && <><i/>{work.stage}</>}</span>
                    <span className="gallery-name">{work.title}</span>
                    <span className="gallery-result">{work.indexNote}</span>
                    <span className="gallery-role">{work.role}{work.id === 'work-01' && ' · 每天 13 位教师使用'}</span>
                    <span className="gallery-link">看案例 <ArrowRight size={17}/></span>
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
