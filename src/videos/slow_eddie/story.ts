// Timeline, shot plan, story motion, camera grammar, DOF, and foreground rules for "Slow Eddie" (1683 frames = 56.100s @ 30fps).
// Every visual reaction lands 0-3 frames before its word in words.json.
import { LightName } from "./lights";

export const FPS = 30;
export const TOTAL = 1683; // exact length of ~/slow-eddie-short/voice/voice.wav
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------- story coordinates ----------------
// Outdoor Wild West Main Street runs along Z: Eddie stands at z = +10 (facing -z), Challenger stands at z = -10 (facing +z).
// Saloon building sits on the right bank (+x = +8.5), boardwalk at x = +4.6..+8.5, Saloon doors at (x=8.5, z=-1.5).
// Indoor Saloon Poker set lives around (x=140, y=0, z=0); Telegraph "Think Before You Draw" Booth lives around (x=-140, y=0, z=0).
export const EDDIE_POS: V3 = [0, 0, 10];
export const CHAL_POS: V3 = [0, 0, -10];
export const POKER_ORIG: V3 = [140, 0, 0];
export const BOOTH_ORIG: V3 = [-140, 0, 0];

// Exact word-locked key times (seconds)
export const T_FLASH = 99 / FPS;       // 3.30s — right after "never draw first." (f97)
export const T_NOD = 365 / FPS;        // 12.17s — "calmly nods at you" (f367)
export const T_GRAB = 414 / FPS;       // 13.80s — "grab for your revolver" (f416)
export const T_FACEPLANT = 506 / FPS;  // 16.87s — "face-down in the dirt" (f509)
export const T_BEER_PASS = 682 / FPS;  // 22.73s — "lose a race to the saloon" (f679)
export const T_RIDERS_DROP1 = 884 / FPS;
export const T_RIDERS_DROP2 = 916 / FPS;
export const T_RIDERS_DROP3 = 946 / FPS;
export const T_TWITCH1 = 1096 / FPS;   // 36.53s — "stares at your hand" (f1098)
export const T_PHONE_SLIDE = 1164 / FPS; // 38.80s — "phone slid off a table" (f1168)
export const T_PHONE_CATCH = 1198 / FPS; // 39.93s — "caught it" (f1200)
export const T_TELE_START = 1350 / FPS;  // 45.00s — telegraph booth
export const T_TWITCH2 = 1605 / FPS;   // 53.50s — "waits for your hand to twitch" (f1608)
export const T_EDDIE_DRAW = 1644 / FPS; // 54.80s — "body react on its own" (f1646)

export type SceneKind = "street" | "duel" | "race" | "riders" | "poker" | "booth" | "showdown";
export type ShotDef = { id: number; a: number; b: number; light: LightName; scene: SceneKind };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 99, light: "day", scene: "street" },         // 0–3.3s: Wild West main street + flying bullet -> flash
  { id: 2, a: 99, b: 244, light: "day", scene: "duel" },        // 3.3–8.1s: Dusty street at noon -> Slow Eddie reveal
  { id: 3, a: 244, b: 410, light: "day", scene: "duel" },       // 8.1–13.7s: Loose hands -> holster -> calm nod "After you"
  { id: 4, a: 410, b: 505, light: "day", scene: "duel" },       // 13.7–16.8s: Sweating red-shirt challenger grabs in fiery speed lines
  { id: 5, a: 505, b: 606, light: "day", scene: "duel" },       // 16.8–20.2s: Face-down in the dirt + gun still in holster
  { id: 6, a: 606, b: 780, light: "day", scene: "race" },       // 20.2–26.0s: Eddie ambling past saloon vs guy carrying 2 beers
  { id: 7, a: 780, b: 972, light: "golden", scene: "riders" },  // 26.0–32.4s: 3 riders from 3 states -> all hit dirt at sunset
  { id: 8, a: 972, b: 1128, light: "day", scene: "duel" },      // 32.4–37.6s: Nervous challenger -> Eddie's eyes zoom straight to hand
  { id: 9, a: 1128, b: 1344, light: "saloon", scene: "poker" }, // 37.6–44.8s: Saloon poker table: phone slides & snatched pre-blink
  { id: 10, a: 1344, b: 1522, light: "saloon", scene: "booth" },// 44.8–50.7s: "Think Before You Draw" telegraph booth
  { id: 11, a: 1522, b: TOTAL, light: "golden", scene: "showdown" }, // 50.7–56.1s: Twitch -> Eddie effortless reflex draw
];

