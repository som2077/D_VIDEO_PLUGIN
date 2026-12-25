// 2D Cartoon WW2 History & Chemistry Cast + Nobel Medals, Lab Clocks, Calendars & Microscopic Atoms.
export const INK = "#241726";
export const SKIN = "#ffe0be";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.95, 0.85, 0.83];
const SH_CLOTH: C3 = [0.64, 0.65, 0.73];
const SH_FELT: C3 = [0.60, 0.60, 0.68];

export type HatKind = "helmet" | null;
export type Outfit = {
  coat: string; vest?: string; pants: string; boots: string; hat?: HatKind; tie?: string;
  hair?: string; moustache?: string; skin?: string; glasses?: boolean;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

// ---------------- Cast ----------------
export const CHEMIST: Outfit = {
  coat: "#f0ece1", vest: "#4d596b", pants: "#383b44", boots: "#2a1f19",
  hair: "#5c4230", tie: "#a83630", glasses: true, skin: SKIN,
};
export const SOLDIER: Outfit = {
  coat: "#575f58", pants: "#464d47", boots: "#1e1a1c", hat: "helmet", moustache: "#3b2c22", skin: "#f4cba6",
};
export const LAUE: Outfit = {
  coat: "#6e523a", vest: "#403126", pants: "#383430", boots: "#261c17",
  hair: "#b5afa4", moustache: "#9e988d", tie: "#78322c", skin: "#f5cba4",
};
export const FRANCK: Outfit = {
  coat: "#344866", vest: "#293345", pants: "#2a2e38", boots: "#221a16",
  hair: "#969087", moustache: "#8a847b", glasses: true, tie: "#b58535", skin: SKIN,
};

export class Pen {
  g: CanvasRenderingContext2D; ol = 12; rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g; g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol; this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g; g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g; g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length; let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse()); g.fillStyle = col; g.fill("evenodd");
  }
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};
const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e; const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)), nTop: 1.75, nBot: 2.3, egg: -0.12, asym: 0.06 * (facing || 1), rot: 0, noise: 0.008, seed,
});
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

export type Expr = "neutral" | "calm" | "grin" | "nervous" | "intense" | "shock" | "smile" | "squint";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "shock";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "grin" | "O" | "wave" | "teeth";
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  calm: { eye: ["slit", "slit"], brow: [1, -1], mouth: "dash" },
  squint: { eye: ["slit", "slit"], brow: [3, -1], mouth: "smirk" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  nervous: { eye: ["small", "small"], brow: [-4, 3], mouth: "wave" },
  intense: { eye: ["dot", "dot"], brow: [6, -4], mouth: "teeth" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smile" },
};
const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, lx0: number, ly0: number) => {
  const lx = x + lx0 * 3 * u, ly = ey + ly0 * 4 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ly, 3.8 * u, 5.4 * u, INK, 0); break;
    case "small": p.ell(lx, ly, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ly - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ly - u], [x + 9 * u, ly - u]], lw); break;
    case "slit": p.ell(lx, ly, 7 * u, 2.8 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ly], [x + 9 * u, ly]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "shock": p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ly + 1.5 * u, 3.2 * u); break;
  }
};
const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u, my], [mx + 5.5 * u, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u, 4.5 * u, 20, 160, mw); break;
    case "grin":
      p.ell(mx, my - u, 12 * u, 8 * u, MOUTH, 0, 0, 180);
      p.ell(mx, my - u, 12 * u, 8 * u, null, 3 * u, 0, 180);
      break;
    case "O": p.ell(mx, my + 2 * u, 9 * u, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u + i * 1.5 * u, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth": p.poly([[mx - 12 * u, my - 4 * u], [mx + 12 * u, my - 4 * u], [mx + 11 * u, my + 4 * u], [mx - 11 * u, my + 4 * u]], WHITE, 3 * u); break;
  }
};
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lookY: number, lid: number, o: Outfit) => {
  const u = W / 100, F = FACE[expr], fx = cx + 6 * u * facing, ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex, raw = F.eye[(facing ? side === facing : side > 0) ? 1 : 0], kind = lid >= 1 && raw !== "happy" ? "dash" : raw;
    eye(p, kind, x, ey, u, side, look, lookY);
    const [dI, dO] = F.brow, by = ey - 17 * u;
    if (kind === "shock") p.arc(x, by - 5 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
    if (o.glasses) p.ell(x, ey, 11 * u, 9 * u, null, 2.4 * u);
  }
  if (o.glasses) p.stroke([[fx - ex + 11 * u, ey], [fx + ex - 11 * u, ey]], 2.2 * u);
  const mx = cx + 7 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (o.moustache) for (const s of [-1, 1]) taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * 17 * u, cy + 16 * u], 5 * u, 1.8 * u, o.moustache);
  if (expr === "nervous") p.ell(cx + 38 * u * (facing || 1), cy - 16 * u, 3.5 * u, 5.8 * u, "#9fd4ff", 2 * u);
};

