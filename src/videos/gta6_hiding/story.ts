// Shot plan, exact event landmarks synced to words.json, camera choreography & DOF for The GTA 6 Police Hiding Spot Experiment.
import { LightName } from "./lights";

export const FPS = 30;
export const TOTAL = 1425; // 47.500 s @ 30fps
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const glide = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };

// Set origins across the world
export const ALLEY_ORIG: V3 = [0, 0, 0];
export const ROOF_ORIG: V3 = [120, 0, 0];
export const DOCK_ORIG: V3 = [240, 0, 0];
export const BLVD_ORIG: V3 = [360, 0, 0];

// Exact event landmarks synced to ~/gta6-hiding-short/voice/words.json
export const T_FLASH = 164 / FPS;            // 5.47s  - hook flash into main experiment
export const T_SPOT1_START = 242 / FPS;      // 8.07s  - "First, I got a 3-star wanted level..."
export const T_DUCK = 311 / FPS;             // 10.37s - "ducked behind a dumpster"
export const T_FAN_OUT = 502 / FPS;          // 16.73s - "officers fanned out on foot"
export const T_CHECK_CORNERS = 552 / FPS;    // 18.40s - "checked corners"
export const T_SPOT1_BUSTED = 583 / FPS;     // 19.43s - "spotted me in 11 seconds"
export const T_SPOT2_START = 632 / FPS;      // 21.07s - "Spot two: climbing onto a high rooftop"
export const T_ROOF_HIDE = 682 / FPS;        // 22.73s - behind AC unit out of street view
export const T_CARS_PASS = 742 / FPS;        // 24.73s - "patrol cars drove right past below"
export const T_CHOPPER = 814 / FPS;          // 27.13s - "until a helicopter swept the roof"
export const T_SPOT2_SPOTTED = 855 / FPS;    // 28.50s - "forced me to bail" -> SPOTTED
export const T_SPOT3_START = 890 / FPS;      // 29.67s - "Spot three was the weirdest test"
export const T_DOCK_SLIDE = 944 / FPS;       // 31.47s - "slipping under a low dock bridge crawlspace"
export const T_CONE_PASS = 1016 / FPS;       // 33.87s - "search cone passed overhead"
export const T_BOOTS_ABOVE = 1061 / FPS;     // 35.37s - "Footsteps walked directly above me"
export const T_FLASHLIGHT_WATER = 1122 / FPS;// 37.40s - "flashlights scanned the water"
export const T_STARS_BLINK = 1170 / FPS;     // 39.00s - "wanted stars actually started blinking out"
export const T_SPOT3_ESCAPED = 1230 / FPS;   // 41.00s - stars clear -> ESCAPED
export const T_WALK_OUT = 1245 / FPS;        // 41.50s - "They never checked underneath"
export const T_CAR_TEASE = 1314 / FPS;       // 43.80s - "Next up, I'm testing the fastest car..."

export type SceneKind = "hook" | "blvd" | "alley" | "rooftop" | "dock" | "outro";
export type ShotDef = { id: number; a: number; b: number; light: LightName; scene: SceneKind };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 164, light: "viceDusk", scene: "hook" },       // 0-5.47s: Split-flash preview of all 3 spots + Vice chase
  { id: 2, a: 164, b: 242, light: "viceDusk", scene: "blvd" },     // 5.47-8.07s: "Only one of these three hiding spots actually worked"
  { id: 3, a: 242, b: 632, light: "alley", scene: "alley" },       // 8.07-21.07s: SPOT 1 Alley Dumpster (Fail in 11s)
  { id: 4, a: 632, b: 890, light: "rooftop", scene: "rooftop" },   // 21.07-29.67s: SPOT 2 Rooftop AC Ledge (Helicopter Spotted)
  { id: 5, a: 890, b: 1240, light: "dock", scene: "dock" },        // 29.67-41.33s: SPOT 3 Low Dock Crawlspace (Escaped!)
  { id: 6, a: 1240, b: TOTAL, light: "viceDusk", scene: "outro" }, // 41.33-47.50s: Calm walkout + 1/3 WORKED + fastest car tease
];

