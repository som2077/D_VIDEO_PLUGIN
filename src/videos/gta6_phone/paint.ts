// Hand-painted Canvas2D textures for Downtown Vice City streets, crosswalks, tire-donut marks, pastel Art Deco shops, and Café Palms.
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

export const asphaltHD = (key = "asphaltPhone") => ctex(key, 512, 1024, (g, r) => {
  g.fillStyle = "#3f4552"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 360; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(18,20,28,0.08)";
    g.fillRect(U(r, 0, 504), U(r, 0, 1016), U(r, 6, 18), U(r, 6, 18));
  }
  g.fillStyle = "#ebedf5";
  g.fillRect(16, 0, 14, 1024);
  g.fillRect(482, 0, 14, 1024);
  g.fillStyle = "#f2c138";
  for (let y = 20; y < 1024; y += 160) {
    g.fillRect(244, y, 10, 95);
    g.fillRect(260, y, 10, 95);
  }
});

/** Painted white crosswalk stripes for downtown intersection */
export const crosswalkHD = () => ctex("crosswalkHD", 512, 256, (g) => {
  g.fillStyle = "#3f4552"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#eff2fa";
  for (let x = 24; x < 480; x += 68) g.fillRect(x, 30, 40, 196);
});

export const sidewalkHD = () => ctex("sidewalkPhone", 512, 512, (g, r) => {
  g.fillStyle = "#dfd0be"; g.fillRect(0, 0, 512, 512);
  const S = 128;
  for (let y = 0; y < 512; y += S) {
    for (let x = 0; x < 512; x += S) {
      g.fillStyle = pick(r, ["#e7dacb", "#dccab6", "#ebe0d4"]);
      g.fillRect(x + 2, y + 2, S - 4, S - 4);
      g.strokeStyle = "#948270"; g.lineWidth = 4;
      g.strokeRect(x + 2, y + 2, S - 4, S - 4);
    }
  }
});

export const decoFacadeHD = (key: string, wall: string, trim: string, neon: string, rows = 4) =>
  ctex(key, 512, 512, (g) => {
    const W = 512, H = 512;
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    g.fillStyle = trim; g.fillRect(0, 0, W, 32);
    g.fillStyle = neon; g.fillRect(0, 32, W, 12);
    g.fillStyle = trim;
    for (const fx of [24, 248, 472]) g.fillRect(fx, 44, 16, H - 44);
    for (let r = 0; r < rows; r++) {
      const wy = 68 + r * ((H - 80) / rows);
      for (const wx of [62, 160, 290, 388]) {
        g.fillStyle = trim; g.fillRect(wx - 5, wy - 5, 72, 74);
        g.fillStyle = r === rows - 1 ? "#ffd596" : "#445a80";
        g.fillRect(wx, wy, 62, 64);
        g.strokeStyle = "#241726"; g.lineWidth = 4;
        g.strokeRect(wx, wy, 62, 64);
      }
    }
    g.strokeStyle = "#241726"; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
  });

export const awningHD = () => ctex("awningHD", 512, 256, (g) => {
  for (let x = 0; x < 512; x += 64) {
    g.fillStyle = (x / 64) % 2 === 0 ? "#24b8b0" : "#fff7ea";
    g.fillRect(x, 0, 64, 256);
  }
  g.strokeStyle = "#241726"; g.lineWidth = 8; g.strokeRect(4, 4, 504, 248);
});

export const bayWaterHD = () => ctex("bayWaterPhone", 512, 512, (g, r) => {
  g.fillStyle = "#2094b4"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(196,246,255,0.50)"; g.lineWidth = 4; g.lineCap = "round";
  for (let i = 0; i < 60; i++) {
    const x = U(r, 10, 440), y = U(r, 10, 500), w = U(r, 26, 70);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke();
  }
});

export const signHD = (key: string, title: string, bg: string, fg: string, border: string, sub?: string) =>
  ctex(key, 512, 192, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 192);
    g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(7, 7, 498, 178);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 62px 'Arial Black', sans-serif";
    g.fillText(title, 256, sub ? 76 : 96);
    if (sub) {
      g.font = "800 30px 'Arial Black', sans-serif";
      g.fillText(sub, 256, 138);
    }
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