export type PoseMode = "stand" | "march" | "pour" | "search" | "pipette" | "hold_medal";
export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: PoseMode; look?: number; lookY?: number; blink?: boolean | number;
  tilt?: number; grabU?: number; light?: number; facing?: -1 | 0 | 1; seed?: number;
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "stand", look = 0, lookY = 0, blink = false, tilt = 0,
    grabU = 0, light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const skin = o.skin ?? SKIN, two = Math.PI * 2, lid = Number(blink) || 0;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975;
  const bob = mode === "march" ? 14 * Math.cos(2 * two * phase) : 0;
  const torsoH = 1.12 * HH, legH = 1.38 * HH, torsoBot = sole - legH + bob, chin = torsoBot - torsoH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.coat, INK, 0.45), footCol = o.boots;

  // Legs
  p.rot = null;
  for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
    const up = mode === "march" ? Math.max(0, Math.sin(two * (phase + ph))) * 40 : 0;
    const hx = 300 + side * 15 * u, fx = 300 + side * 20 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 4 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy]], 7.5 * u, footCol);
  }

  p.rot = tilt ? [rad(tilt), 300, hipY] : null;
  const T: Blob = { a: 0.41 * W, b: 0.5 * (torsoBot - (chin - 0.24 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (s: number): P2 => [tcx + s * 0.85 * T.a, chin + 0.12 * HH];
  const sw = mode === "march" ? Math.sin(two * phase) * 0.8 : 0;

  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (mode === "pour") {
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a, chin + 0.5 * HH], [tcx - 1.1 * T.a, chin + 0.8 * HH]], front: false });
    const k = clamp(grabU, 0, 1);
    arms.push({ pts: [sh(1), [tcx + 1.3 * T.a + 12 * u, chin + 0.35 * HH], lerp2([tcx + 1.5 * T.a + 24 * u, chin + 0.25 * HH], [tcx + 1.4 * T.a + 20 * u, chin + 0.55 * HH], k)], front: true });
  } else if (mode === "pipette") {
    arms.push({ pts: [sh(-1), [tcx - 1.1 * T.a, chin + 0.5 * HH], [tcx - 0.8 * T.a, chin + 0.7 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.3 * T.a + 14 * u, chin + 0.28 * HH], [tcx + 1.45 * T.a + 26 * u, chin + 0.45 * HH]], front: true });
  } else if (mode === "search") {
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a - 8 * u, chin + 0.4 * HH], [tcx - 1.3 * T.a - 16 * u, chin + 0.25 * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.3 * T.a + 16 * u, chin + 0.45 * HH], [tcx + 1.5 * T.a + 24 * u, chin + 0.35 * HH]], front: true });
  } else if (mode === "hold_medal") {
    arms.push({ pts: [sh(-1), [tcx - 1.1 * T.a, chin + 0.5 * HH], [tcx - 0.9 * T.a, chin + 0.7 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.25 * T.a + 14 * u, chin + 0.2 * HH], [tcx + 1.3 * T.a + 22 * u, chin - 0.15 * HH]], front: true });
  } else {
    for (const s of [-1, 1]) {
      const S = sh(s), f = s === 1 ? sw : -sw;
      arms.push({ pts: [S, [tcx + s * (1.22 * T.a + 10 * u), S[1] + 0.46 * HH], [tcx + s * (1.25 * T.a + 14 * u) - s * 4 * u * f, chin + 1.04 * HH]], front: false });
    }
  }
  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.4 * u); };
  for (const a of arms) if (!a.front) drawArm(a);

  p.gradFill(tp, o.coat, mul(o.coat, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.tie) p.poly([[tcx - 8 * u, chin], [tcx + 8 * u, chin], [tcx + 5 * u, chin + 0.55 * HH], [tcx - 5 * u, chin + 0.55 * HH]], o.tie, 1.8 * u);
    if (o.hat === "helmet") p.band([[tcx - 1.2 * T.a, torsoBot - 0.15 * HH], [tcx + 1.2 * T.a, torsoBot - 0.15 * HH]], "#2d2824", 10 * u, 2 * u);
  });
  p.inkRing(tp, ow, thick);
  for (const a of arms) if (a.front) drawArm(a);

  // Held Flask / Pipette / Recast Nobel Medal
  if (mode === "pour") {
    const [hx, hy] = arms[1].pts[2];
    p.poly([[hx - 8 * u, hy - 22 * u], [hx + 16 * u, hy - 14 * u], [hx + 22 * u, hy + 16 * u], [hx - 14 * u, hy + 12 * u]], "#d8f0ff", 2.4 * u);
  } else if (mode === "pipette") {
    const [hx, hy] = arms[1].pts[2];
    p.line([[hx, hy - 14 * u], [hx + 14 * u, hy + 24 * u]], "#d4ecff", 4 * u, true);
    p.ell(hx - 2 * u, hy - 18 * u, 7 * u, 7 * u, "#b84038", 2 * u);
  } else if (mode === "hold_medal") {
    const [hx, hy] = arms[1].pts[2];
    p.ell(hx + 6 * u, hy - 22 * u, 22 * u, 22 * u, "#ffd23f", 3 * u);
    p.ell(hx + 6 * u, hy - 22 * u, 13 * u, 13 * u, "#ffe985", 1.8 * u);
  }

  // Head + hair/helmet + face
  const [cpx, cpy] = rotAbout([300, chin], rad(tilt), [300, hipY]);
  p.rot = tilt ? [rad(tilt), 300, chin, cpx - 300, cpy - chin] : null;
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (o.hat === "helmet") {
    const yb = hc - H.b + 0.25 * HH;
    const dome = ellPts(300, yb, 48 * u, 0.44 * HH, 175, 365);
    p.shadedFill(dome, "#4e5652", mul("#4e5652", SH_FELT), light, 48 * u, 0.4);
    p.poly(dome, null, ow);
    p.line([[300 - 54 * u, yb + 4 * u], [300 + 54 * u, yb + 4 * u]], "#3d4440", 8 * u, true);
  } else if (o.hair) {
    const yb = hc - H.b + 0.18 * HH;
    p.ell(300, yb, 40 * u, 18 * u, o.hair, 3 * u, 180, 360);
  }
  faceFront(p, 300, hc, W, expr, facing, look, lookY, lid, o);
  p.rot = null;
};

