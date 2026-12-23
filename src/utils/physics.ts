/**
 * Scroll-driven domino choreography and pendulum/tremor physics
 * for The Yellow House theatrical scroll engine (Act I -> Act II).
 */

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function rangeProgress(value: number, start: number, end: number): number {
  if (end === start) return value >= end ? 1 : 0;
  return clamp01((value - start) / (end - start));
}

export function smoothstep(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Subtle organic Mistral harmonic resonance for real objects hanging on walls.
 * Driven by 3 incommensurate frequencies with natural gust decay.
 */
export function mistralOscillation(
  timeSec: number,
  intensity: number,
  seed: number
): { dx: number; dy: number; rot: number } {
  if (intensity <= 0.001) {
    return { dx: 0, dy: 0, rot: 0 };
  }
  const gust = 0.62 + 0.38 * Math.sin(timeSec * 1.9 + seed * 1.7);
  const amp = intensity * gust;
  const h1 = Math.sin(timeSec * 7.8 + seed * 2.3);
  const h2 = Math.sin(timeSec * 13.4 + seed * 4.1) * 0.48;
  const h3 = Math.cos(timeSec * 19.6 + seed * 0.9) * 0.22;
  const combined = h1 + h2 + h3;

  return {
    dx: combined * 1.35 * amp,
    dy: (Math.cos(timeSec * 10.1 + seed) * 0.65 + h2 * 0.3) * 0.85 * amp,
    rot: (h1 * 1.15 + h2 * 0.55 + h3 * 0.25) * 1.85 * amp,
  };
}

export const RELEASE = 0.142;
export const IMPACT = 0.212;
export const SETTLED = 0.289;
export const GALLERY_HANDOFF_START = 0.325;
export const GALLERY_HANDOFF_END = 0.345;

// Accelerate from the hook. The camera tracks part of the fall, easing
// into the slower time scale used for the moment of contact.
export function dropTravel(p: number) {
  const t = rangeProgress(p, RELEASE, IMPACT);
  return t*t*(2.08-1.08*t);
}

export function chainTime(p: number) {
  const t = rangeProgress(p, IMPACT, SETTLED);
  // Integrate a linear ramp from 18% speed, then run at cruise speed.
  const ramp = .24, start = .18;
  const speed = (1 - .5*ramp*start)/(1-.5*ramp);
  return t < ramp ? t*(start+.5*(speed-start)*t/ramp) : 1-(1-t)*speed;
}

// Integrate a damped angular displacement after the left hook slips.
// Both angle and angular velocity start at zero.
export function wireSlip(t: number) {
  return -15 * (1 - Math.exp(-2.8*t) * (Math.cos(7*t) + 0.4 * Math.sin(7*t)));
}
