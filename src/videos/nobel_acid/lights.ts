// Light presets for 1940 occupied Copenhagen canal street, institute chemistry lab, microscopic atom view, and golden 1945 triumph.
type C3 = [number, number, number];
export type LightName = "street" | "lab" | "micro" | "gold";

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
  street: {
    az: 60, el: 50,
    lit: [1.46, 1.44, 1.40], shade: [0.30, 0.31, 0.40], lift: [0.06, 0.06, 0.11], lambert: 0.36, sideK: 0.85, term: 0.20,
    charTint: [0.98, 0.96, 0.96], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.22, sideTint: [0.88, 0.90, 0.98],
    blob: [0.55, 0.56, 0.65], actorShadow: false,
    top: "#3e6ca8", hor: "#c5d6e8", skyCurve: [0.0, 0.5, 0.65], fog: "#c5d6e8", fogNear: 60, fogFar: 380, sunDisc: "#000000",
    sunCol: "#fff4e0", sunI: 2.75, sky: "#dce8f6", ground: "#8f8478", hemiI: 0.60,
    bias: -0.00025, normalBias: 0.015,
  },
  lab: {
    az: 42, el: 44,
    lit: [1.48, 1.32, 1.06], shade: [0.28, 0.24, 0.32], lift: [0.07, 0.06, 0.10], lambert: 0.40, sideK: 0.84, term: 0.20,
    charTint: [1.0, 0.94, 0.86], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.88, 0.86, 0.96],
    blob: [0.50, 0.46, 0.54], actorShadow: false,
    top: "#243045", hor: "#4f4842", skyCurve: [0.0, 0.5, 0.8], fog: "#3d3735", fogNear: 18, fogFar: 85, sunDisc: "#000000",
    sunCol: "#ffdfae", sunI: 2.7, sky: "#e6d8c4", ground: "#756654", hemiI: 0.62,
    bias: -0.0003, normalBias: 0.015,
  },
  micro: {
    az: 145, el: 40,
    lit: [1.46, 1.48, 1.52], shade: [0.34, 0.36, 0.50], lift: [0.08, 0.08, 0.14], lambert: 0.36, sideK: 0.86, term: 0.18,
    charTint: [0.95, 0.98, 1.05], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.20, sideTint: [0.85, 0.92, 1.04],
    blob: [0.40, 0.48, 0.66], actorShadow: false,
    top: "#0e2246", hor: "#224d8a", skyCurve: [0.0, 0.5, 0.8], fog: "#1a3c70", fogNear: 18, fogFar: 85, sunDisc: "#000000",
    sunCol: "#fff2d4", sunI: 2.85, sky: "#9cc9f8", ground: "#2a4a7a", hemiI: 0.70,
    bias: -0.0003, normalBias: 0.015,
  },
  gold: {
    az: 138, el: 36,
    lit: [1.54, 1.38, 1.06], shade: [0.36, 0.26, 0.30], lift: [0.08, 0.06, 0.10], lambert: 0.36, sideK: 0.84, term: 0.16,
    charTint: [1.0, 0.94, 0.84], charShade: 0.88, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.92, 0.88, 0.98],
    blob: [0.58, 0.54, 0.68], actorShadow: false,
    top: "#5c1f2c", hor: "#c88856", skyCurve: [0.05, 0.6, 1.0], fog: "#8c4a46", fogNear: 25, fogFar: 120, sunDisc: "#000000",
    sunCol: "#ffe6b8", sunI: 2.75, sky: "#f2dcc4", ground: "#785848", hemiI: 0.68,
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
  street: {
    sky: { c: ["#cfdfef", "#acc4e2", "#7ca2d6", "#5582c4", "#3561ad"], e: [0, 4, 10, 20, 42] },
    cloud: { lit: "#fafbfd", mid: "#e0e6f0", shade: "#bac4d8" },
    bounce: [0.02, 0.02, 0.02],
    sat: 1.08,
  },
  lab: {
    sky: { c: ["#4d4642", "#3e3737", "#302a2d", "#241e24", "#19141a"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#ffd4a4", mid: "#d49b7c", shade: "#8c6b78" },
    bounce: [0.04, 0.03, 0.02],
    sat: 1.09,
  },
  micro: {
    sky: { c: ["#265696", "#1b4078", "#132e5c", "#0c1f42", "#07132b"], e: [0, 4, 11, 22, 42] },
    cloud: { lit: "#a8d8ff", mid: "#6ca6df", shade: "#3b6ba8" },
    bounce: [0.01, 0.03, 0.07],
    sat: 1.15,
  },
  gold: {
    sky: { c: ["#ffd28d", "#f7b278", "#e08d72", "#b8788c", "#745a82"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#ffddb4", mid: "#f0a48c", shade: "#a384bf" },
    bounce: [0.05, 0.03, 0.01],
    sat: 1.12,
  },
};