export const XFADE: Record<number, number> = { 6: 6, 7: 8, 8: 6, 9: 8, 10: 8, 11: 6 };
export const FLASH_AT = 99;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// Bullet fly-through Z position in Shot 1 (flies from z=-22 past town toward Eddie at z=+10)
export const bulletPos = (f: number): V3 => {
  const u = smooth((f - 22) / 76);
  return [0.35 * Math.sin(u * Math.PI), 1.65 - 0.15 * u, -24 + 31 * u];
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
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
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
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

// Shot 1: Wide dusty frontier town -> chase flying bullet down main street
const S1a = (f: number) => dolly([1.8, 3.6, -34], [0, 2.2, 6], pushK(f, 0, 0.0025), { fov: 44 });
const S1b = (f: number) => {
  const b = bulletPos(f);
  return { pos: [b[0] - 0.9, b[1] + 0.25, b[2] - 2.6] as V3, look: [b[0] + 0.1, b[1], b[2] + 3.5] as V3, fov: 38, roll: -0.055 };
};

// Shot 2: Challenger POV staring down street -> push to Slow Eddie (mustachioed, straw, hands loose)
const S2a = (f: number) => dolly([0.4, 1.55, -7.2], [0, 1.4, 10], pushK(f, 99, 0.0022), { fov: 42 });
const S2b = (f: number) => dolly([0.45, 1.52, 5.2], [0, 1.48, 10], pushK(f, 168, 0.0028, 0.0055, 28), { fov: 38, roll: 0.03 });

// Shot 3: Loose hands at sides -> up to Eddie face & holster -> CU calm nod "After you"
const S3a = (f: number) => dolly([0.65, 1.0, 6.9], [0.15, 0.96, 10], pushK(f, 244, 0.0022), { fov: 36 });
const S3b = (f: number) => dolly([-0.35, 1.56, 6.7], [0, 1.42, 10], pushK(f, 305, 0.002), { fov: 38, roll: -0.025 });
const S3c = (f: number) => dolly([0.2, 1.66, 7.6], [0, 1.60, 10], pushK(f, 360, 0.003, 0.006, 24), { fov: 34 });

// Shot 4: Sweating red-shirt challenger grabbing holster in fiery speed-lines
const S4a = (f: number) => dolly([-0.6, 1.55, -6.5], [0, 1.38, -10], pushK(f, 410, 0.003, 0.007, 30), { fov: 40, roll: -0.05 });
const S4b = (f: number) => dolly([-0.85, 1.18, -7.5], [-0.25, 1.05, -10], pushK(f, 444, 0.0035), { fov: 36, roll: -0.08 });

// Shot 5: Face-down in dirt -> low close-up on barrel still inside leather holster
const S5a = (f: number) => dolly([1.3, 0.95, -6.4], [0, 0.36, -10], pushK(f, 505, 0.0022), { fov: 42, roll: 0.05 });
const S5b = (f: number) => dolly([0.95, 0.45, -8.3], [-0.1, 0.34, -10], pushK(f, 550, 0.0028), { fov: 35 });

// Shot 6: Roadside beside Saloon — Eddie ambling calmly behind while beer guy speeds past with 2 mugs
const S6a = (f: number) => {
  const ez = 6.2 - (f - 606) * 0.008;
  return dolly([-1.1, 1.52, ez - 8.2], [3.65, 1.15, ez - 1.2], pushK(f, 606, 0.002), { fov: 44 });
};
const S6b = (f: number) => dolly([-1.3, 1.56, -5.8], [3.65, 1.15, 2.6], pushK(f, 695, 0.0024), { fov: 44, roll: -0.025 });

// Shot 7: Golden hour sunset — 3 riders from 3 states converging, then hitting the dirt one by one
const S7a = (f: number) => dolly([2.4, 2.9, -20.5], [0, 1.15, -3], pushK(f, 780, 0.0024), { fov: 44 });
const S7b = (f: number) => dolly([-1.8, 1.45, -14.8], [0, 0.52, -7.8], pushK(f, 876, 0.0028), { fov: 44, roll: 0.04 });
const S7c = (f: number) => dolly([1.8, 1.38, -14.2], [0, 0.52, -7.8], pushK(f, 912, 0.0028), { fov: 44, roll: -0.04 });

// Shot 8: Nervous challenger talking -> Eddie's eyes -> vertical zoom straight down to twitching hand
const S8a = (f: number) => dolly([1.4, 1.65, -6.4], [-0.15, 1.45, -10], pushK(f, 972, 0.0022), { fov: 38 });
const S8b = (f: number) => dolly([-0.25, 1.68, 7.6], [0, 1.64, 10], pushK(f, 1025, 0.0025), { fov: 34 });
const S8c = (f: number) => dolly([0.45, 1.66, -7.8], [-0.25, 1.56, -10], pushK(f, 1072, 0.002), { fov: 35 });
const S8d = (f: number) => dolly([0.52, 1.04, -8.1], [-0.30, 0.96, -10], pushK(f, 1094, 0.0035, 0.006, 24), { fov: 34, roll: 0.03 });

// Shot 9: Inside Saloon Poker Table — phone slides off left-front rim & snatched mid-air before blinking
const S9a = (f: number) => dolly([POKER_ORIG[0] - 0.85, 1.65, POKER_ORIG[2] - 3.9], [POKER_ORIG[0] + 0.65, 0.96, POKER_ORIG[2] - 0.45], pushK(f, 1128, 0.002), { fov: 46 });
const S9b = (f: number) => dolly([POKER_ORIG[0] - 0.45, 1.38, POKER_ORIG[2] - 3.45], [POKER_ORIG[0] + 0.86, 0.92, POKER_ORIG[2] - 0.68], pushK(f, 1164, 0.0024, 0.0045, 22), { fov: 44, roll: -0.02 });
const S9c = (f: number) => dolly([POKER_ORIG[0] - 0.65, 1.52, POKER_ORIG[2] - 3.35], [POKER_ORIG[0] + 0.76, 1.08, POKER_ORIG[2] - 0.45], pushK(f, 1236, 0.0022), { fov: 43, roll: 0.02 });

// Shot 10: Telegraph Booth ("THINK BEFORE YOU DRAW") — full booth & operator framed inside 9:16
const S10a = (f: number) => zoom([BOOTH_ORIG[0] + 0.18, 1.62, BOOTH_ORIG[2] - 5.6], [BOOTH_ORIG[0], 1.54, BOOTH_ORIG[2] + 0.1], 44, pushK(f, 1344, 0.0018));
const S10b = (f: number) => zoom([BOOTH_ORIG[0] - 0.18, 1.52, BOOTH_ORIG[2] - 4.1], [BOOTH_ORIG[0] + 0.1, 1.44, BOOTH_ORIG[2] + 0.1], 39, pushK(f, 1442, 0.0028, 0.005, 25), { roll: -0.025 });

// Shot 11: Golden Showdown — Eddie calm -> Challenger hand twitch CU -> Eddie effortless reflex draw
const S11a = (f: number) => dolly([-0.6, 1.62, 6.8], [0, 1.48, 10], pushK(f, 1522, 0.0024), { fov: 38 });
const S11b = (f: number) => dolly([0.52, 1.02, -8.4], [-0.32, 0.96, -10], pushK(f, 1580, 0.0035), { fov: 32, roll: 0.04 });
const S11c = (f: number) => dolly([0.65, 1.50, 5.9], [-0.15, 1.36, 10], pushK(f, 1626, 0.0026, 0.006, 24), { fov: 39, roll: -0.04 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 22, dur: 20, s: S1b }],
  2: [{ f: 99, s: S2a }, { f: 168, dur: 26, s: S2b }],
  3: [{ f: 244, s: S3a }, { f: 305, dur: 22, s: S3b }, { f: 360, dur: 20, s: S3c }],
  4: [{ f: 410, s: S4a }, { f: 444, dur: 20, s: S4b }],
  5: [{ f: 505, s: S5a }, { f: 550, dur: 18, s: S5b }],
  6: [{ f: 602, s: S6a }, { f: 695, dur: 24, s: S6b }],
  7: [{ f: 775, s: S7a }, { f: 876, cut: true, s: S7b }, { f: 912, cut: true, s: S7c }],
  8: [{ f: 968, s: S8a }, { f: 1025, cut: true, s: S8b }, { f: 1072, cut: true, s: S8c }, { f: 1094, dur: 20, s: S8d }],
  9: [{ f: 1122, s: S9a }, { f: 1172, dur: 18, s: S9b }, { f: 1236, dur: 22, s: S9c }],
  10: [{ f: 1338, s: S10a }, { f: 1442, dur: 22, s: S10b }],
  11: [{ f: 1518, s: S11a }, { f: 1580, cut: true, s: S11b }, { f: 1626, cut: true, s: S11c }],
};

