// Light presets per scene. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
type C3 = [number, number, number];
export type LightName = "day" | "golden" | "space";
export type LightPreset = {
  az: number; el: number; disc?: { az: number; el: number }; // sun disc placement (defaults to the light dir)
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  bias: number; normalBias: number;
};
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 72, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.95, 0.93], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 30, fogFar: 520, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 132, el: 26, disc: { az: 7, el: 11 },
    lit: [1.52, 0.86, 0.48], shade: [0.16, 0.17, 0.34], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.84, term: 0.08,
    charTint: [1.0, 0.8, 0.58], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 60, fogFar: 480, sunDisc: "#ffcf9e",
    sunCol: "#ffb066", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  space: {
    az: -52, el: 34,
    lit: [1.78, 1.74, 1.68], shade: [0.075, 0.095, 0.185], lift: [0.018, 0.026, 0.06], lambert: 0.55, sideK: 0.72, term: 0.22,
    charTint: [0.96, 0.96, 1.0], charShade: 0.82, charGrad: 0.08, bodyGrad: 0.2, sideTint: [0.82, 0.86, 0.98],
    blob: [0.3, 0.33, 0.5], actorShadow: false,
    top: "#050817", hor: "#0b1433", skyCurve: [0.0, 0.5, 0.7], fog: "#0a1230", fogNear: 130, fogFar: 900, sunDisc: "#000000",
    sunCol: "#fff1dc", sunI: 3.4, sky: "#90b4ff", ground: "#0b1433", hemiI: 0.22,
    bias: -0.0004, normalBias: 0.02,
  },
};

/** world-only look per light (sky stops by elevation in degrees, water colours, cloud palette). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  day: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#27b3c0", mid: "#1b86b8", far: "#1a5a98", crest: "#96ecf2", trough: "#0d4a82", glint: "#ffffff", shade: [0.46, 0.55, 0.74] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1d3d76", mid: "#34639c", far: "#d0a08e", crest: "#e7b091", trough: "#13264e", glint: "#ffe6b8", shade: [0.4, 0.45, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  space: {
    sky: { c: ["#0c183c", "#0c183c", "#0b163a", "#091133", "#050818"], e: [0, 2, 8, 20, 50] },
    water: { near: "#41c9f2", mid: "#2489e6", far: "#1d58c4", crest: "#e8fdff", trough: "#12328f", glint: "#ffffff", shade: [0.34, 0.44, 0.75] },
    cloud: { lit: "#ffffff", mid: "#dfe9ff", shade: "#a8b9ee" },
    bounce: [0, 0, 0.02],
    sat: 1.1,
  },
};