// ---------------- Crisp Unlit Signage, Engraved Medals & Micro Ions ----------------
export const fxMedalsCU = (p: Pen) => {
  // Two shiny 23k Gold Nobel Prize Medals cleanly engraved M. v. LAUE & J. FRANCK
  for (const [cx, name] of [[210, "M. v. LAUE"], [490, "J. FRANCK"]] as const) {
    p.ell(cx, 250, 128, 128, "#f7c93e", 12);
    p.ell(cx, 250, 108, 108, "#ffd95e", 4);
    p.ell(cx - 32, 210, 28, 18, "#fff4b0", 0, 0, 360, -35);
    const g = p.g;
    g.fillStyle = "#4d2f0a";
    g.font = "900 32px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("NOBEL", cx, 218);
    g.font = "900 26px 'Arial Black', sans-serif";
    g.fillText(name, cx, 268);
  }
};

export const fxAquaLabel = (p: Pen) => {
  p.poly(rrect(12, 12, 588, 228, 18), "#faf3df", 10);
  p.poly(rrect(24, 24, 576, 216, 12), "#d6682c", 5);
  const g = p.g; g.fillStyle = INK;
  g.font = "900 58px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("AQUA REGIA", 300, 92);
  g.font = "700 36px monospace";
  g.fillText("HCl : HNO3 (3:1)", 300, 168);
};

