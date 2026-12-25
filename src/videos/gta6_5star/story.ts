// Shot list, frame-exact story landmarks synced to words.json, camera paths, DOF, and HUD stopwatch state for GTA 6 5-Star Survival.
import { LightName } from "./lights";

export const FPS = 30;
export const TOTAL = 1362; // 45.405 s @ 30fps
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const glide = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };

// Four spacious set origins across the Vice City world
export const OCEAN_ORIG: V3 = [0, 0, 0];
export const ALLEY_ORIG: V3 = [160, 0, 0];
export const BRIDGE_ORIG: V3 = [-160, 0, 0];
export const DEADEND_ORIG: V3 = [320, 0, 0];

// Key action timings synced frame-exact to ~/gta6-5star-short/voice/words.json
export const FLASH_AT = 43;                 // 1.43s  - white flash cut out of cold-open chaos to 00:00 Ocean Drive
export const T_FLASH = FLASH_AT / FPS;
export const T_STAR5 = 217 / FPS;           // 7.23s  - "star five lit up"
export const T_BLOCKADE = 299 / FPS;        // 9.97s  - "tactical units started blocking every intersection"
export const T_SPIKE_HIT = 368 / FPS;       // 12.27s - car blasts spike strip -> sparks + tire shred
export const T_30S = 405 / FPS;             // 13.50s - "At 30 seconds in" (stopwatch hits 00:30)
export const T_SWAP_JUMP = 445 / FPS;       // 14.83s - driver leaps from smoking Car 1 into yellow street tuner
export const T_CAR2_LAUNCH = 530 / FPS;     // 17.67s - "grabbed the nearest street ride" -> launches down street
export const T_ALLEY_IN = 582 / FPS;        // 19.40s - whips into narrow Vice City back-alley
export const T_CHOPPER = 736 / FPS;         // 24.53s - "because helicopters kept losing line of sight"
export const T_1MIN = 822 / FPS;            // 27.40s - "By the one-minute mark" (stopwatch hits 01:00)
export const T_RAM_IMPACT = 874 / FPS;      // 29.13s - "armored trucks were ramming from both sides"
export const T_WRONG_TURN = 968 / FPS;      // 32.27s - "One wrong turn into a dead-end alley..."
export const T_CRASH = 1024 / FPS;          // 34.13s - DEAD-END WALL CRASH (0.55s music dropout!)
export const T_LOCK_114 = 1066 / FPS;       // 35.53s - "1:14 on the clock" -> timer locks bold yellow + BUSTED!

export type SceneKind = "deadend" | "ocean" | "roadblock" | "swap" | "alley" | "chopper" | "bridge";
export type ShotDef = { id: number; a: number; b: number; light: LightName; scene: SceneKind };

export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 43,    light: "alley",  scene: "deadend" },   // 0.0–1.4s: Cold-open flash of final crash + 01:14 freeze
  { id: 2,  a: 43,   b: 132,   light: "sunset", scene: "ocean" },     // 1.4–4.4s: Cut to 00:00 Ocean Drive! Coral coupe launches
  { id: 3,  a: 132,  b: 217,   light: "sunset", scene: "ocean" },     // 4.4–7.2s: Low chase angle, PD cruisers closing
  { id: 4,  a: 217,  b: 296,   light: "sunset", scene: "ocean" },     // 7.2–9.9s: Star 5 ignites! Patrol cars peel off
  { id: 5,  a: 296,  b: 402,   light: "sunset", scene: "roadblock" }, // 9.9–13.4s: SWAT roadblock + spike strip! Tires shred
  { id: 6,  a: 402,  b: 502,   light: "day",    scene: "swap" },      // 13.4–16.7s: 00:30! Driver ditches smoking car & leaps!
  { id: 7,  a: 502,  b: 582,   light: "day",    scene: "swap" },      // 16.7–19.4s: Grabs yellow street ride & rockets past cop!
  { id: 8,  a: 582,  b: 736,   light: "dusk",   scene: "alley" },     // 19.4–24.5s: Tight Vice City alley drift past dumpsters
  { id: 9,  a: 736,  b: 816,   light: "dusk",   scene: "chopper" },   // 24.5–27.2s: Chopper sweeps searchlight above & misses!
  { id: 10, a: 816,  b: 966,   light: "bridge", scene: "bridge" },    // 27.2–32.2s: 01:00! Armored trucks ram on Causeway Bridge
  { id: 11, a: 966,  b: 1038,  light: "alley",  scene: "deadend" },   // 32.2–34.6s: Wrong turn into dead-end brick alley -> CRASH!
  { id: 12, a: 1038, b: TOTAL, light: "alley",  scene: "deadend" },   // 34.6–45.4s: Boxed in! SWAT surround, 01:14 locked + BUSTED
];

