// Shot list, timing landmarks synced to words.json, camera paths, impact kicks, and DOF for Samurai Bomb ("Flying Thunder").
import { LightName } from "./lights";

export const FPS = 30;
export const TOTAL = 1795; // 59.833 s @ 30fps
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const glide = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };

// Set world origins
export const HERO_POS: V3 = [0, 0, -2.5];
export const CAMPFIRE_POS: V3 = [0, 0, 8.5];
export const WALL_ORIG: V3 = [0, 0, -26];
export const TENT_ORIG: V3 = [140, 0, 0];
export const GATE_ORIG: V3 = [0, 0, -8];
export const CUTAWAY_ORIG: V3 = [-140, 0, 0];

// Exact event cues aligned to ~/samurai-bomb-short/voice/words.json
export const T_ROLL_END = 98 / FPS;      // 3.27s  - bomb settles beside campfire
export const T_FLASH = 112 / FPS;        // 3.73s  - white flash transition into 10,000 samurai overlook
export const T_TOSS = 326 / FPS;         // 10.87s - captain tosses bomb back
export const T_SLEEP = 478 / FPS;        // 15.93s - captain snoring
export const T_GATE_ROLL = 557 / FPS;    // 18.57s - rolls past sleeping gate guard into camp
export const T_STOP = 626 / FPS;         // 20.87s - stops beside campfire
export const T_DIVE = 682 / FPS;         // 22.73s - guards dive for cover
export const T_PICKUP = 802 / FPS;       // 26.73s - curious soldier picks up dud bomb
export const T_SHAKE = 818 / FPS;        // 27.27s - shakes bomb
export const T_SWING1 = 965 / FPS;       // 32.17s - katana swing begins
export const T_SNAP = 998 / FPS;         // 33.27s - blade snaps clean off!
export const T_CUTAWAY = 1220 / FPS;     // 40.67s - 3D Flying Thunder cutaway reveal
export const T_HAMMER_UP = 1678 / FPS;   // 55.93s - giant horned warrior raises mallet
export const T_BOOM = 1770 / FPS;        // 59.00s - spark hits powder -> stylized explosion!

export type SceneKind = "camp" | "overlook" | "tent" | "tent_sleep" | "gate" | "dive" | "dud" | "crowd" | "cutaway" | "climax";
export type ShotDef = { id: number; a: number; b: number; light: LightName; scene: SceneKind };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 112, light: "moon", scene: "camp" },             // 0–3.7s: Rolls iron bomb toward campfire -> flash
  { id: 2, a: 112, b: 246, light: "moon", scene: "overlook" },       // 3.7–8.2s: 10,000 samurai campfires before city gate
  { id: 3, a: 246, b: 455, light: "tent", scene: "tent" },           // 8.2–15.2s: Captain rejects & tosses bomb back
  { id: 4, a: 455, b: 516, light: "tent", scene: "tent_sleep" },     // 15.2–17.2s: Captain falls asleep snoring; hero slips out
  { id: 5, a: 516, b: 602, light: "moon", scene: "gate" },           // 17.2–20.1s: Tiptoe past gate guard & roll into camp
  { id: 6, a: 602, b: 752, light: "moon", scene: "dive" },           // 20.1–25.1s: Stops by campfire; guards dive; nothing happens
  { id: 7, a: 752, b: 1038, light: "moon", scene: "dud" },           // 25.1–34.6s: Soldier shakes dud, imagines gold, katana snaps
  { id: 8, a: 1038, b: 1220, light: "moon", scene: "crowd" },        // 34.6–40.7s: Crowd betting & taking turns swinging
  { id: 9, a: 1220, b: 1612, light: "cutaway", scene: "cutaway" },   // 40.7–53.7s: 3D Flying Thunder wooden spool + coiled fuse reveal
  { id: 10, a: 1612, b: TOTAL, light: "dawn", scene: "climax" },     // 53.7–59.8s: Giant horned warrior hammer + boom!
];

export const XFADE: Record<number, number> = { 5: 6, 6: 6, 7: 6, 8: 6, 9: 8, 10: 6 };
export const FLASH_AT = 112;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- Bomb roll helpers ----------------
export const bombShot1Pos = (f: number): V3 => {
  const u = smooth((f - 8) / 86);
  return [-0.35 + 0.55 * u, 0.22, -1.2 + 8.6 * u];
};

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
const full = (c: Shot): Cam => ({ fov: 42, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 22)));
  }
  return cur;
};

