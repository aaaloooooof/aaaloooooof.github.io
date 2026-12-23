import { PerspectiveProof } from './RoomStudy';
import { useViewport } from '../../utils/useViewport';
import { dissolveAt, paperMask, workshopView } from '../../utils/dissolve';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RESUME_SCRIPT, type ResearchPublication } from '../../data/resumeScript';
import { lerp, rangeProgress, smoothstep } from '../../utils/physics';

const journalOrder = ['pub-07', 'pub-05', 'pub-06'];
const journalPapers = RESUME_SCRIPT.act4.publications
  .filter((item) => item.category === '教育学研究')
  .sort((first, second) => journalOrder.indexOf(first.id) - journalOrder.indexOf(second.id));
const conferences = RESUME_SCRIPT.act4.publications.filter((item) => item.category === '国际会议');
const productNotes = RESUME_SCRIPT.act4.publications.filter((item) => item.category === '产品随笔');

const academicDisplay: Record<string, { title: string; credit: string; shortCredit: string }> = {
  'pub-07': { title: '闭卷绘图能否促进学习？', credit: 'Acta Psychologica · SSCI · 第二作者', shortCredit: 'SSCI · 第二作者' },
  'pub-05': { title: '智能时代 STEM 教育的国际经验', credit: '《全球教育展望》 · C 刊 · 第一作者', shortCredit: 'C 刊 · 第一作者' },
  'pub-06': { title: '从“理想困难”看认知负荷', credit: '《华东师范大学学报（教育科学版）》 · C 刊 · 第四作者', shortCredit: 'C 刊 · 第四作者' },
  'aera-2027': { title: '诱惑性细节如何影响逻辑推理？', credit: 'AERA 2027 年会录用 · 第一作者', shortCredit: 'AERA 2027 · 一作' },
};

