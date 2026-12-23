import { RoomSound } from '../stage/RoomSound';
import { dissolveAt, front, workshopTurn } from '../../utils/dissolve';
import { rangeProgress, smoothstep, lerp } from '../../utils/physics';
import { useViewport } from '../../utils/useViewport';
import React from 'react';
import { RESUME_SCRIPT } from '../../data/resumeScript';

interface ArchitecturalHudProps {
  /** Global theater progress (0..1.0) */
  theaterProgress: number;
  /** Mapped global theater percentage (0..100) per YELLOW_HOUSE_WEB_SCRIPT_SPEC */
  theaterPercent: number;
  /** Active sidebar marker text */
  actMarker: string;
  /** Opacity (0..1) of the 61.5% vertical guide hairline (Act II-A + Act III Timeline) */
  showSplitGuide: number;
  /** Visual HUD surface theme: light ink on blue impasto scenes, dark charcoal ink on Act IV parchment! */
  reducedMotion: boolean;
  /** Toggle chapter menu drawer */
  menuOpen: boolean;
  onToggleMenu: () => void;
  onNavigateTheaterProgress: (targetTheaterProgress: number) => void;
  onOpenContactPreview: () => void;
}

/**
 * Minimalist single-stroke 8-petal geometric sunflower emblem
 * Matches the approved personal emblem across all keyframes (replacing pear.no's pear).
 */
export const SunflowerEmblem: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="The Yellow House Sunflower Emblem"
  >
    {Array.from({ length: 8 }).map((_, i) => (
      <path
        key={i}
        d="M18 4.2 C19.8 7.5 20.2 10.6 18 12.6 C15.8 10.6 16.2 7.5 18 4.2 Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
        transform={`rotate(${i * 45} 18 18)`}
      />
    ))}
    <circle cx="18" cy="18" r="5.3" stroke="currentColor" strokeWidth="1.35" />
    <circle cx="18" cy="18" r="1.35" fill="currentColor" opacity="0.85" />
  </svg>
);

