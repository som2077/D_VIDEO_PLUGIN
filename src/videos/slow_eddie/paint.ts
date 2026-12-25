// Hand-painted Canvas2D textures for the Wild West frontier town, dusty street, wooden boardwalks, saloon poker room, and telegraph booth.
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

const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const TAU = Math.PI * 2;
const _jc = new THREE.Color(), _hsl = { h: 0, s: 0, l: 0 };

const jit = (r: () => number, hex: string, dv = 0.08, dh = 4, ds = 0.12) => {
  _jc.set(hex).getHSL(_hsl);
  const k = (a: number) => 1 + (r() * 2 - 1) * a;
  _jc.setHSL((_hsl.h + ((r() * 2 - 1) * dh) / 360 + 1) % 1, Math.min(1, _hsl.s * k(ds)), Math.min(0.96, _hsl.l * k(dv)));
  return "#" + _jc.getHexString();
};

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

/** Dusty Wild West main street dirt: warm ochre-sand with wagon wheel ruts, pebbles, dry cracks */
export const dirtRoadHD = () => ctex("dirtRoadHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#cfa56c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 28; i++) {
    const light = r() > 0.45;
    wrap2(S, S, U(r, 0, S), U(r, 0, S), 180, (xx, yy) =>
      blotch(g, xx, yy, U(r, 70, 190), 1.6, light ? "238,204,148" : "150,104,60", light ? 0.22 : 0.18));
  }
  // subtle wagon wheel tracks running down Z (canvas Y)
  for (const rx of [320, 410, 620, 710]) {
    const gr = g.createLinearGradient(rx - 28, 0, rx + 28, 0);
    gr.addColorStop(0, "rgba(130,86,46,0)"); gr.addColorStop(0.5, "rgba(130,86,46,0.22)"); gr.addColorStop(1, "rgba(130,86,46,0)");
    g.fillStyle = gr; g.fillRect(rx - 28, 0, 56, S);
  }
  for (let i = 0; i < 420; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 1.5, 4.5), dark = r() < 0.55;
    wrap2(S, S, x, y, 8, (xx, yy) => {
      g.fillStyle = dark ? "rgba(110,74,40,0.45)" : "rgba(250,232,196,0.5)";
      g.beginPath(); g.ellipse(xx, yy, rad, rad * 0.75, r() * 3, 0, TAU); g.fill();
    });
  }
});

/** Desert sand & dry scrub earth outside the main street */
export const desertHD = () => ctex("desertHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#d9af72"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 22; i++) {
    const light = r() > 0.5;
    wrap2(S, S, U(r, 0, S), U(r, 0, S), 220, (xx, yy) =>
      blotch(g, xx, yy, U(r, 90, 220), 1.8, light ? "246,214,158" : "166,118,68", 0.2));
  }
  g.lineWidth = 2; g.lineCap = "round";
  for (let i = 0; i < 320; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), h = U(r, 6, 14);
    wrap2(S, S, x, y, 16, (xx, yy) => {
      g.strokeStyle = "rgba(128,118,52,0.45)";
      g.beginPath(); g.moveTo(xx - 3, yy - h); g.lineTo(xx, yy); g.lineTo(xx + 3, yy - h * 0.8); g.stroke();
    });
  }
});

/** Weathered wood planks for boardwalks, saloon floors, and false-front clapboard walls */
export const woodPlanksHD = (key = "boardwalk", cols = ["#b98552", "#ad7847", "#c6925e", "#a46f40"], seam = "#331a0d") =>
  ctex(key, 1024, 1024, (g, r) => {
    const S = 1024, N = 8, BH = S / N;
    for (let i = 0; i < N; i++) {
      const y = i * BH;
      g.fillStyle = jit(r, pick(r, cols), 0.07, 4, 0.1);
      g.fillRect(0, y, S, BH);
      for (let k = 0; k < 10; k++) {
        g.strokeStyle = r() < 0.25 ? "rgba(255,232,190,0.16)" : "rgba(75,38,14,0.22)";
        g.lineWidth = U(r, 1.5, 3);
        const yy = y + U(r, 12, BH - 12);
        g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(320, yy + U(r, -5, 5), 680, yy + U(r, -5, 5), S, yy); g.stroke();
      }
      g.fillStyle = "rgba(255,235,195,0.22)"; g.fillRect(0, y + 6, S, 3);
      const jx = U(r, 80, S - 80);
      g.fillStyle = seam; g.fillRect(jx - 2, y, 5, BH);
      for (const nx of [jx - 18, jx + 18]) for (const fy of [0.28, 0.72]) {
        g.fillStyle = "#261409"; g.beginPath(); g.arc(nx, y + BH * fy, 4, 0, TAU); g.fill();
      }
    }
    for (let i = 0; i <= N; i++) {
      g.fillStyle = seam; g.fillRect(0, i * BH - 4, S, 8);
    }
  });

