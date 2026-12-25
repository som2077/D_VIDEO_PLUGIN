// 2D Cartoon Sengoku Samurai Cast + Feudal Props & Effects (600x1000 design space, soles at y = 975).
export const INK = "#241726";
export const SKIN = "#ffe0be";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.95, 0.85, 0.83];
const SH_CLOTH: C3 = [0.64, 0.65, 0.73];
const SH_FELT: C3 = [0.60, 0.60, 0.68];

export type Build = "adult" | "giant";
export type HatKind = "hachimaki" | "kabuto_captain" | "kabuto_crescent" | "kabuto_horns" | "jingasa" | null;
export type Outfit = {
  armor: string; trim: string; pants: string; sandals: string; hat?: HatKind;
  moustache?: string; skin?: string; build?: Build; crestCol?: string;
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

// ---------------- Feudal Siege Cast Outfits ----------------
export const HERO: Outfit = {
  armor: "#354e78", trim: "#d49c42", pants: "#2b303d", sandals: "#704d2c",
  hat: "hachimaki", skin: SKIN, crestCol: "#f2ece0",
};
export const CAPTAIN: Outfit = {
  armor: "#8f3229", trim: "#dfb14b", pants: "#332a2c", sandals: "#5e3d24",
  hat: "kabuto_captain", moustache: "#5a4f4a", skin: "#f3c79c", crestCol: "#eab838",
};
export const SAMURAI_CURIOUS: Outfit = {
  armor: "#b54238", trim: "#d8a846", pants: "#383540", sandals: "#664328",
  hat: "kabuto_crescent", moustache: "#2d1f18", skin: SKIN, crestCol: "#f2c64b",
};
export const SAMURAI_VARS: Outfit[] = [
  { armor: "#425f45", trim: "#c29242", pants: "#2f333a", sandals: "#5c3b22", hat: "jingasa", skin: "#f7cda4" },
  { armor: "#344669", trim: "#c9963d", pants: "#282b36", sandals: "#5e3f24", hat: "kabuto_crescent", skin: SKIN, crestCol: "#dedede" },
  { armor: "#783f5e", trim: "#d8a54c", pants: "#302a33", sandals: "#5c3b22", hat: "jingasa", moustache: "#3a2920", skin: "#ecd0b6" },
  { armor: "#8f4d2b", trim: "#d99d3b", pants: "#35302e", sandals: "#5c3b22", hat: "kabuto_crescent", skin: SKIN, crestCol: "#e6b945" },
];
export const GIANT_SAMURAI: Outfit = {
  armor: "#592222", trim: "#e6b945", pants: "#221e26", sandals: "#4d2f1a",
  hat: "kabuto_horns", moustache: "#1d1414", skin: "#f2c29b", build: "giant", crestCol: "#eab838",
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
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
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
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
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
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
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
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(5 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

export type Expr = "neutral" | "calm" | "grin" | "nervous" | "intense" | "shock" | "sleep" | "smile" | "squint";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "shock" | "shockHalf";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "grin" | "O" | "wave" | "teeth";
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  calm: { eye: ["slit", "slit"], brow: [1, -1], mouth: "dash" },
  squint: { eye: ["slit", "slit"], brow: [4, -1], mouth: "smirk" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  nervous: { eye: ["small", "small"], brow: [-3, 3], mouth: "wave" },
  intense: { eye: ["dot", "dot"], brow: [7, -4], mouth: "teeth" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  sleep: { eye: ["dash", "dash"], brow: [0, 0], mouth: "O" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smile" },
};
const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, lx0: number, ly0: number, skin: string) => {
  const lx = x + lx0 * 3 * u, ly = ey + ly0 * 4 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ly, 3.8 * u, 5.4 * u, INK, 0); break;
    case "small": p.ell(lx, ly, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ly - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ly - u], [x + 9 * u, ly - u]], lw); break;
    case "slit": p.ell(lx, ly, 7 * u, 2.8 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ly], [x + 9 * u, ly]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ly + 1.5 * u, 3.2 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
  }
};
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};
const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
  }
};
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lookY: number, lid: number, skin: string, o: Outfit) => {
  const u = W / 100, F = FACE[expr], fx = cx + 6 * u * facing, ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const raw = F.eye[(facing ? side === facing : side > 0) ? 1 : 0];
    const kind = lid >= 1 && raw !== "happy" ? "dash" : raw;
    eye(p, kind, x, ey, u, side, look, lookY, skin);
    const [dI, dO] = F.brow, by = ey - 17 * u;
    if (kind === "shock") p.arc(x, by - 5 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 7 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (o.moustache) {
    for (const s of [-1, 1]) taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * 17 * u, cy + 16 * u], 5 * u, 1.8 * u, o.moustache);
  }
  if (expr === "nervous" || expr === "intense") p.ell(cx + 38 * u * (facing || 1), cy - 16 * u, 3.5 * u, 5.8 * u, "#9fd4ff", 2 * u);
};

