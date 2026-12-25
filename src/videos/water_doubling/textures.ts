// Hand-painted canvas textures for the sets that the bridge paint.ts does not cover:
// Earth / ocean-orbs / Sun (space), the towering wave walls, Everest rock strata and the cliff/breakwater stone.
import { ctex } from "./paint";

type Ctx = CanvasRenderingContext2D;
const wrapX = (W: number, x: number, rad: number, fn: (xx: number) => void) => {
  fn(x); if (x - rad < 0) fn(x + W); if (x + rad > W) fn(x - W);
};
const blob = (g: Ctx, x: number, y: number, rx: number, ry: number, rot: number) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
};

/** Earth equirectangular map: painterly continents, swirling seas, ice caps and cloud bands. Wraps in x. */
export const earthTex = () => ctex("wd_earth", 1024, 512, (g, r) => {
  const W = 1024, H = 512;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#1f63b4"); gr.addColorStop(0.5, "#2a86d8"); gr.addColorStop(1, "#1f5fae");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // sea brush swirls
  for (let i = 0; i < 46; i++) {
    const x = r() * W, y = 40 + r() * (H - 80), rad = 40 + r() * 110;
    g.fillStyle = r() > 0.5 ? "rgba(86,170,238,0.22)" : "rgba(24,86,164,0.25)";
    wrapX(W, x, rad, (xx) => { blob(g, xx, y, rad, rad * 0.42, r() * 0.8 - 0.4); g.fill(); });
  }
  // continents: clusters of rounded blobs (green / tan / olive) drawn with wrap
  const LAND: [number, number, number, number][] = [
    // x, y, size, type (0 green, 1 tan, 2 dark)
    [150, 170, 78, 0], [205, 205, 62, 1], [120, 230, 46, 0], [248, 162, 40, 2],
    [420, 300, 70, 0], [468, 340, 50, 1], [388, 342, 38, 2], [455, 258, 30, 0],
    [590, 132, 66, 0], [660, 150, 86, 1], [700, 198, 58, 2], [632, 92, 38, 0], [735, 118, 44, 0],
    [838, 330, 70, 1], [884, 362, 48, 0], [800, 300, 36, 0],
    [310, 96, 32, 0], [960, 210, 34, 0], [62, 330, 36, 1],
  ];
  for (const [x, y, s, t] of LAND) for (let k = 0; k < 4; k++) {
    const c = t === 0 ? ["#6fb24a", "#84c25a", "#5a9c44"][k % 3] : t === 1 ? ["#dcc47c", "#e6d190", "#c9ad65"][k % 3] : ["#4c8a3e", "#3f7a3a"][k % 2];
    const dx = (r() - 0.5) * s * 0.9, dy = (r() - 0.5) * s * 0.7, rx = s * (0.45 + r() * 0.35), ry = rx * (0.55 + r() * 0.3);
    g.fillStyle = c;
    wrapX(W, x + dx, rx + 8, (xx) => { blob(g, xx, y + dy, rx, ry, r() - 0.5); g.fill(); });
  }
  // ink-ish coastline accents (short dark arcs)
  g.strokeStyle = "rgba(22,60,92,0.45)"; g.lineWidth = 3; g.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = 60 + r() * (H - 120), a = r() * 6.28, l = 10 + r() * 26;
    g.beginPath(); g.arc(x, y, l, a, a + 1.1 + r()); g.stroke();
  }
  // ice caps
  for (const top of [true, false]) {
    const base = top ? 0 : H, dir = top ? 1 : -1;
    g.fillStyle = "#f4f8ff"; g.beginPath(); g.moveTo(0, base);
    for (let x = 0; x <= W; x += 32) g.lineTo(x, base + dir * (34 + 20 * Math.sin(x * 0.021 + (top ? 0 : 2)) + 12 * Math.sin(x * 0.083 + 1)));
    g.lineTo(W, base); g.closePath(); g.fill();
    g.strokeStyle = "rgba(150,190,235,0.55)"; g.lineWidth = 4;
    for (let i = 0; i < 10; i++) { const x = r() * W, y = base + dir * (16 + r() * 26); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 40, y + dir * (r() * 6 - 3)); g.stroke(); }
  }
  // cloud swirls
  g.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = 50 + r() * (H - 100), len = 40 + r() * 90, a = (r() - 0.5) * 1.4;
    g.strokeStyle = `rgba(255,255,255,${0.42 + r() * 0.35})`; g.lineWidth = 8 + r() * 14;
    g.beginPath(); g.moveTo(x, y);
    g.bezierCurveTo(x + Math.cos(a) * len * 0.4, y + Math.sin(a) * len * 0.4 - 12, x + Math.cos(a) * len * 0.7, y + Math.sin(a) * len * 0.7 + 10, x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }
});