const pushK = (f: number, f0: number, rate: number, punch = 0, n = 28) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 6, (n - i - 0.5) / 6));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// Shot 1: Hero crouching & rolling bomb along dirt path toward 3 samurai by campfire
const S1a = (f: number) => dolly([-1.4, 1.05, -4.4], [0, 0.72, 1.5], pushK(f, 0, 0.0025), { fov: 44 });
const S1b = (f: number) => {
  const b = bombShot1Pos(f);
  return { pos: [b[0] - 1.5, 1.45, b[2] - 3.6] as V3, look: [b[0] + 0.1, 0.72, b[2] + 3.2] as V3, fov: 44, roll: -0.04 };
};

// Shot 2: Dramatic high sweep over fortified gate wall across sea of 10,000 samurai campfires
const S2a = (f: number) => dolly([1.8, 4.7, -5.8], [0, 1.35, 16], pushK(f, 112, 0.0022), { fov: 46 });
const S2b = (f: number) => dolly([-1.6, 4.1, -1.8], [0, 1.2, 20], pushK(f, 175, 0.0026), { fov: 44, roll: 0.03 });

// Shot 3: Inside Captain's Tent (TENT_ORIG) — Captain rejects & tosses bomb back
const S3a = (f: number) => dolly([TENT_ORIG[0] - 1.35, 1.58, TENT_ORIG[2] - 4.9], [TENT_ORIG[0] + 0.15, 1.15, TENT_ORIG[2] + 0.3], pushK(f, 246, 0.0022), { fov: 46 });
const S3b = (f: number) => dolly([TENT_ORIG[0] + 1.1, 1.48, TENT_ORIG[2] - 4.9], [TENT_ORIG[0] - 0.15, 1.18, TENT_ORIG[2] + 0.35], pushK(f, 326, 0.0028, 0.0055, 24), { fov: 46, roll: -0.045 });
const S3c = (f: number) => dolly([TENT_ORIG[0] + 0.45, 1.62, TENT_ORIG[2] - 2.6], [TENT_ORIG[0] + 0.82, 1.52, TENT_ORIG[2] + 0.45], pushK(f, 376, 0.0025), { fov: 36, roll: 0.03 });

// Shot 4: Captain snoring asleep on cot; Defender creeps out holding bomb
const S4a = (f: number) => dolly([TENT_ORIG[0] - 0.8, 1.48, TENT_ORIG[2] - 4.4], [TENT_ORIG[0] + 0.42, 1.02, TENT_ORIG[2] + 0.4], pushK(f, 455, 0.0025), { fov: 46 });

// Shot 5: Tiptoeing past sleepy samurai gate guard beneath wooden gatehouse
const S5a = (f: number) => dolly([GATE_ORIG[0] - 1.2, 1.48, GATE_ORIG[2] - 5.4], [GATE_ORIG[0] + 0.45, 1.22, GATE_ORIG[2] + 0.5], pushK(f, 514, 0.0024), { fov: 46, roll: -0.03 });

// Shot 6: Campfire stop & terrified samurai guards diving into barrels/benches -> "nothing happens"
const S6a = (f: number) => dolly([-1.6, 1.28, CAMPFIRE_POS[2] - 5.4], [0.15, 0.72, CAMPFIRE_POS[2] + 0.4], pushK(f, 600, 0.0024), { fov: 44 });
const S6b = (f: number) => dolly([1.8, 1.42, CAMPFIRE_POS[2] - 4.6], [0.1, 0.85, CAMPFIRE_POS[2] + 0.5], pushK(f, 668, 0.0025, 0.005, 22), { fov: 42, roll: 0.04 });

// Shot 7: Soldier creeps up, shakes dud, imagines gold -> katana swing & SNAP!
const S7a = (f: number) => dolly([-1.35, 1.35, CAMPFIRE_POS[2] - 4.5], [-0.1, 0.96, CAMPFIRE_POS[2] - 0.1], pushK(f, 750, 0.0022), { fov: 45 });
const S7b = (f: number) => dolly([-0.75, 1.42, CAMPFIRE_POS[2] - 4.6], [-0.05, 1.3, CAMPFIRE_POS[2] - 0.15], pushK(f, 838, 0.0024), { fov: 45 });
const S7c = (f: number) => dolly([1.15, 1.30, CAMPFIRE_POS[2] - 4.15], [-0.05, 0.92, CAMPFIRE_POS[2] - 0.15], pushK(f, 955, 0.003, 0.006, 24), { fov: 44, roll: -0.05 });

// Shot 8: Crowd placing coins on betting barrel & swinging swords/axes
const S8a = (f: number) => dolly([-2.1, 1.82, CAMPFIRE_POS[2] - 6.0], [0.15, 1.05, CAMPFIRE_POS[2] + 0.6], pushK(f, 1036, 0.0022), { fov: 45 });
const S8b = (f: number) => dolly([1.95, 1.48, CAMPFIRE_POS[2] - 4.5], [-0.15, 1.0, CAMPFIRE_POS[2] + 0.4], pushK(f, 1122, 0.0025), { fov: 42, roll: 0.035 });