// ---------------- Samurai Helmets & Headbands ----------------
const hatOn = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number) => {
  if (!o.hat) return;
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 4.6 * u;
  const R = (pts: P2[]) => rotPts(pts, H.rot, cx, hc);
  if (o.hat === "hachimaki") {
    const yb = crown + 0.30 * HH;
    p.band(R([[cx - 48 * u, yb], [cx + 48 * u, yb]]), o.crestCol ?? "#f2ece0", 11 * u, 2.2 * u);
    p.poly(R([[cx - 46 * u, yb - 4 * u], [cx - 64 * u, yb + 18 * u], [cx - 48 * u, yb + 14 * u]]), o.crestCol ?? "#f2ece0", 2 * u);
    return;
  }
  if (o.hat === "jingasa") {
    // Wide conical ashigaru straw/lacquer samurai war hat
    const yb = crown + 0.28 * HH;
    const hatP = R([[cx - 72 * u, yb + 6 * u], [cx, yb - 28 * u], [cx + 72 * u, yb + 6 * u]]);
    p.shadedFill(hatP, "#5a4634", mul("#5a4634", SH_FELT), light, 55 * u, 0.4);
    p.poly(hatP, null, ow);
    return;
  }
  // Kabuto samurai helmet dome + neck shikoro flaps + gold crest
  const domeCol = o.armor, yb = crown + 0.25 * HH;
  const flaps = R([[cx - 46 * u, yb - 4 * u], [cx - 62 * u, yb + 34 * u], [cx + 62 * u, yb + 34 * u], [cx + 46 * u, yb - 4 * u]]);
  p.poly(flaps, shade(domeCol, 0.72), ow * 0.85);
  const dome = R(ellPts(cx, yb, 46 * u, 0.42 * HH, 180, 360));
  p.shadedFill(dome, domeCol, mul(domeCol, SH_FELT), light, 44 * u, 0.4);
  p.poly(dome, null, ow);
  p.line(R([[cx - 48 * u, yb], [cx + 48 * u, yb]]), o.trim, 6 * u, true);
  const cc = o.crestCol ?? "#e6b945";
  if (o.hat === "kabuto_crescent" || o.hat === "kabuto_captain") {
    p.poly(R([[cx - 4 * u, yb - 4 * u], [cx - 32 * u, yb - 36 * u], [cx - 8 * u, yb - 16 * u], [cx, yb - 12 * u],
      [cx + 8 * u, yb - 16 * u], [cx + 32 * u, yb - 36 * u], [cx + 4 * u, yb - 4 * u]]), cc, 2.5 * u);
    if (o.hat === "kabuto_captain") p.dot(cx, yb - 18 * u, 7 * u, "#d43c3c");
  } else if (o.hat === "kabuto_horns") {
    // Massive wide horned-helmet crest!
    for (const s of [-1, 1]) {
      p.poly(R([[cx + s * 6 * u, yb - 6 * u], [cx + s * 48 * u, yb - 52 * u], [cx + s * 22 * u, yb - 20 * u]]), cc, 3 * u);
    }
    p.ell(cx, yb - 10 * u, 9 * u, 9 * u, cc, 2.5 * u);
  }
};

