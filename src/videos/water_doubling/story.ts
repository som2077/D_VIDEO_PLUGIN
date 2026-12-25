// Timeline, story physics, camera grammar, lens and impact tables for
// "Every Second, the Water Doubles" (~69.5 s, 1440x2560 final, 30 fps).
// Every beat is timed to voice words.json (see out/water_doubling/SCRIPT.md for the shot plan and sources).
export const FPS = 30;
export const TOTAL = 2086;
export type V3 = [number, number, number];
export type LightName = "day" | "golden" | "space";
export type SetName = "harbor" | "everest" | "ocean" | "space";

export const D0 = 1.2; // harbor quay / land top (m)
export const TOWER = { x: 24.2, z: -38.8, w: 5.0, base: 30.5, bodyTop: 44.4, clockY: 40.0, apex: 50.8 };
export const FACE_Z = TOWER.z + TOWER.w / 2 + 0.07;
export const EVEREST_X = 600;
export const OCEAN_X = 1200;
export const SPACE_X = 1800;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const easeIn = (u: number) => clamp01(u) ** 3;
export const linear = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- harbor hill + path ----------------
export const HILL = { cx: 20, cz: -33, rx: 28, rz: 27, h: 29.3, plateau: 0.24 };
export const HILL_TOP = D0 + HILL.h; // 30.5 m
export const TERRACE = { x: 16.9, z: -28.6, y: HILL_TOP + 0.05, w: 7.8, d: 5.8 };
export const hillY = (x: number, z: number) => {
  const rho = Math.hypot((x - HILL.cx) / HILL.rx, (z - HILL.cz) / HILL.rz);
  if (rho >= 1) return D0;
  if (rho <= HILL.plateau) return HILL_TOP;
  const t = (rho - HILL.plateau) / (1 - HILL.plateau);
  return HILL_TOP - HILL.h * Math.pow(0.5 - 0.5 * Math.cos(Math.PI * t), 0.82);
};
const PATH_XZ: [number, number][] = [
  [20.6, -6.0], [21.6, -10.4], [21.0, -14.8], [18.6, -18.8], [16.0, -21.8], [14.9, -24.6], [16.2, -25.8], [16.9, -28.0],
];
/** physical length of the path in metres (cast.ts converts metres walked into path parameter u) */
export const PATH_LEN = 24.5;
/** smooth path along the hill's south face (u 0 = foot, 1 = lookout terrace); returns (x, ground y, z) */
export const hillPathAt = (u: number): V3 => {
  const s = clamp01(u) * (PATH_XZ.length - 1), i = Math.min(PATH_XZ.length - 2, Math.floor(s)), k = s - i;
  const p0 = PATH_XZ[Math.max(0, i - 1)], p1 = PATH_XZ[i], p2 = PATH_XZ[i + 1], p3 = PATH_XZ[Math.min(PATH_XZ.length - 1, i + 2)];
  const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (-a + 3 * b - 3 * c + d) * k * k * k);
  const x = cr(p0[0], p1[0], p2[0], p3[0]), z = cr(p0[1], p1[1], p2[1], p3[1]);
  return [x, hillY(x, z), z];
};

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName; label: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 106, light: "day", set: "harbor", label: "hook: morning harbor, one drop" },
  { id: 2, a: 106, b: 240, light: "day", set: "harbor", label: "quiet morning, walk along the quay" },
  { id: 3, a: 240, b: 322, light: "day", set: "harbor", label: "wide harbor, hill + clock tower, all the time" },
  { id: 4, a: 322, b: 391, light: "day", set: "harbor", label: "grab the kid / grab the dog" },
  { id: 5, a: 391, b: 470, light: "day", set: "harbor", label: "head for the hill; forty meters high" },
  { id: 6, a: 470, b: 524, light: "day", set: "harbor", label: "hilltop: that should be plenty, right?" },
  { id: 7, a: 524, b: 672, light: "space", set: "space", label: "space: Earth holds one whole ocean" },
  { id: 8, a: 672, b: 772, light: "space", set: "space", label: "space: double it, a second ocean" },
  { id: 9, a: 772, b: 870, light: "day", set: "harbor", label: "first tick: the sea rears up behind the harbor" },
  { id: 10, a: 870, b: 930, light: "day", set: "harbor", label: "luckily, you're already on the hill" },
  { id: 11, a: 930, b: 1008, light: "day", set: "harbor", label: "unluckily: pull back, the wave towers above the hill" },
  { id: 12, a: 1008, b: 1058, light: "day", set: "harbor", label: "the harbor disappears" },
  { id: 13, a: 1058, b: 1086, light: "day", set: "harbor", label: "then the hill" },
  { id: 14, a: 1086, b: 1125, light: "day", set: "harbor", label: "then the clock tower" },
  { id: 15, a: 1125, b: 1225, light: "golden", set: "everest", label: "second tick: even Everest goes under" },
  { id: 16, a: 1225, b: 1268, light: "day", set: "ocean", label: "boats can't outrun it" },
  { id: 17, a: 1268, b: 1320, light: "day", set: "ocean", label: "planes can't climb over it" },
  { id: 18, a: 1320, b: 1505, light: "space", set: "space", label: "space: one ocean, two, four, eight" },
  { id: 19, a: 1505, b: 1605, light: "space", set: "space", label: "ten seconds: more water than Earth" },
  { id: 20, a: 1605, b: 1710, light: "space", set: "space", label: "twenty seconds: over a thousand Earths" },
  { id: 21, a: 1710, b: 1805, light: "space", set: "space", label: "half a minute: bigger than the Sun" },
  { id: 22, a: 1805, b: 1880, light: "day", set: "harbor", label: "callback: that quiet morning on the coast" },
  { id: 23, a: 1880, b: 1930, light: "day", set: "harbor", label: "the flat sea, the loud gulls" },
  { id: 24, a: 1930, b: 1972, light: "day", set: "harbor", label: "the hill" },
  { id: 25, a: 1972, b: 2020, light: "day", set: "harbor", label: "clock face: one second ago" },
  { id: 26, a: 2020, b: 2086, light: "day", set: "harbor", label: "don't wait for the second tick" },
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const shotById = (id: number) => SHOTS[id - 1];

