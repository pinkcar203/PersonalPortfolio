import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { RAIL_Z, START, ZONES, buildCity, landmarkOf, seeded } from "./layout";
import {
  cameraDistance, damp, findPath, forward, stepPlayer, zoneAt,
  type Player, type Vec2,
} from "./sim";

/** Cyber Lilac at night (work). Butter, sky and burgundy in the lens (off the clock). */
const NIGHT = { bg: "#120E24", panel: "#2E1065", accent: "#C4B5FD", highlight: "#67E8F9" };
const DAY = { sky: "#A8D4F9", butter: "#FCEA5C", burgundy: "#590A1C", cream: "#FFF9DC" };

const MOON = [58, 47, -150] as const;

export type CityOptions = {
  canvas: HTMLCanvasElement;
  small: boolean;
  still: boolean;
  onZone: (id: string | null) => void;
  onMoved: () => void;
  /** Right and bottom edge of the intro text, which the resting lens stays clear of. */
  textEdge: () => { right: number; bottom: number };
  /** Called every frame with the lens circle in CSS pixels. */
  onLens: (x: number, y: number, r: number) => void;
  /** Called every frame with each label's position, or null when it is out of view. */
  onLabel: (id: string, at: { x: number; y: number } | null) => void;
};
export type City = ReturnType<typeof createCity>;

type Skin = { night: THREE.Material; day: THREE.Material };
type Place = { p: [number, number, number]; s: [number, number, number]; ry?: number; rz?: number; night: THREE.ColorRepresentation; day: THREE.ColorRepresentation };

const LensShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tDay: { value: null as THREE.Texture | null },
    size: { value: new THREE.Vector2(1, 1) },
    centre: { value: new THREE.Vector2() },
    radius: { value: 0 },
    rim: { value: new THREE.Color(DAY.cream) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D tDay; uniform vec2 size; uniform vec2 centre; uniform float radius; uniform vec3 rim;
    varying vec2 vUv;
    void main(){
      float d = distance(vUv * size, centre) - radius;
      vec4 night = texture2D(tDiffuse, vUv);
      vec4 day = texture2D(tDay, vUv);
      vec4 c = mix(day, night, smoothstep(-0.75, 0.75, d));
      float ring = (1.0 - smoothstep(1.0, 2.5, abs(d + 2.0))) * step(1.0, radius);
      gl_FragColor = vec4(mix(c.rgb, rim, ring), 1.0);
    }`,
};

export function createCity(o: CityOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const fog = new THREE.Fog(NIGHT.bg, 26, 135);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 260);

  /* Two looks, one scene: every mesh keeps a night skin and a day skin, swapped between renders. */
  const swaps: ((day: boolean) => void)[] = [];
  const lit = (night: THREE.ColorRepresentation, day: THREE.ColorRepresentation): Skin => ({
    night: new THREE.MeshStandardMaterial({ color: night, roughness: 0.75, flatShading: true }),
    day: new THREE.MeshStandardMaterial({ color: day, roughness: 0.9, flatShading: true }),
  });
  const glow = (night: THREE.ColorRepresentation, day: THREE.ColorRepresentation, boost = 1.5): Skin => ({
    night: new THREE.MeshBasicMaterial({ color: new THREE.Color(night).multiplyScalar(boost) }),
    day: new THREE.MeshStandardMaterial({ color: day, roughness: 0.9 }),
  });

  const add = (geo: THREE.BufferGeometry, skin: Skin, parent: THREE.Object3D = scene, shadow = true) => {
    const mesh = new THREE.Mesh(geo, skin.night);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    swaps.push((day) => (mesh.material = day ? skin.day : skin.night));
    parent.add(mesh);
    return mesh;
  };
  const only = (thing: THREE.Object3D, when: "day" | "night") => {
    thing.visible = when === "night";
    swaps.push((day) => (thing.visible = day === (when === "day")));
    return thing;
  };

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const EU = new THREE.Euler();
  const V = new THREE.Vector3();
  const S = new THREE.Vector3();
  const instanced = (geo: THREE.BufferGeometry, skin: Skin, places: Place[], shadow = true) => {
    const mesh = new THREE.InstancedMesh(geo, skin.night, places.length);
    const paint = (key: "night" | "day") => {
      const a = new Float32Array(places.length * 3);
      const c = new THREE.Color();
      places.forEach((pl, i) => c.set(pl[key]).toArray(a, i * 3));
      return new THREE.InstancedBufferAttribute(a, 3);
    };
    const night = paint("night");
    const day = paint("day");
    places.forEach((pl, i) => {
      Q.setFromEuler(EU.set(0, pl.ry ?? 0, pl.rz ?? 0));
      mesh.setMatrixAt(i, M.compose(V.set(...pl.p), Q, S.set(...pl.s)));
    });
    mesh.instanceColor = night;
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    mesh.frustumCulled = false;
    swaps.push((d) => {
      mesh.instanceColor = d ? day : night;
      mesh.material = d ? skin.day : skin.night;
    });
    scene.add(mesh);
    return mesh;
  };

  /* Light */
  const hemi = new THREE.HemisphereLight("#A893FF", "#2A1558", 2.1);
  const sun = new THREE.DirectionalLight("#D9CCFF", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(o.small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 130 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun, sun.target);
  const nightBg = new THREE.Color(NIGHT.bg);
  const daySky = new THREE.Color(DAY.sky);
  swaps.push((day) => {
    scene.background = day ? daySky : nightBg;
    fog.color.set(day ? DAY.sky : NIGHT.bg);
    fog.near = day ? 50 : 26;
    fog.far = day ? 190 : 135;
    hemi.color.set(day ? "#FFFFFF" : "#A893FF");
    hemi.groundColor.set(day ? "#E9C98A" : "#2A1558");
    hemi.intensity = day ? 1.55 : 2.1;
    sun.color.set(day ? "#FFF3C9" : "#D9CCFF");
    sun.intensity = day ? 2 : 2.6;
  });

  /* City */
  const { tiers, colliders } = buildCity();
  const rnd = seeded(7);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const white = lit("#ffffff", "#ffffff");
  const white2 = glow("#ffffff", "#ffffff", 1.35);
  const nightWalls = ["#3A1F78", "#2E1065", "#46298C", "#33206B", "#513599"];
  const dayWalls = [DAY.butter, "#FFF1A0", DAY.cream, "#F6D94A", "#D8ECFD", "#8E2B42"];

  add(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), lit("#1B1337", "#F2D9A2")).castShadow = false;
  const slabs: Place[] = [];
  for (let x = -50; x <= 50; x += 20)
    for (let z = -50; z <= 50; z += 20)
      slabs.push({ p: [x, 0.02, z], s: [14.4, 0.22, 14.4], night: "#2A1C55", day: DAY.cream });
  instanced(box, white, slabs);

  const marks: Place[] = [];
  for (let r = -40; r <= 40; r += 20)
    for (let t = -58; t <= 58; t += 4) {
      if (Math.abs(((t + 70) % 20) - 10) > 7) continue;
      marks.push({ p: [r, 0.02, t], s: [0.14, 0.02, 1.5], night: "#7C68C9", day: "#FFFFFF" });
      marks.push({ p: [t, 0.02, r], s: [1.5, 0.02, 0.14], night: "#7C68C9", day: "#FFFFFF" });
    }
  instanced(box, white, marks, false);

  const walls: Place[] = [];
  const roofs: Place[] = [];
  const windows: Place[] = [];
  for (const t of tiers) {
    const day = dayWalls[Math.floor(t.tone * dayWalls.length)];
    walls.push({ p: [t.x, t.y + t.h / 2, t.z], s: [t.hx * 2, t.h, t.hz * 2], night: nightWalls[Math.floor(t.tone * nightWalls.length)], day });
    if (rnd() < 0.3) {
      const c = rnd() < 0.35 ? NIGHT.highlight : NIGHT.accent;
      for (const [x, z, sx, sz] of [[t.x, t.z + t.hz, t.hx * 2, 0.1], [t.x, t.z - t.hz, t.hx * 2, 0.1], [t.x + t.hx, t.z, 0.1, t.hz * 2], [t.x - t.hx, t.z, 0.1, t.hz * 2]])
        roofs.push({ p: [x, t.y + t.h, z], s: [sx + 0.1, 0.12, sz + 0.1], night: c, day: DAY.burgundy });
    }
    const far = Math.hypot(t.x, t.z) > 70;
    const gap = far ? 2.4 : o.small ? 1.7 : 1.25;
    const warm = day === "#8E2B42" ? DAY.butter : DAY.burgundy;
    for (const side of [0, 1, 2, 3]) {
      const alongX = side < 2;
      const sign = side % 2 ? -1 : 1;
      const wide = alongX ? t.hx : t.hz;
      if (far && (alongX ? sign * t.z > 0 : sign * t.x > 0)) continue;
      const cols = Math.floor((wide * 2 - 0.7) / gap);
      const rows = Math.floor((t.h - 1) / (gap * 1.15));
      for (let c = 0; c < cols; c++)
        for (let r = 0; r < rows; r++) {
          const on = rnd();
          if (on < 0.16) continue;
          const u = (c - (cols - 1) / 2) * gap;
          windows.push({
            p: [t.x + (alongX ? u : sign * (t.hx + 0.03)), t.y + 1 + (r + 0.35) * gap * 1.15, t.z + (alongX ? sign * (t.hz + 0.03) : u)],
            s: [gap * 0.5, gap * 0.62, 1],
            ry: alongX ? (sign > 0 ? 0 : Math.PI) : (sign * Math.PI) / 2,
            night: on < 0.62 ? "#24134F" : on < 0.9 ? "#A78BFA" : on < 0.97 ? NIGHT.highlight : "#F5F0FF",
            day: warm,
          });
        }
    }
  }
  instanced(box, white, walls);
  instanced(box, white2, roofs, false);
  instanced(new THREE.PlaneGeometry(1, 1), white2, windows, false);

  /* Street furniture */
  const poles: Place[] = [];
  const lamps: Place[] = [];
  const crowns: Place[] = [];
  for (let z = -56; z <= 40; z += 8)
    for (const x of [-3.7, 3.7]) {
      if (Math.abs(z - RAIL_Z) < 3 || Math.abs(z) < 2) continue;
      poles.push({ p: [x, 1.6, z], s: [0.1, 3.2, 0.1], night: "#5B46A8", day: DAY.burgundy });
      lamps.push({ p: [x - Math.sign(x) * 0.35, 3.2, z], s: [0.8, 0.12, 0.22], night: "#E9E2FF", day: DAY.cream });
    }
  for (const cz of [10, -10, -30])
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = side * (cz === 10 ? 5.2 + (i % 3) * 4.3 : 15.9);
        const z = cz === 10 ? 5 + Math.floor(i / 3) * 4.6 : cz - 5.6 + i * 1.9;
        const h = 1.6 + rnd() * 1.5;
        poles.push({ p: [x, 0.5, z], s: [0.18, 1, 0.18], night: "#4B348F", day: "#8E5A3A" });
        crowns.push({ p: [x, 0.8 + h / 2, z], s: [0.8 + rnd() * 0.4, h, 0.8 + rnd() * 0.4], ry: rnd() * 3, night: rnd() < 0.3 ? "#3F8FA8" : "#7F63D6", day: rnd() < 0.5 ? "#8FBF7F" : "#B7D989" });
      }
  instanced(box, white, poles);
  instanced(box, white2, lamps, false);
  instanced(new THREE.ConeGeometry(1, 1, 6), white, crowns);

  /* Elevated line and its train */
  const rail: Place[] = [{ p: [0, 6.1, RAIL_Z], s: [300, 0.4, 0.9], night: "#5A3FB0", day: DAY.cream }];
  for (let x = -154; x <= 154; x += 20) rail.push({ p: [x, 3, RAIL_Z], s: [0.8, 6, 0.8], night: "#46298C", day: DAY.cream });
  instanced(box, white, rail);
  const train = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const car = add(box, lit("#D9CFFF", "#8E2B42"), train);
    car.scale.set(5.2, 1.5, 1.35);
    car.position.set(i * 5.5, 7.05, RAIL_Z);
    const band = add(box, glow(NIGHT.highlight, DAY.butter, 1.3), train, false);
    band.scale.set(4.6, 0.42, 1.4);
    band.position.set(i * 5.5, 7.3, RAIL_Z);
  }
  scene.add(train);

  /* Flying traffic */
  const cars = Array.from({ length: o.small ? 8 : 16 }, (_, i) => {
    const g = new THREE.Group();
    const body = add(box, lit("#8E77E8", i % 2 ? DAY.butter : "#FFFFFF"), g);
    body.scale.set(0.8, 0.35, 1.9);
    const tail = add(box, glow(i % 3 ? NIGHT.highlight : NIGHT.accent, DAY.burgundy, 1.8), g, false);
    tail.scale.set(0.7, 0.1, 0.1);
    tail.position.z = 0.98;
    scene.add(g);
    return { g, lane: [-41, -21, -1.7, 1.7, 21, 41][i % 6], y: 10 + (i % 4) * 2.4, speed: 7 + rnd() * 6, at: rnd() * 180 };
  });

  /* Landmarks */
  const spin: ((t: number) => void)[] = [];
  const at = (i: number) => {
    const g = new THREE.Group();
    const { x, z } = landmarkOf(ZONES[i]);
    g.position.set(x, 0.12, z);
    g.rotation.y = -ZONES[i].side * 0.55;
    scene.add(g);
    return g;
  };
  const bit = (g: THREE.Object3D, geo: THREE.BufferGeometry, skin: Skin, p: number[], s: number[], r = [0, 0, 0], shadow = true) => {
    const m = add(geo, skin, g, shadow);
    m.position.set(p[0], p[1], p[2]);
    m.scale.set(s[0], s[1], s[2]);
    m.rotation.set(r[0], r[1], r[2]);
    return m;
  };
  const hex = new THREE.CylinderGeometry(1, 1, 1, 6);
  const story = at(0);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.72;
    bit(story, hex, lit("#6D4FD0", i % 2 ? DAY.butter : "#8E2B42"), [Math.cos(a) * 1.7, 0.4 + i * 0.42, Math.sin(a) * 1.7], [0.95, 0.8 + i * 0.84, 0.95]);
    bit(story, hex, glow(i === 6 ? NIGHT.highlight : NIGHT.accent, DAY.cream, 1.2), [Math.cos(a) * 1.7, 0.84 + i * 0.84, Math.sin(a) * 1.7], [0.86, 0.08, 0.86], [0, 0, 0], false);
  }

  const gym = at(1);
  bit(gym, box, lit("#4B348F", DAY.cream), [0, 0.35, 0], [4.6, 0.7, 3]);
  const plate = new THREE.CylinderGeometry(1, 1, 1, 10).rotateZ(Math.PI / 2);
  const weight = new THREE.Group();
  gym.add(weight);
  bit(weight, plate, lit("#C4B5FD", DAY.burgundy), [0, 0, 0], [4.6, 0.24, 0.24]);
  for (const s of [-1, 1]) {
    bit(weight, plate, lit("#7B5CE0", "#8E2B42"), [s * 1.55, 0, 0], [0.62, 1.55, 1.55]);
    bit(weight, plate, glow(NIGHT.highlight, DAY.butter, 1.3), [s * 1.9, 0, 0], [0.12, 1.3, 1.3], [0, 0, 0], false);
    bit(weight, plate, lit("#9B7FF0", DAY.burgundy), [s * 2.15, 0, 0], [0.42, 1.05, 1.05]);
  }
  spin.push((t) => {
    // It does its own slow reps.
    const k = o.still ? 0.5 : 0.5 - 0.5 * Math.cos(t * 1.3);
    weight.position.y = 2.6 + k * 2.3;
    weight.rotation.z = o.still ? 0.12 : Math.sin(t * 1.3) * 0.07;
  });
  for (const s of [-1, 1]) bit(gym, box, lit("#6D4FD0", DAY.butter), [s * 0.75, 3.3, -0.9], [0.3, 6, 0.3]);

  const books = at(2);
  const covers = [["#6D4FD0", "#8E2B42"], ["#3F8FA8", DAY.butter], ["#9B7FF0", "#5E9FD6"]];
  covers.forEach(([n, d], i) => {
    const ry = [0.1, -0.22, 0.3][i];
    bit(books, box, lit(n, d), [0, 0.45 + i * 0.95, 0], [4.4 - i * 0.4, 0.9, 3.2 - i * 0.2], [0, ry, 0]);
    bit(books, box, lit("#EDE7FF", "#FFFFFF"), [0, 0.45 + i * 0.95, 0.09], [4.2 - i * 0.4, 0.62, 3.2 - i * 0.2], [0, ry, 0]);
  });
  for (const s of [-1, 1]) {
    bit(books, box, lit("#8B6CF0", DAY.burgundy), [s * 1.1, 3.75, 0], [2.4, 0.1, 2.7], [0.5, 0, s * 0.22]);
    bit(books, box, glow("#E9E2FF", "#FFFFFF", 0.95), [s * 1.08, 3.84, 0.02], [2.2, 0.1, 2.45], [0.5, 0, s * 0.22]);
  }

  const mast = at(3);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bit(mast, box, lit("#A78BFA", "#8E2B42"), [x * 0.85, 4.4, z * 0.85], [0.2, 9, 0.2], [-z * 0.16, 0, x * 0.16]);
  for (let i = 0; i < 4; i++) bit(mast, box, lit("#A78BFA", DAY.cream), [0, 1.4 + i * 1.9, 0], [3 - i * 0.6, 0.16, 3 - i * 0.6]);
  bit(mast, new THREE.IcosahedronGeometry(0.62, 1), glow(NIGHT.highlight, DAY.butter, 1.5), [0, 9.3, 0], [1, 1, 1], [0, 0, 0], false);
  const ringGeo = new THREE.TorusGeometry(1, 0.035, 6, 48).rotateX(Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const ring = bit(mast, ringGeo, glow(NIGHT.highlight, DAY.burgundy, 1.2), [0, 9.3, 0], [1, 1, 1], [0, 0, 0], false);
    spin.push((t) => ring.scale.setScalar(1 + (((o.still ? 1 : t) * 0.45 + i) % 3) * 1.15));
  }

  /* Zone markers on the ground */
  const markers = ZONES.map((z) => {
    const g = new THREE.Group();
    g.position.set(z.x, 0.16, z.z);
    add(new THREE.RingGeometry(1.75, 1.95, 48).rotateX(-Math.PI / 2), glow(NIGHT.highlight, DAY.burgundy, 1.3), g, false);
    scene.add(g);
    return g;
  });

  /* The far end of the avenue */
  const spire = new THREE.Group();
  spire.position.set(0, 0, -78);
  scene.add(spire);
  [[8, 30], [5.6, 46], [3.2, 62]].forEach(([r, h], i) => {
    bit(spire, new THREE.CylinderGeometry(r * 0.86, r, h, 8), lit(nightWalls[i + 2], [DAY.butter, DAY.cream, "#8E2B42"][i]), [0, h / 2, 0], [1, 1, 1]);
    bit(spire, new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.35, 8, 1, true), glow(i === 2 ? NIGHT.highlight : NIGHT.accent, DAY.burgundy, 1.3), [0, h, 0], [1, 1, 1], [0, 0, 0], false);
  });

  /* The moon, which is a cookie in the lens */
  const moon = new THREE.Group();
  moon.position.set(...MOON);
  scene.add(moon);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(15, 64), new THREE.MeshBasicMaterial({ color: "#CDBEFF", fog: false }));
  moon.add(only(disc, "night"));
  const cookieOf = (r: number, chips: number) => {
    const g = new THREE.Group();
    const dough = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, r * 0.28, 28), new THREE.MeshStandardMaterial({ color: "#D99A4E", roughness: 1, flatShading: true, fog: false }));
    dough.castShadow = true;
    g.add(dough);
    const chipMat = new THREE.MeshStandardMaterial({ color: DAY.burgundy, roughness: 0.7, flatShading: true, fog: false });
    for (let i = 0; i < chips; i++) {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.1), chipMat);
      const d = r * 0.82 * Math.sqrt((i + 0.4) / chips);
      c.position.set(d * Math.cos(i * 2.4), r * 0.15, d * Math.sin(i * 2.4));
      c.rotation.set(i, i * 2, 0);
      g.add(c);
    }
    return g;
  };
  const moonCookie = cookieOf(15.5, 17);
  moonCookie.rotation.set(Math.PI / 2 - 0.12, 0, 0.1);
  moon.add(only(moonCookie, "day"));

  /* Off-duty extras, only there in daylight */
  const treats = new THREE.Group();
  const dumbbell = (s: number) => {
    const g = new THREE.Group();
    const iron = new THREE.MeshStandardMaterial({ color: DAY.burgundy, roughness: 0.6, flatShading: true });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 10).rotateZ(Math.PI / 2), iron);
    g.add(bar);
    for (const x of [-1.5, -1.12, 1.12, 1.5]) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(Math.abs(x) > 1.3 ? 0.72 : 0.95, Math.abs(x) > 1.3 ? 0.72 : 0.95, 0.34, 8).rotateZ(Math.PI / 2), iron);
      plate.position.x = x;
      plate.castShadow = true;
      g.add(plate);
    }
    g.scale.setScalar(s);
    return g;
  };
  ([[-19, 1.4, -3.6, 1.5, 0.3], [9.5, 1.3, -23.7, 1.3, -0.4], [8.5, 0.95, -4, 0.9, 0.6]] as const).forEach(([x, y, z, s, r]) => {
    const d = dumbbell(s);
    d.position.set(x, y, z);
    d.rotation.y = r;
    treats.add(d);
  });
  ([[-13, 6.6, 1.2], [13, 7.2, 0], [-19, 8.6, -25]] as const).forEach(([x, y, z], i) => {
    const c = cookieOf(1.5, 10);
    c.position.set(x, y, z);
    treats.add(c);
    spin.push((t) => {
      const k = o.still ? i : t;
      c.position.y = y + Math.sin(k * 0.9 + i) * 0.35;
      c.rotation.set(1.1, k * 0.4 + i, 0);
    });
  });

  const paint = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true });
  const part = (g: THREE.Group, geo: THREE.BufferGeometry, color: string, p: number[], s: number[] = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, paint(color));
    m.position.set(p[0], p[1], p[2]);
    m.scale.set(s[0], s[1], s[2]);
    g.add(m);
  };
  const plane = new THREE.Group();
  part(plane, new THREE.CapsuleGeometry(0.62, 4.6, 4, 10).rotateZ(Math.PI / 2), "#FFFFFF", [0, 0, 0]);
  part(plane, box, DAY.burgundy, [0.2, -0.1, 0], [1.3, 0.14, 7.4]);
  part(plane, box, DAY.burgundy, [-2.6, 0.2, 0], [0.7, 0.12, 2.6]);
  part(plane, box, DAY.butter, [-2.65, 0.95, 0], [0.8, 1.5, 0.14]);
  treats.add(plane);
  spin.push((t) => {
    // Crosses the sky above the avenue, left to right.
    const k = o.still ? 0.62 : ((t * 0.045 + 0.45) % 1);
    plane.position.set(-75 + k * 150, 27 + Math.sin(k * Math.PI) * 3, -62);
    plane.rotation.set(0.25, 0, 0.09 * Math.cos(k * Math.PI));
  });
  const balloon = new THREE.Group();
  const gore = new THREE.SphereGeometry(3, 12, 9);
  part(balloon, gore, "#8E2B42", [0, 0, 0], [1, 1.08, 1]);
  part(balloon, new THREE.CylinderGeometry(3.04, 3.04, 0.9, 12), DAY.butter, [0, 0.1, 0]);
  part(balloon, new THREE.CylinderGeometry(1.75, 0.6, 1.8, 12), "#8E2B42", [0, -3.2, 0]);
  part(balloon, box, "#8E5A3A", [0, -5.3, 0], [1.1, 0.9, 1.1]);
  for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) part(balloon, box, "#8E5A3A", [x, -4.5, z], [0.06, 1.1, 0.06]);
  treats.add(balloon);
  spin.push((t) => balloon.position.set(33, 24.5 + (o.still ? 0 : Math.sin(t * 0.5) * 0.7), -42));
  scene.add(only(treats, "day"));

  /* The walker: a small robot, deliberately without a face */
  const bot = new THREE.Group();
  const torso = new THREE.Group();
  bot.add(torso);
  const shell = lit("#EDE7FF", DAY.burgundy);
  const dark = lit("#4B348F", "#8E2B42");
  bit(torso, new THREE.CapsuleGeometry(0.42, 0.42, 6, 14), shell, [0, 1.12, 0], [1, 1, 0.92]);
  bit(torso, new THREE.CylinderGeometry(0.445, 0.445, 0.13, 20), glow(NIGHT.highlight, DAY.butter, 1.3), [0, 1.22, 0], [1, 1, 0.92], [0, 0, 0], false);
  bit(torso, box, dark, [0, 1.1, 0.46], [0.5, 0.56, 0.26]);
  bit(torso, new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), dark, [0.1, 1.9, 0], [1, 1, 1], [0, 0, -0.15]);
  const bulb = bit(torso, new THREE.SphereGeometry(0.095, 12, 10), glow(NIGHT.highlight, DAY.butter, 1.8), [0.135, 2.13, 0], [1, 1, 1], [0, 0, 0], false);
  const legs = [-0.19, 0.19].map((x) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.62, 0);
    bit(hip, box, dark, [0, -0.24, 0], [0.17, 0.5, 0.17]);
    bit(hip, box, shell, [0, -0.52, -0.05], [0.23, 0.16, 0.36]);
    bot.add(hip);
    return hip;
  });
  const arms = [-0.5, 0.5].map((x) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(x, 1.3, 0);
    bit(shoulder, box, shell, [0, -0.26, 0], [0.13, 0.52, 0.15]);
    torso.add(shoulder);
    return shoulder;
  });
  bot.scale.setScalar(1.12);
  scene.add(bot);

  /* Rendering */
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: o.small ? 2 : 4 }));
  const dayTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: o.small ? 2 : 4 });
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 0.82);
  bloom.enabled = !o.small;
  const lensPass = new ShaderPass(LensShader);
  lensPass.uniforms.tDay.value = dayTarget.texture;
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(lensPass);
  composer.addPass(new OutputPass());

  let width = 1;
  let height = 1;
  let dpr = Math.min(window.devicePixelRatio || 1, o.small ? 1.5 : 2);
  const resize = () => {
    width = o.canvas.clientWidth || 1;
    height = o.canvas.clientHeight || 1;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(dpr);
    composer.setSize(width, height);
    dayTarget.setSize(Math.round(width * dpr), Math.round(height * dpr));
    camera.aspect = width / height;
    camera.fov = camera.aspect < 0.8 ? 62 : 50;
    camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(o.canvas);
  resize();

  /* State */
  let player: Player = { ...START, yaw: 0, speed: 0, camYaw: 0 };
  const keys = { x: 0, y: 0 };
  let path: Vec2[] = [];
  let zone: string | null = null;
  let intro = 1; // 1 is the wide opening view, 0 is the chase camera
  let moved = false;
  let distance = 6.4;
  let stuck = 0;
  const pointer = { x: 0, y: 0, seen: false, inside: true };
  const lens = { x: width * 0.72, y: height * 0.3, r: 0, full: false };
  const look = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const project = (x: number, y: number, z: number) => {
    V.set(x, y, z).project(camera);
    return { x: ((V.x + 1) / 2) * width, y: ((1 - V.y) / 2) * height, front: V.z < 1 };
  };

  const placeCamera = (dt: number) => {
    const lift = 3.1 + intro * 1.5;
    const want = 6.4 + intro * (camera.aspect < 0.8 ? 6.5 : 3.2);
    distance = damp(distance, cameraDistance(player, player.camYaw, want, lift, colliders), 9, dt);
    const f = forward(player.camYaw);
    camera.position.set(player.x - f.x * distance, lift, player.z - f.z * distance);
    look.set(player.x + f.x * 5, 1.9 + intro * 2.1, player.z + f.z * 5);
    camera.lookAt(look);
  };

  const simulate = (dt: number) => {
    const steering = Math.hypot(keys.x, keys.y) > 0.08;
    if (steering) path = [];
    const before = player;
    player = stepPlayer(player, keys, path[0] ?? null, colliders, dt);
    if (path.length) {
      const d = Math.hypot(player.x - path[0].x, player.z - path[0].z);
      stuck = Math.hypot(player.x - before.x, player.z - before.z) < 0.004 ? stuck + dt : 0;
      if (d < 0.35 || stuck > 0.8) {
        path.shift();
        stuck = 0;
      }
    }
    if (steering || path.length) {
      if (!moved) o.onMoved();
      moved = true;
    }
    if (moved) intro = damp(intro, 0, 1.6, dt);
    const z = zoneAt(player, ZONES)?.id ?? null;
    if (z !== zone) o.onZone((zone = z));
  };

  const animate = (t: number) => {
    const stride = o.still ? 0 : Math.min(1, player.speed / 7);
    const phase = t * 11.5;
    bot.position.set(player.x, Math.abs(player.x) > 2.8 ? 0.13 : 0.02, player.z);
    bot.rotation.y = player.yaw;
    torso.position.y = Math.abs(Math.sin(phase)) * 0.1 * stride + (o.still ? 0 : Math.sin(t * 2) * 0.015);
    torso.rotation.set(-0.12 * stride, 0, Math.sin(phase) * 0.05 * stride);
    legs.forEach((l, i) => (l.rotation.x = Math.sin(phase + i * Math.PI) * 0.75 * stride));
    arms.forEach((a, i) => (a.rotation.x = Math.sin(phase + (i + 1) * Math.PI) * 0.6 * stride));
    bulb.scale.setScalar(zone ? 1.5 : 1);
    markers.forEach((m, i) => m.scale.setScalar(ZONES[i].id === zone ? 1.25 : 1));
    const clock = o.still ? 14 : t;
    train.position.x = ((clock * 11) % 260) - 130;
    for (const c of cars) {
      c.g.position.set(c.lane, c.y, 90 - ((c.at + clock * c.speed) % 180));
    }
    spin.forEach((f) => f(t));
  };

  const moveLens = (t: number, dt: number) => {
    const base = Math.min(width, height) * (o.small ? 0.2 : 0.19);
    if (!pointer.seen && !lens.full) {
      // Until someone moves a mouse, the lens hangs by the moon so the secret is findable.
      const m = project(...MOON);
      const sway = o.still ? 0 : 1;
      const tx = Math.min(width * (width < 700 ? 0.72 : 0.86), Math.max(width * 0.14, m.front ? m.x : width * 0.7)) + Math.sin(t * 0.5) * width * 0.04 * sway;
      let ty = Math.min(height * 0.55, Math.max(base * 0.9, m.front ? m.y : height * 0.3)) + Math.cos(t * 0.4) * height * 0.03 * sway;
      const text = o.textEdge();
      if (tx - base < text.right + 8) ty = Math.max(ty, text.bottom + base + 8);
      lens.x = damp(lens.x, tx, 3, dt);
      lens.y = damp(lens.y, ty, 3, dt);
    } else if (!lens.full) {
      lens.x = o.still ? pointer.x : damp(lens.x, pointer.x, 11, dt);
      lens.y = o.still ? pointer.y : damp(lens.y, pointer.y, 11, dt);
    }
    const target = lens.full ? Math.hypot(width, height) * 1.05 : pointer.seen && !pointer.inside ? 0 : base;
    lens.r = o.still ? target : damp(lens.r, target, lens.full ? 3.2 : 7, dt);
    o.onLens(lens.x, lens.y, lens.r);
  };

  const wear = (day: boolean) => swaps.forEach((s) => s(day));
  const render = () => {
    sun.position.set(player.x - 26, 46, player.z + 24);
    sun.target.position.set(player.x, 0, player.z - 8);
    renderer.shadowMap.needsUpdate = true;
    if (lens.r > 1) {
      wear(true);
      const x = Math.max(0, lens.x - lens.r - 2);
      const y = Math.max(0, height - lens.y - lens.r - 2);
      dayTarget.scissorTest = true;
      dayTarget.scissor.set(x * dpr, y * dpr, (lens.r * 2 + 4) * dpr, (lens.r * 2 + 4) * dpr);
      renderer.setRenderTarget(dayTarget);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      wear(false);
      renderer.shadowMap.needsUpdate = false;
    }
    const u = lensPass.uniforms;
    u.size.value.set(width * dpr, height * dpr);
    u.centre.value.set(lens.x * dpr, (height - lens.y) * dpr);
    u.radius.value = lens.r * dpr;
    composer.render();
  };

  const labels = () => {
    for (const z of ZONES) {
      const l = landmarkOf(z);
      const p = project(l.x, z.id === "contact" ? 11.2 : z.id === "story" || z.id === "projects" ? 7.2 : 5.9, l.z);
      const ok = p.front && p.x > 40 && p.x < width - 40 && p.y > 16 && p.y < height - 90;
      o.onLabel(z.id, ok ? p : null);
    }
  };

  /* Loop: input, movement, meshes, camera, lens, draw. Quality steps down if frames run long. */
  let frame = 0;
  let last = 0;
  let time = 0;
  let slow = 0;
  let level = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const raw = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(raw, 0.25);
    time += dt;
    for (let left = dt; left > 1e-5; left -= 1 / 60) simulate(Math.min(left, 1 / 60));
    animate(time);
    placeCamera(dt);
    camera.updateMatrixWorld();
    moveLens(time, dt);
    labels();
    render();
    slow = raw > 0.03 && raw < 1 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 30 && level < 3) {
      level++;
      slow = 0;
      if (level === 1) dpr = Math.min(dpr, 1);
      if (level === 2) bloom.enabled = false;
      if (level === 3) dpr = Math.min(dpr, 0.75);
      resize();
    }
  };
  const run = (on: boolean) => {
    cancelAnimationFrame(frame);
    last = 0;
    if (on) frame = requestAnimationFrame(loop);
  };
  run(true);

  return {
    run,
    steer: (x: number, y: number) => Object.assign(keys, { x, y }),
    pointer(x: number, y: number) {
      if (!pointer.seen && lens.r < 1) Object.assign(lens, { x, y });
      Object.assign(pointer, { x, y, seen: true, inside: true });
    },
    pointerLeft: () => (pointer.inside = false),
    offDuty: (on: boolean) => (lens.full = on),
    walkTo(id: string) {
      const z = ZONES.find((q) => q.id === id);
      if (z) path = findPath(player, z, colliders);
    },
    /** Walk to the spot on the ground under a point on the canvas. */
    walkToPoint(x: number, y: number) {
      ray.setFromCamera(new THREE.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
      const hit = ray.ray.intersectPlane(ground, new THREE.Vector3());
      if (!hit || Math.hypot(hit.x - player.x, hit.z - player.z) > 60) return;
      path = findPath(player, { x: hit.x, z: hit.z }, colliders);
    },
    where: () => ({ x: player.x, z: player.z, zone }),
    dispose() {
      run(false);
      watcher.disconnect();
      scene.traverse((m) => {
        if (m instanceof THREE.Mesh) {
          m.geometry.dispose();
          for (const mat of [m.material].flat()) mat.dispose();
        }
      });
      dayTarget.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