export type PoseMode =
  | "stand" | "stroll" | "crouch_roll" | "sneak" | "hold_bomb" | "toss" | "sleep_cot"
  | "dive_cover" | "shake" | "katana_swing" | "katana_snap" | "bet_cheer" | "hammer_raise";

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: PoseMode; look?: number; lookY?: number; blink?: boolean | number;
  tilt?: number; headTilt?: number; grabU?: number; light?: number; facing?: -1 | 0 | 1; seed?: number;
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "stand", look = 0, lookY = 0, blink = false, tilt = 0, headTilt = 0,
    grabU = 0, light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const skin = o.skin ?? SKIN, two = Math.PI * 2, lid = Number(blink) || 0;
  const H = headBlob(seed, o.build === "giant" ? 124 : 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const sole = 975, bob = mode === "stroll" || mode === "sneak" ? 12 * Math.cos(2 * two * phase) : 0;
  const torsoH = (o.build === "giant" ? 1.18 : 1.10) * HH, legH = (o.build === "giant" ? 1.32 : 1.40) * HH;
  const torsoBot = sole - legH + bob, chin = torsoBot - torsoH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.armor, INK, 0.5), footCol = o.sandals;

  // Sleeping horizontally in cot (Captain Shot 4)
  if (mode === "sleep_cot") {
    p.rot = null;
    const gy = sole - 65 * u;
    const B: Blob = { a: 0.52 * W, b: 0.25 * HH, nTop: 2.2, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.008, seed: 3 };
    p.gradFill(blobPts(305, gy, B), "#3d5378", mul("#3d5378", SH_CLOTH), light);
    p.inkRing(blobPts(305, gy, B), ow, thick);
    const H2 = { ...H, a: H.a * 0.94, b: H.b * 0.92, rot: rad(8) };
    const hp = blobPts(208, gy - 12 * u, H2);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H2.a);
    p.inkRing(hp, ow, thick);
    faceFront(p, 208, gy - 12 * u, 2 * H2.a, "sleep", 1, 0, 0, 0, skin, o);
    return;
  }

  // Legs + sandals
  p.rot = null;
  if (mode === "dive_cover") {
    // Diving horizontally onto ground / legs kicking out
    for (const [dy, dx] of [[-12 * u, -24 * u], [10 * u, 26 * u]] as const) {
      p.stroke([[300 + dx * 0.5, sole - 24 * u], [300 + dx * 1.4, sole - 38 * u + dy * 0.2]], 5.8 * u, legCol);
    }
    const T: Blob = { a: 0.45 * W, b: 0.25 * HH, nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0, rot: 0, noise: 0.008, seed: seed + 7 };
    const tp = blobPts(300, sole - 34 * u, T);
    p.gradFill(tp, o.armor, mul(o.armor, SH_CLOTH), light);
    p.inkRing(tp, ow, thick);
    const hp = blobPts(250, sole - 40 * u, { ...H, a: H.a * 0.94, b: H.b * 0.9, rot: rad(-10) });
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    hatOn(p, o, H, 250, sole - 40 * u, light);
    faceFront(p, 250, sole - 40 * u, 2 * H.a * 0.94, "shock", -1, 0, 0, lid, skin, o);
    return;
  }

  const crouch = mode === "crouch_roll" ? 32 * u : mode === "sneak" ? 18 * u : 0;
  for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
    const up = mode === "stroll" || mode === "sneak" ? Math.max(0, Math.sin(two * (phase + ph))) * 34 : 0;
    const spread = mode === "hammer_raise" || mode === "katana_swing" ? 28 * u : 19 * u;
    const hx = 300 + side * 15 * u, fx = 300 + side * spread, fy = sole - 4 * u - up;
    const ky = (hipY + crouch + fy) / 2;
    p.stroke(curve([hx, hipY + crouch], [(hx + fx) / 2 + side * (8 * u + crouch * 0.2), ky], [fx, fy]), 6.0 * u, legCol);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy]], 7.5 * u, footCol);
  }

  // Torso (Samurai Do armor breastplate & sash)
  const A = tilt + (mode === "stroll" ? 1.4 * Math.sin(two * phase) : 0);
  const tBot = torsoBot + crouch * 0.65, chY = chin + crouch * 0.65, hcY = hc + crouch * 0.65;
  p.rot = A ? [rad(A), 300, hipY + crouch * 0.65] : null;
  const T: Blob = { a: (o.build === "giant" ? 0.50 : 0.39) * W, b: 0.5 * (tBot - (chY - 0.24 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = tBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chY + 0.12 * HH];
  const sw = mode === "stroll" || mode === "sneak" ? Math.sin(two * phase) : 0;

  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (mode === "crouch_roll") {
    arms.push({ pts: [sh(-1), [tcx - 1.1 * T.a, tBot + 5 * u], [tcx - 0.2 * T.a, tBot + 24 * u]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.15 * T.a, tBot - 2 * u], [tcx + 0.45 * T.a, tBot + 20 * u]], front: true });
  } else if (mode === "hold_bomb" || mode === "shake") {
    const shOff = mode === "shake" ? Math.sin(grabU * 26) * 14 * u : 0;
    const by = chY + (mode === "shake" ? 0.35 : 0.55) * HH + shOff;
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a - 6 * u, by], [tcx - 0.5 * T.a, by - 4 * u]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.2 * T.a + 6 * u, by], [tcx + 0.5 * T.a, by - 4 * u]], front: true });
  } else if (mode === "toss") {
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a - 12 * u, chY + 0.5 * HH], [tcx - 1.3 * T.a - 14 * u, chY + 0.7 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.35 * T.a + 18 * u, chY + 0.25 * HH], [tcx + 1.55 * T.a + 32 * u, chY - 0.08 * HH]], front: true });
  } else if (mode === "katana_swing" || mode === "katana_snap") {
    const k = clamp(grabU, 0, 1);
    const hd: P2 = mode === "katana_snap"
      ? [tcx + 0.35 * T.a, tBot + 10 * u]
      : lerp2([tcx + 1.3 * T.a + 18 * u, chY - 0.5 * HH], [tcx + 0.2 * T.a, tBot + 12 * u], k);
    arms.push({ pts: [sh(-1), [tcx - 0.6 * T.a, chY + 0.4 * HH], hd], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.2 * T.a + 10 * u, chY + 0.35 * HH], hd], front: true });
  } else if (mode === "hammer_raise") {
    const k = clamp(grabU, 0, 1);
    const hy = lerp2([tcx + 1.1 * T.a, chY + 0.25 * HH], [tcx, hcY - 1.05 * HH], k);
    arms.push({ pts: [sh(-1), [tcx - 1.1 * T.a, chY - 0.2 * HH], [hy[0] - 10 * u, hy[1]]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.1 * T.a, chY - 0.2 * HH], [hy[0] + 10 * u, hy[1]]], front: true });
  } else if (mode === "bet_cheer") {
    const w = Math.sin(phase * Math.PI * 4) * 14 * u;
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a - 12 * u, chY + 0.2 * HH], [tcx - 1.3 * T.a - 16 * u, chY - 0.35 * HH + w]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.2 * T.a + 12 * u, chY + 0.2 * HH], [tcx + 1.3 * T.a + 16 * u, chY - 0.35 * HH - w]], front: true });
  } else {
    for (const s of [-1, 1]) {
      const S = sh(s), f = s === 1 ? sw : -sw;
      arms.push({ pts: [S, [tcx + s * (1.22 * T.a + 12 * u), S[1] + 0.45 * HH], [tcx + s * (1.25 * T.a + 14 * u) - s * 4 * u * f, chY + 1.02 * HH]], front: false });
    }
  }
  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.4 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.6 * u); };
  for (const a of arms) if (!a.front) drawArm(a);

  p.gradFill(tp, o.armor, mul(o.armor, SH_CLOTH), light);
  p.clip(tp, () => {
    // Horizontal samurai armor lamellar cords + waist sash
    for (const yy of [0.22, 0.44, 0.66]) {
      p.stroke([[tcx - 1.2 * T.a, chY + yy * HH], [tcx + 1.2 * T.a, chY + yy * HH]], 3.2 * u, o.trim);
    }
    p.band([[tcx - 1.2 * T.a, tBot - 0.15 * HH], [tcx + 1.2 * T.a, tBot - 0.12 * HH]], o.trim, 12 * u, 2.2 * u);
  });
  p.inkRing(tp, ow, thick);
  for (const a of arms) if (a.front) drawArm(a);

  // Held Bomb / Katana / Broken Katana / War Hammer Props
  if (mode === "hold_bomb" || mode === "shake") {
    const [hx, hy] = arms[1].pts[2];
    p.ell(tcx, hy - 14 * u, 28 * u, 28 * u, "#23262e", 4 * u);
    p.ell(tcx - 8 * u, hy - 22 * u, 7 * u, 5 * u, "#4c5263", 0);
  } else if (mode === "katana_swing") {
    const [hx, hy] = arms[1].pts[2];
    p.band([[hx - 8 * u, hy + 4 * u], [hx + 66 * u, hy - 74 * u]], "#d8dee8", 7 * u, 2.2 * u, "round");
    p.line([[hx - 12 * u, hy - 4 * u], [hx + 8 * u, hy + 14 * u]], "#d49c42", 5 * u);
  } else if (mode === "katana_snap") {
    const [hx, hy] = arms[1].pts[2];
    p.band([[hx - 8 * u, hy + 4 * u], [hx + 18 * u, hy - 14 * u]], "#d8dee8", 7 * u, 2.2 * u, "round"); // snapped stub!
    p.line([[hx - 12 * u, hy - 4 * u], [hx + 8 * u, hy + 14 * u]], "#d49c42", 5 * u);
  } else if (mode === "hammer_raise") {
    const [hx, hy] = arms[1].pts[2];
    p.band([[hx - 8 * u, hy + 68 * u], [hx - 8 * u, hy - 26 * u]], "#784928", 8 * u, 2.2 * u, "round");
    p.poly([[hx - 54 * u, hy - 68 * u], [hx + 38 * u, hy - 68 * u], [hx + 44 * u, hy - 18 * u], [hx - 60 * u, hy - 18 * u]], "#6b4124", 4.5 * u);
    p.stroke([[hx - 54 * u, hy - 44 * u], [hx + 40 * u, hy - 44 * u]], 4 * u, "#3c3f4a");
  }

  // Head + Kabuto/Headband + Face
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chY], rad(A), [300, hipY + crouch * 0.65]);
  p.rot = Ah ? [rad(Ah), 300, chY, cpx - 300, cpy - chY] : null;
  const hp = blobPts(300, hcY, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, H, 300, hcY, light);
  faceFront(p, 300, hcY, W, expr, facing, look, lookY, lid, skin, o);
  p.rot = null;
};

