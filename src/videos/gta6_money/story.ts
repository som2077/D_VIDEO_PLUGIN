// Shot plan, exact event landmarks synced to words.json, camera paths & DOF for The First-Hour Money Challenge in GTA 6.
import { LightName } from "./lights";

export const FPS = 30;
export const TOTAL = 1380; // 46.000 s @ 30fps
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const glide = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };

// Set origins across the world
export const STORE_ORIG: V3 = [0, 0, 0];
export const TRUCK_ORIG: V3 = [120, 0, 0];
export const CHASE_ORIG: V3 = [240, 0, 0];
export const BLVD_ORIG: V3 = [360, 0, 0];

// Exact event landmarks synced to ~/gta6-money-short/voice/words.json
export const T_FLASH = 186 / FPS;         // 6.20s  - hook flash into rules
export const T_SKIP_MISSION = 244 / FPS;  // 8.13s  - "no main story missions"
export const T_STORE_START = 378 / FPS;   // 12.60s - "For the first 15 minutes..."
export const T_REGISTER_GRAB = 458 / FPS; // 15.27s - "small convenience stores and cash registers"
export const T_PAST_850 = 572 / FPS;      // 19.07s - "barely pushed me past $850"
export const T_TRUCK_START = 612 / FPS;   // 20.40s - "The real jump happened at minute 25..."
export const T_TRUCK_HIT = 731 / FPS;     // 24.37s - "switched to armored truck hits"
export const T_DOUBLED = 788 / FPS;       // 26.27s - "doubled my money counter"
export const T_CHASE_START = 867 / FPS;   // 28.90s - "until a 3-star police chase"
export const T_LAST_RUN = 984 / FPS;      // 32.80s - "With 10 minutes left, I squeezed in one last quick run"
export const T_BUZZER = 1134 / FPS;       // 37.80s - "$4,850 total" -> 00:00 buzzer!
export const T_CTA_OUTRO = 1148 / FPS;    // 38.27s - "Not bad for hour one..."

export type SceneKind = "hook" | "rules" | "store" | "truck" | "chase" | "outro";
export type ShotDef = { id: number; a: number; b: number; light: LightName; scene: SceneKind };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 186, light: "viceSun", scene: "hook" },       // 0-6.20s: Rapid montage flashes + $0 -> $4,850 hook
  { id: 2, a: 186, b: 378, light: "viceSun", scene: "rules" },    // 6.20-12.60s: Skipping Story Mission halo ("NO STORY MISSIONS")
  { id: 3, a: 378, b: 612, light: "bodega", scene: "store" },     // 12.60-20.40s: 24/7 Bodega convenience store & cash register ($0 -> $875)
  { id: 4, a: 612, b: 867, light: "armored", scene: "truck" },    // 20.40-28.90s: Armored Truck hits ($1,920 -> $3,950 doubled!)
  { id: 5, a: 867, b: 984, light: "chase", scene: "chase" },      // 28.90-32.80s: 3-star police chase across Vice Causeway (12 min lost!)
  { id: 6, a: 984, b: TOTAL, light: "viceSun", scene: "outro" },  // 32.80-46.00s: Final 10-min stash run -> 00:00 buzzer -> $4,850 CTA!
];

export const XFADE: Record<number, number> = { 3: 6, 4: 6, 5: 6, 6: 6 };
export const FLASH_AT = 186;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
    }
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
const full = (c: Shot): Cam => ({ fov: 44, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 22)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 24) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 6, (n - i - 0.5) / 6));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// Shot 1: Rapid montage flashes across Store -> Armored Truck -> Ocean Blvd sprint
const S1_store = (f: number) => dolly([STORE_ORIG[0] - 1.5, 1.85, STORE_ORIG[2] - 4.8], [STORE_ORIG[0] + 0.1, 1.15, STORE_ORIG[2] + 0.6], pushK(f, 0, 0.0032), { fov: 46, roll: -0.02 });
const S1_truck = (f: number) => dolly([TRUCK_ORIG[0] - 1.5, 2.25, TRUCK_ORIG[2] - 7.4], [TRUCK_ORIG[0] + 0.25, 1.35, TRUCK_ORIG[2] + 1.0], pushK(f, 45, 0.0030), { fov: 48, roll: 0.02 });
const S1_blvd = (f: number) => dolly([BLVD_ORIG[0] - 2.0, 1.75, BLVD_ORIG[2] - 6.2], [BLVD_ORIG[0] + 0.2, 1.25, BLVD_ORIG[2] + 1.0], pushK(f, 95, 0.0026), { fov: 45 });

// Shot 2: Skipping glowing yellow Story Mission marker on Ocean Drive
const S2a = (f: number) => dolly([BLVD_ORIG[0] - 1.4, 1.90, BLVD_ORIG[2] - 6.8], [BLVD_ORIG[0] - 0.1, 1.35, BLVD_ORIG[2] + 1.2], pushK(f, 186, 0.0024), { fov: 46, roll: 0.02 });