/** one whole ocean as a glossy painted sphere: turquoise seas, curling wave crests and foam. */
export const oceanTex = () => ctex("wd_ocean", 1024, 512, (g, r) => {
  const W = 1024, H = 512;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#1d6fc4"); gr.addColorStop(0.45, "#1f9fd8"); gr.addColorStop(0.75, "#2bb8dd"); gr.addColorStop(1, "#1a6fbe");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {
    const x = r() * W, y = 40 + r() * (H - 80), rad = 40 + r() * 90;
    g.fillStyle = r() > 0.5 ? "rgba(126,226,246,0.26)" : "rgba(18,86,176,0.28)";
    wrapX(W, x, rad, (xx) => { blob(g, xx, y, rad, rad * 0.34, 0); g.fill(); });
  }
  // curling crests: short thick arcs with white caps
  g.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = 40 + r() * (H - 80), s = 18 + r() * 34, a = (r() - 0.5) * 0.8;
    g.strokeStyle = "rgba(190,244,252,0.75)"; g.lineWidth = 7 + r() * 6;
    g.beginPath(); g.arc(x, y, s, Math.PI * 1.05 + a, Math.PI * 1.9 + a); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.92)"; g.lineWidth = 4 + r() * 3;
    g.beginPath(); g.arc(x, y, s - 2, Math.PI * 1.4 + a, Math.PI * 1.85 + a); g.stroke();
  }
  for (let i = 0; i < 130; i++) {
    const x = r() * W, y = 30 + r() * (H - 60), rr = 2 + r() * 5;
    g.fillStyle = "rgba(255,255,255,0.8)"; blob(g, x, y, rr * 1.8, rr, 0); g.fill();
  }
  for (const top of [true, false]) {
    const base = top ? 0 : H, dir = top ? 1 : -1;
    g.fillStyle = "rgba(236,252,255,0.85)"; g.beginPath(); g.moveTo(0, base);
    for (let x = 0; x <= W; x += 32) g.lineTo(x, base + dir * (26 + 16 * Math.sin(x * 0.03 + (top ? 0 : 2)) + 9 * Math.sin(x * 0.09)));
    g.lineTo(W, base); g.closePath(); g.fill();
  }
});

/** the Sun: banded orange plasma with white-hot flares. */
export const sunTex = () => ctex("wd_sun", 1024, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#ff9a1f"); gr.addColorStop(0.5, "#ffc83a"); gr.addColorStop(1, "#ff8f1c");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 1024, y = r() * 512, w = 60 + r() * 160, h = 14 + r() * 30;
    g.fillStyle = ["rgba(255,236,150,0.5)", "rgba(255,120,30,0.45)", "rgba(255,250,214,0.45)", "rgba(238,84,22,0.4)"][i % 4];
    blob(g, x, y, w, h, (r() - 0.5) * 0.4); g.fill();
  }
  for (let i = 0; i < 22; i++) {
    const x = r() * 1024, y = r() * 512;
    g.strokeStyle = "rgba(255,250,220,0.75)"; g.lineWidth = 6 + r() * 8; g.lineCap = "round";
    g.beginPath(); g.arc(x, y, 16 + r() * 30, r() * 6.28, r() * 6.28 + 2.4); g.stroke();
  }
  for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(190,56,18,0.45)"; blob(g, r() * 1024, r() * 512, 10 + r() * 18, 6 + r() * 8, r() * 3); g.fill(); }
});

