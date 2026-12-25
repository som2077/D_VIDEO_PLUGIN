// Light presets for the Sengoku night siege, captain's warm lantern tent, cutaway inspection studio, and sunrise climax.
type C3 = [number, number, number];
export type LightName = "moon" | "tent" | "cutaway" | "dawn";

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
  moon: {
    az: 52, el: 44,
    lit: [1.14, 1.24, 1.48], shade: [0.18, 0.20, 0.34], lift: [0.07, 0.08, 0.14], lambert: 0.38, sideK: 0.85, term: 0.18,
    charTint: [0.92, 0.96, 1.04], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.85, 0.90, 1.02],
    blob: [0.42, 0.44, 0.62], actorShadow: false,
    top: "#131b38", hor: "#4d67a1", skyCurve: [0.0, 0.5, 0.7], fog: "#3e5385", fogNear: 45, fogFar: 320, sunDisc: "#e8f2ff",
    sunCol: "#cfe0ff", sunI: 2.35, sky: "#94aee6", ground: "#5c4c48", hemiI: 0.65,
    bias: -0.0003, normalBias: 0.018,
  },
  tent: {
    az: 35, el: 48,
    lit: [1.56, 1.26, 0.88], shade: [0.32, 0.24, 0.30], lift: [0.07, 0.05, 0.08], lambert: 0.42, sideK: 0.84, term: 0.22,
    charTint: [1.0, 0.91, 0.80], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.88, 0.82, 0.94],
    blob: [0.55, 0.48, 0.52], actorShadow: false,
    top: "#291c24", hor: "#5e3e33", skyCurve: [0.0, 0.5, 0.8], fog: "#4a302b", fogNear: 18, fogFar: 80, sunDisc: "#000000",
    sunCol: "#ffd196", sunI: 2.75, sky: "#f2c898", ground: "#6b4c3b", hemiI: 0.60,
    bias: -0.0003, normalBias: 0.015,
  },
  cutaway: {
    az: 46, el: 38,
    lit: [1.52, 1.38, 1.18], shade: [0.24, 0.22, 0.32], lift: [0.06, 0.06, 0.11], lambert: 0.40, sideK: 0.86, term: 0.18,
    charTint: [1.0, 0.96, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.20, sideTint: [0.90, 0.88, 0.96],
    blob: [0.45, 0.45, 0.58], actorShadow: false,
    top: "#12172a", hor: "#2e3959", skyCurve: [0.0, 0.5, 0.8], fog: "#262f4b", fogNear: 15, fogFar: 75, sunDisc: "#000000",
    sunCol: "#ffebc7", sunI: 2.85, sky: "#b8c7eb", ground: "#5c4a3b", hemiI: 0.58,
    bias: -0.0003, normalBias: 0.015,
  },
  dawn: {
    az: 8, el: 9,
    lit: [1.58, 0.84, 0.34], shade: [0.18, 0.17, 0.33], lift: [0.06, 0.05, 0.16], lambert: 0.35, sideK: 0.82, term: 0.09,
    charTint: [1.0, 0.82, 0.62], charShade: 0.88, charGrad: 0.10, bodyGrad: 0.25, sideTint: [0.85, 0.82, 0.96],
    blob: [0.74, 0.72, 0.88], actorShadow: true,
    top: "#57437c", hor: "#ffc97d", skyCurve: [0.05, 0.6, 1.0], fog: "#ebb384", fogNear: 55, fogFar: 380, sunDisc: "#ffd5a6",
    sunCol: "#ffb063", sunI: 5.2, sky: "#d8b4bc", ground: "#876a62", hemiI: 0.54,
    bias: -0.0006, normalBias: 0.03,
  },
};

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
};

export const LOOK: Record<LightName, WorldLook> = {
  moon: {
    sky: { c: ["#566fa8", "#3d5590", "#273b74", "#182756", "#0e183b"], e: [0, 4, 11, 22, 44] },
    cloud: { lit: "#d6e2ff", mid: "#8ea4d6", shade: "#586b9e" },
    bounce: [0.02, 0.02, 0.05],
    sat: 1.10,
  },
  tent: {
    sky: { c: ["#583930", "#462d29", "#362222", "#28191c", "#1d1216"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#ffd4a4", mid: "#d49b7c", shade: "#8c6b78" },
    bounce: [0.05, 0.03, 0.01],
    sat: 1.08,
  },
  cutaway: {
    sky: { c: ["#343f62", "#293252", "#202842", "#171d33", "#101526"], e: [0, 5, 14, 26, 46] },
    cloud: { lit: "#cbd4ee", mid: "#8f9bbf", shade: "#5a6485" },
    bounce: [0.03, 0.03, 0.05],
    sat: 1.12,
  },
  dawn: {
    sky: { c: ["#ffc882", "#f5a870", "#df8872", "#b47388", "#6d5580"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#ffd6ad", mid: "#f09e8a", shade: "#a084be" },
    bounce: [0.05, 0.02, 0.0],
    sat: 1.14,
  },
};
