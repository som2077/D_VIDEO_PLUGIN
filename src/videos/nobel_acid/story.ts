// Shot list, exact event landmarks synced to words.json, camera paths & DOF for Nobel Prizes in Acid.
import { LightName } from "./lights";

export const FPS = 30;
export const TOTAL = 1806; // 60.200 s @ 30fps
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const glide = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };

// Set origins across world
export const STREET_ORIG: V3 = [0, 0, 0];
export const LAB_ORIG: V3 = [140, 0, 0];
export const MICRO_ORIG: V3 = [-140, 0, 0];
export const HALL_ORIG: V3 = [280, 0, 0];

// Key action timings synced frame-exact to ~/nobel-acid-short/voice/words.json
export const T_FLASH = 158 / FPS;        // 5.27s  - transition from street march to medals close-up
export const T_FINISHED = 434 / FPS;     // 14.47s - "finished"
export const T_POUR_START = 496 / FPS;   // 16.53s - "he poured in the acid"
export const T_DISSOLVED = 655 / FPS;    // 21.83s - "vanished ... orange liquid"
export const T_SHELF_SET = 735 / FPS;    // 24.50s - "placed it on a shelf"
export const T_SEARCH_IN = 826 / FPS;    // 27.53s - "soldiers searched the entire institute"
export const T_WALK_PAST = 944 / FPS;    // 31.47s - "walking right past the jar"
export const T_FLEE = 984 / FPS;         // 32.80s - "chemist fled to Sweden"
export const T_CAL_1945 = 1118 / FPS;    // 37.27s - "in 1945, still right where left"
export const T_MICRO_HNO3 = 1263 / FPS;  // 42.10s - "nitric acid pries a few atoms loose"
export const T_MICRO_HCL = 1324 / FPS;   // 44.13s - "hydrochloric acid grabs them"
export const T_PIPETTE = 1440 / FPS;     // 48.00s - "added one more chemical"
export const T_PRECIP = 1510 / FPS;      // 50.33s - "gold fell right back out ... pile of dust"
export const T_RECAST = 1580 / FPS;      // 52.67s - "Nobel Foundation recast both medals"

export type SceneKind = "canal" | "medals" | "dissolve" | "shelf" | "escape" | "cal1945" | "micro" | "precip" | "ceremony";
export type ShotDef = { id: number; a: number; b: number; light: LightName; scene: SceneKind };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 158, light: "street", scene: "canal" },       // 0–5.3s: Nazis march along Copenhagen canal; chemist peeks -> flash
  { id: 2, a: 158, b: 318, light: "lab", scene: "medals" },       // 5.3–10.6s: Engraved M. v. LAUE & J. FRANCK 23k gold medals CU
  { id: 3, a: 318, b: 728, light: "lab", scene: "dissolve" },     // 10.6–24.3s: Nervous stakes -> Lab 3 AQUA REGIA jar pour & spinning clock hours
  { id: 4, a: 728, b: 982, light: "lab", scene: "shelf" },        // 24.3–32.7s: Orange jar placed among dozens of bottles -> soldiers search & walk past
  { id: 5, a: 982, b: 1054, light: "street", scene: "escape" },   // 32.7–35.1s: Chemist flees across harbor sign -> SWEDEN
  { id: 6, a: 1054, b: 1190, light: "lab", scene: "cal1945" },    // 35.1–39.7s: Calendar flipping 1940 -> 1945 with untouched orange jar on shelf
  { id: 7, a: 1190, b: 1438, light: "micro", scene: "micro" },    // 39.7–47.9s: Microscopic gold lattice + HNO3 prying & HCl grabbing ions
  { id: 8, a: 1438, b: 1580, light: "lab", scene: "precip" },     // 47.9–52.7s: Pipette reagent drop -> sparkly pile of precipitated gold dust
  { id: 9, a: 1580, b: TOTAL, light: "gold", scene: "ceremony" }, // 52.7–60.2s: Recast golden Nobel medals presented back to smiling physicists!
];

