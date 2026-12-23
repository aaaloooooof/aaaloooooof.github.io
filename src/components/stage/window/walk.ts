import type Lenis from 'lenis';
import { smoothstep } from '../../../utils/physics';
import { AT_WINDOW, DEPART, GALLERY_STOP, JOURNEY, LABEL_START, UNFOLD, WALK_START } from './paintings.js';

export const REPLAY_START = .084;

export function playWalk(lenis: Lenis, range: number, start: number) {
  const duration = Math.max(0, WALK_START - start) * 36 + (GALLERY_STOP - Math.max(start, WALK_START)) * 43;
  const accel = .1, decel = .16, rate = 1 / (1 - accel / 2 - decel / 2);
  lenis.scrollTo(GALLERY_STOP * range, {
    duration,
    easing: t => t < accel ? rate * t * t / (2 * accel)
      : t < 1 - decel ? rate * (t - accel / 2)
      : 1 - rate * (1 - t) ** 2 / (2 * decel),
  });
}

// Finish the reveal or the exit if scrolling stops between two readable views.
const transitions = [
  { after: UNFOLD, until: LABEL_START + .012, back: AT_WINDOW + .009, forward: GALLERY_STOP },
  { after: DEPART, until: JOURNEY + .018, back: GALLERY_STOP, forward: .428 },
];

export function watchWalk(lenis: Lenis) {
  let lastInput = 0;
  let touching = false;
  let direction = 1;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const input = (event: Event) => {
    if (event.type === 'touchstart') touching = true;
    if (event.type === 'touchend' || event.type === 'touchcancel') touching = false;
    if (event instanceof KeyboardEvent && !['PageDown','PageUp','ArrowUp','ArrowDown',' '].includes(event.key)) return;
    lastInput = performance.now();
  };
  for (const event of ['wheel','keydown','touchstart','touchmove','touchend','touchcancel']) {
    window.addEventListener(event, input, { passive: true, signal: events.signal });
  }
  return {
    update(time: number, progress: number) {
      if (!lastInput) return;
      if (lenis.velocity) direction = Math.sign(lenis.velocity);
      if (touching || time - lastInput < 170 || Math.abs(lenis.velocity) > 1.2) return;
      lastInput = 0;
      if (lenis.isStopped || media.matches) return;
      const step = transitions.find(s => progress > s.after + .0007 && progress < s.until - .0002);
      if (!step) return;
      const target = direction > 0 ? step.forward : step.back;
      lenis.scrollTo(target * lenis.limit, {duration: .9 + 30 * Math.abs(target - progress), easing: smoothstep});
    },
    dispose: () => events.abort(),
  };
}
