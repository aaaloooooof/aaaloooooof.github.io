import React from 'react';
import { Casement } from './Casement';
import { type PortfolioProject, RESUME_SCRIPT } from '../../data/resumeScript';
import { mistralOscillation, rangeProgress, smoothstep } from '../../utils/physics';
import { useViewport } from '../../utils/useViewport';
import { GalleryWall } from './GalleryWall';

interface Act1ToAct2StageProps {
  /** Global theater progress (0..1); Act I -> Act II spans 0.00 -> 0.40 */
  theaterProgress: number;
  /** Normalized mouse offset (-1..1) for subtle parallax */
  pointer: { x: number; y: number };
  /** Respect user prefers-reduced-motion */
  reducedMotion: boolean;
  /** Scroll smoothly to a target theater progress (0..1) */
  onJumpToTheaterProgress: (targetProgress: number) => void;
  /** Open the portfolio work inspection modal */
  onInspectWork: (work: PortfolioProject, origin?: DOMRect) => void;
}

export const Act1ToAct2Stage: React.FC<Act1ToAct2StageProps> = ({
  theaterProgress: tp,
  pointer,
  reducedMotion,
  onJumpToTheaterProgress,
  onInspectWork,
}) => {
  // Normalized 0..1 progress strictly across Act I -> Act II (0% -> 40%)
  const p = Math.min(1, tp / 0.4);

  // =========================================================================
  // 1. ACT I — QUIET MORNING -> MISTRAL ROOM TREMOR -> GALLERY
  // =========================================================================
  const heroTextFade = 1 - smoothstep(rangeProgress(p, 0.05, 0.19));
  const heroTextLift = reducedMotion ? 0 : smoothstep(rangeProgress(p, 0.05, 0.19)) * -28;

  const { w, h } = useViewport();
  const cover = Math.max(w, h * 16 / 9);
  const coverH = cover * 9 / 16;
  const home = (w - cover) * 0.8;
  const revealWindow = reducedMotion ? 0 : smoothstep(rangeProgress(tp, .012, .048))
    * (1 - smoothstep(rangeProgress(tp,.072,.109)));
  const offset = home + Math.max(0, w*.37 - home - cover*.556) * revealWindow;
  const gust = reducedMotion ? 0 : smoothstep(rangeProgress(tp, 0.051, 0.094))
    * (1 - smoothstep(rangeProgress(tp, 0.14, 0.18)));
  const shake = (weight: number, seed: number, delay: number) =>
    mistralOscillation((tp-delay)*22, weight * gust * smoothstep(rangeProgress(tp, delay, delay + 0.021)), seed);
  const mirrorShake = shake(0.65, 1.9, 0.051);
  const landscapeShake = shake(1.1, 3.4, 0.062);
  const rightPortraitShake = shake(0.9, 4.6, 0.077);
  const loose = shake(1.65, 6.1, 0.069);
  const retreat = smoothstep(rangeProgress(tp, .102, .255));
  const bedroomScale = reducedMotion ? 1 : 1 + smoothstep(rangeProgress(tp, .027, .105)) * .058 * (1 - retreat);
  const parallax = reducedMotion ? 0 : (1 - smoothstep(rangeProgress(tp, .012, .065))) * 5;
  const windowX = offset + cover * .555;
  const approach = 1 - smoothstep(Math.hypot(
    ((1 + pointer.x) * w / 2 - windowX) / cover,
    ((1 + pointer.y) * h / 2 - h / 2 + coverH * .235) / cover,
  ) / .125);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#102747]">
      {tp < .29 && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          style={{
            opacity: 1 - .65 * retreat,
            transform: `translate3d(${-pointer.x * parallax}px,${-pointer.y * parallax}px,0) scale(${bedroomScale})`,
            transformOrigin: '68% 36%',
          }}
        >
          <div
            className="relative shrink-0"
            style={{
              width: cover, left: offset - (w - cover) / 2,
              height: 'max(100vh, calc(100vw * 9 / 16))',
            }}
          >
            {/* Clean Bedroom Painting with bare iron nail & pale sun-ghost behind frames */}
            <img
              src="/assets/scenes/act1-bedroom-base.jpg"
              alt="Van Gogh's Bedroom in Arles — The Yellow House"
              className="h-full w-full object-cover"
            />

            {!reducedMotion && <Casement progress={tp} cover={cover} approach={approach} />}

            {/* Independent Prop 1: Hanging Mirror left of window */}
            <img
              src="/assets/props/wall-mirror.png"
              alt=""
              className="pointer-events-none absolute"
              style={{
                left: '45.1637%',
                top: '23.8095%',
                width: '4.3155%',
                height: '12.3016%',
                transformOrigin: '50% -18%',
                transform: `translate3d(${mirrorShake.dx * 0.4}px, 0, 0) rotate(${
                  mirrorShake.rot * 1.15
                }deg)`,
              }}
            />

            {/* Independent Prop 2: Landscape Painting above bed */}
            <img
              src="/assets/props/wall-landscape.png"
              alt=""
              className="pointer-events-none absolute"
              style={{
                left: '62.8720%',
                top: '22.6190%',
                width: '7.9613%',
                height: '10.5820%',
                transformOrigin: '50% -22%',
                transform: `translate3d(${landscapeShake.dx * 0.45}px, ${
                  landscapeShake.dy * 0.25
                }px, 0) rotate(${landscapeShake.rot * 1.25}deg)`,
              }}
            />

            {/* The portrait and its wire share the nail as their pivot. */}
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1344 756" aria-hidden="true">
              <defs>
                <clipPath id="portrait-edge">
                  <polygon points="6,34 66,5 70,8 90,106 87,111 24,127 21,123"/>
                </clipPath>
              </defs>
              <g transform={`rotate(${loose.rot} 1061 79)`}>
                <path d="M1038 120 L1061 79 L1093 100" fill="none" stroke="#2c261e" strokeWidth="1.2"/>
                <g transform="translate(1024 85)">
                  <image href="/assets/props/wall-portrait-hero.png" width="94" height="134" clipPath="url(#portrait-edge)"/>
                </g>
              </g>
            </svg>

            {/* Independent Prop 3: Second Right-Wall Portrait */}
            <img
              src="/assets/props/wall-portrait-right.png"
              alt=""
              className="pointer-events-none absolute"
              style={{
                left: '83.4821%',
                top: '5.2910%',
                width: '7.8869%',
                height: '19.1799%',
                transformOrigin: '50% 8%',
                transform: `translate3d(${rightPortraitShake.dx * 0.35}px, 0, 0) rotate(${
                  rightPortraitShake.rot * 0.95
                }deg)`,
              }}
            />

          </div>

          {/* Left atmospheric scrim for crisp editorial serif contrast */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: w < h
                ? 'radial-gradient(ellipse at 14% 51%, #0c2946a8, #0d2e4c50 58%, transparent 90%)'
                : 'linear-gradient(90deg, rgba(10,22,42,0.56) 0%, rgba(10,22,42,0.22) 40%, rgba(10,22,42,0) 72%)',
            }}
          />
        </div>
      )}

      {heroTextFade > 0.01 && (
        <section
          aria-label="Act I — Bedroom in Arles"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            opacity: heroTextFade,
            transform: `translate3d(0, ${heroTextLift}px, 0)`,
          }}
        >
          <div className="bedroom-intro">
            <p className="bedroom-identity">
              <span>{RESUME_SCRIPT.act1.identity}</span>
              <span>{RESUME_SCRIPT.act1.focus}</span>
            </p>
            <h1>{RESUME_SCRIPT.act1.headline}</h1>
            <figure className="bedroom-quote">
              <blockquote>{RESUME_SCRIPT.act1.sublineTop}</blockquote>
              <figcaption>{RESUME_SCRIPT.act1.sublineBottom}</figcaption>
            </figure>
            <button className="bedroom-enter pointer-events-auto" type="button"
              onClick={() => onJumpToTheaterProgress(.32)}>
              {RESUME_SCRIPT.act1.ctaLabel}<span aria-hidden="true">→</span>
            </button>
          </div>

          <p className="bedroom-footer">
            {RESUME_SCRIPT.act1.footerCopy}
          </p>
        </section>
      )}

      {tp < .415 && (
        <GalleryWall progress={tp} reducedMotion={reducedMotion} onInspectWork={onInspectWork} />
      )}
    </div>
  );
};