function ArchiveGroup({ label, items }: { label: string; items: ResearchPublication[] }) {
  return (
    <section className="archive-reading-group">
      <h3>{label}</h3>
      <ul>
        {items.map((item) => {
          const source = item.fullText ?? item.url;
          const academic = academicDisplay[item.id];
          const title = academic?.title ?? item.title;
          return (
            <li key={item.id} className="archive-reading-entry">
              <h4>
                {source ? (
                  <a href={source} aria-label={item.title} target="_blank" rel="noreferrer">
                    {title}<span aria-hidden="true">↗</span>
                  </a>
                ) : <span>{title}</span>}
              </h4>
              {academic && (
                <p>
                  <span className="archive-credit-full">{academic.credit}</span>
                  <span className="archive-credit-short">{academic.shortCredit}</span>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface Act4WorkshopResearchProps {
  /** Global theater progress including the paper erosion through 0.945 */
  theaterProgress: number;
  /** Subtle mouse parallax (-1..1) */
  pointer: { x: number; y: number };
  /** Respect prefers-reduced-motion */
  reducedMotion: boolean;
  /** Jump to a specific theater progress */
  onJumpToTheaterProgress: (target: number) => void;
}

const VELLUM_GRID_STYLE: React.CSSProperties = {
  backgroundColor: '#EFE6D2',
  backgroundImage:
    'linear-gradient(rgba(26,22,18,0.068) 1px, transparent 1px), linear-gradient(90deg, rgba(26,22,18,0.068) 1px, transparent 1px)',
  backgroundSize: '28px 28px',
};

// Foreground occlusion matte traced in workshop pixel coordinates.
const workerOutline = 'polygon(' + [
  [852,1059],[855,1055],[864,1058],[862,1051],[868,1052],[876,1059],[881,1068],
  [896,1071],[915,1067],[939,1053],[959,1041],[962,1037],[952,1030],[947,1019],
  [948,1007],[953,999],[961,995],[969,994],[979,997],[986,1006],[988,1015],
  [993,1004],[984,985],[980,978],[971,968],[970,961],[977,962],[976,955],
  [980,952],[989,956],[994,966],[997,977],[1010,994],[1018,1012],[1018,1032],
  [1027,1075],[1022,1087],[1028,1114],[1015,1125],[1001,1121],[993,1138],
  [980,1141],[959,1127],[938,1108],[926,1096],[908,1089],[879,1081],[860,1077],
].map(([x,y]) => `${100*x/1254}% ${100*y/1254}%`).join(',') + ')';

const deckle: React.CSSProperties = {
  maskImage: 'linear-gradient(90deg, transparent 1%, black 7%, black 93%, transparent 99%), ' +
    'linear-gradient(transparent 1%, black 8%, black 92%, transparent 99%), ' +
    'radial-gradient(ellipse 12% 14% at top left, transparent 85%, black 100%)',
  maskComposite: 'intersect',
};

export const Act4WorkshopResearch: React.FC<Act4WorkshopResearchProps> = ({
  theaterProgress: tp,
  pointer,
  reducedMotion,
  onJumpToTheaterProgress,
}) => {
  const [proofSplit,setProofSplit]=useState<number|null>(null);

  // The workbench enters at the scale of the carving in the painter’s hand.
  const stageVisible = tp >= 0.628;
  const phase = (a: number, b: number) => smoothstep(rangeProgress(tp, a, b));
  const workshopCopyFade = phase(0.687, 0.7) * (1 - phase(0.715, 0.737));
  const workshopLayerOpacity = 1 - (reducedMotion ? phase(0.755, 0.779) : phase(0.786, 0.796));
  const { w, h } = useViewport();
  const view = workshopView(w,h,reducedMotion ? 1 : tp);
  const {compact, side, pullback} = view;
  const zoom = reducedMotion ? 0 : smoothstep(rangeProgress(tp, 0.72, 0.754));
  const scale = lerp(1, 2.32, zoom);
  // Anchor both layers to the paper between the two hands in the 1254px image.
  const sheetX = 911 / 1254;
  const sheetY = 996 / 1254;
  const anchorX = lerp((w >= 1024 ? 0.295 : 0.5) * w + side * (sheetX - 0.5), w / 2, zoom);
  const portraitIndex = compact && w <= 680 && w < h;
  const portraitLift = portraitIndex
    ? (h * 0.56 - Math.max(82 + side / 2, h * 0.27)) * phase(0.695, 0.702) * (1 - phase(0.715, 0.735))
    : 0;
  const anchorY = lerp(h * (compact ? 0.56 : 0.5) - portraitLift + side * (sheetY - 0.5), h / 2, zoom);
  const open = reducedMotion ? 0 : phase(0.757, 0.794);
  const initialWidth = 144 * side * scale / 1254;
  const initialHeight = 94 * side * scale / 1254;
  // The paper slides under the worker's hands. The right and bottom edges
  // share the camera translation of the table, including in portrait view.
  const runX = ((w - initialWidth) / 2 + 0.13*w) * open;
  const runY = ((h - initialHeight) / 2 + 0.16*h) * open;
  const left = lerp((w - initialWidth) / 2, -0.13*w, open);
  const top = lerp((h - initialHeight) / 2, -0.16*h, open);
  const gridReveal = reducedMotion ? phase(0.762, 0.79) : phase(0.786, 0.805);
  const inkLineReveal = phase(0.796, 0.814);
  const appear = (start: number, end: number): React.CSSProperties => {
    const amount = phase(start, end);
    return {
      opacity: amount,
      transform: reducedMotion ? undefined : `translateY(${(1-amount)*10}px)`,
    };
  };
  const figure = useRef<HTMLImageElement>(null);
  const [destination, setDestination] = useState({ x: 0, y: 0, height: 0 });
  const measuring = tp >= 0.75;
  useLayoutEffect(() => {
    const img = figure.current;
    if (!img || !measuring) return;
    const measure = () => {
      const rect = img.getBoundingClientRect();
      setDestination({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2,
        height: Math.min(rect.height, rect.width * 332 / 526) });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(img);
    measure();
    return () => observer.disconnect();
  }, [w, h, measuring]);
  const place = phase(0.786, 0.807);
  const sheetHeight = h - 2*top;
  const sheetWidth = w - 2*left;
  const draftHeight = lerp(Math.min(sheetWidth * 0.55, sheetHeight * 0.9, h * 0.74), destination.height, place);
  const isBlueprintInteractive = tp >= 0.816 && tp < 0.855;
  const dissolve = dissolveAt(tp);
  useEffect(() => {
    // Decode the artwork and mask away from the scroll-critical unroll.
    const timer = window.setTimeout(() => {
      const sources = ['/assets/paintings/fig01-perspective-engine.png', '/assets/scenes/act5-starry-finale-clean.jpg'];
      if (!reducedMotion) sources.push(paperMask().slice(4, -1));
      for (const src of sources) {
        const img = new Image();
        img.src = src;
        void img.decode().catch(() => {});
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  const workshopBarPct = Math.round(
    lerp(28, 96, smoothstep(rangeProgress(tp, 0.67, 0.74)))
  );

  // Subtle Act V nocturnal blue whisper right at 84.5% -> 86.0%
  const act5Whisper = smoothstep(rangeProgress(tp, 0.842, 0.86));

  if (!stageVisible) return null;

  const parallax = reducedMotion ? 0 : phase(0.695, 0.706) * (1-zoom);
  const px = pointer.x * -5 * parallax;
  const py = pointer.y * -5 * parallax;
  const defocus = reducedMotion ? 0 : 1-phase(.656,.663);
  const workshopPose: React.CSSProperties = {
    left: pullback < 1 ? view.left : anchorX + runX - sheetX * side,
    top: pullback < 1 ? view.top : anchorY + runY - sheetY * side,
    width: side, height: side,
    transformOrigin: pullback < 1 ? "0 0" : `${sheetX * 100}% ${sheetY * 100}%`,
    transform: pullback < 1 ? `scale(${view.size/side})` : `translate(${px}px,${py}px) rotate(${zoom*24}deg) scale(${scale})`,
  };
  const displayPct = Math.round(tp * 100);

  return (
    <section
      aria-label="Act IV — The Southern Workshop & Research Archive"
      className="fixed inset-0 z-30 overflow-hidden bg-[#EAE0C8] text-[#1A1612]"
      style={{
        zIndex: tp < 0.675 ? 24 : 30,
        visibility: dissolve === 1 ? 'hidden' : undefined,
        opacity: reducedMotion ? 1 - dissolve : 1,
        maskImage: !reducedMotion && tp >= 0.81 ? paperMask() : undefined,
        maskSize: '100% 240%', maskRepeat: 'no-repeat', maskPosition: `0 ${dissolve * 100}%`,
        pointerEvents: dissolve > 0 || tp < 0.666 ? 'none' : undefined,
      }}
    >
      {/* Warm Archival Parchment Base */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 28% 52%, #EFE7D3 0%, #EAE0C8 56%, #DFD3B5 100%)',
        }}
      />

      {/* Subtle sunlit leaf shadow on upper-right parchment during Workshop overview */}
      <div
        className="pointer-events-none absolute -right-[8%] -top-[10%] h-[68vh] w-[54vw] rounded-full"
        style={{
          opacity: 0.22 * workshopCopyFade,
          background:
            'radial-gradient(ellipse at 65% 35%, rgba(92,76,54,0.28) 0%, rgba(92,76,54,0.12) 42%, transparent 72%)',
          filter: 'blur(26px)',
          transform: `translate3d(${px * 1.4}px, ${py * 1.4}px, 0)`,
        }}
      />

      {/* =================================================================== */}
      {/* PHASE 4A: 90° TOP-DOWN WORKSHOP -> CONTINUOUS MACRO DIVE INTO PAPER */}
      {/* =================================================================== */}
      {workshopLayerOpacity > 0.004 && (
        <div
          className="absolute inset-0"
          inert={workshopCopyFade <= 0.45}
          style={{
            opacity: workshopLayerOpacity,
            filter: defocus > 0 ? `blur(${defocus*8}px)` : undefined,
            pointerEvents: workshopCopyFade > 0.45 ? 'auto' : 'none',
          }}
        >
          <div
            className="absolute"
            style={workshopPose}
          >
            <img
              src="/assets/scenes/act4-workshop-clean.png"
              alt="90-degree top-down illustration of Van Gogh's wooden perspective-frame workshop"
              className="h-full w-full object-contain" style={deckle}
            />

            <PerspectiveProof opacity={workshopCopyFade} reducedMotion={reducedMotion}
              split={proofSplit} setSplit={setProofSplit}/>
            {/* Subtle clickable drafting crosshair pinned directly over the craftsman's blueprint */}
            {workshopCopyFade > 0.2 && (
              <button
                type="button"
                onClick={() => onJumpToTheaterProgress(0.837)}
                title="翻开研究手记 · Thoughts & Research"
                className="group absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
                style={{
                  left: `${sheetX * 100}%`,
                  top: `${sheetY * 100}%`,
                  opacity: workshopCopyFade,
                }}
              >
                <span className="relative flex h-11 w-11 items-center justify-center">
                  <span className="absolute inset-0 motion-safe:animate-ping rounded-full border border-[#8A5A1E]/45" />
                  <span className="h-8 w-8 rounded-full border border-[#1A1612]/55 bg-[#EFE6D2]/65 backdrop-blur-[2px] transition-transform duration-300 group-hover:scale-115" />
                  <span className="absolute h-px w-4 bg-[#1A1612]/75" />
                  <span className="absolute h-4 w-px bg-[#1A1612]/75" />
                </span>
                <span className="absolute left-1/2 mt-1 -translate-x-1/2 whitespace-nowrap rounded-[2px] bg-[#1A1612]/88 px-2 py-0.5 font-mono text-[8.5px] tracking-[0.14em] text-[#EFE6D2] opacity-0 transition-opacity group-hover:opacity-100">
                  打开手记 →
                </span>
              </button>
            )}
          </div>

          <div
            className="workshop-index"
            style={{
              opacity: workshopCopyFade,
              transform: reducedMotion ? undefined : `translateY(${(1 - workshopCopyFade) * (tp < 0.7 ? 22 : -22)}px)`,
            }}
          >
            <div className="workshop-index-content">
              <p className="workshop-kicker">{RESUME_SCRIPT.act4.workshopBadge}</p>
              <h2>{RESUME_SCRIPT.act4.workshopHeadline}</h2>
              <ol className="workshop-timeline">
                {RESUME_SCRIPT.act4.workshopSteps.map((step) => (
                  <li key={step.label}>
                    <span className="workshop-date">{step.date}</span>
                    <div><strong>{step.label}</strong><p>{step.body}</p></div>
                  </li>
                ))}
              </ol>
              <figure className="workshop-reflection">
                <blockquote>{RESUME_SCRIPT.act4.workshopReflection}</blockquote>
                <figcaption>未完待续</figcaption>
              </figure>
              <button type="button" onClick={() => onJumpToTheaterProgress(0.837)} className="pear-cta">
                <span>{RESUME_SCRIPT.act4.workshopCta}</span>
                <span className="pear-cta-arrow" aria-hidden="true">→</span>
              </button>
            </div>
          </div>

          {/* Bottom Bar below 1px hairline */}
          <div
            className="absolute inset-x-0 bottom-[26px] flex items-center justify-between gap-6 pl-[76px] pr-[28px] font-mono text-[10px] tracking-[0.14em] text-[#1A1612]/72 lg:pl-[57.5%]"
            style={{ opacity: workshopCopyFade }}
          >
            <span>{displayPct}%</span>
            <div className="relative h-[1.5px] flex-1 bg-[#1A1612]/16">
              <div
                className="absolute inset-y-0 left-0 bg-[#1A1612]/75"
                style={{ width: `${workshopBarPct}%` }}
              />
            </div>
            <span className="whitespace-nowrap">向下滚动，翻开手记 ↓</span>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* The same ink sketch fills the sheet, then settles into FIG. 01.
          No headings, pills or miniature controls are printed on the prop. */}
      {measuring && (
        <>
          {!reducedMotion && gridReveal < 1 && (
            <div aria-hidden="true" className="pointer-events-none absolute z-10" style={{
              left, top, width: sheetWidth, height: sheetHeight,
              opacity: phase(0.757, 0.762),
              filter: 'drop-shadow(0 5px 6px rgba(45,28,12,.34))',
            }}>
              <div className="draft-sheet absolute inset-0">
                <div className="draft-roll absolute inset-y-0 left-0" />
              </div>
            </div>
          )}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20"
            style={{ ...VELLUM_GRID_STYLE, opacity: gridReveal }} />
          {!reducedMotion && (
            <img alt="" src="/assets/paintings/fig01-perspective-engine.png"
              className="pointer-events-none absolute z-40 max-w-none draft-ink" style={{
                left: lerp(w/2, destination.x, place), top: lerp(h/2, destination.y, place),
                height: draftHeight, width: draftHeight*526/332, transform: 'translate(-50%,-50%)',
                opacity: phase(0.757, 0.762) * (destination.height ? 1 : 1-place),
              }} />
          )}
          {!reducedMotion && workshopLayerOpacity > 0 && (
            <img alt="" src="/assets/scenes/act4-workshop-clean.png"
              className="pointer-events-none absolute z-50 max-w-none" style={{
                ...workshopPose, clipPath: workerOutline, opacity: workshopLayerOpacity,
              }} />
          )}
        <div
          data-blueprint
          inert={!isBlueprintInteractive}
          className="archive absolute z-30 inset-0 flex flex-col justify-between pb-[22px] pl-[76px] pr-[36px] pt-[92px] sm:pl-[82px] sm:pr-[52px]"
          style={{
            pointerEvents: isBlueprintInteractive ? 'auto' : 'none',
          }}
        >
          {/* Subtle authentic drafting paper creases resolving gently into focus */}
          <div
            className="pointer-events-none absolute inset-y-0 left-[50%] w-px"
            style={{
              opacity: inkLineReveal,
              transform: `scaleY(${inkLineReveal})`,
              background:
                'linear-gradient(180deg, rgba(26,22,18,0.03) 0%, rgba(26,22,18,0.12) 50%, rgba(26,22,18,0.03) 100%)',
            }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-[50%] h-px"
            style={{
              opacity: inkLineReveal,
              transform: `scaleX(${inkLineReveal})`,
              background:
                'linear-gradient(90deg, rgba(26,22,18,0.03) 0%, rgba(26,22,18,0.11) 50%, rgba(26,22,18,0.03) 100%)',
            }}
          />

          {/* Archive header */}
          <div
            className="archive-header relative z-10 flex flex-wrap items-end justify-between gap-4 pb-4"
          >
            <div style={appear(0.796, 0.809)}>
              <p className="archive-badge" lang="en">{RESUME_SCRIPT.act4.archiveSubtitle}</p>
              <h2>{RESUME_SCRIPT.act4.archiveHeadline}</h2>
            </div>

            {/* Ink rule drawing cleanly left-to-right across the blueprint header */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-[#1A1612]/22"
              style={{ transform: `scaleX(${inkLineReveal})` }}
            />
          </div>

          <div
            className="archive-body relative z-10 grid min-h-0 flex-1"
          >
            <div style={{opacity: reducedMotion ? phase(0.765, 0.783) : phase(0.8, 0.813)}} className="archive-visual">
              <div className="archive-figure border border-[#1A1612]/30 bg-[#F4ECDC]/75">
                <div className="flex items-center justify-between border-b border-[#1A1612]/22 px-3.5 py-2 font-mono text-[9.5px] tracking-[0.15em] text-[#1A1612]/78 uppercase">
                  <span>{RESUME_SCRIPT.act4.figCaptionTitle}</span>
                  <span className="text-[#1A1612]/48">SCALE 1:12</span>
                </div>
                <div className="p-3 sm:p-4">
                  <img
                    src="/assets/paintings/fig01-perspective-engine.png"
                    ref={figure}
                    style={{ opacity: reducedMotion ? 1 : 0 }}
                    alt="FIG. 01 — Perspective Engine optical projection schematic"
                    className="mx-auto max-h-[26vh] w-full object-contain draft-ink"
                  />
                </div>
              </div>
              <div className="archive-overview">
                <dl className="archive-summary" aria-label="成果总览">
                  <div><dt>期刊发表</dt><dd>{journalPapers.length} <span>篇</span></dd></div>
                  <div><dt>会议录用</dt><dd>{conferences.length} <span>项</span></dd></div>
                  <div><dt>产品随笔</dt><dd>{productNotes.length} <span>篇</span></dd></div>
                </dl>
              </div>
            </div>

            <div className="archive-academic" style={appear(0.805, 0.819)}>
              <ArchiveGroup label="期刊论文" items={journalPapers} />
              <ArchiveGroup label="学术会议" items={conferences} />
            </div>
            <div className="archive-essays" style={appear(0.807, 0.82)}>
              <ArchiveGroup label="产品随笔" items={productNotes} />
            </div>
          </div>

          {/* Bottom Archival Footer Bar */}
          <div
            className="archive-footer relative z-10 flex items-center justify-end pt-3 font-mono text-[10px] tracking-[0.15em] text-[#1A1612]/78 uppercase"
            style={appear(0.82, 0.834)}
          >
            <div className="flex items-center gap-4">
              <span>{displayPct}%</span>
              <span className="h-3.5 w-px bg-[#1A1612]/28" />
              <span>{RESUME_SCRIPT.act4.nextActTeaser}</span>
            </div>
          </div>

          {/* Subtle nocturnal blue horizon hint at 84.5% -> 86% */}
          {act5Whisper > 0.01 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[14vh]"
              style={{
                opacity: act5Whisper * 0.42,
                background:
                  'linear-gradient(180deg, transparent 0%, rgba(23,72,138,0.35) 100%)',
              }}
            />
          )}
        </div>
        </>
      )}
    </section>
  );
};
