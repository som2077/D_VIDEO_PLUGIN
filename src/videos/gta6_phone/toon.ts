// 2D Cartoon Downtown Vice City Cast (Hero + 5 Diverse Bystander NPCs) with Smartphone Filming, Tracking, Calling & Lowering Animations!
export const INK = "#241726";
export const SKIN = "#ffe0be";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.95, 0.85, 0.83];
const SH_CLOTH: C3 = [0.64, 0.65, 0.73];

export type HatKind = "cap" | null;
export type Outfit = {
  coat: string; shirt?: string; pants: string; boots: string; hat?: HatKind;
  hair?: string; shades?: boolean; skin?: string;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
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
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

// ---------------- Vice City Crowd Outfits ----------------
export const HERO: Outfit = {
  coat: "#22b8a8", shirt: "#f5f4f0", pants: "#2b3040", boots: "#f0ece4",
  hair: "#4d3222", shades: false, skin: SKIN,
};
export const NPC_PINK: Outfit = {
  coat: "#eb5e8c", pants: "#c9b392", boots: "#f5efe6", hair: "#3d281f", shades: true, skin: "#f7cfa8",
};
export const NPC_GOLD: Outfit = {
  coat: "#f2b838", pants: "#3b567d", boots: "#2a2428", hair: "#21191a", shades: false, skin: "#e0aa7e",
};
export const NPC_CYAN: Outfit = {
  coat: "#3ab2e6", pants: "#d4c8ae", boots: "#ffffff", hair: "#d4ab54", shades: true, skin: SKIN,
};
export const NPC_LILAC: Outfit = {
  coat: "#9874de", pants: "#ebe8e0", boots: "#4a3b4f", hair: "#2e2022", shades: false, skin: "#f0c29c",
};
export const NPC_ORANGE: Outfit = {
  coat: "#ef743a", pants: "#343b48", boots: "#22222c", hat: "cap", shades: false, skin: "#d9a274",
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
  a, b: a * 0.94, nTop: 1.75, nBot: 2.3, egg: -0.12, asym: 0.06 * (facing || 1), rot: 0, noise: 0.008, seed,
});
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

export type Expr = "neutral" | "curious" | "shock" | "nervous" | "stare" | "grin";
const FACE: Record<Expr, { eye: "dot" | "small" | "shock" | "happy"; brow: [number, number]; mouth: "dash" | "smirk" | "O" | "wave" | "grin" }> = {
  neutral: { eye: "dot", brow: [0, -1], mouth: "dash" },
  curious: { eye: "dot", brow: [-5, 1], mouth: "smirk" },
  shock:   { eye: "shock", brow: [-7, -6], mouth: "O" },
  nervous: { eye: "small", brow: [-5, 3], mouth: "wave" },
  stare:   { eye: "dot", brow: [4, -3], mouth: "dash" },
  grin:    { eye: "happy", brow: [-3, -3], mouth: "grin" },
};

const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, o: Outfit) => {
  const u = W / 100, F = FACE[expr], fx = cx + 6 * u * facing, ex = (F.eye === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex, lx = x + look * 3.5 * u, lw = 3.8 * u;
    if (o.shades) {
      p.poly([[x - 13 * u, ey - 7 * u], [x + 13 * u, ey - 7 * u], [x + 11 * u, ey + 7 * u], [x - 11 * u, ey + 7 * u]], "#18141c", 2.4 * u);
    } else if (lid >= 1) {
      p.stroke([[x - 8 * u, ey], [x + 8 * u, ey]], lw);
    } else if (F.eye === "shock") {
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx, ey + u, 3.2 * u);
    } else if (F.eye === "happy") {
      p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw);
    } else {
      const r = F.eye === "small" ? 3.1 * u : 3.9 * u;
      p.ell(lx, ey, r, r * 1.4, INK, 0);
    }
    const [dI, dO] = F.brow, by = ey - 17 * u;
    taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  if (o.shades) p.stroke([[fx - ex + 11 * u, ey - 4 * u], [fx + ex - 11 * u, ey - 4 * u]], 2.5 * u);
  const mx = cx + 7 * u * facing, my = cy + 20 * u, mw = 4 * u;
  if (F.mouth === "dash") p.stroke([[mx - 5.5 * u, my], [mx + 5.5 * u, my]], mw);
  else if (F.mouth === "smirk") p.arc(mx + u, my - 3 * u, 7 * u, 4 * u, 10, 150, mw);
  else if (F.mouth === "O") p.ell(mx, my + 2 * u, 9 * u, 11 * u, MOUTH, 3.2 * u);
  else if (F.mouth === "grin") p.ell(mx, my - u, 12 * u, 8 * u, MOUTH, 3 * u, 0, 180);
  else {
    const s: P2[] = [];
    for (let i = 0; i <= 10; i++) s.push([mx - 9 * u + i * 1.8 * u, my + 1.5 * u * Math.sin(i * 1.3)]);
    p.stroke(s, 3 * u);
  }
  if (expr === "nervous") p.ell(cx + 38 * u * (facing || 1), cy - 16 * u, 3.5 * u, 5.8 * u, "#9fd4ff", 2 * u);
};

