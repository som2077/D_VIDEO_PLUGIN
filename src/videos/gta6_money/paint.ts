// Hand-painted Canvas2D textures for Vice City asphalt, 24/7 Bodega tiles & snacks, armored truck plating, Art Deco facades & water.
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

export const asphaltHD = (lanes = true) => ctex(`m_asp_${lanes}`, 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#434757"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(20,22,32,0.09)";
    g.fillRect(r() * S, r() * S, U(r, 8, 28), U(r, 4, 14));
  }
  if (lanes) {
    g.fillStyle = "#ebc852";
    for (let y = 40; y < S; y += 256) g.fillRect(S / 2 - 14, y, 28, 136);
    g.fillStyle = "#e0e4ee";
    g.fillRect(28, 0, 14, S);
    g.fillRect(S - 42, 0, 14, S);
  }
});

export const tileFloorHD = () => ctex("tileFloorHD", 512, 512, (g) => {
  const S = 512, N = 8, sz = S / N;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      g.fillStyle = (x + y) % 2 === 0 ? "#ede6d8" : "#d9d0be";
      g.fillRect(x * sz, y * sz, sz, sz);
      g.strokeStyle = "#b0a695"; g.lineWidth = 3; g.strokeRect(x * sz, y * sz, sz, sz);
    }
  }
});

export const shelfSnacksHD = () => ctex("shelfSnacksHD", 512, 512, (g, r) => {
  g.fillStyle = "#485266"; g.fillRect(0, 0, 512, 512);
  const cols = ["#eb4b4b", "#f0b938", "#3cb574", "#4b9ae8", "#e87838"];
  for (let row = 0; row < 4; row++) {
    const sy = 20 + row * 124;
    g.fillStyle = "#2b313d"; g.fillRect(0, sy + 92, 512, 16);
    for (let x = 14; x < 490; x += 58) {
      g.fillStyle = pick(r, cols);
      g.fillRect(x, sy + 14, 44, 76);
      g.strokeStyle = "#1c1f29"; g.lineWidth = 4; g.strokeRect(x, sy + 14, 44, 76);
    }
  }
});

export const viceFacadeHD = (key: string, wall: string, neon: string, rows = 4) => ctex(key, 512, 512, (g) => {
  const W = 512, H = 512;
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  g.fillStyle = neon; g.fillRect(0, 0, W, 22);
  g.fillRect(0, H - 16, W, 16);
  for (let r = 0; r < rows; r++) {
    const wy = 44 + r * ((H - 60) / rows);
    for (const wx of [50, 195, 340]) {
      g.fillStyle = "#2a283b"; g.fillRect(wx - 6, wy - 6, 124, 72);
      g.fillStyle = r % 2 === 0 ? "#8ef0ff" : "#ffcf85";
      g.fillRect(wx, wy, 112, 60);
      g.strokeStyle = "#2a283b"; g.lineWidth = 5;
      g.beginPath(); g.moveTo(wx + 56, wy); g.lineTo(wx + 56, wy + 60); g.stroke();
    }
  }
  g.strokeStyle = "#1c1829"; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
});

export const armoredSideHD = () => ctex("armoredSideHD", 512, 256, (g) => {
  g.fillStyle = "#273042"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#f2c138"; g.fillRect(0, 108, 512, 42);
  g.strokeStyle = "#141824"; g.lineWidth = 8; g.strokeRect(4, 4, 504, 248);
  g.fillStyle = "#141824";
  g.font = "900 32px 'Arial Black', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("VICE SECURE", 256, 129);
});

export const harborWaterHD = () => ctex("m_water", 512, 512, (g, r) => {
  g.fillStyle = "#2c8ca8"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(182, 242, 255, 0.45)"; g.lineWidth = 4; g.lineCap = "round";
  for (let i = 0; i < 65; i++) {
    const x = U(r, 10, 450), y = U(r, 10, 500), w = U(r, 24, 72);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke();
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
