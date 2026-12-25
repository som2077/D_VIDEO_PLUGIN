// Shot list, frame-exact landmarks synced to words.json, camera paths, 3D->2D callout projection, and DOF for GTA 6 NPC Phone Experiment.
import * as THREE from "three";
import { LightName } from "./lights";

export const FPS = 30;
export const TOTAL = 1474; // 49.137 s @ 30fps
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const glide = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };

// Unified Downtown Vice City / Ocean Beach Boulevard (z = -50..+85)
// Intersection donut zone: z = 0..10; Café Palms patio: right sidewalk x = +6.5..+11.5, z = +26..+44
export const DOWNTOWN_ORIG: V3 = [0, 0, 0];

// Key action timings synced frame-exact to ~/gta6-phone-short/voice/words.json
export const FLASH_AT = 174;             // 5.80s  - transition from hook zoom to downtown overview
export const T_HOOK_PHONES = 115 / FPS;  // 3.83s  - "pulled out their phones"
export const T_TEST1 = 398 / FPS;        // 13.27s - "Test one: blocking traffic and doing donuts"
export const T_NPC_TRACK = 638 / FPS;    // 21.27s - "stopped, raised their phones, and actually tracked my car"
export const T_TEST2 = 760 / FPS;        // 25.33s - "Test two: standing on top of a parked car in front of a café"
export const T_REC = 870 / FPS;          // 29.00s - "One guy started recording"
export const T_BACK = 912 / FPS;         // 30.40s - "another backed away while filming"
export const T_CALL = 995 / FPS;         // 33.17s - "calling it in"
export const T_TEST3 = 1034 / FPS;       // 34.47s - "Test three: walking right up to the NPCs"
export const T_STARE = 1130 / FPS;       // 37.67s - "staring back"
export const T_LOWER = 1200 / FPS;       // 40.00s - "lowered their phones or backed off"
export const T_AUDIENCE = 1304 / FPS;    // 43.47s - "spawns an audience"

export type SceneKind = "hook" | "overview" | "donuts" | "track" | "cafe_hero" | "cafe_react" | "confront" | "audience";
export type ShotDef = { id: number; a: number; b: number; light: LightName; scene: SceneKind };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 174,   light: "day",    scene: "hook" },       // 0.0–5.8s: Quick zoom onto 4 NPCs pulling out glowing phones
  { id: 2, a: 174,  b: 398,   light: "street", scene: "overview" },   // 5.8–13.3s: Wide downtown Vice City street & crowd intro
  { id: 3, a: 398,  b: 530,   light: "street", scene: "donuts" },     // 13.3–17.7s: Test 1 — sports car spinning 360 donuts, traffic blocked
  { id: 4, a: 530,  b: 760,   light: "street", scene: "track" },      // 17.7–25.3s: Sidewalk NPCs raise phones & track spinning car!
  { id: 5, a: 760,  b: 868,   light: "cafe",   scene: "cafe_hero" },  // 25.3–28.9s: Test 2 — Hero standing on parked car outside Café Palms
  { id: 6, a: 868,  b: 1034,  light: "cafe",   scene: "cafe_react" }, // 28.9–34.5s: 3 NPCs: filming, backing away filming, calling it in!
  { id: 7, a: 1034, b: 1304,  light: "day",    scene: "confront" },   // 34.5–43.5s: Test 3 — Hero walks up staring; NPC lowers phone & backs off!
  { id: 8, a: 1304, b: TOTAL, light: "cafe",   scene: "audience" },   // 43.5–49.1s: Wide crowd of 11 NPCs watching with phones out!
];

export const XFADE: Record<number, number> = {};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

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
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 20)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 22) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 6, (n - i - 0.5) / 6));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// Shared animated positions for world/cast/callouts
export const heroApproachX = (f: number) => 2.2 + smooth((f - 1034) / 145) * 3.15; // Hero walks from x=2.2 to x=5.35 toward NPC at x=6.8
export const npcBackOffX = (f: number) => 6.85 + smooth((f - 1215) / 70) * 1.15;  // Confront NPC steps back from 6.85 -> 8.0
export const cafeBackNpcZ = (f: number) => 33.8 + smooth((f - 910) / 85) * 2.2;    // Backing away while filming at café (z 33.8 -> 36.0)