export const XFADE: Record<number, number> = {};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// Synchronized challenge stopwatch helper for Hud.tsx
export type HudState = {
  timeText: string;
  secs: number;
  locked: boolean;
  coldOpen: boolean;
  stars: number;
  star5Burst: number; // 0..1 animation progress right as 5th star ignites
  busted: boolean;
};

export function hudAt(f: number): HudState {
  if (f < FLASH_AT) {
    return { timeText: "01:14", secs: 74, locked: true, coldOpen: true, stars: 5, star5Burst: 0, busted: false };
  }
  let secs = 0;
  if (f < 405) {
    secs = ((f - FLASH_AT) / (405 - FLASH_AT)) * 30;
  } else if (f < 822) {
    secs = 30 + ((f - 405) / (822 - 405)) * 30;
  } else if (f < 1066) {
    secs = 60 + ((f - 822) / (1066 - 822)) * 14;
  } else {
    secs = 74;
  }
  const sInt = Math.min(74, Math.floor(secs));
  const mm = String(Math.floor(sInt / 60)).padStart(2, "0");
  const ss = String(sInt % 60).padStart(2, "0");
  const star5Frame = 217;
  const stars = f >= star5Frame ? 5 : 4;
  const star5Burst = f >= star5Frame && f < star5Frame + 18 ? 1 - (f - star5Frame) / 18 : 0;
  return {
    timeText: `${mm}:${ss}`,
    secs,
    locked: f >= 1066,
    coldOpen: false,
    stars,
    star5Burst,
    busted: f >= 1054,
  };
}

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 44, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(keys[i].s(f)), glide((f - k.f) / (k.dur ?? 20)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 20) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 6, (n - i - 0.5) / 6));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// Dynamic car paths exported so world.ts + story.ts share exact positions!
export const s2CarZ = (f: number) => -32 + smooth((f - 43) / 89) * 32;            // Shot 2: -32 -> 0
export const s3CarZ = (f: number) => 2 + ((f - 132) / 85) * 26;                    // Shot 3: 2 -> 28
export const s4CarZ = (f: number) => 28 + ((f - 217) / 79) * 24;                   // Shot 4: 28 -> 52
export const s5CarZ = (f: number) => 56 + smooth((f - 296) / 106) * 38;            // Shot 5: 56 -> 94 (spike strip @ z=80)
export const s8CarZ = (f: number) => ALLEY_ORIG[2] - 28 + ((f - 582) / 154) * 44;  // Shot 8: alley z -28 -> +16
export const s10CarZ = (f: number) => BRIDGE_ORIG[2] - 42 + ((f - 816) / 150) * 66;// Shot 10: bridge z -42 -> +24 (well clear of +44 roadblock)
export const s11CarZ = (f: number) => DEADEND_ORIG[2] - 22 + Math.min(1, (f - 966) / 58) * 28.4; // Shot 11: deadend -> wall @ +6.4

