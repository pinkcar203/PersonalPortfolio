import { describe, expect, it } from "vitest";
import { START, ZONES, buildCity } from "../../lib/city/layout";
import { PLAYER_RADIUS, WALK_SPEED, WORLD_LIMIT, cameraDistance, findPath, hitBox, pushOut, stepPlayer, zoneAt, type Box, type Player } from "../../lib/city/sim";

const start: Player = { x: 0, z: 0, yaw: 0, speed: 0, camYaw: 0 };
const walk = (p: Player, input: { x: number; y: number }, seconds: number, boxes: Box[] = []) => {
  for (let i = 0; i < seconds * 60; i++) p = stepPlayer(p, input, null, boxes, 1 / 60);
  return p;
};
const inside = (p: { x: number; z: number }, b: Box) => Math.abs(p.x - b.x) < b.hx && Math.abs(p.z - b.z) < b.hz;

describe("walking", () => {
  it("goes away from the camera on forward, and right on right", () => {
    expect(walk(start, { x: 0, y: 1 }, 1).z).toBeLessThan(-5);
    expect(walk(start, { x: 1, y: 0 }, 0.3).x).toBeGreaterThan(0.5);
  });
  it("turns the walker to face where it is going", () => {
    expect(Math.cos(walk(start, { x: 0, y: -1 }, 1).yaw)).toBeCloseTo(-1, 1);
  });
  it("is no faster on the diagonal", () => {
    expect(walk(start, { x: 1, y: 1 }, 1).speed).toBeLessThanOrEqual(WALK_SPEED + 0.01);
  });
  it("stops when the keys are released", () => {
    const p = walk(walk(start, { x: 0, y: 1 }, 1), { x: 0, y: 0 }, 1);
    expect(p.speed).toBe(0);
  });
  it("covers the same ground at any frame rate", () => {
    let slow = start;
    for (let i = 0; i < 40; i++) slow = stepPlayer(slow, { x: 0, y: 1 }, null, [], 1 / 20);
    expect(slow.z).toBeCloseTo(walk(start, { x: 0, y: 1 }, 2).z, 0);
  });
});

describe("collision", () => {
  const wall: Box = { x: 0, z: -5, hx: 3, hz: 1, h: 10 };
  it("stops at a wall", () => {
    expect(walk(start, { x: 0, y: 1 }, 3, [wall]).z).toBeCloseTo(-4 + PLAYER_RADIUS, 1);
  });
  it("keeps the walker inside the city", () => {
    expect(pushOut({ x: 999, z: -999 }, [])).toEqual({ x: WORLD_LIMIT, z: -WORLD_LIMIT });
  });
  it("finds where a line enters a box, and misses when it should", () => {
    expect(hitBox({ x: 0, z: 0 }, { x: 0, z: -8 }, wall)).toBeCloseTo(0.5);
    expect(hitBox({ x: 9, z: 0 }, { x: 9, z: -8 }, wall)).toBeNull();
  });
  it("brings the camera in front of a building behind the walker", () => {
    const behind: Box = { x: 0, z: 5, hx: 3, hz: 1, h: 10 };
    expect(cameraDistance({ x: 0, z: 0 }, 0, 8, 3, [behind])).toBeLessThan(4);
    expect(cameraDistance({ x: 0, z: 0 }, 0, 8, 3, [{ ...behind, h: 1 }])).toBe(8);
  });
});

describe("the city plan", () => {
  const { colliders, tiers } = buildCity();
  it("is the same on every visit", () => expect(buildCity().tiers).toEqual(tiers));
  it("starts the walker in the open, outside every zone", () => {
    expect(pushOut(START, colliders)).toEqual(START);
    expect(zoneAt(START, ZONES)).toBeNull();
  });
  it.each(ZONES)("has a walkable route to $label", (zone) => {
    const path = findPath(START, zone, colliders);
    expect(path.length).toBeGreaterThan(0);
    let p: Player = { ...start, ...START };
    for (const stop of path)
      for (let i = 0; i < 1200 && Math.hypot(p.x - stop.x, p.z - stop.z) > 0.35; i++) {
        p = stepPlayer(p, { x: 0, y: 0 }, stop, colliders, 1 / 60);
        expect(colliders.some((b) => inside(p, b))).toBe(false);
      }
    expect(zoneAt(p, ZONES)?.id).toBe(zone.id);
  });
  it("gives up on a spot inside a building", () => {
    expect(findPath(START, colliders[0], colliders)).toEqual([]);
  });
});