// Shot 1 (Hook): Quick zoom onto 4 NPCs pulling out glowing phones along sidewalk (x = 6.8..7.6, z = 4..8)
const S1 = (f: number) => dolly([1.8, 1.85, 2.2], [7.1, 1.35, 6.2], pushK(f, 0, 0.0038, 0.007, 26), { fov: 43, roll: -0.025 });
// Shot 2 (Overview): Gliding push down sunny downtown Vice City boulevard toward intersection
const S2 = (f: number) => {
  const u = smooth((f - 174) / 224);
  return { pos: [-1.8 + u * 1.6, 3.8 - u * 0.6, -15.5 + u * 11.0] as V3, look: [1.5, 1.5, 12.0 + u * 4.0] as V3, fov: 48, roll: 0.02 - u * 0.04 };
};
// Shot 3 (Test 1 Donuts): Dynamic elevated corner framing spinning sports car + traffic stopped behind!
const S3 = (f: number) => dolly([-4.8, 3.4, -4.5], [0.5, 0.9, 5.2], pushK(f, 398, 0.0022), { fov: 48, roll: 0.03 });
// Shot 4 (Test 1 Reaction): Frames spinning car on left + 4 sidewalk NPCs tracking it with phones on right!
const S4 = (f: number) => dolly([-1.4, 2.15, -2.2], [4.5, 1.25, 7.0], pushK(f, 530, 0.0018, 0.004, 20), { fov: 48, roll: -0.02 });
// Shot 5 (Test 2 Hero on Parked Car): Outside Café Palms patio (parked car at x=4.2, z=33.5)
const S5 = (f: number) => dolly([0.2, 2.35, 27.6], [5.4, 1.85, 34.0], pushK(f, 760, 0.0025), { fov: 46, roll: -0.025 });
// Shot 6 (Test 2 Café Crowd Reactions): Frames all 3 Café NPCs (recording, backing away, calling it in!)
const S6 = (f: number) => dolly([2.2, 2.1, 27.8], [7.6, 1.35, 34.8], pushK(f, 868, 0.0020), { fov: 46, roll: 0.02 });
// Shot 7 (Test 3 Confrontation): Side-angle tracking Hero walking up to NPC & watching NPC lower phone + back off
const S7 = (f: number) => {
  const u = smooth((f - 1034) / 260);
  return { pos: [3.2 + u * 0.8, 1.85, 42.6 - u * 1.4] as V3, look: [5.4 + u * 0.9, 1.38, 49.0] as V3, fov: 42, roll: -0.015 + u * 0.03 };
};
// Shot 8 (Closer: Spawns an Audience): Wide rising pull-back showing 11 NPCs watching Hero with phones out
const S8 = (f: number) => {
  const u = smooth((f - 1304) / 170);
  return { pos: [-3.2 - u * 1.2, 3.2 + u * 2.2, -5.5 - u * 4.5] as V3, look: [2.2, 1.25, 6.2] as V3, fov: 50, roll: 0.02 };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }],
  2: [{ f: 174, s: S2 }],
  3: [{ f: 398, s: S3 }],
  4: [{ f: 530, s: S4 }],
  5: [{ f: 760, s: S5 }],
  6: [{ f: 868, s: S6 }],
  7: [{ f: 1034, s: S7 }],
  8: [{ f: 1304, s: S8 }],
};

export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0,    cInf: 9,  focus: () => [7.1, 1.35, 6.2] },
  { f: 174,  cInf: 0 },
  { f: 398,  cInf: 4,  focus: () => [0.5, 0.9, 5.2] },
  { f: 530,  cInf: 7,  focus: () => [6.5, 1.35, 6.8] },
  { f: 760,  cInf: 6,  focus: () => [4.2, 2.0, 33.5] },
  { f: 868,  cInf: 8,  focus: () => [7.5, 1.35, 34.5] },
  { f: 1034, cInf: 9,  focus: (f) => [npcBackOffX(f), 1.38, 49.0] },
  { f: 1304, dur: 24, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export type Fg = { a: number; b: number; kind: "hydrant"; pos: V3; s: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 174, b: 398, kind: "hydrant", pos: [-4.6, 0, -6.5], s: 1.0 },
];