const drawPhone = (p: Pen, px: number, py: number, u: number, rotDeg = 0, recording = true) => {
  p.rot = rotDeg ? [rad(rotDeg), px, py] : null;
  const w = 16 * u, h = 26 * u;
  p.poly([[px - w, py - h], [px + w, py - h], [px + w, py + h], [px - w, py + h]], "#1e2230", 3.2 * u);
  p.poly([[px - w + 3.2 * u, py - h + 4 * u], [px + w - 3.2 * u, py - h + 4 * u], [px + w - 3.2 * u, py + h - 4 * u], [px - w + 3.2 * u, py + h - 4 * u]], "#6ef2ff", 0);
  if (recording) p.dot(px + 6 * u, py - h + 10 * u, 3.4 * u, "#ff3344");
  p.rot = null;
};

export type PoseMode = "stand" | "walk" | "film" | "film_back" | "call" | "lower_phone" | "hero_roof" | "stare";
export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: PoseMode; look?: number; blink?: boolean | number;
  tilt?: number; phoneAim?: number; dropU?: number; light?: number; facing?: -1 | 0 | 1; seed?: number;
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "stand", look = 0, blink = false, tilt = 0,
    phoneAim = 0, dropU = 0, light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const skin = o.skin ?? SKIN, two = Math.PI * 2, lid = Number(blink) || 0;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975;
  const moving = mode === "walk" || mode === "film_back";
  const bob = moving ? 14 * Math.cos(2 * two * phase) : 0;
  const torsoH = 1.12 * HH, legH = 1.38 * HH, torsoBot = sole - legH + bob, chin = torsoBot - torsoH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.coat, INK, 0.45), footCol = o.boots;

  p.rot = null;
  for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
    const up = moving ? Math.max(0, Math.sin(two * (phase + ph))) * 40 : 0;
    const hx = 300 + side * 15 * u, fx = 300 + side * 20 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 4 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy]], 7.5 * u, footCol);
  }

  p.rot = tilt ? [rad(tilt), 300, hipY] : null;
  const T: Blob = { a: 0.41 * W, b: 0.5 * (torsoBot - (chin - 0.24 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (s: number): P2 => [tcx + s * 0.85 * T.a, chin + 0.12 * HH];
  const sw = moving ? Math.sin(two * phase) * 0.8 : 0;

  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  let phonePos: [number, number, number, boolean] | null = null; // x, y, rotDeg, recording

  if (mode === "film" || mode === "film_back") {
    const ax = tcx + 1.15 * T.a + phoneAim * 24 * u;
    const ay = chin - 0.16 * HH;
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a, chin + 0.45 * HH], [tcx - 1.1 * T.a, chin + 0.85 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.35 * T.a, chin + 0.22 * HH], [ax, ay]], front: true });
    phonePos = [ax + 4 * u, ay - 8 * u, phoneAim * 12, true];
  } else if (mode === "lower_phone") {
    const k = clamp(dropU, 0, 1);
    const upHand: P2 = [tcx + 1.15 * T.a, chin - 0.16 * HH];
    const dnHand: P2 = [tcx + 1.32 * T.a, chin + 0.82 * HH];
    const hand = lerp2(upHand, dnHand, k);
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a, chin + 0.45 * HH], [tcx - 1.1 * T.a, chin + 0.85 * HH]], front: false });
    arms.push({ pts: [sh(1), [tcx + 1.38 * T.a, chin + 0.35 * HH + k * 0.2 * HH], hand], front: true });
    phonePos = [hand[0] + 4 * u, hand[1] - 4 * u + k * 12 * u, 10 + k * 55, k < 0.45];
  } else if (mode === "call") {
    arms.push({ pts: [sh(-1), [tcx - 1.2 * T.a, chin + 0.45 * HH], [tcx - 1.1 * T.a, chin + 0.85 * HH]], front: false });
    const earHand: P2 = [300 + 48 * u, hc + 8 * u];
    arms.push({ pts: [sh(1), [tcx + 1.38 * T.a, chin + 0.12 * HH], earHand], front: true });
    phonePos = [earHand[0] - 5 * u, earHand[1] - 8 * u, -18, false];
  } else if (mode === "hero_roof") {
    arms.push({ pts: [sh(-1), [tcx - 1.4 * T.a, chin - 0.15 * HH], [tcx - 1.65 * T.a, chin - 0.45 * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.4 * T.a, chin - 0.15 * HH], [tcx + 1.65 * T.a, chin - 0.45 * HH]], front: true });
  } else {
    for (const s of [-1, 1]) {
      const S = sh(s), f = s === 1 ? sw : -sw;
      arms.push({ pts: [S, [tcx + s * (1.22 * T.a + 10 * u), S[1] + 0.46 * HH], [tcx + s * (1.25 * T.a + 14 * u) - s * 8 * u * f, chin + 1.0 * HH]], front: false });
    }
  }

  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.4 * u); };
  for (const a of arms) if (!a.front) drawArm(a);

  p.gradFill(tp, o.coat, mul(o.coat, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.shirt) p.poly([[tcx - 11 * u, chin], [tcx + 11 * u, chin], [tcx + 8 * u, chin + 0.85 * HH], [tcx - 8 * u, chin + 0.85 * HH]], o.shirt, 1.8 * u);
  });
  p.inkRing(tp, ow, thick);
  for (const a of arms) if (a.front) drawArm(a);

  const [cpx, cpy] = rotAbout([300, chin], rad(tilt), [300, hipY]);
  p.rot = tilt ? [rad(tilt), 300, chin, cpx - 300, cpy - chin] : null;
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (o.hat === "cap") {
    const yb = hc - H.b + 0.22 * HH;
    p.ell(300, yb, 46 * u, 26 * u, "#3c6cb8", ow, 180, 360);
    p.poly([[300 - 44 * u, yb], [300 + 58 * u, yb], [300 + 52 * u, yb + 9 * u], [300 - 44 * u, yb + 6 * u]], "#2a4e8c", 3.5 * u);
  } else if (o.hair) {
    const yb = hc - H.b + 0.18 * HH;
    p.ell(300, yb, 44 * u, 20 * u, o.hair, 3 * u, 180, 360);
  }
  faceFront(p, 300, hc, W, expr, facing, look, lid, o);
  p.rot = null;

  if (phonePos) drawPhone(p, phonePos[0], phonePos[1], u, phonePos[2], phonePos[3]);
};

export const fxTireSmoke = (p: Pen, u: number) => {
  for (let i = 0; i < 6; i++) {
    const age = (u + i * 0.17) % 1;
    const cx = 150 + Math.cos(i * 1.6 + age * 4) * (25 + age * 55);
    const cy = 240 - age * 165;
    const r = 20 + age * 36;
    p.g.globalAlpha = Math.max(0.15, 0.85 * (1 - age));
    p.ell(cx, cy, r, r * 0.86, "#e0e4ee", 4);
  }
  p.g.globalAlpha = 1;
};

export const fxSkidRing = (p: Pen) => {
  p.g.strokeStyle = "rgba(22, 22, 30, 0.72)";
  p.g.lineWidth = 18;
  p.g.beginPath(); p.g.arc(256, 256, 175, 0, Math.PI * 2); p.g.stroke();
  p.g.lineWidth = 12;
  p.g.beginPath(); p.g.arc(256, 256, 132, 0.4, Math.PI * 1.9); p.g.stroke();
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