export const XFADE: Record<number, number> = { 3: 6, 4: 6, 5: 6, 6: 6, 7: 8, 8: 6, 9: 8 };
export const FLASH_AT = 158;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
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

// Shot 1: Copenhagen Nyhavn canal houses, soldiers marching on cobbles, chemist at institute window
const S1a = (f: number) => dolly([-3.8, 2.30, -14.2], [0.5, 1.55, 2.5], pushK(f, 0, 0.0024), { fov: 46 });
const S1b = (f: number) => dolly([0.8, 2.1, -6.8], [3.6, 1.95, 1.5], pushK(f, 70, 0.0028), { fov: 39, roll: -0.03 });

// Shot 2: Close-up of the two engraved 23k gold Nobel medals on dark blue velvet (at LAB_ORIG)
const S2a = (f: number) => dolly([LAB_ORIG[0] - 0.30, 1.55, LAB_ORIG[2] - 2.85], [LAB_ORIG[0], 1.15, LAB_ORIG[2] - 0.18], pushK(f, 158, 0.0024, 0.0045, 24), { fov: 41 });

// Shot 3: Sweating chemist pouring acid into AQUA REGIA jar while spinning clock runs hours
const S3a = (f: number) => dolly([LAB_ORIG[0] - 0.65, 1.68, LAB_ORIG[2] - 4.45], [LAB_ORIG[0] + 0.08, 1.34, LAB_ORIG[2] + 0.15], pushK(f, 315, 0.0022), { fov: 46 });
const S3b = (f: number) => dolly([LAB_ORIG[0] + 0.55, 1.50, LAB_ORIG[2] - 3.65], [LAB_ORIG[0] - 0.02, 1.24, LAB_ORIG[2] + 0.05], pushK(f, 495, 0.0025), { fov: 44, roll: -0.03 });

// Shot 4: Shelf of lab bottles + April 1940 calendar -> Soldiers rifling drawers & walking right past the orange jar!
const S4a = (f: number) => dolly([LAB_ORIG[0] - 0.35, 2.02, LAB_ORIG[2] - 3.85], [LAB_ORIG[0] + 0.25, 1.95, LAB_ORIG[2] + 2.5], pushK(f, 725, 0.0020), { fov: 43 });
const S4b = (f: number) => dolly([LAB_ORIG[0] - 2.35, 1.72, LAB_ORIG[2] - 4.55], [LAB_ORIG[0] + 0.25, 1.45, LAB_ORIG[2] + 1.8], pushK(f, 822, 0.0024), { fov: 45, roll: 0.03 });

// Shot 5: Chemist fleeing along pier toward SWEDEN -> sign
const S5a = (f: number) => dolly([STREET_ORIG[0] - 2.2, 1.58, STREET_ORIG[2] - 5.8], [STREET_ORIG[0] + 1.5, 1.35, STREET_ORIG[2] + 1.5], pushK(f, 978, 0.0025), { fov: 44, roll: -0.025 });

// Shot 6: Back on shelf — calendar flips 1940 -> 1945 while orange jar gleams untouched
const S6a = (f: number) => dolly([LAB_ORIG[0] + 0.32, 1.98, LAB_ORIG[2] - 4.25], [LAB_ORIG[0] + 0.22, 1.88, LAB_ORIG[2] + 2.5], pushK(f, 1050, 0.0024), { fov: 45 });

// Shot 7: Microscopic gold atom cluster being pried by HNO3 and captured by HCl (MICRO_ORIG)
const S7a = (f: number) => {
  const u = (f - 1190) / 248;
  const a = -0.35 + u * 0.70;
  return { pos: [MICRO_ORIG[0] + Math.sin(a) * 3.1, 1.65 - 0.1 * u, MICRO_ORIG[2] - Math.cos(a) * 3.1] as V3, look: [MICRO_ORIG[0], 1.45, MICRO_ORIG[2]] as V3, fov: 40, roll: -0.02 + 0.04 * u };
};

