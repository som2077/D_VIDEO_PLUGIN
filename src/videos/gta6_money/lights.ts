// Light presets for GTA 6 Vice City sunny hustle, neon 24/7 Bodega robbery, downtown armored truck ambush, and golden-hour highway chase.
type C3 = [number, number, number];
export type LightName = "viceSun" | "bodega" | "armored" | "chase";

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
  viceSun: {
    az: 68, el: 44,
    lit: [1.56, 1.48, 1.32], shade: [0.30, 0.30, 0.42], lift: [0.06, 0.06, 0.12], lambert: 0.36, sideK: 0.85, term: 0.19,
    charTint: [1.0, 0.96, 0.94], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.22, sideTint: [0.88, 0.91, 1.0],
    blob: [0.46, 0.46, 0.60], actorShadow: false,
    top: "#2974d1", hor: "#a8d8f8", skyCurve: [0.0, 0.5, 0.72], fog: "#a8d8f8", fogNear: 45, fogFar: 320, sunDisc: "#fff6d8",
    sunCol: "#fff1d4", sunI: 2.75, sky: "#cbe4fc", ground: "#8c7d72", hemiI: 0.68,
    bias: -0.00025, normalBias: 0.015,
  },
  bodega: {
    az: 46, el: 50,
    lit: [1.46, 1.44, 1.38], shade: [0.28, 0.29, 0.40], lift: [0.07, 0.07, 0.13], lambert: 0.38, sideK: 0.85, term: 0.20,
    charTint: [0.99, 0.97, 0.95], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.84, 0.90, 1.02],
    blob: [0.42, 0.42, 0.54], actorShadow: false,
    top: "#1c4a8c", hor: "#6da2d8", skyCurve: [0.0, 0.5, 0.78], fog: "#5e8ec2", fogNear: 35, fogFar: 220, sunDisc: "#000000",
    sunCol: "#ffe8c4", sunI: 2.60, sky: "#b8d4f4", ground: "#68625d", hemiI: 0.72,
    bias: -0.00028, normalBias: 0.015,
  },
  armored: {
    az: 132, el: 36,
    lit: [1.54, 1.42, 1.24], shade: [0.30, 0.28, 0.42], lift: [0.07, 0.06, 0.13], lambert: 0.36, sideK: 0.85, term: 0.18,
    charTint: [1.0, 0.95, 0.90], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.85, 0.88, 1.04],
    blob: [0.44, 0.40, 0.56], actorShadow: false,
    top: "#28407a", hor: "#f09c84", skyCurve: [0.05, 0.52, 0.86], fog: "#d88e84", fogNear: 40, fogFar: 280, sunDisc: "#ffd8a6",
    sunCol: "#ffd4a8", sunI: 2.70, sky: "#ebbfa8", ground: "#62535c", hemiI: 0.70,
    bias: -0.00026, normalBias: 0.015,
  },
  chase: {
    az: 118, el: 28,
    lit: [1.46, 1.36, 1.30], shade: [0.28, 0.29, 0.44], lift: [0.08, 0.08, 0.14], lambert: 0.38, sideK: 0.85, term: 0.19,
    charTint: [0.98, 0.96, 1.0], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.80, 0.88, 1.06],
    blob: [0.38, 0.38, 0.52], actorShadow: false,
    top: "#18295c", hor: "#d8708a", skyCurve: [0.04, 0.5, 0.88], fog: "#b86a84", fogNear: 40, fogFar: 280, sunDisc: "#ffcaa6",
    sunCol: "#ffbfa8", sunI: 2.60, sky: "#cfa4be", ground: "#4a4258", hemiI: 0.72,
    bias: -0.00026, normalBias: 0.015,
  },
};

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
};

export const LOOK: Record<LightName, WorldLook> = {
  viceSun: {
    sky: { c: ["#bde2fc", "#92caf6", "#64a7ea", "#3e80d2", "#2257ad"], e: [0, 4, 11, 22, 44] },
    cloud: { lit: "#ffffff", mid: "#e2edf9", shade: "#b8cce6" },
    bounce: [0.03, 0.03, 0.02],
    sat: 1.12,
  },
  bodega: {
    sky: { c: ["#8bb4e6", "#6892cf", "#486eb2", "#2e4e92", "#1a316b"], e: [0, 4, 10, 20, 42] },
    cloud: { lit: "#f5f7fc", mid: "#cdd9ee", shade: "#99accf" },
    bounce: [0.03, 0.03, 0.04],
    sat: 1.10,
  },
  armored: {
    sky: { c: ["#ffb992", "#ec8e8e", "#a86694", "#5c4a8a", "#262f66"], e: [0, 5, 12, 24, 44] },
    cloud: { lit: "#ffe0c8", mid: "#e8a4ad", shade: "#9474a4" },
    bounce: [0.04, 0.02, 0.03],
    sat: 1.14,
  },
  chase: {
    sky: { c: ["#f28a94", "#c66996", "#7e508e", "#433878", "#1d2457"], e: [0, 5, 12, 24, 44] },
    cloud: { lit: "#ffc6c0", mid: "#cf84a6", shade: "#7c5892" },
    bounce: [0.03, 0.02, 0.04],
    sat: 1.15,
  },
};
