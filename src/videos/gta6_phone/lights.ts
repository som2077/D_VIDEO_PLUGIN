// Ocean Beach & Downtown Vice City lighting presets: sunny tropical day, lively downtown street, and warm golden café patio.
type C3 = [number, number, number];
export type LightName = "day" | "street" | "cafe";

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
    az: 62, el: 48,
    lit: [1.58, 1.50, 1.36], shade: [0.32, 0.31, 0.39], lift: [0.06, 0.07, 0.12], lambert: 0.36, sideK: 0.85, term: 0.20,
    charTint: [0.99, 0.97, 0.95], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.22, sideTint: [0.88, 0.90, 0.98],
    blob: [0.54, 0.55, 0.64], actorShadow: false,
    top: "#3478cf", hor: "#bce0f5", skyCurve: [0.0, 0.5, 0.72], fog: "#bce0f5", fogNear: 48, fogFar: 320, sunDisc: "#000000",
    sunCol: "#fff6e3", sunI: 2.80, sky: "#e2f0fa", ground: "#8f8578", hemiI: 0.64,
    bias: -0.00025, normalBias: 0.015,
  },
  street: {
    az: 46, el: 42,
    lit: [1.56, 1.46, 1.30], shade: [0.31, 0.30, 0.40], lift: [0.07, 0.07, 0.13], lambert: 0.36, sideK: 0.85, term: 0.19,
    charTint: [0.99, 0.96, 0.93], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.88, 0.89, 0.98],
    blob: [0.52, 0.52, 0.62], actorShadow: false,
    top: "#3e7fd2", hor: "#c8e0f2", skyCurve: [0.0, 0.5, 0.75], fog: "#c8e0f2", fogNear: 45, fogFar: 310, sunDisc: "#000000",
    sunCol: "#fff0d6", sunI: 2.75, sky: "#dcebf8", ground: "#8b8175", hemiI: 0.65,
    bias: -0.00025, normalBias: 0.015,
  },
  cafe: {
    az: 30, el: 24,
    lit: [1.58, 1.38, 1.16], shade: [0.33, 0.29, 0.42], lift: [0.08, 0.06, 0.13], lambert: 0.36, sideK: 0.85, term: 0.18,
    charTint: [1.0, 0.94, 0.88], charShade: 0.87, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.89, 0.86, 0.98],
    blob: [0.50, 0.46, 0.58], actorShadow: false,
    top: "#4468b8", hor: "#ffd09e", skyCurve: [0.03, 0.52, 0.88], fog: "#f8c096", fogNear: 42, fogFar: 290, sunDisc: "#ffe8be",
    sunCol: "#ffd8ad", sunI: 2.82, sky: "#f8d4b4", ground: "#7b6a64", hemiI: 0.68,
    bias: -0.00025, normalBias: 0.015,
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
    sky: { c: ["#c8e6f8", "#a2cdf0", "#6da6e0", "#4680ca", "#285aa8"], e: [0, 4, 10, 20, 42] },
    cloud: { lit: "#ffffff", mid: "#e4edf8", shade: "#b8c7df" },
    bounce: [0.02, 0.02, 0.02],
    sat: 1.12,
  },
  street: {
    sky: { c: ["#cfe4f6", "#a8cceb", "#75a6dd", "#4b7fc6", "#2c5ca6"], e: [0, 4, 10, 20, 42] },
    cloud: { lit: "#fafbfd", mid: "#e2eaf6", shade: "#b4c2d8" },
    bounce: [0.03, 0.02, 0.02],
    sat: 1.12,
  },
  cafe: {
    sky: { c: ["#ffd298", "#f7a88a", "#cc82a2", "#7a66a8", "#3e5298"], e: [0, 4, 10, 21, 42] },
    cloud: { lit: "#ffe4c6", mid: "#f5b0a2", shade: "#a884b4" },
    bounce: [0.04, 0.03, 0.02],
    sat: 1.14,
  },
};
