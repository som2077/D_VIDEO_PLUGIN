// 2D Cartoon GTA 6 Money Challenge Cast: Hustler Protagonist (carrying cash bag / sprinting / grinning), Store Clerk (hands up),
// Vice Police Officer, plus Canvas2D Cash Bills, Money Bag, Mission "M" Marker, and Pop-Up "+$CASH" effect cards.
export const INK = "#241726";
export const SKIN = "#f4c8a0";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.94, 0.84, 0.82];
const SH_CLOTH: C3 = [0.64, 0.65, 0.74];
const SH_CAP: C3 = [0.58, 0.60, 0.70];

export type HatKind = "hair" | "cap" | "beanie" | null;
export type Outfit = {
  coat: string; shirt?: string; pants: string; boots: string; hat?: HatKind;
  hair?: string; shades?: boolean; apron?: boolean; skin?: string;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

// ---------------- Cast Outfits ----------------
export const PLAYER: Outfit = {
  coat: "#1fb8a6", shirt: "#f7f3eb", pants: "#2b3245", boots: "#e8ecf2",
  hat: "hair", hair: "#362522", skin: "#f5c79e",
};
export const CLERK: Outfit = {
  coat: "#d95b43", shirt: "#fff4e6", pants: "#384152", boots: "#1d2029",
  hat: "cap", apron: true, skin: "#ecc29d",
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
    let X = Math.sign(c) * Math.abs(c) ** e; const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.06 * (rnd(seed, 1) - 0.5)), nTop: 1.75, nBot: 2.3, egg: -0.12, asym: 0.06 * (facing || 1), rot: 0, noise: 0.008, seed,
});
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

