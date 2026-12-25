// Hand-painted Canvas2D textures for Copenhagen cobblestones, Nyhavn colorful facades, oak lab bench, blue harbor water, and Nobel hall marble.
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

/** Copenhagen cobblestone quay texture */
export const cobbleHD = () => ctex("cobbleHD", 1024, 1024, (g, r) => {
  const S = 1024, R = 10, rh = S / R;
  g.fillStyle = "#5c626d"; g.fillRect(0, 0, S, S);
  const cols = ["#79808c", "#6c727e", "#888e99", "#656b77"];
  for (let row = 0; row < R; row++) {
    const y = row * rh, off = (row % 2) * 52;
    for (let x = -off; x < S; x += 104) {
      g.fillStyle = pick(r, cols); g.fillRect(x, y, 98, rh - 5);
      g.strokeStyle = "#353944"; g.lineWidth = 5; g.strokeRect(x, y, 98, rh - 5);
    }
  }
});

/** Dark oak wood planks / lab parquet floor */
export const labWoodHD = (key = "labWood", cols = ["#9a6a42", "#8e5f39", "#a4744b"], seam = "#331a0d") =>
  ctex(key, 1024, 1024, (g, r) => {
    const S = 1024, N = 8, BH = S / N;
    for (let i = 0; i < N; i++) {
      const y = i * BH;
      g.fillStyle = pick(r, cols); g.fillRect(0, y, S, BH);
      g.fillStyle = seam; g.fillRect(0, y + BH - 4, S, 4);
      const sp = 210 + ((i * 401) % 390);
      g.fillRect(sp, y, 4, BH);
    }
  });

/** Classic Nyhavn colorful Danish house facade texture */
export const nyhavnFacadeHD = (key: string, wall: string, trim: string, rows = 3) =>
  ctex(key, 512, 512, (g) => {
    const W = 512, H = 512;
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    g.fillStyle = trim; g.fillRect(0, 0, W, 24);
    for (let r = 0; r < rows; r++) {
      const wy = 48 + r * (H / rows);
      for (const wx of [65, 205, 345]) {
        g.fillStyle = trim; g.fillRect(wx - 8, wy - 8, 96, 112);
        g.fillStyle = "#ffe5ad"; g.fillRect(wx, wy, 80, 96);
        g.strokeStyle = trim; g.lineWidth = 6;
        g.beginPath(); g.moveTo(wx + 40, wy); g.lineTo(wx + 40, wy + 96); g.moveTo(wx, wy + 48); g.lineTo(wx + 80, wy + 48); g.stroke();
      }
    }
    g.strokeStyle = "#241726"; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
  });

export const canalWaterHD = () => ctex("canalWaterHD", 512, 512, (g, r) => {
  g.fillStyle = "#3c7da6"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(186,232,255,0.45)"; g.lineWidth = 4; g.lineCap = "round";
  for (let i = 0; i < 60; i++) {
    const x = U(r, 10, 460), y = U(r, 10, 500), w = U(r, 24, 65);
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