// ---------------- 3D -> 2D Screen Projection for Circle-Zoom Callouts ----------------
const _cam = new THREE.PerspectiveCamera(44, 1080 / 1920, 0.2, 1500);
const _p3 = new THREE.Vector3();

export function projectToScreen(worldPos: V3, f: number): { x: number; y: number; visible: boolean } {
  const s = shotAt(f);
  const c = camAt(s.id, f);
  _cam.fov = c.fov;
  _cam.aspect = 1080 / 1920;
  _cam.position.set(...c.pos);
  _cam.up.set(0, 1, 0);
  _cam.lookAt(...c.look);
  _cam.rotateZ(c.roll);
  _cam.updateProjectionMatrix();
  _cam.updateMatrixWorld();
  _p3.set(...worldPos).project(_cam);
  const visible = _p3.z > -1 && _p3.z < 1 && Math.abs(_p3.x) < 0.96 && Math.abs(_p3.y) < 0.96;
  return {
    x: (_p3.x * 0.5 + 0.5) * 1080,
    y: (-_p3.y * 0.5 + 0.5) * 1920,
    visible,
  };
}

export type Callout = {
  id: string;
  label: string;
  color: string;
  radius: number;
  x: number;
  y: number;
  pop: number; // 0..1 pop-in scale
};

export type HudInfo = {
  badge: string | null;
  callouts: Callout[];
};

export function overlayAt(f: number): HudInfo {
  const s = shotAt(f);
  let badge: string | null = null;
  if (s.id === 1) badge = "EXPERIMENT: NPC PHONES";
  else if (s.id === 3 || s.id === 4) badge = "TEST 01 • SIDEWALK DONUTS";
  else if (s.id === 5 || s.id === 6) badge = "TEST 02 • CAFÉ CROWD";
  else if (s.id === 7) badge = "TEST 03 • CLOSE CONFRONTATION";
  else if (s.id === 8) badge = "RESULT • SPAWNS AN AUDIENCE";

  const callouts: Callout[] = [];
  const add = (id: string, fStart: number, fEnd: number, pos: V3, label: string, color: string, radius = 64) => {
    if (f < fStart || f > fEnd) return;
    const pr = projectToScreen(pos, f);
    if (!pr.visible) return;
    const pop = Math.min(1, (f - fStart + 1) / 8);
    callouts.push({ id, label, color, radius, x: pr.x, y: pr.y, pop });
  };

  // Hook: circle-zoom on raised phones!
  add("hk1", 90, 173, [6.75, 1.38, 5.2], "FILMING • REC", "#5cf2ff", 68);
  add("hk2", 118, 173, [7.25, 1.38, 7.6], "PULLED OUT PHONE", "#ffd23f", 64);

  // Test 1: NPC tracking spinning car
  add("t1a", 630, 759, [6.75, 1.38, 5.4], "TRACKING CAR", "#5cf2ff", 68);
  add("t1b", 675, 759, [7.25, 1.38, 8.2], "FILMING", "#ffd23f", 60);

  // Test 2: 3 distinct reactions outside Café Palms
  add("t2_rec", 870, 1033, [6.65, 1.38, 31.8], "RECORDING", "#5cf2ff", 64);
  add("t2_back", 912, 1033, [7.35, 1.38, cafeBackNpcZ(f)], "BACKING AWAY", "#ffd23f", 64);
  add("t2_call", 978, 1033, [8.65, 1.52, 34.4], "CALLING IT IN", "#ff5c72", 64);

  // Test 3: NPC lowers phone as Hero walks close
  add("t3_film", 1045, 1198, [npcBackOffX(f) - 0.15, 1.38, 49.0], "FILMING", "#5cf2ff", 66);
  add("t3_drop", 1200, 1303, [npcBackOffX(f) - 0.15, 1.05, 49.0], "LOWERS PHONE", "#ffd23f", 68);

  // Closer: Crowd watching
  add("aud1", 1330, TOTAL, [6.8, 1.38, 5.2], "AUDIENCE • REC", "#5cf2ff", 58);
  add("aud2", 1365, TOTAL, [-6.5, 1.38, 6.4], "FILMING", "#ffd23f", 58);

  return { badge, callouts };
}