// Shot 8: Chemist adding precipitating chemical -> gold dust settles to jar bottom
const S8a = (f: number) => dolly([LAB_ORIG[0] - 0.85, 1.48, LAB_ORIG[2] - 3.65], [LAB_ORIG[0] - 0.12, 1.24, LAB_ORIG[2] + 0.05], pushK(f, 1434, 0.0024), { fov: 44 });

// Shot 9: 1945 Stockholm Nobel Hall — recast gold medals returned to smiling Max von Laue & James Franck!
const S9a = (f: number) => dolly([HALL_ORIG[0] + 0.28, 1.50, HALL_ORIG[2] - 2.95], [HALL_ORIG[0], 1.18, HALL_ORIG[2] - 0.15], pushK(f, 1574, 0.0020), { fov: 41 });
const S9b = (f: number) => dolly([HALL_ORIG[0] - 0.45, 1.58, HALL_ORIG[2] - 5.75], [HALL_ORIG[0], 1.32, HALL_ORIG[2] + 0.5], pushK(f, 1665, 0.0022), { fov: 48, roll: 0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 70, dur: 24, s: S1b }],
  2: [{ f: 158, s: S2a }],
  3: [{ f: 315, s: S3a }, { f: 495, dur: 24, s: S3b }],
  4: [{ f: 725, s: S4a }, { f: 822, dur: 24, s: S4b }],
  5: [{ f: 978, s: S5a }],
  6: [{ f: 1050, s: S6a }],
  7: [{ f: 1186, s: S7a }],
  8: [{ f: 1434, s: S8a }],
  9: [{ f: 1574, s: S9a }, { f: 1665, dur: 26, s: S9b }],
};

const KICKS: [number, number][] = [
  [T_SEARCH_IN, 0.9],
  [T_PRECIP, 0.7],
  [T_RECAST, 0.8],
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
  { f: 0, cInf: 0 }, // Establishing canal street sharp
  { f: 70, dur: 20, cInf: 9, focus: () => [3.6, 1.95, 1.5] },
  { f: 158, cInf: 12, focus: () => [LAB_ORIG[0], 1.12, LAB_ORIG[2] - 0.15] },
  { f: 318, cInf: 7, focus: () => [LAB_ORIG[0] + 0.15, 1.25, LAB_ORIG[2] + 0.1] },
  { f: 495, dur: 22, cInf: 11, focus: () => [LAB_ORIG[0] + 0.12, 1.16, LAB_ORIG[2] - 0.1] },
  { f: 728, cInf: 8, focus: () => [LAB_ORIG[0] + 0.25, 1.95, LAB_ORIG[2] + 2.5] },
  { f: 822, cInf: 6, focus: () => [LAB_ORIG[0] + 0.25, 1.45, LAB_ORIG[2] + 1.8] },
  { f: 982, cInf: 7, focus: () => [1.5, 1.35, 1.5] },
  { f: 1054, cInf: 8, focus: () => [LAB_ORIG[0] + 0.22, 1.88, LAB_ORIG[2] + 2.5] },
  { f: 1190, cInf: 9, focus: () => [MICRO_ORIG[0], 1.45, MICRO_ORIG[2]] },
  { f: 1438, cInf: 10, focus: () => [LAB_ORIG[0] - 0.12, 1.24, LAB_ORIG[2] + 0.05] },
  { f: 1580, cInf: 9, focus: () => [HALL_ORIG[0], 1.18, HALL_ORIG[2] - 0.15] },
  { f: 1665, dur: 22, cInf: 5, focus: () => [HALL_ORIG[0], 1.32, HALL_ORIG[2] + 0.5] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export type Fg = { a: number; b: number; kind: "bollard"; pos: V3; s: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 0, b: 158, kind: "bollard", pos: [-1.8, 0, -9.2], s: 1.0, yaw: 0 },
];
