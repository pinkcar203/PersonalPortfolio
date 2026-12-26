/** The city plan: a road every 20 units, with a 14 unit block between roads. */
import type { Box, Zone } from "./sim";

export type CityZone = Zone & { label: string; side: -1 | 1 };

/** Four stops along the main avenue, in reading order as you walk forward. */
export const ZONES: CityZone[] = [
  { id: "story", label: "Story", x: -6.5, z: -10, r: 4, side: -1 },
  { id: "projects", label: "Projects", x: 6.5, z: -10, r: 4, side: 1 },
  { id: "notes", label: "Notes", x: -6.5, z: -31, r: 4, side: -1 },
  { id: "contact", label: "Contact", x: 6.5, z: -31, r: 4, side: 1 },
];

export const START = { x: 0, z: 9 };
export const RAIL_Z = -20.5;

/** Landmarks sit behind their zone marker, away from the avenue. */
export const landmarkOf = (z: CityZone) => ({ x: z.side * 12.5, z: z.z });

export type Tier = Box & { y: number; tone: number };

export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isPlaza = (x: number, z: number) => Math.abs(x) === 10 && (z === -10 || z === -30 || z === 10);

export function buildCity(seed = 26) {
  const rnd = seeded(seed);
  const tiers: Tier[] = [];
  const colliders: Box[] = [];

  const tower = (x: number, z: number, w: number, d: number, h: number, solid: boolean) => {
    const steps = h > 12 ? 2 + Math.floor(rnd() * 2) : 1;
    let y = 0;
    let k = 1;
    const tone = rnd();
    for (let i = 0; i < steps; i++) {
      const part = i === steps - 1 ? h - y : h * (0.42 + rnd() * 0.2) * (i ? 0.6 : 1);
      tiers.push({ x, z, hx: (w * k) / 2, hz: (d * k) / 2, h: part, y, tone });
      y += part;
      k *= 0.72;
    }
    if (solid) colliders.push({ x, z, hx: w / 2, hz: d / 2, h });
  };

  for (let bx = -50; bx <= 50; bx += 20) {
    for (let bz = -50; bz <= 50; bz += 20) {
      if (isPlaza(bx, bz)) continue;
      const reach = 4 + Math.min(12, Math.abs(bx) * 0.15 + Math.max(0, -bz) * 0.08);
      if (rnd() < 0.3) {
        tower(bx, bz, 10 + rnd() * 2, 10 + rnd() * 2, reach + 3 + rnd() * 6, true);
        continue;
      }
      for (const ox of [-3.6, 3.6])
        for (const oz of [-3.6, 3.6])
          tower(bx + ox, bz + oz, 5 + rnd() * 1.4, 5 + rnd() * 1.4, reach * (0.55 + rnd() * 0.9), true);
    }
  }

  // A skyline outside the walkable area, so the streets never end in nothing.
  for (let i = 0; i < 74; i++) {
    const a = (i / 74) * Math.PI * 2;
    const r = 76 + rnd() * 30;
    const w = 7 + rnd() * 9;
    tower(Math.cos(a) * r, Math.sin(a) * r, w, w, 9 + rnd() * 17, false);
  }

  for (const z of ZONES) colliders.push({ ...landmarkOf(z), hx: 2.7, hz: 2.7, h: 4 });
  for (const x of [-34, -14, 14, 34]) colliders.push({ x, z: RAIL_Z, hx: 0.5, hz: 0.5, h: 6 });

  return { tiers, colliders };
}