export const XFADE: Record<number, number> = { 3: 6, 4: 6, 5: 6, 6: 6 };
export const FLASH_AT = 164;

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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 26) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 6, (n - i - 0.5) / 6));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// Shot 1: Rapid split-flash cuts across Spot 1 (Alley Dumpster), Spot 2 (Rooftop), Spot 3 (Under Dock), then Vice Chase
const S1_alley = (f: number) => dolly([ALLEY_ORIG[0] - 1.5, 1.85, ALLEY_ORIG[2] - 4.2], [ALLEY_ORIG[0] + 0.3, 1.0, ALLEY_ORIG[2] + 0.6], pushK(f, 0, 0.0032), { fov: 46, roll: -0.02 });
const S1_roof = (f: number) => dolly([ROOF_ORIG[0] + 2.4, 15.8, ROOF_ORIG[2] - 4.8], [ROOF_ORIG[0] - 0.2, 14.9, ROOF_ORIG[2] + 0.2], pushK(f, 35, 0.0032), { fov: 46, roll: 0.025 });
const S1_dock = (f: number) => dolly([DOCK_ORIG[0] + 1.6, 1.05, DOCK_ORIG[2] - 4.5], [DOCK_ORIG[0] - 0.1, 0.9, DOCK_ORIG[2] + 0.8], pushK(f, 70, 0.0034), { fov: 42, roll: -0.02 });
const S1_blvd = (f: number) => dolly([BLVD_ORIG[0] - 2.6, 1.9, BLVD_ORIG[2] - 8.2], [BLVD_ORIG[0] + 0.4, 1.4, BLVD_ORIG[2] + 1.5], pushK(f, 108, 0.0028), { fov: 48 });

// Shot 2: Vice Ocean Drive Blvd — player running past neon palms while patrol cruiser flashes
const S2a = (f: number) => dolly([BLVD_ORIG[0] - 2.2, 1.85, BLVD_ORIG[2] - 7.0], [BLVD_ORIG[0] + 0.5, 1.35, BLVD_ORIG[2] + 2.0], pushK(f, 164, 0.0026), { fov: 46, roll: 0.02 });

// Shot 3: SPOT 1 — Alley Dumpster
const S3a = (f: number) => dolly([ALLEY_ORIG[0] - 1.4, 2.05, ALLEY_ORIG[2] - 6.8], [ALLEY_ORIG[0] + 0.2, 1.15, ALLEY_ORIG[2] + 0.8], pushK(f, 242, 0.0022), { fov: 46 });
const S3b = (f: number) => dolly([ALLEY_ORIG[0] + 2.1, 3.8, ALLEY_ORIG[2] - 5.2], [ALLEY_ORIG[0] + 0.1, 1.0, ALLEY_ORIG[2] + 1.8], pushK(f, 370, 0.0020), { fov: 48, roll: -0.025 });
const S3c = (f: number) => dolly([ALLEY_ORIG[0] - 1.65, 2.25, ALLEY_ORIG[2] - 5.65], [ALLEY_ORIG[0] + 0.02, 1.15, ALLEY_ORIG[2] + 0.65], pushK(f, 500, 0.0024, 0.0045, 22), { fov: 46, roll: 0.02 });

// Shot 4: SPOT 2 — Rooftop AC Ledge (y = 14.0 roof surface)
const S4a = (f: number) => dolly([ROOF_ORIG[0] - 2.6, 15.8, ROOF_ORIG[2] - 5.2], [ROOF_ORIG[0] + 0.2, 14.95, ROOF_ORIG[2] + 0.3], pushK(f, 632, 0.0024), { fov: 46 });
const S4b = (f: number) => dolly([ROOF_ORIG[0] + 0.8, 16.0, ROOF_ORIG[2] + 4.35], [ROOF_ORIG[0] - 0.5, 0.8, ROOF_ORIG[2] + 11.4], pushK(f, 735, 0.0020), { fov: 50, roll: -0.025 });
const S4c = (f: number) => dolly([ROOF_ORIG[0] - 2.6, 16.9, ROOF_ORIG[2] - 7.8], [ROOF_ORIG[0] + 0.3, 16.6, ROOF_ORIG[2] + 1.2], pushK(f, 808, 0.0024, 0.0045, 22), { fov: 50, roll: 0.025 });