// Impact flip-shakes (7 frames, flipping sign every frame)
const KICKS: [number, number][] = [
  [T_FACEPLANT, 1.5],
  [T_RIDERS_DROP1, 0.9],
  [T_RIDERS_DROP2, 0.9],
  [T_RIDERS_DROP3, 1.1],
  [T_PHONE_CATCH, 0.7],
  [T_EDDIE_DRAW, 1.6],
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

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },                                             // Shot 1 establishing street
  { f: 22, dur: 16, cInf: 13, focus: bulletPos },                // flying bullet CU
  { f: 99, cInf: 0 },                                            // Shot 2 wide POV
  { f: 168, dur: 26, cInf: 12, focus: () => [0, 1.52, 10] },     // Eddie MS/CU
  { f: 244, cInf: 13, focus: () => [0.15, 0.96, 10] },           // Shot 3 hands CU
  { f: 305, dur: 22, cInf: 12, focus: () => [0, 1.55, 10] },     // Eddie face
  { f: 410, cInf: 11, focus: () => [0, 1.35, -10] },             // Shot 4 red challenger
  { f: 505, cInf: 10, focus: () => [0, 0.35, -10] },             // Shot 5 face-down in dirt
  { f: 606, cInf: 0 },                                           // Shot 6 saloon boardwalk race (sharp)
  { f: 780, cInf: 0 },                                           // Shot 7 golden riders wide (sharp)
  { f: 876, cInf: 8, focus: () => [0, 0.55, -7] },               // riders hitting dirt
  { f: 972, cInf: 10, focus: () => [-0.15, 1.45, -10] },         // Shot 8 nervous challenger
  { f: 1025, cInf: 14, focus: () => [0, 1.64, 10] },             // Eddie eyes CU
  { f: 1072, cInf: 13, focus: () => [-0.25, 1.56, -10] },        // challenger face ->
  { f: 1094, dur: 20, cInf: 15, focus: () => [-0.32, 0.96, -10] }, // zoom straight to twitching hand!
  { f: 1128, cInf: 8, focus: () => [POKER_ORIG[0] + 0.35, 0.96, POKER_ORIG[2] - 0.35] }, // Shot 9 saloon poker
  { f: 1164, dur: 18, cInf: 11, focus: () => [POKER_ORIG[0] + 0.65, 0.85, POKER_ORIG[2] - 0.72] }, // phone catch CU
  { f: 1344, cInf: 5, focus: () => [BOOTH_ORIG[0], 1.54, BOOTH_ORIG[2] + 0.1] }, // Shot 10 telegraph booth
  { f: 1442, dur: 22, cInf: 9, focus: () => [BOOTH_ORIG[0] + 0.1, 1.44, BOOTH_ORIG[2] + 0.1] },
  { f: 1522, cInf: 11, focus: () => [0, 1.48, 10] },             // Shot 11 Eddie calm
  { f: 1580, cInf: 15, focus: () => [-0.32, 0.96, -10] },        // hand twitch CU
  { f: 1626, cInf: 12, focus: () => [0, 1.38, 10] },             // Eddie reflex draw!
];

export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export type Fg = { a: number; b: number; kind: "cactus" | "barrel"; pos: V3; s: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 99, b: 244, kind: "barrel", pos: [-1.45, 0, -4.6], s: 0.95, yaw: 0.3 },
  { a: 780, b: 876, kind: "cactus", pos: [4.2, 0, -16.5], s: 2.1, yaw: 0.4 },
  { a: 1522, b: 1580, kind: "barrel", pos: [1.35, 0, 4.3], s: 0.95, yaw: -0.2 },
];
