import { hasWebGL2 } from './utils/webgl';
import { Bedroom } from './components/stage/window/Bedroom.js';
import { ProjectStrips } from './components/stage/ProjectStrips';
import { playWalk, REPLAY_START, watchWalk } from './components/stage/window/walk';
import { WALK_START, AT_WINDOW, UNFOLD, OVERVIEW, GALLERY_STOP } from './components/stage/window/paintings.js';
import { dissolveAt, front } from './utils/dissolve';
import { ParticleDissolveCanvas } from './components/stage/ParticleDissolveCanvas';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  MAX_THEATER_PROGRESS,
  PortfolioProject,
  RESUME_SCRIPT,
} from './data/resumeScript';
import { PORTFOLIO_COLLECTION } from './data/portfolioProjects';
import { ArchitecturalHud } from './components/hud/ArchitecturalHud';
import { ChapterDrawer } from './components/hud/ChapterDrawer';
import { Act1ToAct2Stage } from './components/stage/Act1ToAct2Stage';
import { Act3HalftoneTimeline } from './components/stage/Act3HalftoneTimeline';
import { Act4WorkshopResearch } from './components/stage/Act4WorkshopResearch';
import { Act5StarryContact } from './components/stage/Act5StarryContact';
import { WorkInspectModal } from './components/modals/WorkInspectModal';
import { rangeProgress, smoothstep } from './utils/physics';

gsap.registerPlugin(ScrollTrigger);