// ---------------- Comic Effects Cards ----------------
export const fxCampfire = (p: Pen, t: number) => {
  const f = Math.sin(t * 22) * 18;
  p.poly([[180, 440], [150, 290], [220, 220], [250 + f, 90], [295, 210], [350, 280], [320, 440]], "#ff6d1f", 8);
  p.poly([[205, 440], [195, 315], [250 + f * 0.7, 175], [305, 315], [295, 440]], "#ffd13b", 0);
  p.poly([[230, 440], [250 + f * 0.4, 275], [270, 440]], "#fff7cc", 0);
};

export const fxZzz = (p: Pen, t: number) => {
  const g = p.g;
  g.font = "900 72px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 0; i < 3; i++) {
    const age = (t * 0.7 + i * 0.33) % 1;
    g.globalAlpha = Math.sin(age * Math.PI);
    const x = 140 + Math.sin(age * 4 + i) * 18, y = 260 - age * 200;
    g.lineWidth = 10; g.strokeStyle = INK; g.strokeText("Z", x, y);
    g.fillStyle = "#b8d4ff"; g.fillText("Z", x, y);
  }
  g.globalAlpha = 1;
};

export const fxGoldBubble = (p: Pen, t: number) => {
  p.ell(140, 295, 22, 16, WHITE, 6);
  p.ell(190, 240, 34, 24, WHITE, 7);
  p.ell(280, 145, 130, 92, WHITE, 9);
  const pulse = 1 + 0.06 * Math.sin(t * 6);
  for (const [cx, cy] of [[240, 155], [285, 140], [322, 162]] as const) {
    p.ell(cx, cy, 32 * pulse, 28 * pulse, "#ffd23f", 6);
    p.poly([[cx - 9, cy - 9], [cx + 9, cy - 9], [cx + 9, cy + 9], [cx - 9, cy + 9]], "#ffe99e", 3);
  }
};