export const ArchitecturalHud: React.FC<ArchitecturalHudProps> = ({
  theaterProgress,
  theaterPercent,
  actMarker,
  showSplitGuide,
  reducedMotion,
  menuOpen,
  onToggleMenu,
  onNavigateTheaterProgress,
  onOpenContactPreview,
}) => {
  const { w, h } = useViewport();
  const t = dissolveAt(theaterProgress);
  const turn = workshopTurn(theaterProgress);
  const ink = (x: number, y: number, alpha = 1, onLabel = false) => {
    const night = reducedMotion ? t : smoothstep(rangeProgress(y - front(t, x), -0.055, 0.055));
    const paper = smoothstep(rangeProgress(turn, .48, .59));
    const label = onLabel ? smoothstep(rangeProgress(theaterProgress,.651,.655)) : 0;
    const dark = Math.max(label, paper) * (1 - night);
    return `rgba(${lerp(255, 26, dark)},${lerp(255, 22, dark)},${lerp(255, 18, dark)},${alpha})`;
  };
  const steps = (t > 0 && t < 1) || (turn > 0 && turn < 1) ? 48 : 1;
  const line = (y: number) => 'linear-gradient(90deg,' +
    Array.from({length: steps+1}, (_,i) => ink(i / steps, y, 0.22)).join(',') + ')';
  const rail = 'linear-gradient(180deg,' + Array.from({ length: 19 }, (_,i) => ink(56/w, i/18, 0.22)).join(',') + ')';
  const rulerOffset = Math.round(theaterProgress * 66);
  const clampedPercent = Math.max(0, Math.min(100, Math.round(theaterPercent)));

  const gallery = smoothstep(rangeProgress(theaterProgress,.236,.31)) *
    (1 - smoothstep(rangeProgress(theaterProgress,.385,.425)));
  const bottomLineOpacity = (1 - smoothstep(rangeProgress(theaterProgress,.236,.31))) +
    smoothstep(rangeProgress(theaterProgress,.65,.705));

  const starFill = ink(56/w, 1-78/h);
  const starGlow = `drop-shadow(0 0 5px ${starFill})`;

  // Hide global bottom-right readout in Act IV-B because Act IV renders its own archival footer bar (82% | SCROLL TO DISSOLVE ↓)
  const backing = smoothstep(rangeProgress(theaterProgress,.651,.655)) * (1-smoothstep(rangeProgress(theaterProgress,.681,.692)));
  const paperLabel = {
    backgroundColor: `rgba(245,235,211,${backing*.9})`,
    boxShadow: `0 0 0 5px rgba(245,235,211,${backing*.9})`,
    borderRadius: 1,
  };
  const readout = 1 - smoothstep(rangeProgress(theaterProgress, 0.657, 0.664));

  return (
    <div
      data-theater-hud className="pointer-events-none fixed inset-0 z-40 select-none"
    >
      {/* Top horizontal architectural 1px hairline */}
      <div
        className="absolute inset-x-0 top-[76px] h-px"
        style={{ background: line(76/h) }}
      />

      {/* Left vertical architectural 1px hairline */}
      <div
        className="absolute inset-y-0 left-[56px] w-px"
        style={{ background: rail, opacity: 1 - gallery }}
      />

      {/* Bottom horizontal architectural 1px hairline */}
      <div
        className="absolute inset-x-0 bottom-[78px] h-px"
        style={{
          background: line(1-78/h),
          opacity: bottomLineOpacity,
        }}
      />

      {/* Secondary vertical 1px guide line at ~61.5% for Act II-A Domino Rail & Act III Timeline */}
      <div
        className="pointer-events-none absolute inset-y-0 left-[61.5%] hidden w-px lg:block"
        style={{
          background: ink(0.615,0.5,0.22),
          opacity: showSplitGuide * (1 - smoothstep(rangeProgress(theaterProgress, 0.63, 0.641))),
        }}
      >
        <div className="absolute left-0 top-[14%] h-px w-2.5 bg-white/45" />
        <div className="absolute left-0 top-[29%] h-px w-1.5 bg-white/25" />
        <div className="absolute left-0 top-[44%] h-px w-2.5 bg-white/40" />
        <div className="absolute left-0 top-[63%] h-px w-1.5 bg-white/25" />
        <div className="absolute bottom-[5.2%] left-1/2 -translate-x-1/2 font-mono text-[10px] tracking-[0.14em] text-white/80">
          {String(clampedPercent).padStart(2, '0')}%
        </div>
      </div>

      {/* Bottom-left intersection 4-point star ✦ */}
      <div
        className="absolute left-[56px] bottom-[78px]"
        style={{
          opacity: Math.max(0.25, bottomLineOpacity) * (1 - gallery),
          transform: `translate(-50%, 50%) rotate(${theaterProgress * 260}deg) scale(${
            1 + Math.sin(theaterProgress * Math.PI * 6) * 0.1
          })`,
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d="M8 0.5 L9.3 6.7 L15.5 8 L9.3 9.3 L8 15.5 L6.7 9.3 L0.5 8 L6.7 6.7 Z"
            fill={starFill}
            style={{ filter: starGlow }}
          />
        </svg>
      </div>

      {/* Top-left Sunflower personal emblem (inverts cleanly to charcoal ink on parchment!) */}
      <button
        type="button"
        onClick={() => onNavigateTheaterProgress(0)}
        style={{ color: ink(30/w,39/h) }}
        title="Return to Act I — Bedroom in Arles"
        className="pointer-events-auto absolute left-[14px] top-[23px] flex h-8 w-8 items-center justify-center transition-transform duration-500 hover:rotate-45 cursor-pointer"
      >
        <SunflowerEmblem className="h-[26px] w-[26px]" />
      </button>

      {/* Top-left 2x2 Chapter Drawer toggle button */}
      <button
        type="button"
        onClick={onToggleMenu}
        aria-label="Toggle chapter index"
        aria-expanded={menuOpen}
        style={{color: ink(32/w,116/h)}}
        className="pointer-events-auto group absolute left-[18px] top-[102px] flex h-7 w-7 items-center justify-center rounded-[2px] hover:bg-black/8 cursor-pointer"
      >
        <span className="grid grid-cols-2 gap-[3px]">
          {[0, 1, 2, 3].map((dot) => (
            <span
              key={dot}
              className={`h-[3.5px] w-[3.5px] rounded-[0.5px] transition-transform duration-300 ${
                menuOpen
                  ? 'scale-75 bg-[#C58A22]'
                  : 'bg-current group-hover:scale-110'
              }`}
            />
          ))}
        </span>
      </button>

      <RoomSound progress={theaterProgress}/>
      {/* Left architectural ruler ticks + active act readout */}
      <div
        className="absolute left-[56px] top-[25%] flex flex-col gap-[22px]"
        style={{ opacity: 1 - gallery, transform: `translateY(${rulerOffset}px)` }}
      >
        {Array.from({ length: 6 }).map((_, idx) => {
          const isMajor = idx === 1;
          return (
            <div key={idx} className="relative flex items-center">
              <div
                className="h-px"
                style={{ width: isMajor ? '14px' : '7px', background: ink(56/w,0.25+(rulerOffset+23*idx)/h,0.43) }}
              />
              {isMajor && (
                <span
                  style={{color: ink(56/w,0.25+(rulerOffset+23)/h,0.74)}}
                  className="absolute -left-[30px] -translate-x-1/2 -rotate-90 whitespace-nowrap font-mono text-[9.5px] tracking-[0.14em] uppercase"
                >
                  {actMarker}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Top-right CONTACT -> CTA button (stays crisp #111111 black with white text on BOTH cobalt & parchment!) */}
      <div className="pointer-events-auto absolute right-[28px] top-[22px] flex items-center gap-3">
        <span
          style={{...paperLabel, color: ink(1-222/w,39/h,0.82,true)}}
          className="hidden font-mono text-[10px] tracking-[0.14em] sm:inline-block"
        >
          {String(clampedPercent).padStart(2, '0')}% · {RESUME_SCRIPT.brand.name}
        </span>
        <button type="button" onClick={onOpenContactPreview} className="pear-cta">
          <span>联系我</span>
          <span className="pear-cta-arrow" aria-hidden="true">
            →
          </span>
        </button>
      </div>

      {/* Bottom-right live theater scroll progress indicator (Acts I - III) */}
      {readout > 0 && (
        <div style={{ ...paperLabel, color: ink(0.88, 1-36/h, 0.92,true), opacity: readout * (1 - gallery) }} className="absolute bottom-[24px] right-[28px] flex items-center gap-3 font-mono text-[10px] tracking-[0.14em] text-white/75">
          {(theaterProgress < 0.06 || theaterProgress >= 0.40) && (
            <span className="hidden sm:inline">
              {theaterProgress < 0.06 ? '向下滚动，推开窗 ↓'
                : theaterProgress < 0.62 ? (reducedMotion ? '学业与经历 ↓' : '轻扫花朵 · 向下滚动 ↓')
                : '走进工坊 ↓'}
            </span>
          )}
          <span className="rounded-[2px] border border-current/30 px-2 py-1 backdrop-blur-sm">
            {String(clampedPercent).padStart(2, '0')}%
          </span>
        </div>
      )}
    </div>
  );
};