export const App: React.FC = () => {
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Complete 5-Act Master Theater Progress (0.00 -> 1.00)
  const [theaterProgress, setTheaterProgress] = useState(0);
  const progressRef = useRef(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedWork, setSelectedWork] = useState<PortfolioProject | null>(null);
  const workOrigin = useRef<DOMRect | null>(null);
  const enterWork = useCallback((work:PortfolioProject, origin?: DOMRect)=>{
    workOrigin.current = origin ?? null;
    setSelectedWork(work);
  },[]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (progressRef.current > 0.735 || (progressRef.current > WALK_START && progressRef.current < 0.385)) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      setPointer({ x: nx, y: ny });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (selectedWork || menuOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [selectedWork, menuOpen]);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      allowNestedScroll: true,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const walk = hasWebGL2 ? watchWalk(lenis) : null;
    let rafId = 0;

    const raf = (now: number) => {
      lenis.raf(now);
      walk?.update(now, progressRef.current);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const ctx = gsap.context(() => {
      if (!scrollTrackRef.current) return;
      ScrollTrigger.create({
        trigger: scrollTrackRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          progressRef.current = self.progress * MAX_THEATER_PROGRESS;
          setTheaterProgress(progressRef.current);
        },
      });
    }, scrollTrackRef);
    if (location.hash === '#letter') lenis.scrollTo('bottom', { immediate: true });
    const previews: Record<string,number> = { '#workshop':.64, '#proof':.705, '#window':REPLAY_START, '#domino':REPLAY_START, '#gallery':GALLERY_STOP };
    const start=previews[location.hash];
    if (start && scrollTrackRef.current) {
      const travel = scrollTrackRef.current.scrollHeight - window.innerHeight;
      lenis.scrollTo(travel * start, { immediate: true });
    }

    // The dedicated preview link starts by the window. Normal visits stay at the introduction.
    const previewEvents = new AbortController();
    if (hasWebGL2 && location.hash === '#window' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = window.setTimeout(() => {
        if (!lenis.isStopped && Math.abs(progressRef.current - REPLAY_START) < .001) {
          playWalk(lenis, lenis.limit, REPLAY_START);
        }
        previewEvents.abort();
      }, 1250);
      previewEvents.signal.addEventListener('abort', () => window.clearTimeout(timer));
      for (const event of ['wheel', 'pointerdown', 'touchstart', 'keydown']) {
        window.addEventListener(event, () => previewEvents.abort(), { signal: previewEvents.signal, passive: true });
      }
    }

    return () => {
      previewEvents.abort();
      cancelAnimationFrame(rafId);
      walk?.dispose();
      ctx.revert();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToTheaterProgress = useCallback((targetTheaterProgress: number) => {
    const track = scrollTrackRef.current;
    if (!track) return;
    const normalized = Math.max(0, Math.min(1, targetTheaterProgress / MAX_THEATER_PROGRESS));
    const maxScroll = track.scrollHeight - window.innerHeight;
    const targetY = normalized * maxScroll;

    if (lenisRef.current) {
      lenisRef.current.start();
      const immediate=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (hasWebGL2 && !immediate && normalized === GALLERY_STOP && progressRef.current < UNFOLD) {
        playWalk(lenisRef.current, maxScroll, progressRef.current);
        return;
      }
      lenisRef.current.scrollTo(targetY, {
        duration: normalized === .32 && progressRef.current < .14 ? 2.55 : 1.8,
        immediate,
        easing: smoothstep,
      });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }, []);

  const theaterPercent = theaterProgress * 100;

  const dissolve = dissolveAt(theaterProgress);
  const epilogue = reducedMotion ? dissolve >= 0.5 : front(dissolve, 0.05) < 0.36;

  const actMarker =
    theaterProgress < 0.023
      ? 'ACT I · ARLES'
      : theaterProgress < WALK_START
        ? theaterProgress < 0.056 ? 'THE WINDOW' : 'MISTRAL WIND'
        : theaterProgress < AT_WINDOW ? 'TO THE WINDOW'
        : theaterProgress < OVERVIEW ? 'THE HARVEST'
        : theaterProgress < 0.405
          ? 'GALLERY'
          : theaterProgress < 0.662
            ? RESUME_SCRIPT.act3.marker
            : theaterProgress < 0.775
              ? 'THE WORKSHOP'
              : !epilogue
                ? 'THOUGHTS & RESEARCH'
                : 'CORRESPONDENCE';

  // Vertical guide for the timeline.
  const act3Split =
    smoothstep(rangeProgress(theaterProgress, 0.40, 0.435)) *
    (1 - smoothstep(rangeProgress(theaterProgress, 0.625, 0.655)));
  const showSplitGuide = act3Split;

  return (
    <div className="relative bg-[#17488A] text-white">
      {/* Tall virtual scroll track driving the complete 0% -> 100% Five-Act Theater */}
      <div
        ref={scrollTrackRef}
        className="relative w-full"
        style={{ height: '2280vh' }}
        aria-hidden="true"
      />

      {/* Acts I -> II Pinned Stage (Bedroom → project gallery) */}
      {hasWebGL2 ? <>
        <Bedroom theaterProgress={theaterProgress} pointer={pointer}
          reducedMotion={reducedMotion} onJumpToTheaterProgress={scrollToTheaterProgress} />
        <ProjectStrips progress={theaterProgress} reducedMotion={reducedMotion}
          inspected={selectedWork} onInspectWork={enterWork} />
      </> : <Act1ToAct2Stage
        theaterProgress={theaterProgress}
        pointer={pointer}
        reducedMotion={reducedMotion}
        onJumpToTheaterProgress={scrollToTheaterProgress}
        onInspectWork={enterWork}
      />}

      {/* Act III Pinned Stage (Tall Starry Night Scroll + WebGL2 GLSL Halftone-to-Impasto + Vertical Timeline) */}
      <Act3HalftoneTimeline
        theaterProgress={theaterProgress}
        pointer={pointer}
        reducedMotion={reducedMotion}
        onJumpToTheaterProgress={scrollToTheaterProgress}
      />

      {/* Act IV Pinned Stage (Warm Parchment Workshop -> Macro Dive into Paper -> Interactive Researcher Archive) */}
      <Act4WorkshopResearch
        theaterProgress={theaterProgress}
        pointer={pointer}
        reducedMotion={reducedMotion}
        onJumpToTheaterProgress={scrollToTheaterProgress}
      />

      {/* Act V Pinned Stage (WebGL2 Stippled Particle Dissolve Wave -> Starry Cobalt Empty-Chair Contact Finale) */}
      {hasWebGL2 && !reducedMotion && <ParticleDissolveCanvas progress={dissolve} ready={theaterProgress >= 0.81} />}
      <Act5StarryContact
        theaterProgress={theaterProgress}
        reducedMotion={reducedMotion}
        onReplayAct1={() => scrollToTheaterProgress(0)}
      />

      {/* Persistent pear.no-faithful Architectural Ruler & Sunflower Emblem HUD (Blue -> Parchment -> Blue) */}
      <ArchitecturalHud
        theaterProgress={theaterProgress}
        theaterPercent={theaterPercent}
        actMarker={actMarker}
        showSplitGuide={showSplitGuide}
        reducedMotion={reducedMotion}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((prev) => !prev)}
        onNavigateTheaterProgress={scrollToTheaterProgress}
        onOpenContactPreview={() => scrollToTheaterProgress(1.0)}
      />

      {/* Chapter Jump Index Drawer */}
      <ChapterDrawer
        open={menuOpen}
        theaterProgress={theaterProgress}
        onClose={() => setMenuOpen(false)}
        onSelectTheaterProgress={scrollToTheaterProgress}
      />

      {/* Portfolio Case Study Inspection Modal (Act II) */}
      <WorkInspectModal
        work={selectedWork}
        origin={workOrigin.current}
        reducedMotion={reducedMotion}
        onClose={() => setSelectedWork(null)}
        onSelectWork={setSelectedWork}
        allWorks={PORTFOLIO_COLLECTION}
      />

    </div>
  );
};

export default App;
