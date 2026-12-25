// Light presets for the Wild West short: noon desert day, sunset golden showdown, and warm lantern-lit saloon/booth interior.
type C3 = [number, number, number];
export type LightName = "day" | "golden" | "saloon";

export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  blob: C3; actorShadow: boolean;
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  bias: number; normalBias: number;
};

export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 65, el: 56,
    lit: [1.62, 1.50, 1.28], shade: [0.34, 0.30, 0.36], lift: [0.06, 0.05, 0.09], lambert: 0.35, sideK: 0.86, term: 0.2,
    charTint: [1.0, 0.94, 0.90], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.89, 0.96],
    blob: [0.60, 0.54, 0.52], actorShadow: false,
    top: "#3375c9", hor: "#d8dec8", skyCurve: [0.0, 0.5, 0.6], fog: "#d8dec8", fogNear: 95, fogFar: 480, sunDisc: "#000000",
    sunCol: "#fff2d8", sunI: 2.9, sky: "#e6eef8", ground: "#c89f72", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 8, el: 8,
    lit: [1.56, 0.72, 0.26], shade: [0.16, 0.15, 0.30], lift: [0.05, 0.05, 0.15], lambert: 0.35, sideK: 0.82, term: 0.08,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.10, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.72, 0.88], actorShadow: true,
    top: "#6b4782", hor: "#ffc87c", skyCurve: [0.05, 0.6, 1.0], fog: "#eab082", fogNear: 55, fogFar: 420, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  saloon: {
    az: 42, el: 38,
    lit: [1.42, 1.14, 0.78], shade: [0.34, 0.26, 0.30], lift: [0.06, 0.04, 0.07], lambert: 0.4, sideK: 0.84, term: 0.22,
    charTint: [1.0, 0.88, 0.74], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.88, 0.80, 0.92],
    blob: [0.55, 0.46, 0.50], actorShadow: false,
    top: "#2d1f26", hor: "#543832", skyCurve: [0.0, 0.5, 0.8], fog: "#422b29", fogNear: 18, fogFar: 80, sunDisc: "#000000",
    sunCol: "#ffd093", sunI: 2.6, sky: "#f2c694", ground: "#6b4836", hemiI: 0.55,
    bias: -0.0003, normalBias: 0.015,
  },
};

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
};

export const LOOK: Record<LightName, WorldLook> = {
  day: {
    sky: { c: ["#dfdec7", "#b8cfe6", "#6ea2e0", "#4987d6", "#2c6bc4"], e: [0, 3, 9, 18, 42] },
    cloud: { lit: "#fcf8f0", mid: "#e6e8f2", shade: "#c8cedf" },
    bounce: [0.03, 0.02, 0.01],
    sat: 1.08,
  },
  golden: {
    sky: { c: ["#ffc47c", "#f7aa72", "#e48c72", "#be7b8a", "#7f6185"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#ffd4ab", mid: "#f09c88", shade: "#a386bf" },
    bounce: [0.05, 0.02, 0.0],
    sat: 1.12,
  },
  saloon: {
    sky: { c: ["#482e2a", "#3d2727", "#322024", "#281a20", "#1e1318"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#ffd2a0", mid: "#d49a7a", shade: "#8c6b78" },
    bounce: [0.05, 0.03, 0.01],
    sat: 1.06,
  },
};