/** the towering wave wall: deep water at the foot, teal face, a crest of foam fingers hanging down (v = 1 top). */
export const waveTex = () => ctex("wd_wave", 1024, 1024, (g, r) => {
  const S = 1024;
  const gr = g.createLinearGradient(0, S, 0, 0);
  gr.addColorStop(0, "#0d3a7c"); gr.addColorStop(0.28, "#1259a8"); gr.addColorStop(0.55, "#1b8ac6");
  gr.addColorStop(0.76, "#37b7d8"); gr.addColorStop(0.9, "#a9e8ee"); gr.addColorStop(1, "#f6fdff");
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  // vertical brush streaks (water pouring down the face)
  for (let i = 0; i < 240; i++) {
    const x = r() * S, y0 = r() * S * 0.85, len = 80 + r() * 320, w = 4 + r() * 16;
    const up = y0 < S * 0.5;
    g.strokeStyle = up ? `rgba(180,240,250,${0.1 + r() * 0.22})` : `rgba(10,44,110,${0.12 + r() * 0.24})`;
    g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + (r() - 0.5) * 30, y0 - len * 0.4, x + (r() - 0.5) * 40, y0 - len * 0.7, x + (r() - 0.5) * 24, y0 - len); g.stroke();
  }
  // big curved flow strokes
  for (let i = 0; i < 26; i++) {
    const x = r() * S, y = 180 + r() * 620, rr = 60 + r() * 150;
    g.strokeStyle = r() > 0.5 ? "rgba(160,230,246,0.3)" : "rgba(12,54,126,0.3)"; g.lineWidth = 8 + r() * 12; g.lineCap = "round";
    g.beginPath(); g.arc(x, y, rr, Math.PI * 1.08 + r() * 0.3, Math.PI * 1.75 + r() * 0.2); g.stroke();
  }
  // foam band at the top + hanging fingers
  g.fillStyle = "#f8feff";
  g.beginPath(); g.moveTo(0, 0); g.lineTo(S, 0); g.lineTo(S, 70);
  for (let x = S; x >= 0; x -= 24) g.lineTo(x, 70 + 34 * Math.sin(x * 0.045) + 18 * Math.sin(x * 0.013 + 1.4) + 10 * Math.sin(x * 0.11));
  g.closePath(); g.fill();
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y = 40 + r() * 70, len = 40 + r() * 190, w = 12 + r() * 26;
    g.fillStyle = i % 3 ? "rgba(250,254,255,0.94)" : "rgba(214,246,252,0.85)";
    g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.35, y + len * 0.6, x + (r() - 0.5) * 14, y + len);
    g.quadraticCurveTo(x + w * 0.45, y + len * 0.5, x + w / 2, y); g.closePath(); g.fill();
  }
  // spray dots
  for (let i = 0; i < 110; i++) {
    const x = r() * S, y = 30 + r() * 240, rr = 2 + r() * 6;
    g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
  }
});

/** painted neutral rock/snow texture for the vertex-coloured Everest mesh. */
export const rockPaint = () => ctex("wd_rockpaint", 512, 512, (g, r) => {
  g.fillStyle = "#e4e1e3"; g.fillRect(0, 0, 512, 512);
  g.lineCap = "round";
  for (let i = 0; i < 260; i++) {
    const x = r() * 512, y = r() * 512, l = 20 + r() * 50, a = 1.0 + r() * 0.5;
    g.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.5)" : "rgba(160,150,176,0.42)";
    g.lineWidth = 3 + r() * 8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(140,132,160,0.28)"; blob(g, r() * 512, r() * 512, 14 + r() * 30, 8 + r() * 16, r() * 3); g.fill(); }
});

/** countryside cliff / breakwater rock (solid painted stone, warm grey). */
export const cliffTex = () => ctex("wd_cliff", 512, 512, (g, r) => {
  g.fillStyle = "#9c9488"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, y = r() * 512, w = 30 + r() * 70, h = 16 + r() * 34;
    g.fillStyle = ["#b6ad9c", "#8b8478", "#a79d8c", "#c2b8a6", "#7e786f"][i % 5];
    g.beginPath(); g.ellipse(x, y, w, h, (r() - 0.5) * 0.6, 0, 7); g.fill();
    g.strokeStyle = "rgba(52,44,52,0.35)"; g.lineWidth = 2.5; g.stroke();
  }
});

/** simple painted boat-hull planks (white / red / teal stripes handled by material colour). */
export const foamTex = () => ctex("wd_foam", 256, 256, (g, r) => {
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const x = 20 + r() * 216, y = 20 + r() * 216, rr = 10 + r() * 26;
    g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.4})`; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
  }
});