// Shot 1 (Cold open): elevated view inside dead-end alley showing boxed-in crash, SWAT vans, officers & driver
const S1 = (f: number) => {
  const [dx, dy, dz] = DEADEND_ORIG;
  return dolly([dx + 1.4, dy + 5.4, dz - 6.0], [dx - 0.1, dy + 1.1, dz + 4.8], pushK(f, 0, 0.003), { fov: 49, roll: -0.035 });
};
// Shot 2: Ocean Drive rear-3/4 launch showing BOTH ocean palms on left & pastel Art Deco hotels on right!
const S2 = (f: number) => {
  const z = s2CarZ(f);
  return { pos: [-2.4, 2.35, z - 8.2] as V3, look: [1.6, 1.45, z + 6.5] as V3, fov: 49, roll: -0.025 };
};
// Shot 3: Front-3/4 low chase showing cruisers chasing behind
const S3 = (f: number) => {
  const z = s3CarZ(f);
  return { pos: [-3.4, 1.85, z + 10.5] as V3, look: [0.2, 1.0, z - 4.0] as V3, fov: 44, roll: 0.035 };
};
// Shot 4: Star 5 triggers! Side-front push onto red coupe as PD cruiser peels off
const S4 = (f: number) => {
  const z = s4CarZ(f);
  const k = pushK(f, 217, 0.0028, 0.005, 18);
  return dolly([3.6, 2.05, z + 7.2], [0.0, 1.05, z], k, { fov: 43, roll: -0.04 });
};
// Shot 5: Tactical roadblock + spike strip ahead on Ocean Drive (z = 80)
const S5a = (f: number) => {
  const z = s5CarZ(f);
  return { pos: [-3.4, 3.1, z - 8.4] as V3, look: [0.2, 1.1, Math.min(84, z + 7.5)] as V3, fov: 47, roll: 0.025 };
};
const S5b = (f: number) => {
  const z = s5CarZ(f);
  return { pos: [3.2, 2.55, 71.5] as V3, look: [0.0, 1.0, Math.max(80, z + 2.5)] as V3, fov: 46, roll: -0.035 };
};
// Shot 6: 30s Car Swap! Smoking red coupe screeches sideways; driver leaps to yellow street tuner
const S6 = (f: number) => dolly([4.8, 1.85, 108.5], [0.0, 1.15, 115.2], pushK(f, 402, 0.0025), { fov: 44, roll: -0.02 });
// Shot 7: Yellow tuner peels out past incoming cruiser
const S7 = (f: number) => {
  const u = smooth((f - 502) / 80);
  return { pos: [-4.2, 1.85, 111.0 + u * 6.5] as V3, look: [0.2, 1.0, 118.0 + u * 18.0] as V3, fov: 46, roll: 0.04 };
};
// Shot 8: Whipping through tight neon Vice City back-alley
const S8 = (f: number) => {
  const z = s8CarZ(f);
  return { pos: [ALLEY_ORIG[0] - 1.5, 2.1, z - 7.8] as V3, look: [ALLEY_ORIG[0] + 0.1, 1.0, z + 6.5] as V3, fov: 50, roll: -0.04 };
};
// Shot 9: Frames BOTH the yellow car hidden under the fire escape AND the Police Chopper + searchlight overhead!
const S9 = (f: number) => dolly([ALLEY_ORIG[0] + 2.8, 1.65, ALLEY_ORIG[2] + 9.2], [ALLEY_ORIG[0] - 0.5, 4.4, ALLEY_ORIG[2] + 22.0], pushK(f, 736, 0.0025), { fov: 56, roll: 0.03 });
// Shot 10: 1-Minute Bridge Choke Point! Armored SWAT trucks ram from left & right, roadblocks seal bridge
const S10a = (f: number) => {
  const z = s10CarZ(f);
  return { pos: [BRIDGE_ORIG[0] + 0.4, 3.6, z - 11.2] as V3, look: [BRIDGE_ORIG[0], 1.15, z + 6.5] as V3, fov: 48, roll: 0.03 };
};
const S10b = (f: number) => {
  const z = s10CarZ(f);
  return { pos: [BRIDGE_ORIG[0] - 2.6, 2.85, Math.min(BRIDGE_ORIG[2] + 39.5, z + 13.5)] as V3, look: [BRIDGE_ORIG[0], 1.15, z] as V3, fov: 44, roll: -0.04 };
};
// Shot 11: Wrong turn into dead-end brick alley -> SLAM into wall under DEAD END sign!
const S11 = (f: number) => {
  const [dx, dy, dz] = DEADEND_ORIG;
  const z = s11CarZ(f);
  return { pos: [dx - 2.7, dy + 2.6, Math.min(dz - 1.2, z - 7.4)] as V3, look: [dx + 0.2, dy + 1.1, Math.min(dz + 7.8, z + 4.5)] as V3, fov: 48, roll: -0.03 };
};
// Shot 12: Boxed in! Elevated view showing SWAT trucks blocking alley, officers aiming, driver surrendering, 01:14 locked
const S12a = (f: number) => {
  const [dx, dy, dz] = DEADEND_ORIG;
  return dolly([dx + 1.5, dy + 5.2, dz - 5.8], [dx - 0.1, dy + 1.1, dz + 4.6], pushK(f, 1038, 0.0022), { fov: 49, roll: 0.03 });
};
const S12b = (f: number) => {
  const [dx, dy, dz] = DEADEND_ORIG;
  const u = smooth((f - 1140) / 220);
  return { pos: [dx - 1.8 + u * 1.2, dy + 5.4 + u * 2.0, dz - 6.0 - u * 2.5] as V3, look: [dx, dy + 1.1, dz + 4.6] as V3, fov: 49, roll: -0.025 + u * 0.045 };
};