/** crossfades (frames) at time/place changes; layer 0 is base, layer 1 fades in over the cut */
export const XFADE: Record<number, number> = { 15: 6, 18: 8, 19: 6, 20: 6, 21: 6, 22: 10 };
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** white flashes: the hook flash (4 frames) and two in-story tick flashes. alpha arrays are per following frame. */
export const FLASH_AT = 106;
export const FLASHES: { f: number; a: number[] }[] = [
  { f: FLASH_AT, a: [1, 0.75, 0.45, 0.2] },
  { f: 1149, a: [0.5, 0.32, 0.16, 0.06] },
  { f: 2050, a: [0.9, 0.62, 0.34, 0.12] },
];
export const flashAt = (f: number) => {
  for (const x of FLASHES) if (f >= x.f && f < x.f + x.a.length) return x.a[f - x.f];
  return 0;
};

// ---------------- story physics: water levels (read by world.ts and cast.ts) ----------------
/** sea surface height (m) for harbor / everest shots; ocean shots use 0 with animated swells; space = 0 */
export const seaAt = (id: number, f: number): number => {
  switch (id) {
    case 9: return linear([[772, 0], [790, 0.08], [806, 0.55], [836, 1.08]], f);
    case 10: return 1.0;
    case 11: return 1.05;
    case 12: return linear([[1008, 2.2], [1018, 5.0], [1030, 9.4], [1054, 13.0]], f);
    case 13: return linear([[1058, 27.4], [1066, 28.6], [1076, 31.0], [1084, 32.3]], f);
    case 14: return linear([[1086, 36.0], [1098, 39.6], [1108, 44.0], [1116, 49.0], [1124, 52.4]], f);
    case 15: return linear([[1125, 2.0], [1148, 5.5], [1158, 13], [1178, 29], [1196, 43], [1208, 50.5], [1220, 52.6]], f);
    case 22: case 23: case 24: case 25: return 0;
    case 26: return linear([[2020, 0.05], [2048, 0.35], [2054, 4.5], [2060, 9.5], [2068, 11.8]], f);
    default: return 0;
  }
};

