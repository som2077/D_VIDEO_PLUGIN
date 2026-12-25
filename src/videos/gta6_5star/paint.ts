// Hand-painted Canvas2D textures for Vice City Ocean Drive asphalt, pastel Art Deco hotels, brick alleys, bay water, and signage.
import * as THREE from "three";

export const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
};

const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void) => {
  let t = cache.get(key);
  if (!t) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    draw(cv.getContext("2d")!, rng(key.length * 131 + key.charCodeAt(0) + (key.charCodeAt(key.length - 1) || 0)));
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; cache.set(key, t);
  }
  return t;
};

const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const TAU = Math.PI * 2;
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];

/** 2-lane Vice City boulevard asphalt with double-yellow center line and crisp edge lines */
export const asphaltHD = (key = "asphaltHD") => ctex(key, 512, 1024, (g, r) => {
  g.fillStyle = "#3b404d"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(18,20,28,0.08)";
    g.fillRect(U(r, 0, 504), U(r, 0, 1016), U(r, 6, 18), U(r, 6, 18));
  }
  // White outer shoulder lines
  g.fillStyle = "#e6e9f2";
  g.fillRect(18, 0, 14, 1024);
  g.fillRect(480, 0, 14, 1024);
  // Dashed yellow double center
  g.fillStyle = "#f2c138";
  for (let y = 20; y < 1024; y += 160) {
    g.fillRect(244, y, 10, 95);
    g.fillRect(260, y, 10, 95);
  }
});

/** Cracked concrete back-alley ground texture (no highway lane markings) */
export const alleyFloorHD = () => ctex("alleyFloorHD", 512, 512, (g, r) => {
  g.fillStyle = "#484a57"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 320; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(18,20,28,0.10)";
    g.fillRect(U(r, 0, 502), U(r, 0, 502), U(r, 8, 22), U(r, 8, 22));
  }
  g.strokeStyle = "rgba(22,20,28,0.45)"; g.lineWidth = 4;
  for (const y of [128, 256, 384]) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
  }
});

/** Sidewalk & boardwalk pastel terrazzo paving */
export const sidewalkHD = () => ctex("sidewalkHD", 512, 512, (g, r) => {
  g.fillStyle = "#d9c8b4"; g.fillRect(0, 0, 512, 512);
  const S = 128;
  for (let y = 0; y < 512; y += S) {
    for (let x = 0; x < 512; x += S) {
      g.fillStyle = pick(r, ["#dfd0be", "#d5c4b0", "#e3d6c6"]);
      g.fillRect(x + 2, y + 2, S - 4, S - 4);
      g.strokeStyle = "#8a7866"; g.lineWidth = 4;
      g.strokeRect(x + 2, y + 2, S - 4, S - 4);
    }
  }
});

/** Pastel Miami Art Deco hotel facade with vertical fins and glowing windows */
export const decoFacadeHD = (key: string, wall: string, trim: string, neon: string, rows = 4) =>
  ctex(key, 512, 512, (g) => {
    const W = 512, H = 512;
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    // Top Art Deco stepped crown stripe + neon line
    g.fillStyle = trim; g.fillRect(0, 0, W, 32);
    g.fillStyle = neon; g.fillRect(0, 32, W, 12);
    // Vertical architectural fins
    g.fillStyle = trim;
    for (const fx of [24, 248, 472]) g.fillRect(fx, 44, 16, H - 44);
    for (let r = 0; r < rows; r++) {
      const wy = 68 + r * ((H - 80) / rows);
      for (const wx of [62, 160, 290, 388]) {
        g.fillStyle = trim; g.fillRect(wx - 5, wy - 5, 72, 74);
        g.fillStyle = r === rows - 1 ? "#ffd08a" : "#3a4d6d";
        g.fillRect(wx, wy, 62, 64);
        g.strokeStyle = "#241726"; g.lineWidth = 4;
        g.strokeRect(wx, wy, 62, 64);
      }
    }
    g.strokeStyle = "#241726"; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
  });

/** Gritty Vice City brick alley walls */
export const brickAlleyHD = (key = "brickAlleyHD", base = "#9a4a3c") =>
  ctex(key, 512, 512, (g, r) => {
    g.fillStyle = "#48302b"; g.fillRect(0, 0, 512, 512);
    const bh = 42, bw = 96;
    for (let row = 0; row < 13; row++) {
      const y = row * bh, off = (row % 2) * 48;
      for (let x = -off; x < 512; x += bw) {
        g.fillStyle = pick(r, [base, "#8a4033", "#a85748", "#7d382d"]);
        g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      }
    }
    // Alley stripe / grime band along bottom
    g.fillStyle = "rgba(25,20,30,0.35)"; g.fillRect(0, 400, 512, 112);
  });

/** Shimmering Vice Bay turquoise water */
export const bayWaterHD = () => ctex("bayWaterHD", 512, 512, (g, r) => {
  g.fillStyle = "#1f8aa8"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(182,244,255,0.48)"; g.lineWidth = 4; g.lineCap = "round";
  for (let i = 0; i < 64; i++) {
    const x = U(r, 10, 440), y = U(r, 10, 500), w = U(r, 28, 72);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke();
  }
});

/** Unlit readable neon sign / tactical barricade / truck decal */
export const signHD = (key: string, title: string, bg: string, fg: string, border: string, sub?: string) =>
  ctex(key, 512, 192, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 192);
    g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(7, 7, 498, 178);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 66px 'Arial Black', sans-serif";
    g.fillText(title, 256, sub ? 76 : 96);
    if (sub) {
      g.font = "800 32px 'Arial Black', sans-serif";
      g.fillText(sub, 256, 138);
    }
  });

/** Striped hazard barricade texture */
export const hazardHD = () => ctex("hazardHD", 512, 128, (g) => {
  g.fillStyle = "#f4be2a"; g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#1c1c24";
  for (let x = -128; x < 640; x += 96) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 48, 0); g.lineTo(x - 16, 128); g.lineTo(x - 64, 128); g.closePath(); g.fill();
  }
  g.strokeStyle = "#18141c"; g.lineWidth = 8; g.strokeRect(4, 4, 504, 120);
});

export type CloudPalette = { lit: string; mid: string; shade: string };
export const cloudHD = (key: string, pal: CloudPalette, idx = 0) => ctex(key, 512, 256, (g, r) => {
  g.clearRect(0, 0, 512, 256);
  const bumps = 4 + (idx % 2);
  for (const [col, dy, rad] of [[pal.shade, 148, 54], [pal.mid, 136, 50], [pal.lit, 126, 42]] as const) {
    g.fillStyle = col;
    for (let i = 0; i < bumps; i++) {
      const x = 110 + i * (280 / (bumps - 1)), y = dy - Math.sin((i / (bumps - 1)) * Math.PI) * 34;
      g.beginPath(); g.arc(x, y, rad + r() * 12, 0, TAU); g.fill();
    }
  }
});
