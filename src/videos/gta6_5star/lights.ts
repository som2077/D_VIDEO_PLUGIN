// Vice City lighting presets: Miami golden sunset, midday street swap, neon dusk alley, bay bridge, and dead-end siren alley.
type C3 = [number, number, number];
export type LightName = "sunset" | "day" | "dusk" | "bridge" | "alley";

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
  sunset: {
    az: 25, el: 18,
    lit: [1.56, 1.32, 1.18], shade: [0.34, 0.28, 0.44], lift: [0.09, 0.06, 0.14], lambert: 0.36, sideK: 0.85, term: 0.18,
    charTint: [1.0, 0.92, 0.88], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.88, 0.84, 0.98],
    blob: [0.48, 0.42, 0.58], actorShadow: false,
    top: "#4658a8", hor: "#ffaa7a", skyCurve: [0.04, 0.52, 0.92], fog: "#f29b82", fogNear: 45, fogFar: 320, sunDisc: "#ffe4b5",
    sunCol: "#ffcaa0", sunI: 2.8, sky: "#f7b296", ground: "#6b5466", hemiI: 0.68,
    bias: -0.00025, normalBias: 0.015,
  },
  day: {
    az: 70, el: 48,
    lit: [1.58, 1.50, 1.34], shade: [0.32, 0.31, 0.38], lift: [0.06, 0.07, 0.12], lambert: 0.36, sideK: 0.85, term: 0.20,
    charTint: [0.98, 0.97, 0.95], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.22, sideTint: [0.88, 0.90, 0.98],
    blob: [0.54, 0.55, 0.64], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.7], fog: "#b8d0ec", fogNear: 50, fogFar: 340, sunDisc: "#000000",
    sunCol: "#fff4e0", sunI: 2.75, sky: "#dce8f6", ground: "#8b847a", hemiI: 0.62,
    bias: -0.00025, normalBias: 0.015,
  },
  dusk: {
    az: 135, el: 34,
    lit: [1.34, 1.24, 1.48], shade: [0.34, 0.30, 0.48], lift: [0.10, 0.08, 0.16], lambert: 0.38, sideK: 0.86, term: 0.20,
    charTint: [0.94, 0.92, 1.02], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.20, sideTint: [0.82, 0.84, 1.02],
    blob: [0.36, 0.34, 0.52], actorShadow: false,
    top: "#22295c", hor: "#b56c8e", skyCurve: [0.03, 0.5, 0.9], fog: "#6c4b7a", fogNear: 28, fogFar: 180, sunDisc: "#000000",
    sunCol: "#d8c4ff", sunI: 2.35, sky: "#8d74b0", ground: "#463d58", hemiI: 0.76,
    bias: -0.0003, normalBias: 0.015,
  },
  bridge: {
    az: 14, el: 12,
    lit: [1.54, 1.30, 1.04], shade: [0.34, 0.28, 0.42], lift: [0.08, 0.06, 0.12], lambert: 0.36, sideK: 0.84, term: 0.16,
    charTint: [1.0, 0.92, 0.84], charShade: 0.87, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.88, 0.84, 0.98],
    blob: [0.48, 0.42, 0.56], actorShadow: false,
    top: "#3b4c8c", hor: "#ffbe7a", skyCurve: [0.05, 0.56, 0.95], fog: "#f0a47c", fogNear: 45, fogFar: 320, sunDisc: "#ffcf9e",
    sunCol: "#ffd8a4", sunI: 2.85, sky: "#f2c89c", ground: "#5c4d5e", hemiI: 0.68,
    bias: -0.00028, normalBias: 0.015,
  },
  alley: {
    az: 150, el: 42,
    lit: [1.26, 1.24, 1.44], shade: [0.36, 0.34, 0.48], lift: [0.11, 0.10, 0.17], lambert: 0.38, sideK: 0.86, term: 0.20,
    charTint: [0.95, 0.95, 1.02], charShade: 0.87, charGrad: 0.08, bodyGrad: 0.20, sideTint: [0.84, 0.86, 1.02],
    blob: [0.38, 0.36, 0.52], actorShadow: false,
    top: "#1b2147", hor: "#584878", skyCurve: [0.0, 0.45, 0.85], fog: "#3e365c", fogNear: 20, fogFar: 130, sunDisc: "#000000",
    sunCol: "#d4d8ff", sunI: 2.30, sky: "#6f6ca0", ground: "#3b384d", hemiI: 0.82,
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
  sunset: {
    sky: { c: ["#ffaa7a", "#f4888e", "#be6aa8", "#755ba8", "#3a4c94"], e: [0, 4, 11, 22, 42] },
    cloud: { lit: "#ffdcc4", mid: "#f4a4a0", shade: "#9e75a8" },
    bounce: [0.05, 0.02, 0.03],
    sat: 1.14,
  },
  day: {
    sky: { c: ["#c4dcf2", "#9ec2e8", "#6f9cd8", "#4c7cc4", "#2e5da8"], e: [0, 4, 10, 20, 42] },
    cloud: { lit: "#fafbfd", mid: "#e0e8f4", shade: "#b2c0d8" },
    bounce: [0.02, 0.02, 0.02],
    sat: 1.10,
  },
  dusk: {
    sky: { c: ["#c87696", "#9a5d98", "#65478a", "#3c336e", "#1c2048"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#e6a4ba", mid: "#9e6e9e", shade: "#564478" },
    bounce: [0.03, 0.02, 0.06],
    sat: 1.15,
  },
  bridge: {
    sky: { c: ["#ffcb86", "#f89f7c", "#d4798e", "#885c94", "#404884"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#ffe0b4", mid: "#f0a08e", shade: "#9674a4" },
    bounce: [0.05, 0.03, 0.02],
    sat: 1.14,
  },
  alley: {
    sky: { c: ["#73588e", "#584478", "#3d3364", "#28254e", "#161938"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#a28cb8", mid: "#725e8c", shade: "#423a5e" },
    bounce: [0.03, 0.02, 0.05],
    sat: 1.12,
  },
};