export type Expr = "neutral" | "calm" | "grin" | "nervous" | "intense" | "shock" | "smile" | "squint";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "shock";
type MouthK = "dash" | "smirk" | "smile" | "grin" | "O" | "wave" | "teeth";
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  calm: { eye: ["slit", "slit"], brow: [1, -1], mouth: "smirk" },
  squint: { eye: ["slit", "slit"], brow: [4, -1], mouth: "dash" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  nervous: { eye: ["small", "small"], brow: [-5, 3], mouth: "wave" },
  intense: { eye: ["dot", "dot"], brow: [6, -4], mouth: "teeth" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smile" },
};
const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, lx0: number, ly0: number) => {
  const lx = x + lx0 * 3 * u, ly = ey + ly0 * 4 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ly, 3.8 * u, 5.4 * u, INK, 0); break;
    case "small": p.ell(lx, ly, 3.2 * u, 4.6 * u, INK, 0); break;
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
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u, 4.5 * u, 20, 160, mw); break;
    case "grin": p.ell(mx, my - u, 12 * u, 8 * u, MOUTH, 0, 0, 180); p.ell(mx, my - u, 12 * u, 8 * u, null, 3 * u, 0, 180); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u + i * 1.5 * u, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth": p.poly([[mx - 12 * u, my - 4 * u], [mx + 12 * u, my - 4 * u], [mx + 11 * u, my + 4 * u], [mx - 11 * u, my + 4 * u]], WHITE, 3 * u); break;
  }
};
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lookY: number, lid: number) => {
  const u = W / 100, F = FACE[expr], fx = cx + 6 * u * facing, ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex, raw = F.eye[(facing ? side === facing : side > 0) ? 1 : 0], kind = lid >= 1 && raw !== "happy" ? "dash" : raw;
    eye(p, kind, x, ey, u, side, look, lookY);
    const [dI, dO] = F.brow, by = ey - 17 * u;
    if (kind === "shock") p.arc(x, by - 5 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 7 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (expr === "nervous") p.ell(cx + 38 * u * (facing || 1), cy - 16 * u, 3.5 * u, 5.8 * u, "#9fd4ff", 2 * u);
};

export type PoseMode = "stand" | "run" | "grab" | "bag" | "hands_up";
export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: PoseMode; look?: number; lookY?: number; blink?: boolean | number;
  tilt?: number; light?: number; facing?: -1 | 0 | 1; seed?: number;
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "stand", look = 0, lookY = 0, blink = false, tilt = 0,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const skin = o.skin ?? SKIN, two = Math.PI * 2, lid = Number(blink) || 0;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975;
  const bob = mode === "run" ? 14 * Math.cos(2 * two * phase) : 0;
  const torsoH = 1.12 * HH, legH = 1.38 * HH;
  const torsoBot = sole - legH + bob, chin = torsoBot - torsoH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.coat, INK, 0.45), footCol = o.boots;

  p.rot = null;
  for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
    const up = mode === "run" ? Math.max(0, Math.sin(two * (phase + ph))) * 44 : 0;
    const hx = 300 + side * 15 * u, fx = 300 + side * 20 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 4 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy]], 7.5 * u, footCol);
  }

  const effTilt = tilt || (mode === "run" ? 6 : 0);
  p.rot = effTilt ? [rad(effTilt), 300, hipY] : null;
  const T: Blob = { a: 0.41 * W, b: 0.5 * (torsoBot - (chin - 0.24 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (s: number): P2 => [tcx + s * 0.85 * T.a, chin + 0.12 * HH];
  const sw = mode === "run" ? Math.sin(two * phase) * 0.9 : 0;

  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (mode === "hands_up") {
    for (const s of [-1, 1]) {
      const S = sh(s);
      arms.push({ pts: [S, [tcx + s * (1.3 * T.a + 14 * u), chin - 0.18 * HH], [tcx + s * (1.25 * T.a + 18 * u), chin - 0.58 * HH]], front: true });
    }
  } else if (mode === "grab" || mode === "bag") {
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a, chin + 0.45 * HH], [tcx - 1.0 * T.a, chin + 0.72 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.35 * T.a + 14 * u, chin + 0.28 * HH], [tcx + 1.45 * T.a + 24 * u, chin + 0.50 * HH]], front: true });
  } else {
    for (const s of [-1, 1]) {
      const S = sh(s), f = s === 1 ? sw : -sw;
      arms.push({ pts: [S, [tcx + s * (1.22 * T.a + 10 * u), S[1] + 0.46 * HH], [tcx + s * (1.25 * T.a + 14 * u) - s * 5 * u * f, chin + 1.02 * HH]], front: false });
    }
  }
  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.4 * u); };
  for (const a of arms) if (!a.front) drawArm(a);

  p.gradFill(tp, o.coat, mul(o.coat, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.shirt) p.poly([[tcx - 14 * u, chin - 4 * u], [tcx + 14 * u, chin - 4 * u], [tcx + 10 * u, torsoBot + 4 * u], [tcx - 10 * u, torsoBot + 4 * u]], o.shirt, 1.8 * u);
    if (o.apron) p.poly([[tcx - 28 * u, chin + 0.25 * HH], [tcx + 28 * u, chin + 0.25 * HH], [tcx + 32 * u, torsoBot], [tcx - 32 * u, torsoBot]], "#29754d", 2 * u);
  });
  p.inkRing(tp, ow, thick);
  for (const a of arms) if (a.front) drawArm(a);

  // Held green cash bag or cash wad!
  if (mode === "bag") {
    const [hx, hy] = arms[1].pts[2];
    p.ell(hx + 8 * u, hy + 24 * u, 28 * u, 24 * u, "#2ca858", 3 * u);
    p.poly([[hx - 2 * u, hy - 2 * u], [hx + 18 * u, hy - 2 * u], [hx + 14 * u, hy + 10 * u], [hx + 2 * u, hy + 10 * u]], "#2ca858", 2.5 * u);
    const g = p.g; g.fillStyle = "#ffe259"; g.font = "900 28px 'Arial Black', sans-serif"; g.textAlign = "center"; g.fillText("$", hx + 8 * u, hy + 32 * u);
  } else if (mode === "grab") {
    const [hx, hy] = arms[1].pts[2];
    p.poly([[hx - 8 * u, hy - 14 * u], [hx + 24 * u, hy - 20 * u], [hx + 28 * u, hy + 4 * u], [hx - 4 * u, hy + 10 * u]], "#38c46a", 2.4 * u);
  }

  // Head + hair/cap + face
  const [cpx, cpy] = rotAbout([300, chin], rad(effTilt), [300, hipY]);
  p.rot = effTilt ? [rad(effTilt), 300, chin, cpx - 300, cpy - chin] : null;
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);

  if (o.hat === "cap") {
    const yb = hc - H.b + 0.24 * HH;
    const crown = ellPts(300, yb + 4 * u, 48 * u, 0.34 * HH, 178, 362);
    p.shadedFill(crown, "#2c7a52", mul("#2c7a52", SH_CAP), light, 48 * u, 0.4);
    p.poly(crown, null, ow);
    p.poly([[300 - 48 * u, yb + 6 * u], [300 + 54 * u, yb + 4 * u], [300 + 48 * u, yb + 16 * u], [300 - 44 * u, yb + 14 * u]], "#1f5438", 3 * u);
  } else if (o.hair) {
    const yb = hc - H.b + 0.22 * HH;
    p.ell(300, yb, 48 * u, 24 * u, o.hair, 3.2 * u, 175, 365);
    p.ell(300 - 14 * u, yb - 8 * u, 24 * u, 14 * u, o.hair, 2.8 * u, 160, 340);
  }
  faceFront(p, 300, hc, W, expr, facing, look, lookY, lid);
  p.rot = null;
};

// ---------------- Crisp Comic FX Cards (Flying Bills, +$ Popups, Story Mission Sign) ----------------
export const fxCashBills = (p: Pen, u: number) => {
  for (let i = 0; i < 6; i++) {
    const a = u * 6 + i * 1.1;
    const x = 150 + Math.sin(a * 1.3 + i) * 85;
    const y = 350 - ((u * 1.2 + i * 0.18) % 1) * 310;
    p.rot = [Math.sin(a) * 0.55, x, y];
    p.poly([[x - 36, y - 18], [x + 36, y - 18], [x + 36, y + 18], [x - 36, y + 18]], "#38c96b", 4);
    p.ell(x, y, 12, 12, "#a3f7bf", 0);
    p.rot = null;
  }
};

export const fxPlusCash = (p: Pen, label: string, col = "#24e07a") => {
  p.poly([[20, 28], [280, 28], [280, 112], [20, 112]], "#141824", 8);
  const g = p.g;
  g.fillStyle = col;
  g.font = "900 44px 'Arial Black', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(label, 150, 72);
};

export const fxMissionSign = (p: Pen) => {
  p.poly([[14, 14], [386, 14], [386, 134], [14, 134]], "#ffd23f", 10);
  const g = p.g;
  g.fillStyle = "#140d18";
  g.font = "900 32px 'Arial Black', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("STORY MISSION", 200, 52);
  g.fillStyle = "#e0243c";
  g.font = "900 36px 'Arial Black', sans-serif";
  g.fillText("SKIPPED ✕", 200, 98);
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
