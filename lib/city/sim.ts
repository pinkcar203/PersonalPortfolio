/** Movement, collision, zones, camera and pathfinding. No rendering here, so it can be unit tested. */

export type Vec2 = { x: number; z: number };
/** Axis-aligned box on the ground: centre, half sizes and height. */
export type Box = { x: number; z: number; hx: number; hz: number; h: number };
export type Zone = Vec2 & { id: string; r: number };
export type Player = Vec2 & { yaw: number; speed: number; camYaw: number };

export const PLAYER_RADIUS = 0.45;
export const WALK_SPEED = 7.5;
export const WORLD_LIMIT = 56;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Frame-rate independent smoothing. */
export const damp = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

export function dampAngle(from: number, to: number, rate: number, dt: number) {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + diff * (1 - Math.exp(-rate * dt));
}

/** Yaw 0 faces -z, which matches rotation.y in Three.js. */
export const forward = (yaw: number): Vec2 => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });

/** Push a circle out of every box it overlaps. */
export function pushOut(p: Vec2, boxes: Box[], r = PLAYER_RADIUS): Vec2 {
  let { x, z } = p;
  for (const b of boxes) {
    const dx = x - b.x;
    const dz = z - b.z;
    const ox = b.hx + r - Math.abs(dx);
    const oz = b.hz + r - Math.abs(dz);
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) x += dx < 0 ? -ox : ox;
    else z += dz < 0 ? -oz : oz;
  }
  return { x: clamp(x, -WORLD_LIMIT, WORLD_LIMIT), z: clamp(z, -WORLD_LIMIT, WORLD_LIMIT) };
}

/**
 * Advance the player. `input` is a stick: x is right, y is forward, both relative to the camera.
 * With no input the player walks toward `target`, if there is one.
 */
export function stepPlayer(
  p: Player,
  input: { x: number; y: number },
  target: Vec2 | null,
  boxes: Box[],
  dt: number,
): Player {
  let dx = 0;
  let dz = 0;
  let camYaw = p.camYaw;
  const size = Math.hypot(input.x, input.y);

  if (size > 0.08) {
    const k = Math.min(1, size) / size;
    const f = forward(camYaw);
    dx = (f.x * input.y - f.z * input.x) * k;
    dz = (f.z * input.y + f.x * input.x) * k;
    camYaw -= input.x * k * 1.5 * dt;
  } else if (target) {
    const tx = target.x - p.x;
    const tz = target.z - p.z;
    const d = Math.hypot(tx, tz) || 1;
    dx = tx / d;
    dz = tz / d;
    camYaw = dampAngle(camYaw, Math.atan2(-dx, -dz), 1.8, dt);
  }

  const push = Math.hypot(dx, dz);
  const speed = damp(p.speed, push * WALK_SPEED, 12, dt);
  const yaw = push > 0.01 ? dampAngle(p.yaw, Math.atan2(-dx, -dz), 12, dt) : p.yaw;
  if (push < 0.01) return { ...p, speed: speed < 0.02 ? 0 : speed, camYaw };

  const next = pushOut({ x: p.x + (dx / push) * speed * dt, z: p.z + (dz / push) * speed * dt }, boxes);
  return { ...next, yaw, speed, camYaw };
}

export const zoneAt = (p: Vec2, zones: Zone[]) =>
  zones.find((z) => Math.hypot(p.x - z.x, p.z - z.z) < z.r) ?? null;

/** Where along a->b (0 to 1) the line first enters the box, or null. */
export function hitBox(a: Vec2, b: Vec2, box: Box, pad = 0): number | null {
  let t0 = 0;
  let t1 = 1;
  for (const [o, d, c, h] of [
    [a.x, b.x - a.x, box.x, box.hx + pad],
    [a.z, b.z - a.z, box.z, box.hz + pad],
  ]) {
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(o - c) >= h) return null;
      continue;
    }
    const near = (c - Math.sign(d) * h - o) / d;
    const far = (c + Math.sign(d) * h - o) / d;
    t0 = Math.max(t0, near);
    t1 = Math.min(t1, far);
  }
  return t0 < t1 ? t0 : null;
}

/** How far back the camera can sit before a building taller than it gets in the way. */
export function cameraDistance(p: Vec2, yaw: number, want: number, height: number, boxes: Box[]) {
  const f = forward(yaw);
  const end = { x: p.x - f.x * want, z: p.z - f.z * want };
  let t = 1;
  for (const b of boxes) {
    if (b.h < height * 0.6) continue;
    const hit = hitBox(p, end, b, 0.35);
    if (hit !== null) t = Math.min(t, hit);
  }
  return Math.max(1.6, want * t);
}

const SPAN = WORLD_LIMIT * 2 + 1;
const cell = (v: number) => clamp(Math.round(v) + WORLD_LIMIT, 0, SPAN - 1);

/** Breadth-first search on a 1-unit grid, then straightened. Returns waypoints, or [] if unreachable. */
export function findPath(from: Vec2, to: Vec2, boxes: Box[]): Vec2[] {
  const pad = PLAYER_RADIUS + 0.1;
  const blocked = new Uint8Array(SPAN * SPAN);
  for (const b of boxes) {
    const x1 = Math.ceil(b.x - b.hx - pad + WORLD_LIMIT);
    const x2 = Math.floor(b.x + b.hx + pad + WORLD_LIMIT);
    const z1 = Math.ceil(b.z - b.hz - pad + WORLD_LIMIT);
    const z2 = Math.floor(b.z + b.hz + pad + WORLD_LIMIT);
    for (let z = Math.max(0, z1); z <= Math.min(SPAN - 1, z2); z++)
      for (let x = Math.max(0, x1); x <= Math.min(SPAN - 1, x2); x++) blocked[z * SPAN + x] = 1;
  }

  const start = cell(from.z) * SPAN + cell(from.x);
  const goal = cell(to.z) * SPAN + cell(to.x);
  if (blocked[goal]) return [];
  const came = new Int32Array(SPAN * SPAN).fill(-1);
  came[start] = start;
  const queue = [start];
  for (let i = 0; i < queue.length && came[goal] < 0; i++) {
    const c = queue[i];
    const x = c % SPAN;
    const next = [c - SPAN, c + SPAN, x > 0 ? c - 1 : -1, x < SPAN - 1 ? c + 1 : -1];
    for (const n of next) {
      if (n < 0 || n >= came.length || came[n] >= 0 || blocked[n]) continue;
      came[n] = c;
      queue.push(n);
    }
  }
  if (came[goal] < 0) return [];

  const cells: Vec2[] = [];
  for (let c = goal; c !== start; c = came[c])
    cells.push({ x: (c % SPAN) - WORLD_LIMIT, z: Math.floor(c / SPAN) - WORLD_LIMIT });
  cells.reverse();

  const path: Vec2[] = [];
  let at = from;
  for (let i = 0; i < cells.length; ) {
    let far = i;
    for (let j = cells.length - 1; j > i; j--) {
      if (!boxes.some((b) => hitBox(at, cells[j], b, pad - 0.02) !== null)) {
        far = j;
        break;
      }
    }
    at = cells[far];
    path.push(at);
    i = far + 1;
  }
  return path;
}