export const fxClock = (p: Pen, hoursU: number) => {
  p.ell(200, 200, 165, 165, "#fff8eb", 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    p.stroke([[200 + Math.cos(a) * 125, 200 + Math.sin(a) * 125], [200 + Math.cos(a) * 145, 200 + Math.sin(a) * 145]], 7, INK);
  }
  const minA = hoursU * Math.PI * 12 - Math.PI / 2;
  const hrA = hoursU * Math.PI * 1.4 - Math.PI / 2;
  p.stroke([[200, 200], [200 + Math.cos(hrA) * 85, 200 + Math.sin(hrA) * 85]], 12, INK);
  p.stroke([[200, 200], [200 + Math.cos(minA) * 122, 200 + Math.sin(minA) * 122]], 7, "#c93f37");
  p.dot(200, 200, 12, INK);
};

export const fxCalendar = (p: Pen, label: string) => {
  p.poly(rrect(16, 16, 384, 384, 16), WHITE, 10);
  p.poly([[16, 16], [384, 16], [384, 108], [16, 108]], "#b8352e", 10);
  const g = p.g; g.textAlign = "center"; g.textBaseline = "middle";
  const [mo, yr] = label.split(" ");
  g.fillStyle = WHITE; g.font = "900 44px 'Arial Black', sans-serif"; g.fillText(mo, 200, 64);
  g.fillStyle = INK; g.font = "900 104px 'Arial Black', sans-serif"; g.fillText(yr, 200, 250);
};

export const fxSwedenSign = (p: Pen) => {
  p.poly(rrect(12, 16, 540, 164, 14), "#f0c954", 10);
  const g = p.g; g.fillStyle = "#16386e";
  g.font = "900 66px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("SWEDEN →", 276, 98);
};

export const fxPapers = (p: Pen, u: number) => {
  for (let i = 0; i < 4; i++) {
    const a = u * 5 + i * 1.5, x = 140 + i * 70 + Math.sin(a) * 35, y = 320 - u * 180 + (i % 2) * 45;
    p.rot = [Math.sin(a * 0.8) * 0.6, x, y];
    p.poly([[x - 35, y - 48], [x + 35, y - 48], [x + 35, y + 48], [x - 35, y + 48]], "#faf8f2", 5);
    p.stroke([[x - 20, y - 16], [x + 20, y - 16]], 3, "#5a6375");
    p.stroke([[x - 20, y + 6], [x + 18, y + 6]], 3, "#5a6375");
    p.rot = null;
  }
};

export const fxIon = (p: Pen, kind: "HNO3" | "HCl" | "Au") => {
  if (kind === "HNO3") {
    p.ell(150, 150, 74, 68, "#d94136", 10);
    // Angry prying arms
    p.stroke([[205, 130], [260, 110]], 12, "#8c221b");
    p.stroke([[130, 125], [148, 135]], 6, INK); p.stroke([[175, 125], [158, 135]], 6, INK);
    p.dot(136, 142, 7, WHITE); p.dot(164, 142, 7, WHITE);
    const g = p.g; g.fillStyle = WHITE; g.font = "900 32px 'Arial Black', sans-serif"; g.textAlign = "center"; g.fillText("HNO3", 150, 196);
  } else if (kind === "HCl") {
    p.ell(150, 150, 72, 66, "#3bb866", 10);
    // Big green crab pincers grabbing!
    p.band([[202, 132], [254, 108], [264, 128]], "#228044", 12, 3, "round");
    p.dot(132, 132, 8, INK); p.dot(166, 132, 8, INK);
    const g = p.g; g.fillStyle = WHITE; g.font = "900 34px 'Arial Black', sans-serif"; g.textAlign = "center"; g.fillText("HCl", 150, 192);
  } else {
    p.ell(150, 150, 62, 62, "#ffcf3d", 9);
    p.stroke([[126, 138], [142, 138]], 6, INK); p.stroke([[158, 138], [174, 138]], 6, INK);
    const g = p.g; g.fillStyle = "#5c3b09"; g.font = "900 36px 'Arial Black', sans-serif"; g.textAlign = "center"; g.fillText("Au", 150, 184);
  }
};

export const fxBubbles = (p: Pen, u: number) => {
  for (let i = 0; i < 6; i++) {
    const age = (u + i * 0.17) % 1;
    p.ell(150 + Math.sin(i * 2.1 + u * 8) * 58, 340 - age * 280, 12 + (i % 3) * 5, 12 + (i % 3) * 5, "#ffe49e", 4);
  }
};

export const fxContact = (p: Pen, col: string) => {
  const g = p.g; g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g; g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg; g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};
