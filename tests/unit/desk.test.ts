import { describe, expect, it } from "vitest";
import { sections } from "../../data/desk";
import { distance } from "../../lib/chrome";
import { INK, icons, rows, type IconName } from "../../lib/icons";

describe("pixel icons", () => {
  it.each(Object.keys(icons) as IconName[])("%s is a 16×16 drawing in known colours", (name) => {
    expect(rows(name).map((r) => r.length)).toEqual(Array(16).fill(16));
    expect([...rows(name).join("")].filter((c) => c !== "." && !INK[c])).toEqual([]);
  });
  it("gives every window an icon", () => expect(sections.every((s) => s.icon in icons)).toBe(true));
});

describe("chrome distance field", () => {
  it("matches a brute-force search", () => {
    const w = 13;
    const h = 9;
    const inside = Uint8Array.from({ length: w * h }, (_, i) => ((i * 7) % 11 < 4 ? 1 : 0));
    const got = distance(inside, w, h, 1);
    for (let i = 0; i < w * h; i++) {
      let best = Infinity;
      for (let j = 0; j < w * h; j++) if (inside[j]) best = Math.min(best, Math.hypot((i % w) - (j % w), Math.floor(i / w) - Math.floor(j / w)));
      expect(got[i]).toBeCloseTo(best, 4);
    }
  });
});
