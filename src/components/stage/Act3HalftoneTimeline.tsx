import { hasWebGL2 } from '../../utils/webgl';
import { STARRY_SKY, MELT_END, JOURNEY } from './window/paintings.js';
import { workshopTurn, workshopView } from '../../utils/dissolve';
import { useViewport } from '../../utils/useViewport';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { RESUME_SCRIPT, type TimelineChapter } from '../../data/resumeScript';
import { lerp, rangeProgress, smoothstep } from '../../utils/physics';
import { HalftoneScrapeCanvas } from './HalftoneScrapeCanvas';

interface Act3HalftoneTimelineProps {
  /** Global theater progress (0..0.64), Act III spans 0.39 -> 0.64 */
  theaterProgress: number;
  /** Subtle mouse parallax (-1..1) */
  pointer: { x: number; y: number };
  /** Respect prefers-reduced-motion */
  reducedMotion: boolean;
  /** Jump to a specific theater progress */
  onJumpToTheaterProgress: (target: number) => void;
}

function JourneyEntries({ chapter }: { chapter: TimelineChapter }) {
  return (
    <div className="journey-entries">
      {chapter.entries.map((entry) => (
        <div key={entry.title} className="journey-entry">
          <h4>{entry.title}</h4>
          {entry.detail && <p className="journey-detail">{entry.detail}</p>}
          {entry.body && <p className="journey-description">{entry.body}</p>}
          {entry.points && (
            <ul className="journey-points">
              {entry.points.map(({ label, text }) => (
                <li className="journey-description" key={label}><strong>{label}</strong> {text}</li>
              ))}
            </ul>
          )}
          {entry.links?.map(({ label, url }) => (
            <a key={url} className="journey-link" href={url} target="_blank" rel="noreferrer">
              {label} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      ))}
    </div>
  );
}

export const Act3HalftoneTimeline: React.FC<Act3HalftoneTimelineProps> = ({
  theaterProgress: tp,
  pointer,
  reducedMotion,
  onJumpToTheaterProgress,
}) => {
  // The gallery overlaps the sky until both render the same star and moon.
  const enterT = reducedMotion || !hasWebGL2 ? smoothstep(rangeProgress(tp, .385, .43)) : rangeProgress(tp, .354, .362);
  const drift = reducedMotion ? 0 : smoothstep(rangeProgress(tp, JOURNEY, .44));
  const { w, h } = useViewport();
  const turn = workshopTurn(tp);
  const { study } = workshopView(w,h,reducedMotion ? Math.min(tp,.645) : tp);
  const fade = reducedMotion ? turn : smoothstep(rangeProgress(turn, .97, 1));
  const visibility = enterT * (1-fade);

  // 1. Tall Vertical Scroll Painting Descent (0.415 -> 0.610):
  //    Starts high up in the Starry Night cosmos (crescent moon + radiant stars),
  //    smoothly descends past the swirling starry currents, unveils the giant monochrome halftone
  //    Sunflowers rising from below, and finally brings straw-hatted Van Gogh & his palette knife into view!
  const scrollPan = smoothstep(rangeProgress(tp, 0.416, 0.605));

  // Subtle atomic dot condensation right as the halftone petals peek up into view
  const atomizeProgress = reducedMotion ? 0 : 1 - smoothstep(rangeProgress(tp, 0.44, 0.495));

  // 2. WebGL2 Palette-Knife Halftone -> Impasto Scrape Sweep (0.505 -> 0.632):
  //    Stays crisp monochrome Pointillism while the upper sunflower crown emerges,
  //    then sweeps blazing golden impasto upward as Van Gogh & his steel palette knife rise into frame!
  const scrapeT = rangeProgress(tp, 0.505, 0.632);
  const scrapeProgress = lerp(0.04, 0.99, smoothstep(scrapeT));

  // Scroll through the natural flow of the chapters and center each at its milestone.
  const timelineScrollT = rangeProgress(tp, 0.42, 0.618);
  const milestones = RESUME_SCRIPT.act3.milestones;
  const activeFloatIdx = timelineScrollT * (milestones.length - 1);
  const timelineTrack = useRef<HTMLDivElement>(null);
  const [chapterCenters, setChapterCenters] = useState<number[]>([]);

  useLayoutEffect(() => {
    const track = timelineTrack.current;
    if (!track) return;

    const chapters = Array.from(track.querySelectorAll<HTMLElement>('.journey-chapter'));
    const measure = () => {
      if (!track.offsetHeight) return;
      const centers = chapters.map((chapter) => chapter.offsetTop + chapter.offsetHeight / 2);
      setChapterCenters((current) =>
        centers.length === current.length && centers.every((center, index) => center === current[index])
          ? current
          : centers,
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    chapters.forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, []);

  const currentChapter = Math.floor(activeFloatIdx);
  const currentCenter = chapterCenters[currentChapter] ?? 0;
  const nextCenter = chapterCenters[currentChapter + 1] ?? currentCenter;
  const trackCenter = lerp(currentCenter, nextCenter, activeFloatIdx - currentChapter);

  const retire = smoothstep(rangeProgress(tp, 0.618, 0.64));
  const copyOpacity = smoothstep(rangeProgress(tp, .394, .415)) *
    (1 - smoothstep(rangeProgress(tp, 0.62, 0.634)));
  const rise = reducedMotion ? 0 : retire * h * 0.29;

  return (
    <section
      aria-label="Act III — My Journey · 学业与经历"
      className="fixed inset-0 z-25 overflow-hidden"
      style={{
        opacity: visibility,
        pointerEvents: visibility > 0.45 && copyOpacity > 0.1 ? 'auto' : 'none',
        visibility: visibility > 0.004 ? 'visible' : 'hidden',
      }}
    >
      {/* Full-bleed Tall Vertical Scroll Painting + WebGL2 Halftone-to-Impasto Shader */}
      <div
        className="absolute inset-0"
        style={{
          transform: `translate3d(0, ${(1 - enterT) * 24}px, 0)`,
        }}
      >
        {hasWebGL2 ? <HalftoneScrapeCanvas
          painted={{
            on: reducedMotion ? 1 : rangeProgress(tp, STARRY_SKY - .0004, STARRY_SKY),
            melt: reducedMotion ? 1 : rangeProgress(tp, JOURNEY + .001, MELT_END),
          }}
          view={study.pan ? study : null}
          interactive={!reducedMotion && tp>.43 && tp<.625}
          scrollPan={scrollPan}
          scrapeProgress={scrapeProgress}
          atomizeProgress={atomizeProgress}
          pointer={{ x: pointer.x * drift, y: pointer.y * drift }}
          visibility={visibility}
        /> : <img src="/assets/scenes/act3-tall-scroll-impasto.jpg" alt=""
          className="h-full w-full object-cover" style={{objectPosition: '50% ' + scrollPan * 100 + '%'}} />}
      </div>

      <div aria-hidden className="journey-ink-wash" style={{ opacity: copyOpacity }} />

      {/* Right-Column Continuous Vertical Timeline aligned flush to the 61.5% architectural hairline */}
      <div inert={copyOpacity < 0.1} style={{opacity: copyOpacity}}
        className="pointer-events-none absolute top-[84px] bottom-[86px] right-0 left-[61.5%] hidden overflow-hidden lg:block">
        <div
          className="relative h-full w-full"
          style={{
            maskImage:
              'linear-gradient(180deg, transparent, #000 5%, #000 95%, transparent)',
            WebkitMaskImage:
              'linear-gradient(180deg, transparent, #000 5%, #000 95%, transparent)',
          }}
        >
          <div
            ref={timelineTrack}
            className="journey-track absolute inset-x-0 top-1/2 flex flex-col gap-[clamp(36px,6vh,72px)] pl-[3.6vw] pr-[4.5vw]"
            style={{ transform: `translateY(${-trackCenter - rise}px)` }}
          >
            {milestones.map((item, idx) => {
              const distFromFocus = Math.abs(activeFloatIdx - idx);
              const focusWeight = 1 - smoothstep(rangeProgress(distFromFocus, 0.22, 0.93));
              const isClosest = distFromFocus < 0.52;
              const targetTp = lerp(0.42, 0.618, idx / Math.max(1, milestones.length - 1));

              return (
                <article
                  key={item.id}
                  inert={focusWeight < 0.24}
                  className="journey-chapter relative"
                  style={{
                    opacity: focusWeight,
                    pointerEvents: focusWeight > 0.24 && copyOpacity > 0.1 && visibility > 0.45 ? 'auto' : 'none',
                  }}
                >
                  {/* Precision 1px horizontal tick connecting milestone directly to the 61.5% vertical hairline */}
                  <span
                    className="pointer-events-none absolute top-[11px] h-px transition-all duration-300"
                    style={{
                      left: '-3.6vw',
                      width: isClosest ? '24px' : '12px',
                      background: isClosest
                        ? 'rgba(255, 255, 255, 0.85)'
                        : 'rgba(255, 255, 255, 0.34)',
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => onJumpToTheaterProgress(targetTp)}
                    className="journey-label cursor-pointer transition-colors hover:text-white"
                  >
                    <span
                      className={`inline-block h-1.5 w-1.5 rounded-full transition-colors ${
                        isClosest ? 'bg-[#E3B448]' : 'bg-white/35'
                      }`}
                    />
                    <span>
                      {item.period} · {item.phase}
                    </span>
                  </button>

                  <h3 className="journey-heading">
                    {item.headline}
                  </h3>

                  <JourneyEntries chapter={item} />
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact responsive milestone overlay for narrower viewports (< lg) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[96px] pl-[72px] pr-5 lg:hidden"
        style={{opacity: copyOpacity, transform: `translateY(${-rise}px)`}}>
        {(() => {
          const idx = Math.min(milestones.length - 1, Math.round(activeFloatIdx));
          const active = milestones[idx];
          return (
            <div data-lenis-prevent key={active.id} className="journey-compact max-w-md" style={{ pointerEvents: copyOpacity > 0.45 ? undefined : 'none' }}>
              <span className="journey-label">
                {active.period} · {active.phase}
              </span>
              <h3 className="journey-heading">
                {active.headline}
              </h3>
              <JourneyEntries chapter={active} />
            </div>
          );
        })()}
      </div>

    </section>
  );
};
