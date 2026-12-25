// Light presets for GTA 6 Vice City dusk promenade, neon back-alley stealth, rooftop chopper search, and coastal dock crawlspace.
type C3 = [number, number, number];
export type LightName = "viceDusk" | "alley" | "rooftop" | "dock";

export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;
  charTint: C3; charShade: C3[0]; charGrad: number; bodyGrad: number; sideTint: C3;
  blob: C3; actorShadow: boolean;
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  bias: number; normalBias: number;
};

export const LIGHTS: Record<LightName, LightPreset> = {
  viceDusk: {
    az: 125, el: 22,
    lit: [1.54, 1.32, 1.24], shade: [0.28, 0.27, 0.44], lift: [0.08, 0.06, 0.14], lambert: 0.36, sideK: 0.85, term: 0.18,
    charTint: [1.0, 0.94, 0.96], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.85, 0.88, 1.04],
    blob: [0.42, 0.38, 0.56], actorShadow: false,
    top: "#22346e", hor: "#ff9b82", skyCurve: [0.05, 0.52, 0.9], fog: "#e88f84", fogNear: 45, fogFar: 320, sunDisc: "#ffd8a6",
    sunCol: "#ffbd8e", sunI: 2.7, sky: "#f2a79a", ground: "#4a3f5c", hemiI: 0.72,
    bias: -0.00025, normalBias: 0.015,
  },
  alley: {
    az: 52, el: 54,
    lit: [1.38, 1.32, 1.28], shade: [0.26, 0.29, 0.42], lift: [0.07, 0.08, 0.14], lambert: 0.38, sideK: 0.85, term: 0.20,
    charTint: [0.96, 0.95, 1.0], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.78, 0.88, 1.05],
    blob: [0.34, 0.36, 0.48], actorShadow: false,
    top: "#101b3b", hor: "#354b7a", skyCurve: [0.0, 0.5, 0.82], fog: "#2b3d66", fogNear: 28, fogFar: 180, sunDisc: "#000000",
    sunCol: "#ffe2bd", sunI: 2.45, sky: "#7e9ad0", ground: "#3b3a4a", hemiI: 0.74,
    bias: -0.00028, normalBias: 0.015,
  },
  rooftop: {
    az: 138, el: 34,
    lit: [1.44, 1.38, 1.34], shade: [0.28, 0.30, 0.44], lift: [0.07, 0.08, 0.14], lambert: 0.36, sideK: 0.84, term: 0.18,
    charTint: [0.98, 0.96, 1.02], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.80, 0.90, 1.06],
    blob: [0.36, 0.38, 0.52], actorShadow: false,
    top: "#14224a", hor: "#6a4d7d", skyCurve: [0.0, 0.5, 0.85], fog: "#4e3f69", fogNear: 40, fogFar: 280, sunDisc: "#000000",
    sunCol: "#ffd8b8", sunI: 2.55, sky: "#9484ba", ground: "#3d394d", hemiI: 0.74,
    bias: -0.00028, normalBias: 0.015,
  },
  dock: {
    az: 44, el: 46,
    lit: [1.34, 1.40, 1.44], shade: [0.26, 0.31, 0.42], lift: [0.07, 0.10, 0.15], lambert: 0.38, sideK: 0.86, term: 0.20,
    charTint: [0.94, 0.98, 1.03], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.76, 0.94, 1.06],
    blob: [0.30, 0.36, 0.48], actorShadow: false,
    top: "#0d1f3d", hor: "#285873", skyCurve: [0.0, 0.5, 0.82], fog: "#214860", fogNear: 25, fogFar: 170, sunDisc: "#000000",
    sunCol: "#d9f4ff", sunI: 2.40, sky: "#6eb2cc", ground: "#2a4552", hemiI: 0.78,
    bias: -0.00028, normalBias: 0.015,
  },
};

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
};

export const LOOK: Record<LightName, WorldLook> = {
  viceDusk: {
    sky: { c: ["#ffb48a", "#f28488", "#a85f96", "#584488", "#232a5c"], e: [0, 5, 12, 24, 45] },
    cloud: { lit: "#ffdcc4", mid: "#e89ca8", shade: "#8c6d9c" },
    bounce: [0.04, 0.02, 0.03],
    sat: 1.14,
  },
  alley: {
    sky: { c: ["#42578a", "#324472", "#25345b", "#1a2545", "#111830"], e: [0, 4, 10, 20, 42] },
    cloud: { lit: "#8ca4d8", mid: "#5c70a8", shade: "#36446e" },
    bounce: [0.02, 0.03, 0.05],
    sat: 1.10,
  },
  rooftop: {
    sky: { c: ["#8e638e", "#6b4f82", "#473c70", "#292a58", "#161b3e"], e: [0, 5, 11, 22, 44] },
    cloud: { lit: "#e6a8ba", mid: "#9e7ca6", shade: "#564978" },
    bounce: [0.03, 0.02, 0.05],
    sat: 1.12,
  },
  dock: {
    sky: { c: ["#346f8a", "#265573", "#1b3f5b", "#132c44", "#0b1c30"], e: [0, 4, 10, 20, 42] },
    cloud: { lit: "#8ecbe0", mid: "#538da8", shade: "#305870" },
    bounce: [0.02, 0.05, 0.06],
    sat: 1.12,
  },
};