/** progress 0..1 of the tall harbor wave wall behind the hill (shots 9-14) */
export const backWallAt = (id: number, f: number): number => {
  if (id === 9) return easeOut(clamp01((f - 788) / 58));
  if (id === 10 || id === 11) return 1;
  if (id === 12 || id === 13 || id === 14) return 1;
  return 0;
};
/** final-shot wave walls: back wall rises from the first frames; the closer tide wall sweeps up after the second tick */
export const finalBackAt = (f: number) => linear([[2020, 0.1], [2038, 0.42], [2050, 0.62], [2062, 0.92], [2074, 1.0]], f);
export const finalTideAt = (f: number) => linear([[2044, 0], [2050, 0.12], [2056, 0.42], [2064, 0.82], [2074, 1.0]], f);
/** Everest wave wall (local to the mountain) */
export const everestWallAt = (f: number) => easeOut(clamp01((f - 1144) / 64));

export const boatAt = (f: number): { x: number; z: number; y: number; roll: number; pitch: number; hit: number } => {
  const u = clamp01((f - 1225) / 43);
  const hit = smooth((f - 1253) / 8);
  const x = -4.7 + u * 8.7;
  const z = -0.6 + u * 1.2;
  const y = 1.35 + 0.32 * Math.sin(f * 0.21) + 0.55 * Math.sin(u * Math.PI) - hit * 0.55;
  return { x, z, y, roll: 0.16 * Math.sin(f * 0.16 + 0.6) + hit * 0.42, pitch: -0.12 + 0.25 * hit + 0.06 * Math.sin(f * 0.19), hit };
};
export const planeAt = (f: number): { x: number; y: number; z: number; roll: number; pitch: number; hit: number } => {
  const u = clamp01((f - 1268) / 52);
  const hit = smooth((f - 1303) / 8);
  const x = -4.9 + u * 9.6 + hit * 0.4;
  const y = 5.2 + u * 11.8 - hit * 2.9 - 0.18 * Math.sin(u * Math.PI);
  return { x, y, z: 1.2 - u * 2.2, roll: -0.22 * Math.sin(u * Math.PI) + hit * 0.95, pitch: 0.12 + 0.16 * Math.sin(u * Math.PI) + hit * 0.3, hit };
};

// ---------------- camera grammar (same grammar as the bridge look: glides, creeping pushes, hard cuts) ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** push-in factor since f0: the subject grows ~rate per frame; `punch` raises it for the first n frames */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
const addX = (p: V3, dx: number): V3 => [p[0] + dx, p[1], p[2]];

