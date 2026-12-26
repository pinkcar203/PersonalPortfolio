/**
 * A small version of the rep counter idea from Fitness Companion: smooth the joint angle,
 * then count with a state machine that has two thresholds. Written for this page.
 */
export const STRAIGHT = 165;
export const BENT = 40;
/** A rep needs the arm to open past OPEN and then close past CLOSED. */
export const OPEN = 135;
export const CLOSED = 70;
export const HALFWAY = (OPEN + CLOSED) / 2;
const SMOOTHING = 0.24;

export type Counter = {
  raw: number;
  smooth: number;
  phase: "open" | "closed";
  reps: number;
  /** What you get by counting each time the raw angle crosses halfway. */
  naive: number;
};

export const newCounter = (angle = STRAIGHT): Counter => ({ raw: angle, smooth: angle, phase: "open", reps: 0, naive: 0 });

export function read(c: Counter, raw: number): Counter {
  const smooth = c.smooth + (raw - c.smooth) * SMOOTHING;
  let { phase, reps } = c;
  if (phase === "open" && smooth < CLOSED) {
    phase = "closed";
    reps++;
  } else if (phase === "closed" && smooth > OPEN) phase = "open";
  const naive = c.naive + (c.raw >= HALFWAY && raw < HALFWAY ? 1 : 0);
  return { raw, smooth, phase, reps, naive };
}

/** Roughly normal noise, in degrees. */
export const shake = (size: number, random = Math.random) => (random() + random() + random() - 1.5) * size;

/** One slow lift and lower, for t from 0 to 1. */
export const lift = (t: number) => STRAIGHT + (BENT - STRAIGHT) * (0.5 - 0.5 * Math.cos(t * Math.PI * 2));