/** Frontier building facade (clapboard/adobe with shuttered windows, porch overhang, warm Western tones) */
export const frontierFacadeHD = (key: string, wm: number, hm: number, o: { wall: string; trim: string; door?: boolean; saloon?: boolean }) => {
  const PX = 64, W = Math.round(wm * PX), H = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("wfac_" + key, W, H, (g, r) => {
    g.fillStyle = o.wall; g.fillRect(0, 0, W, H);
    // Horizontal clapboard siding lines
    for (let y = 0; y < H; y += m(0.24)) {
      g.fillStyle = "rgba(255,245,225,0.10)"; g.fillRect(0, y, W, 2);
      g.fillStyle = "rgba(60,35,20,0.16)"; g.fillRect(0, y + m(0.24) - 2, W, 2);
    }
    for (let i = 0; i < 8; i++) blotch(g, U(r, 0, W), U(r, 0, H), m(1.2), 1.4, "100,65,35", 0.06);
    // Corner trim & base plinth
    g.fillStyle = o.trim;
    g.fillRect(0, 0, m(0.22), H); g.fillRect(W - m(0.22), 0, m(0.22), H); g.fillRect(0, 0, W, m(0.28));
    g.fillStyle = "rgba(50,30,18,0.28)"; g.fillRect(0, H - m(0.35), W, m(0.35));

    const floors = Math.max(1, Math.floor(hm / 3.2));
    const nWin = Math.max(1, Math.floor(wm / 2.5));
    for (let fl = 0; fl < floors; fl++) {
      for (let i = 0; i < nWin; i++) {
        const cx = ((i + 0.5) * W) / nWin, by = H - m(fl * 3.1 + 0.9);
        if (o.door && fl === 0 && i === Math.floor(nWin / 2)) {
          const dw = m(1.6), dh = m(2.25);
          g.fillStyle = "#422719"; g.fillRect(cx - dw / 2 - m(0.1), H - dh - m(0.1), dw + m(0.2), dh + m(0.1));
          if (o.saloon) {
            // Batwing swinging saloon doors over warm glowing doorway
            g.fillStyle = "#5c331d"; g.fillRect(cx - dw / 2, H - dh, dw, dh);
            g.fillStyle = "#c87d44";
            for (const s of [-1, 1]) {
              const dx = s < 0 ? cx - dw / 2 + 4 : cx + 3;
              g.fillRect(dx, H - dh * 0.78, dw / 2 - 7, dh * 0.58);
              g.strokeStyle = "#2b160c"; g.lineWidth = 3; g.strokeRect(dx, H - dh * 0.78, dw / 2 - 7, dh * 0.58);
            }
          } else {
            g.fillStyle = "#7a4a2a"; g.fillRect(cx - dw / 2, H - dh, dw, dh);
            g.strokeStyle = "#2b160c"; g.lineWidth = 3; g.strokeRect(cx - dw / 2, H - dh, dw, dh);
          }
          continue;
        }
        const ww = m(0.9), wh = m(1.3), x0 = cx - ww / 2, y0 = by - wh, tr = m(0.08);
        g.fillStyle = o.trim; g.fillRect(x0 - tr, y0 - tr, ww + 2 * tr, wh + 2 * tr);
        const gl = g.createLinearGradient(0, y0, 0, y0 + wh);
        gl.addColorStop(0, o.saloon ? "#f5c27a" : "#7d9bc2");
        gl.addColorStop(1, o.saloon ? "#b56936" : "#445c85");
        g.fillStyle = gl; g.fillRect(x0, y0, ww, wh);
        g.fillStyle = o.trim; g.fillRect(cx - m(0.03), y0, m(0.06), wh); g.fillRect(x0, y0 + wh * 0.5 - m(0.03), ww, m(0.06));
        g.strokeStyle = "#2b1b12"; g.lineWidth = 2; g.strokeRect(x0 - tr, y0 - tr, ww + 2 * tr, wh + 2 * tr);
      }
    }
  });
};

/** Green poker table felt with subtle border line */
export const feltHD = () => ctex("pokerFelt", 512, 512, (g, r) => {
  g.fillStyle = "#276942"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 30, 90), 1.2, "65,155,95", 0.08);
  g.strokeStyle = "#d9b45b"; g.lineWidth = 6;
  g.beginPath(); g.arc(256, 256, 200, 0, TAU); g.stroke();
});

export const CLOUD_DAY = { lit: "#fcf8f0", mid: "#e6e8f2", shade: "#c8cedf" };
export const CLOUD_GOLD = { lit: "#ffd4ab", mid: "#f09c88", shade: "#a386bf" };
export const cloudHD = (seed: number, pal = CLOUD_DAY) => ctex(`wcloud_${pal.lit}_${seed}`, 1024, 512, (g) => {
  const r = rng(seed * 7919 + 17), W = 1024, H = 512, base = 400;
  const n = 6 + Math.floor(r() * 4), lobes: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, rad = (60 + 110 * Math.sin(Math.PI * t) ** 0.8) * U(r, 0.75, 1.15);
    lobes.push({ x: 150 + t * 724 + U(r, -30, 30), y: base - rad * U(r, 0.35, 0.65), r: rad });
  }
  for (let i = 0; i < Math.floor(n / 2); i++) {
    const t = U(r, 0.25, 0.75), rad = U(r, 60, 110);
    lobes.push({ x: 150 + t * 724, y: base - 150 - rad * U(r, 0.3, 0.7), r: rad });
  }
  const layer = (dx: number, dy: number, k: number, col: string, blur: number) => {
    g.save(); g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath();
    for (const l of lobes) { const x = l.x + dx * l.r, y = l.y + dy * l.r; g.moveTo(x + l.r * k, y); g.arc(x, y, l.r * k, 0, TAU); }
    g.fill(); g.restore();
  };
  layer(0, 0, 1.0, pal.shade, 6);
  layer(-0.04, -0.12, 0.9, pal.mid, 8);
  layer(-0.1, -0.26, 0.72, pal.lit, 10);
  g.globalCompositeOperation = "destination-in";
  const m = g.createLinearGradient(0, base - 18, 0, base + 6);
  m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = m; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
});
