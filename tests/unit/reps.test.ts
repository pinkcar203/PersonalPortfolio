import { describe, expect, it } from "vitest";
import { BENT, STRAIGHT, lift, newCounter, read, shake } from "../../lib/reps";

/** Repeatable random numbers, so a failing test fails every time. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const session = (reps: number, noise: number, seed = 1) => {
  const random = seeded(seed);
  let c = newCounter();
  for (let r = 0; r < reps; r++) for (let i = 0; i < 78; i++) c = read(c, lift(i / 78) + shake(noise, random));
  return c;
};

describe("rep counter", () => {
  it("lifts from straight to bent and back", () => {
    expect(lift(0)).toBe(STRAIGHT);
    expect(lift(0.5)).toBeCloseTo(BENT);
    expect(lift(1)).toBeCloseTo(STRAIGHT);
  });
  it("counts clean reps", () => expect(session(5, 0)).toMatchObject({ reps: 5, naive: 5 }));
  it("stays right on a shaky signal, where the raw signal overcounts", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const c = session(5, 34, seed);
      expect(c.reps).toBe(5);
      expect(c.naive).toBeGreaterThan(5);
    }
  });
  it("ignores half reps", () => {
    let c = newCounter();
    for (let i = 0; i < 300; i++) c = read(c, 130 + 30 * Math.cos(i / 12));
    expect(c.reps).toBe(0);
  });
});
