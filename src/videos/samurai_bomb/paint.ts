// Hand-painted Canvas2D textures for feudal Japanese siege camp, dirt trail, tatami tent mats, dark wooden castle beams, and clouds.
import * as THREE from "three";

export const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
};

const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void) => {
  let t = cache.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    draw(cv.getContext("2d")!, rng(key.length * 131 + key.charCodeAt(0) + (key.charCodeAt(key.length - 1) || 0)));
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return t;
};

const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const TAU = Math.PI * 2;
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];

const wrap2 = (W: number, H: number, x: number, y: number, rad: number, fn: (x: number, y: number) => void) => {
  for (const ox of [0, -W, W]) for (const oy of [0, -H, H]) {
    const X = x + ox, Y = y + oy;
    if (X + rad > 0 && X - rad < W && Y + rad > 0 && Y - rad < H) fn(X, Y);
  }
};

const blotch = (g: CanvasRenderingContext2D, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};

/** Moonlit camp earth & trampled siege path */
export const campEarthHD = () => ctex("campEarthHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#5c4d41"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 28; i++) {
    const light = r() > 0.45;
    wrap2(S, S, U(r, 0, S), U(r, 0, S), 190, (xx, yy) =>
      blotch(g, xx, yy, U(r, 70, 190), 1.5, light ? "118,98,80" : "60,48,42", 0.25));
  }
  for (let i = 0; i < 420; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 1.5, 4.5);
    wrap2(S, S, x, y, 8, (xx, yy) => {
      g.fillStyle = r() < 0.5 ? "rgba(42,32,28,0.48)" : "rgba(148,125,102,0.42)";
      g.beginPath(); g.ellipse(xx, yy, rad, rad * 0.7, r() * 3, 0, TAU); g.fill();
    });
  }
});

/** Woven straw tatami mats for the captain's tent interior */
export const tatamiHD = () => ctex("tatamiHD", 1024, 1024, (g, r) => {
  const S = 1024, cols = ["#b8a463", "#af9b5b", "#c1ad6a"];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const x = col * (S / 2), y = row * (S / 4), w = S / 2, h = S / 4;
      g.fillStyle = pick(r, cols); g.fillRect(x, y, w, h);
      g.fillStyle = "rgba(45,35,20,0.08)";
      for (let yy = y + 6; yy < y + h; yy += 12) g.fillRect(x, yy, w, 3);
      g.fillStyle = "#2b3248"; g.fillRect(x, y, 18, h); g.fillRect(x + w - 18, y, 18, h);
      g.strokeStyle = "#1c1814"; g.lineWidth = 4; g.strokeRect(x, y, w, h);
    }
  }
});

/** Dark cedar timbers for Japanese gatehouse, watchtower, and barrels */
export const cedarWoodHD = (key = "cedarWood", cols = ["#6b452d", "#5e3c26", "#784f34"], seam = "#24130b") =>
  ctex(key, 1024, 1024, (g, r) => {
    const S = 1024, N = 8, BH = S / N;
    for (let i = 0; i < N; i++) {
      const y = i * BH;
      g.fillStyle = pick(r, cols); g.fillRect(0, y, S, BH);
      g.fillStyle = seam; g.fillRect(0, y + BH - 4, S, 4);
      for (let j = 0; j < 20; j++) {
        g.strokeStyle = "rgba(25,14,8,0.16)"; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(0, y + U(r, 8, BH - 12)); g.lineTo(S, y + U(r, 8, BH - 12)); g.stroke();
      }
      const sp = 240 + ((i * 397) % 340);
      g.fillRect(sp, y, 4, BH);
    }
  });

/** Stone fortress blocks for the city wall */
export const castleStoneHD = () => ctex("castleStoneHD", 1024, 1024, (g, r) => {
  const S = 1024, R = 6, rh = S / R;
  g.fillStyle = "#62697a"; g.fillRect(0, 0, S, S);
  const cols = ["#6e7588", "#5a6173", "#787f92", "#676f82"];
  for (let row = 0; row < R; row++) {
    const y = row * rh, off = (row % 2) * 86;
    for (let x = -off; x < S; x += 172) {
      const w = 166;
      g.fillStyle = pick(r, cols); g.fillRect(x, y, w, rh - 5);
      blotch(g, x + w * 0.5, y + rh * 0.5, 45, 1.3, "35,38,48", 0.22);
      g.strokeStyle = "#262936"; g.lineWidth = 5; g.strokeRect(x, y, w, rh - 5);
    }
  }
});

/** Soft toon cloud billboard sprite */
export type CloudPalette = { lit: string; mid: string; shade: string };
export const cloudHD = (key: string, pal: CloudPalette, idx = 0) => ctex(key, 512, 256, (g, r) => {
  g.clearRect(0, 0, 512, 256);
  const bumps = 4 + (idx % 2);
  g.fillStyle = pal.shade;
  for (let i = 0; i < bumps; i++) {
    const x = 110 + i * (280 / (bumps - 1)), y = 148 - Math.sin((i / (bumps - 1)) * Math.PI) * 32;
    g.beginPath(); g.arc(x, y, 54 + r() * 14, 0, TAU); g.fill();
  }
  g.fillStyle = pal.mid;
  for (let i = 0; i < bumps; i++) {
    const x = 110 + i * (280 / (bumps - 1)), y = 136 - Math.sin((i / (bumps - 1)) * Math.PI) * 36;
    g.beginPath(); g.arc(x, y, 50 + r() * 12, 0, TAU); g.fill();
  }
  g.fillStyle = pal.lit;
  for (let i = 0; i < bumps; i++) {
    const x = 110 + i * (280 / (bumps - 1)), y = 126 - Math.sin((i / (bumps - 1)) * Math.PI) * 36;
    g.beginPath(); g.arc(x, y, 42 + r() * 10, 0, TAU); g.fill();
  }
});