const CAMS: Record<number, Key[]> = {
  1:  [{ f: 0, s: S1 }],
  2:  [{ f: 43, s: S2 }],
  3:  [{ f: 132, s: S3 }],
  4:  [{ f: 217, s: S4 }],
  5:  [{ f: 296, s: S5a }, { f: 356, dur: 22, s: S5b }],
  6:  [{ f: 402, s: S6 }],
  7:  [{ f: 502, s: S7 }],
  8:  [{ f: 582, s: S8 }],
  9:  [{ f: 736, s: S9 }],
  10: [{ f: 816, s: S10a }, { f: 892, dur: 22, s: S10b }],
  11: [{ f: 966, s: S11 }],
  12: [{ f: 1038, s: S12a }, { f: 1140, dur: 32, s: S12b }],
};

const KICKS: [number, number][] = [
  [T_STAR5, 0.85],
  [T_SPIKE_HIT, 0.90],
  [T_RAM_IMPACT, 1.05],
  [T_CRASH, 1.45],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.005 };
};

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 6, focus: () => [DEADEND_ORIG[0], 1.1, DEADEND_ORIG[2] + 5.0] },
  { f: 43, cInf: 0 },
  { f: 217, cInf: 8, focus: (f) => [0, 1.0, s4CarZ(f)] },
  { f: 296, cInf: 4, focus: (f) => [0, 0.95, s5CarZ(f)] },
  { f: 402, cInf: 9, focus: () => [0, 1.15, 115.2] },
  { f: 502, cInf: 0 },
  { f: 736, cInf: 6, focus: () => [ALLEY_ORIG[0], 5.5, ALLEY_ORIG[2] + 22] },
  { f: 816, cInf: 0 },
  { f: 966, cInf: 5, focus: (f) => [DEADEND_ORIG[0], 1.0, s11CarZ(f)] },
  { f: 1038, cInf: 9, focus: () => [DEADEND_ORIG[0], 1.1, DEADEND_ORIG[2] + 5.2] },
  { f: 1140, dur: 28, cInf: 4, focus: () => [DEADEND_ORIG[0], 1.1, DEADEND_ORIG[2] + 4.5] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export type Fg = { a: number; b: number; kind: "cone"; pos: V3; s: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 402, b: 502, kind: "cone", pos: [3.2, 0, 111.5], s: 1.0 },
  { a: 1038, b: TOTAL, kind: "cone", pos: [DEADEND_ORIG[0] + 1.8, 0, DEADEND_ORIG[2] + 0.4], s: 1.0 },
];