// Shot 5: SPOT 3 — Under Low Dock / Narrow Bridge Crawlspace
const S5a = (f: number) => dolly([DOCK_ORIG[0] + 3.2, 1.55, DOCK_ORIG[2] - 5.6], [DOCK_ORIG[0] - 0.1, 1.05, DOCK_ORIG[2] + 0.8], pushK(f, 890, 0.0024), { fov: 46 });
const S5b = (f: number) => dolly([DOCK_ORIG[0] - 1.5, 1.38, DOCK_ORIG[2] - 4.7], [DOCK_ORIG[0] + 0.0, 1.25, DOCK_ORIG[2] + 1.0], pushK(f, 1010, 0.0022), { fov: 48, roll: -0.02 });
const S5c = (f: number) => dolly([DOCK_ORIG[0] + 1.05, 1.26, DOCK_ORIG[2] - 4.15], [DOCK_ORIG[0] - 0.05, 1.22, DOCK_ORIG[2] + 1.0], pushK(f, 1115, 0.0024), { fov: 45, roll: 0.015 });

// Shot 6: Outro Walkout & Fastest Car Tease
const S6a = (f: number) => dolly([BLVD_ORIG[0] - 0.8, 1.65, BLVD_ORIG[2] - 5.2], [BLVD_ORIG[0] + 0.0, 1.25, BLVD_ORIG[2] + 1.2], pushK(f, 1240, 0.0022), { fov: 44 });
const S6b = (f: number) => dolly([BLVD_ORIG[0] - 2.2, 1.72, BLVD_ORIG[2] - 6.4], [BLVD_ORIG[0] + 1.2, 0.95, BLVD_ORIG[2] + 3.2], pushK(f, 1314, 0.0024), { fov: 46, roll: -0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1_alley }, { f: 35, cut: true, s: S1_roof }, { f: 70, cut: true, s: S1_dock }, { f: 108, cut: true, s: S1_blvd }],
  2: [{ f: 164, s: S2a }],
  3: [{ f: 242, s: S3a }, { f: 370, dur: 24, s: S3b }, { f: 500, dur: 22, s: S3c }],
  4: [{ f: 632, s: S4a }, { f: 735, cut: true, s: S4b }, { f: 808, cut: true, s: S4c }],
  5: [{ f: 890, s: S5a }, { f: 1010, dur: 24, s: S5b }, { f: 1115, dur: 24, s: S5c }],
  6: [{ f: 1240, s: S6a }, { f: 1314, dur: 24, s: S6b }],
};

const KICKS: [number, number][] = [
  [T_SPOT1_BUSTED, 1.0],
  [T_SPOT2_SPOTTED, 1.0],
  [T_SPOT3_ESCAPED, 0.65],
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
  { f: 164, cInf: 6, focus: () => [BLVD_ORIG[0] + 0.5, 1.35, BLVD_ORIG[2] + 2.0] },
  { f: 242, cInf: 6, focus: () => [ALLEY_ORIG[0] + 0.2, 1.15, ALLEY_ORIG[2] + 0.8] },
  { f: 370, cInf: 0 },
  { f: 500, dur: 18, cInf: 10, focus: () => [ALLEY_ORIG[0] + 0.35, 1.15, ALLEY_ORIG[2] + 1.1] },
  { f: 632, cInf: 7, focus: () => [ROOF_ORIG[0] + 0.2, 14.95, ROOF_ORIG[2] + 0.3] },
  { f: 735, cInf: 0 },
  { f: 808, dur: 16, cInf: 8, focus: () => [ROOF_ORIG[0] + 0.1, 15.3, ROOF_ORIG[2] + 0.4] },
  { f: 890, cInf: 6, focus: () => [DOCK_ORIG[0] - 0.1, 0.95, DOCK_ORIG[2] + 0.6] },
  { f: 1115, dur: 20, cInf: 9, focus: () => [DOCK_ORIG[0] - 0.05, 1.12, DOCK_ORIG[2] + 1.1] },
  { f: 1240, cInf: 8, focus: () => [BLVD_ORIG[0] + 0.1, 1.25, BLVD_ORIG[2] + 0.5] },
  { f: 1314, dur: 20, cInf: 6, focus: () => [BLVD_ORIG[0] + 1.2, 0.95, BLVD_ORIG[2] + 2.8] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export type Fg = { a: number; b: number; kind: "trashbin" | "piling"; pos: V3; s: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 242, b: 370, kind: "trashbin", pos: [ALLEY_ORIG[0] - 1.75, 0, ALLEY_ORIG[2] - 3.5], s: 1.0, yaw: 0.2 },
  { a: 890, b: 1010, kind: "piling", pos: [DOCK_ORIG[0] + 4.3, 0, DOCK_ORIG[2] - 2.4], s: 1.0, yaw: 0 },
];
