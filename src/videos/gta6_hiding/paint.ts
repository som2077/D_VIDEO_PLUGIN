// Hand-painted Canvas2D textures for Vice City asphalt, neon Art Deco facades, brick alley, green dumpster, rooftop HVAC/tar, coastal planks & harbor water.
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

export const asphaltHD = (lanes = true) => ctex(`asphalt_${lanes}`, 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#3e4252"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(18,20,30,0.09)";
    g.fillRect(r() * S, r() * S, U(r, 8, 28), U(r, 4, 14));
  }
  if (lanes) {
    g.fillStyle = "#ebc852";
    for (let y = 40; y < S; y += 256) g.fillRect(S / 2 - 14, y, 28, 136);
    g.fillStyle = "#d8dce6";
    g.fillRect(28, 0, 14, S);
    g.fillRect(S - 42, 0, 14, S);
  } else {
    g.strokeStyle = "#2b2e3b"; g.lineWidth = 5;
    for (let y = 128; y < S; y += 256) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
  }
});

export const brickAlleyHD = (key = "brickAlley", base = "#8a4f46", alt = "#78423a") => ctex(key, 512, 512, (g, r) => {
  const S = 512, rows = 12, rh = S / rows, bw = 85;
  g.fillStyle = "#3b282b"; g.fillRect(0, 0, S, S);
  const cols = [base, alt, "#96584d", "#6c3c36"];
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * (bw / 2);
    for (let x = -off; x < S; x += bw) {
      g.fillStyle = pick(r, cols);
      g.fillRect(x + 3, row * rh + 3, bw - 6, rh - 6);
    }
  }
});

export const dumpsterHD = () => ctex("dumpsterHD", 512, 512, (g) => {
  g.fillStyle = "#2e6b4f"; g.fillRect(0, 0, 512, 512);
  for (let x = 32; x < 512; x += 64) {
    g.fillStyle = "#23523c"; g.fillRect(x, 40, 22, 430);
    g.fillStyle = "#3c8562"; g.fillRect(x + 22, 40, 10, 430);
  }
  g.fillStyle = "#e8b438"; g.fillRect(0, 24, 512, 26);
  g.fillStyle = "#1c2228";
  for (let x = 0; x < 512; x += 64) g.fillRect(x, 24, 32, 26);
  g.strokeStyle = "#16241d"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 502);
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

export const roofTarHD = () => ctex("roofTarHD", 512, 512, (g, r) => {
  g.fillStyle = "#525666"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = r() > 0.5 ? "#5f6475" : "#444857";
    g.fillRect(r() * 512, r() * 512, U(r, 8, 32), U(r, 8, 28));
  }
  g.strokeStyle = "#313542"; g.lineWidth = 4;
  for (let y = 128; y < 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
});

export const woodDockHD = () => ctex("woodDockHD", 1024, 1024, (g, r) => {
  const S = 1024, N = 8, BH = S / N;
  const cols = ["#7c583c", "#6e4d34", "#8a6345", "#66462f"];
  for (let i = 0; i < N; i++) {
    const y = i * BH;
    g.fillStyle = pick(r, cols); g.fillRect(0, y, S, BH - 8);
    g.fillStyle = "#21150e"; g.fillRect(0, y + BH - 8, S, 8);
    const sp = 240 + ((i * 317) % 450);
    g.fillRect(sp, y, 6, BH);
  }
});

export const harborWaterHD = () => ctex("harborWaterHD", 512, 512, (g, r) => {
  g.fillStyle = "#1e6e85"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(130, 238, 255, 0.42)"; g.lineWidth = 4; g.lineCap = "round";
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