// --- shot 1: hook. Wide painted harbor from the bay, push in as a single drop rings the sea, then the flash ---
const S1a = (f: number) => dolly([-12.0, 10.5, 58.0], [7.5, 14.5, -18.0], pushK(f, 0, 0.0018), { fov: 44, roll: -0.015 });
const S1b = (f: number) => dolly([-10.0, 9.8, 51.0], [7.5, 15.0, -18.0], pushK(f, 55, 0.0022, 0.004, 30), { fov: 43, roll: 0.025 });
// --- shot 2: tracking along the sunny quay, the trio stroll left ---
const S2 = (f: number) => {
  const u = clamp01((f - 106) / 134);
  const xc = 4.35 - 1.05 * ((f - 106) / FPS);
  return { pos: [xc + 2.0 - 0.3 * u, 2.66 - 0.12 * u, 11.4 - 1.4 * u] as V3, look: [xc - 0.05, 2.55, 1.0] as V3, fov: 38 - 1.2 * u, roll: -0.018 + 0.022 * u };
};
// --- shot 3: harbor establishing, slow push toward hill + clock tower ---
const S3 = (f: number) => {
  const k = pushK(f, 240, 0.0019, 0.0025, 30);
  return { pos: [3.0 - 2.4 * (1 - k), 5.6, 34.0 + 3.0 * (1 - k)] as V3, look: [17.0, 15.5, -22.5] as V3, fov: 46 - 1.5 * (1 - k), roll: 0.024 };
};
// --- shot 4: quay close, grab the kid / grab the dog ---
const S4a = (f: number) => dolly([0.05, 2.62, 9.4], [0.0, 2.48, 1.0], pushK(f, 322, 0.0021), { fov: 41 });
const S4b = (f: number) => dolly([-0.18, 2.52, 8.85], [0.0, 2.5, 1.0], pushK(f, 353, 0.0020, 0.004, 26), { fov: 40, roll: 0.035 });
// --- shot 5: low wide on the hill path, pull back on "forty meters high" ---
const S5a = (f: number) => dolly([15.2, 2.7, 5.2], [20.6, 4.6, -10.0], pushK(f, 391, 0.0018), { fov: 41, roll: 0.03 });
const S5b = (f: number) => zoom([12.5, 7.0, 21.0], [19.5, 13.0, -18.0], 42, pushK(f, 425, 0.0016, 0.0035, 26), { roll: -0.03 });
// --- shot 6: hilltop in front of the tower ---
const S6a = (f: number) => dolly([15.9, 34.1, -36.4], [16.95, 31.7, -27.5], pushK(f, 470, 0.0019), { fov: 40, roll: -0.02 });
const S6b = (f: number) => dolly([15.75, 34.0, -36.1], [17.05, 31.8, -27.5], pushK(f, 494, 0.0018, 0.004, 24), { fov: 39.5, roll: 0.035 });
// --- shot 7: space, Earth and its ocean orb ---
const S7 = (f: number) => {
  const u = clamp01((f - 524) / 148), k = pushK(f, 524, 0.0012);
  return { pos: addX([0.4 + 0.9 * (1 - u), 0.25 + 0.3 * (1 - u), 9.0 * k + 0.4], SPACE_X), look: addX([-0.15, 0.1, 0], SPACE_X), fov: 42, roll: -0.025 + 0.05 * smooth(u) };
};
// --- shot 8: double it ---
const S8 = (f: number) => {
  const k = pushK(f, 672, 0.0014, 0.003, 28);
  return { pos: addX([0.55 - 0.3 * (1 - k), 0.35, 9.5 * k], SPACE_X), look: addX([0.0, 0.25, 0], SPACE_X), fov: 42, roll: 0.022 };
};
// --- shot 9: first tick. Calm harbor -> the wave wall rears up behind it ---
const S9a = (f: number) => dolly([-12.0, 9.0, 34], [5.0, 9.4, -18], pushK(f, 772, 0.0022), { fov: 42, roll: -0.02 });
const S9b = (f: number) => dolly([-13.5, 10.6, 39], [5.0, 17.0, -20], pushK(f, 790, 0.0012), { fov: 44, roll: 0.02 });
const S9c = (f: number) => dolly([-15.0, 12.0, 42.5], [5.0, 27.0, -22], pushK(f, 818, 0.0011, 0.003, 34), { fov: 46, roll: -0.04 });
// --- shot 10: hilltop relief ---
const S10a = (f: number) => dolly([15.85, 34.15, -36.5], [17.0, 31.75, -27.5], pushK(f, 870, 0.0020), { fov: 40, roll: 0.025 });
const S10b = (f: number) => dolly([15.7, 34.05, -36.2], [17.1, 31.85, -27.5], pushK(f, 902, 0.0019, 0.0035, 26), { fov: 39.5, roll: -0.035 });
// --- shot 11: the reveal pull-back ---
const S11a = (f: number) => dolly([18.2, 33.0, -8.6], [17.2, 32.6, -29.2], pushK(f, 930, 0.0015), { fov: 38, roll: 0.025 });
const S11b = (f: number) => dolly([10.0, 42.0, 33.0], [17.0, 41.0, -36.0], pushK(f, 972, 0.0008), { fov: 47, roll: -0.03 });
const S11c = (f: number) => dolly([9.3, 43.0, 34.8], [17.0, 41.8, -36.0], pushK(f, 992, 0.0008), { fov: 47, roll: -0.02 });
// --- shot 12: harbor disappears ---
const S12a = (f: number) => dolly([-9.0, 15.8, 25.5], [-8.2, 8.2, -9], pushK(f, 1008, 0.0018), { fov: 42, roll: -0.03 });
const S12b = (f: number) => dolly([-8.2, 17.4, 26.5], [-8.0, 10.8, -9], pushK(f, 1032, 0.0022, 0.004, 26), { fov: 43, roll: 0.035 });
// --- shot 13: then the hill ---
const S13a = (f: number) => dolly([10.4, 35.0, -7.6], [21.0, 36.0, -34.0], pushK(f, 1058, 0.0022), { fov: 42, roll: -0.03 });
const S13b = (f: number) => dolly([10.6, 36.0, -9.2], [21.6, 37.4, -35.0], pushK(f, 1071, 0.0025, 0.005, 20), { fov: 42, roll: 0.03 });
// --- shot 14: then the clock tower ---
const S14a = (f: number) => dolly([17.4, 56.4, -22.6], [24.2, 46.0, -38.8], pushK(f, 1086, 0.0020), { fov: 44, roll: 0.03 });
const S14b = (f: number) => dolly([18.4, 58.2, -24.0], [24.3, 48.0, -38.8], pushK(f, 1104, 0.0022, 0.004, 20), { fov: 44, roll: -0.03 });
// --- shot 15: Everest, golden dawn, second tick ---
const S15a = (f: number) => dolly(addX([11.0, 44.0, 76.0], EVEREST_X), addX([0, 32.0, 0], EVEREST_X), pushK(f, 1125, 0.0012), { fov: 42, roll: -0.015 });
const S15b = (f: number) => dolly(addX([12.0, 46.5, 80.0], EVEREST_X), addX([0, 36.0, 0], EVEREST_X), pushK(f, 1147, 0.0012), { fov: 43, roll: 0.03 });
const S15c = (f: number) => dolly(addX([13.2, 56.0, 88.0], EVEREST_X), addX([0, 42.0, 0], EVEREST_X), pushK(f, 1186, 0.0012, 0.003, 28), { fov: 44, roll: 0.035 });
// --- shot 16: boats ---
const S16a = (f: number) => dolly(addX([-3.2, 5.0, 25.5], OCEAN_X), addX([0.1, 5.8, -6.0], OCEAN_X), pushK(f, 1225, 0.0022), { fov: 43, roll: -0.03 });
const S16b = (f: number) => dolly(addX([-2.6, 5.5, 22.8], OCEAN_X), addX([0.5, 6.4, -6.0], OCEAN_X), pushK(f, 1251, 0.0024, 0.0055, 20), { fov: 42, roll: 0.045 });
// --- shot 17: planes ---
const S17a = (f: number) => dolly(addX([-1.2, 7.4, 26.5], OCEAN_X), addX([-0.4, 10.8, -4.0], OCEAN_X), pushK(f, 1268, 0.0020), { fov: 45, roll: 0.025 });
const S17b = (f: number) => dolly(addX([0.2, 8.4, 23.2], OCEAN_X), addX([0.6, 13.2, -4.0], OCEAN_X), pushK(f, 1298, 0.0024, 0.005, 20), { fov: 44, roll: -0.04 });
// --- shot 18: space, 1 -> 2 -> 4 -> 8 ---
const S18 = (f: number) => {
  const k = pushK(f, 1320, 0.00085);
  return { pos: addX([0.15 - 0.25 * Math.sin((f - 1320) * 0.006), 0.08, 9.3 * k], SPACE_X), look: addX([0, -0.02, 0], SPACE_X), fov: 40, roll: -0.02 + 0.025 * Math.sin((f - 1320) * 0.007) };
};
// --- shot 19: ten seconds, more water than Earth ---
const S19 = (f: number) => {
  const u = clamp01((f - 1505) / 100), k = pushK(f, 1505, 0.0011);
  return { pos: addX([1.15 - 1.0 * smooth(u), 0.75 - 0.5 * smooth(u), 12.4 * k], SPACE_X), look: addX([-0.1, 0.08, 0], SPACE_X), fov: 41 - 1.0 * smooth(u), roll: 0.02 - 0.05 * smooth(u) };
};
// --- shot 20: twenty seconds, fill over a thousand Earths ---
const S20 = (f: number) => {
  const u = clamp01((f - 1605) / 105), k = pushK(f, 1605, 0.0010);
  return { pos: addX([-0.5 + 0.45 * smooth(u), 0.25 - 0.1 * smooth(u), 16.8 * k], SPACE_X), look: addX([-0.05, 0.08, 0], SPACE_X), fov: 41, roll: -0.02 + 0.05 * smooth(u) };
};
// --- shot 21: half a minute, bigger than the Sun ---
const S21 = (f: number) => {
  const u = clamp01((f - 1710) / 95), k = pushK(f, 1710, 0.0010);
  return { pos: addX([-0.4 + 0.5 * smooth(u), 0.28 - 0.14 * smooth(u), 12.7 * k], SPACE_X), look: addX([0.12, 0.12, 0], SPACE_X), fov: 42 - 1.0 * smooth(u), roll: 0.03 - 0.06 * smooth(u) };
};
// --- shot 22: callback, sunny quay ---
const S22a = (f: number) => dolly([1.8, 3.25, 14.4], [0.2, 2.95, 0.6], pushK(f, 1805, 0.0016), { fov: 41, roll: -0.02 });
const S22b = (f: number) => dolly([0.8, 2.9, 11.8], [0.0, 2.78, 0.9], pushK(f, 1848, 0.0016, 0.0035, 26), { fov: 40, roll: 0.025 });
// --- shot 23: flat sea + loud gulls ---
const S23 = (f: number) => dolly([-1.6, 2.8, 30.5], [0.8, 5.2, -10], pushK(f, 1880, 0.0016), { fov: 38, roll: 0.02 });
const S23b = (f: number) => dolly([-0.9, 2.55, 27.6], [1.0, 5.4, -10], pushK(f, 1908, 0.0018, 0.003, 24), { fov: 38, roll: -0.025 });
// --- shot 24: the hill ---
const S24 = (f: number) => dolly([8.0, 8.4, 37.5], [18.8, 21.5, -24.0], pushK(f, 1930, 0.0020), { fov: 38, roll: -0.02 });
// --- shot 25: clock face close-up ---
const S25 = (f: number) => {
  const k = pushK(f, 1972, 0.0011, 0.003, 24);
  const z = FACE_Z + 13.4 * k;
  return { pos: [TOWER.x, TOWER.clockY, z] as V3, look: [TOWER.x, TOWER.clockY, FACE_Z] as V3, fov: 29, roll: -0.03 + 0.01 * clamp01((f - 1972) / 48) };
};
// --- shot 26: final wide, the second tick ---
const S26a = (f: number) => dolly([-8.6, 12.0, 29.5], [5.5, 9.6, -15], pushK(f, 2020, 0.0018), { fov: 42, roll: -0.02 });
const S26b = (f: number) => dolly([-10.2, 16.8, 38.5], [6.0, 24.0, -22], pushK(f, 2048, 0.0012, 0.003, 26), { fov: 46, roll: 0.04 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 52, dur: 42, s: S1b }],
  2: [{ f: 106, s: S2 }],
  3: [{ f: 240, s: S3 }],
  4: [{ f: 322, s: S4a }, { f: 352, dur: 26, s: S4b }],
  5: [{ f: 391, s: S5a }, { f: 424, dur: 30, s: S5b }],
  6: [{ f: 470, s: S6a }, { f: 492, dur: 22, s: S6b }],
  7: [{ f: 524, s: S7 }],
  8: [{ f: 672, s: S8 }],
  9: [{ f: 772, s: S9a }, { f: 790, dur: 24, s: S9b }, { f: 816, dur: 36, s: S9c }, { f: 832, dur: 28, s: rolled(S9c, -0.04) }],
  10: [{ f: 870, s: S10a }, { f: 900, dur: 22, s: S10b }],
  11: [{ f: 930, s: S11a }, { f: 962, dur: 46, s: S11b }, { f: 988, dur: 28, s: S11c }],
  12: [{ f: 1008, s: S12a }, { f: 1030, dur: 24, s: S12b }],
  13: [{ f: 1058, s: S13a }, { f: 1070, dur: 18, s: S13b }],
  14: [{ f: 1086, s: S14a }, { f: 1104, dur: 18, s: S14b }],
  15: [{ f: 1125, s: S15a }, { f: 1146, dur: 22, s: S15b }, { f: 1184, dur: 42, s: S15c }, { f: 1202, dur: 28, s: rolled(S15c, 0.035) }],
  16: [{ f: 1225, s: S16a }, { f: 1250, dur: 20, s: S16b }],
  17: [{ f: 1268, s: S17a }, { f: 1297, dur: 20, s: S17b }],
  18: [{ f: 1320, s: S18 }],
  19: [{ f: 1505, s: S19 }],
  20: [{ f: 1605, s: S20 }],
  21: [{ f: 1710, s: S21 }],
  22: [{ f: 1805, s: S22a }, { f: 1848, dur: 26, s: S22b }],
  23: [{ f: 1880, s: S23 }, { f: 1906, dur: 24, s: S23b }],
  24: [{ f: 1930, s: S24 }],
  25: [{ f: 1972, s: S25 }],
  26: [{ f: 2020, s: S26a }, { f: 2047, dur: 30, s: S26b }, { f: 2070, dur: 20, s: rolled(S26b, 0.04) }],
};