export const fxSwordSnap = (p: Pen, u: number) => {
  // Metallic spark flare + spinning upper katana tip flying away!
  if (u < 0.45) {
    const s = 0.5 + 0.9 * Math.sin((u / 0.45) * Math.PI), pts: P2[] = [];
    for (let k = 0; k < 12; k++) { const r = (k % 2 ? 42 : 125) * s, a = (k * Math.PI) / 6; pts.push([250 + r * Math.cos(a), 320 + r * Math.sin(a)]); }
    p.poly(pts, "#fff294", 7);
  }
  const x = 250 + u * 165, y = 300 - Math.sin(u * Math.PI) * 230, ang = u * 14;
  p.rot = [ang, x, y];
  p.poly([[x - 12, y - 55], [x + 12, y - 75], [x + 8, y + 48], [x - 10, y + 40]], "#dce3ed", 7);
  p.rot = null;
};

export const fxBoom = (p: Pen, u: number) => {
  const s = 0.3 + 0.95 * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5);
  const pts: P2[] = [];
  for (let k = 0; k < 20; k++) { const r = (k % 2 ? 120 : 275) * s, a = (k * Math.PI) / 10; pts.push([300 + r * Math.cos(a), 300 + r * Math.sin(a)]); }
  p.poly(pts, "#ff9124", 10);
  const inn: P2[] = [];
  for (let k = 0; k < 20; k++) { const r = (k % 2 ? 75 : 185) * s, a = (k * Math.PI) / 10 + 0.15; inn.push([300 + r * Math.cos(a), 300 + r * Math.sin(a)]); }
  p.poly(inn, "#fff3a6", 0);
  // Stylized flying samurai helmet + boot above cartoon blast (zero gore!)
  p.ell(300 - 110 * u, 210 - 150 * u, 36, 20, "#b54238", 6, 180, 360);
  p.ell(300 + 115 * u, 195 - 125 * u, 38, 18, "#344669", 6, 180, 360);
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
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};