// Shot 3: 24/7 Bodega convenience store & cash register grind ($0 -> $875)
const S3a = (f: number) => dolly([STORE_ORIG[0] - 1.6, 1.80, STORE_ORIG[2] - 5.2], [STORE_ORIG[0] + 0.1, 1.20, STORE_ORIG[2] + 0.8], pushK(f, 378, 0.0022), { fov: 45 });
const S3b = (f: number) => dolly([STORE_ORIG[0] + 1.2, 1.72, STORE_ORIG[2] - 4.2], [STORE_ORIG[0] - 0.15, 1.18, STORE_ORIG[2] + 0.9], pushK(f, 465, 0.0024), { fov: 42, roll: -0.02 });

// Shot 4: Armored Truck Hit & Doubled Cash Spike ($1,920 -> $3,950)
const S4a = (f: number) => dolly([TRUCK_ORIG[0] - 1.8, 2.30, TRUCK_ORIG[2] - 7.6], [TRUCK_ORIG[0] + 0.25, 1.35, TRUCK_ORIG[2] + 1.0], pushK(f, 612, 0.0022), { fov: 48 });
const S4b = (f: number) => dolly([TRUCK_ORIG[0] - 1.2, 2.05, TRUCK_ORIG[2] - 6.4], [TRUCK_ORIG[0] - 0.2, 1.30, TRUCK_ORIG[2] + 0.8], pushK(f, 731, 0.0024, 0.0045, 22), { fov: 46, roll: 0.02 });

// Shot 5: 3-Star Police Chase across Vice Causeway Bridge
const S5a = (f: number) => dolly([CHASE_ORIG[0] - 3.8, 2.75, CHASE_ORIG[2] - 9.2], [CHASE_ORIG[0] + 0.2, 1.15, CHASE_ORIG[2] + 3.2], pushK(f, 867, 0.0022), { fov: 50, roll: -0.025 });

// Shot 6: Last 10-min dash -> 00:00 Buzzer -> $4,850 Locked-in CTA
const S6a = (f: number) => dolly([BLVD_ORIG[0] + 2.1, 1.75, BLVD_ORIG[2] - 5.4], [BLVD_ORIG[0] - 0.1, 1.22, BLVD_ORIG[2] + 0.9], pushK(f, 984, 0.0024), { fov: 45 });
const S6b = (f: number) => dolly([BLVD_ORIG[0] - 1.3, 1.65, BLVD_ORIG[2] - 5.0], [BLVD_ORIG[0] + 0.1, 1.25, BLVD_ORIG[2] + 0.8], pushK(f, 1134, 0.0022, 0.004, 22), { fov: 43, roll: 0.015 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1_store }, { f: 45, cut: true, s: S1_truck }, { f: 95, cut: true, s: S1_blvd }],
  2: [{ f: 186, s: S2a }],
  3: [{ f: 378, s: S3a }, { f: 465, dur: 22, s: S3b }],
  4: [{ f: 612, s: S4a }, { f: 731, dur: 20, s: S4b }],
  5: [{ f: 867, s: S5a }],
  6: [{ f: 984, s: S6a }, { f: 1134, cut: true, s: S6b }],
};

const KICKS: [number, number][] = [
  [T_TRUCK_HIT, 0.85],
  [T_CHASE_START, 0.95],
  [T_BUZZER, 0.75],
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
  { f: 0, cInf: 0 },
  { f: 186, cInf: 5, focus: () => [BLVD_ORIG[0] + 0.4, 1.25, BLVD_ORIG[2] + 1.2] },
  { f: 378, cInf: 6, focus: () => [STORE_ORIG[0] + 0.1, 1.20, STORE_ORIG[2] + 0.8] },
  { f: 465, dur: 18, cInf: 8, focus: () => [STORE_ORIG[0] - 0.15, 1.18, STORE_ORIG[2] + 0.9] },
  { f: 612, cInf: 5, focus: () => [TRUCK_ORIG[0] - 0.2, 1.25, TRUCK_ORIG[2] + 0.9] },
  { f: 731, dur: 18, cInf: 7, focus: () => [TRUCK_ORIG[0] + 0.0, 1.15, TRUCK_ORIG[2] + 0.6] },
  { f: 867, cInf: 0 },
  { f: 984, cInf: 6, focus: () => [BLVD_ORIG[0] - 0.1, 1.22, BLVD_ORIG[2] + 0.9] },
  { f: 1134, cInf: 8, focus: () => [BLVD_ORIG[0] + 0.1, 1.25, BLVD_ORIG[2] + 0.8] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export type Fg = { a: number; b: number; kind: "trashbin"; pos: V3; s: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