// Shot 9: 3D Cutaway of "Flying Thunder" — orbiting slightly around exposed helical fuse on wooden spool
const S9a = (f: number) => {
  const u = (f - 1220) / 392;
  const ang = -0.35 + u * 0.72;
  const dist = 2.95 - u * 0.65;
  return {
    pos: [CUTAWAY_ORIG[0] + Math.sin(ang) * dist, 1.68 - 0.16 * u, CUTAWAY_ORIG[2] - Math.cos(ang) * dist] as V3,
    look: [CUTAWAY_ORIG[0], 1.38, CUTAWAY_ORIG[2]] as V3,
    fov: 38,
    roll: -0.03 + 0.06 * u,
  };
};

// Shot 10: Sunrise Dawn Climax — Giant horned-helmet warrior raises mallet -> final spark peek -> comic BOOM!
const S10a = (f: number) => dolly([-1.1, 1.50, CAMPFIRE_POS[2] - 6.4], [-0.1, 1.65, CAMPFIRE_POS[2]], pushK(f, 1612, 0.0026), { fov: 46, roll: -0.04 });
const S10b = (f: number) => dolly([CUTAWAY_ORIG[0] + 0.35, 1.28, CUTAWAY_ORIG[2] - 2.6], [CUTAWAY_ORIG[0], 1.25, CUTAWAY_ORIG[2]], pushK(f, 1732, 0.004), { fov: 39 });
const S10c = (f: number) => dolly([1.2, 1.75, CAMPFIRE_POS[2] - 6.8], [0, 1.65, CAMPFIRE_POS[2] + 0.2], pushK(f, 1766, 0.003), { fov: 48, roll: 0.05 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 34, dur: 24, s: S1b }],
  2: [{ f: 112, s: S2a }, { f: 175, dur: 28, s: S2b }],
  3: [{ f: 246, s: S3a }, { f: 326, dur: 20, s: S3b }, { f: 376, dur: 22, s: S3c }],
  4: [{ f: 455, s: S4a }],
  5: [{ f: 514, s: S5a }],
  6: [{ f: 600, s: S6a }, { f: 668, dur: 22, s: S6b }],
  7: [{ f: 750, s: S7a }, { f: 838, dur: 22, s: S7b }, { f: 955, dur: 18, s: S7c }],
  8: [{ f: 1036, s: S8a }, { f: 1122, dur: 24, s: S8b }],
  9: [{ f: 1216, s: S9a }],
  10: [{ f: 1608, s: S10a }, { f: 1732, cut: true, s: S10b }, { f: 1766, cut: true, s: S10c }],
};

// Impact flip-shakes
const KICKS: [number, number][] = [
  [T_TOSS, 0.9],
  [T_DIVE, 1.0],
  [T_SNAP, 1.5],
  [T_BOOM, 2.2],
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
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: bombShot1Pos },
  { f: 112, cInf: 0 }, // Wide 10,000 samurai overlook sharp
  { f: 246, cInf: 8, focus: () => [TENT_ORIG[0], 1.15, TENT_ORIG[2] + 0.3] },
  { f: 376, dur: 20, cInf: 12, focus: () => [TENT_ORIG[0] + 0.82, 1.52, TENT_ORIG[2] + 0.45] },
  { f: 455, cInf: 8, focus: () => [TENT_ORIG[0] + 0.15, 1.05, TENT_ORIG[2] + 0.4] },
  { f: 516, cInf: 7, focus: () => [GATE_ORIG[0], 1.25, GATE_ORIG[2] + 0.5] },
  { f: 602, cInf: 8, focus: () => [0.1, 0.75, CAMPFIRE_POS[2] + 0.2] },
  { f: 752, cInf: 11, focus: () => [-0.05, 0.92, CAMPFIRE_POS[2] - 0.15] },
  { f: 1038, cInf: 6, focus: () => [0.15, 1.0, CAMPFIRE_POS[2] + 0.4] },
  { f: 1220, cInf: 10, focus: () => [CUTAWAY_ORIG[0], 1.38, CUTAWAY_ORIG[2]] },
  { f: 1612, cInf: 8, focus: () => [0, 1.38, CAMPFIRE_POS[2] + 0.2] },
  { f: 1732, cInf: 12, focus: () => [CUTAWAY_ORIG[0], 1.15, CUTAWAY_ORIG[2]] },
  { f: 1766, cInf: 0 },
];

export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export type Fg = { a: number; b: number; kind: "barrel" | "banner"; pos: V3; s: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 0, b: 112, kind: "barrel", pos: [1.35, 0, -2.2], s: 0.9, yaw: 0.2 },
  { a: 1038, b: 1220, kind: "banner", pos: [-2.4, 0, CAMPFIRE_POS[2] - 2.6], s: 1.0, yaw: 0.3 },
];