// impact kicks: flip sign every frame, decay over 7 frames; seconds
const KICKS: [number, number][] = [
  [26.42, 0.9], [34.2, 0.6], [35.56, 0.6], [36.6, 0.5], [38.31, 1.15], [41.83, 0.7], [43.5, 0.85],
  [46.07, 0.55], [47.63, 0.65], [48.93, 0.85], [59.31, 0.45], [66.0, 0.22], [68.34, 1.5],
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

// ---------------- lens: thin-lens DOF table ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const eyeQ = (x: number) => (): V3 => [x, D0 + 1.74, 1.0];
const eyeTop = (): V3 => [17.05, TERRACE.y + 1.74, -28.7];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 106, cInf: 11, focus: (f) => [4.35 - 1.05 * ((f - 106) / FPS), D0 + 1.74, 1.0] },
  { f: 240, cInf: 0 },
  { f: 322, cInf: 12, focus: eyeQ(0.05) },
  { f: 391, cInf: 0 },
  { f: 470, cInf: 10, focus: eyeTop },
  { f: 524, cInf: 0 },
  { f: 772, cInf: 0 },
  { f: 870, cInf: 11, focus: eyeTop },
  { f: 930, cInf: 0 },
  { f: 1058, cInf: 9, focus: () => [17.0, TERRACE.y + 1.4, -28.8] },
  { f: 1086, cInf: 9, focus: () => [TOWER.x, 42.0, TOWER.z + TOWER.w / 2] },
  { f: 1125, cInf: 0 },
  { f: 1225, cInf: 7, focus: (f) => { const b = boatAt(f); return [OCEAN_X + b.x, 5.4, b.z]; } },
  { f: 1268, cInf: 7, focus: (f) => { const p = planeAt(f); return [OCEAN_X + p.x, p.y + 0.2, p.z]; } },
  { f: 1320, cInf: 0 },
  { f: 1805, cInf: 10, focus: () => [0.1, D0 + 1.74, 0.9] },
  { f: 1880, cInf: 0 },
  { f: 1972, cInf: 9, focus: () => [TOWER.x, TOWER.clockY, FACE_Z] },
  { f: 2020, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
