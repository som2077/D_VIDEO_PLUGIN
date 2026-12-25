// 2D Cartoon Wild West cast + comic effects on Canvas2D (600x1000 design space, soles at y = 975).
// Matches cartoon-3d-short character grammar: superellipse bean heads, stick limbs with ink-dot hands,
// plum thick-thin ink outlines (#241726), soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
export const INK = "#241726";
export const SKIN = "#ffe0be";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.95, 0.85, 0.83];
const SH_CLOTH: C3 = [0.64, 0.65, 0.73];
const SH_FELT: C3 = [0.60, 0.60, 0.68];

export type Build = "adult" | "stout";
export type HatKind = "stetson" | "stetson_dark" | "bowler" | "visor" | null;
export type Outfit = {
  jacket: string; vest?: string; pants: string; boots: string; hat?: HatKind; bandana?: string;
  belt?: string | null; moustache?: string; skin?: string; build?: Build; glasses?: boolean; straw?: boolean;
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

// ---------------- Wild West Cast Outfits ----------------
export const EDDIE: Outfit = {
  jacket: "#786452", vest: "#4d382a", pants: "#383d46", boots: "#2a1b14",
  hat: "stetson", bandana: "#b23b32", belt: "#4b2c19", moustache: "#5a3d28", skin: "#f6cda8", straw: true,
};
export const CHAL_RED: Outfit = {
  jacket: "#c93f37", vest: "#382b24", pants: "#3c3b42", boots: "#281b15",
  hat: "stetson_dark", bandana: "#e8b44c", belt: "#452817", moustache: "#2d1f18", skin: SKIN,
};
export const CHAL_VARS: Outfit[] = [
  { jacket: "#456d9c", vest: "#3d2f24", pants: "#363840", boots: "#281b15", hat: "stetson_dark", belt: "#452817", skin: "#f3c79c" },
  { jacket: "#b8824c", vest: "#4e3322", pants: "#3a3634", boots: "#281b15", hat: "stetson", belt: "#452817", moustache: "#3d291d", skin: "#ecd0b6" },
  { jacket: "#42464f", vest: "#6d3a2f", pants: "#2e3038", boots: "#241914", hat: "stetson_dark", belt: "#3d2415", skin: SKIN },
];
export const BEER_GUY: Outfit = {
  jacket: "#d99f57", vest: "#664028", pants: "#464952", boots: "#382419",
  hat: "bowler", skin: SKIN, moustache: "#70482b",
};
export const POKER_PLAYER: Outfit = {
  jacket: "#4f729c", vest: "#5c3b28", pants: "#3b3c44", boots: "#2b1d16",
  hat: "stetson", bandana: "#d49a42", skin: "#f5c9a0",
};
export const OPERATOR: Outfit = {
  jacket: "#efe6d2", vest: "#393e4a", pants: "#35373e", boots: "#251c17",
  hat: "visor", moustache: "#5c4a3c", skin: SKIN, glasses: true, build: "stout",
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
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
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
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

export type Expr = "neutral" | "calm" | "grin" | "nervous" | "intense" | "shock" | "dazed" | "smile" | "smile_closed" | "squint";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "grin" | "O" | "wave" | "teeth";

const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  calm: { eye: ["slit", "slit"], brow: [1, -1], mouth: "dash" },
  squint: { eye: ["slit", "slit"], brow: [3, 0], mouth: "smirk" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  nervous: { eye: ["small", "small"], brow: [-3, 3], mouth: "wave" },
  intense: { eye: ["dot", "dot"], brow: [6, -3], mouth: "teeth" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
};

const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, lookX: number, lookY: number, skin: string) => {
  const lx = x + lookX * 3 * u, ly = ey + lookY * 4 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ly, 3.8 * u, 5.4 * u, INK, 0); break;
    case "small": p.ell(lx, ly, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ly - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ly - u], [x + 9 * u, ly - u]], lw); break;
    case "slit": p.ell(lx, ly, 7 * u, 2.8 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ly], [x + 9 * u, ly]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ly + 1.5 * u, 3.2 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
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

const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lookY: number, lid: number,
  skin: string, o: Outfit, straw = 0) => {
  const u = W / 100, F = FACE[expr], fx = cx + 6 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, lookY, skin);
    const [dI, dO] = F.brow, by = ey - 17 * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 5 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
    if (o.glasses) p.ell(x, ey, 11 * u, 9 * u, null, 2.2 * u);
  }
  if (o.glasses) p.stroke([[fx - ex + 11 * u, ey], [fx + ex - 11 * u, ey]], 2.2 * u);
  const mx = cx + 7 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (o.moustache) {
    for (const s of [-1, 1])
      taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * 17 * u, cy + 16 * u], 5 * u, 1.8 * u, o.moustache);
  }
  if (o.straw) {
    const sw = Math.sin(straw * 6) * 2.5 * u;
    p.band([[mx + 5 * u, my], [mx + 30 * u, my + 12 * u + sw]], "#e6c65a", 3.4 * u, 1.2 * u, "round");
  }
  if (expr === "nervous" || expr === "intense") {
    p.ell(cx + 38 * u * (facing || 1), cy - 16 * u, 3.5 * u, 5.8 * u, "#9fd4ff", 2 * u);
    if (expr === "intense") p.ell(cx - 34 * u, cy - 8 * u, 3 * u, 4.8 * u, "#9fd4ff", 1.8 * u);
  }
};

const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, o: Outfit, straw = 0, lookY = 0) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, lookY, o.skin ?? SKIN);
  if (o.glasses) p.ell(ex, ey, 10 * u, 9 * u, null, 2.2 * u);
  const by = ey - 17 * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 5 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (o.moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 24 * u, hy + 17 * u], 5 * u, 1.8 * u, o.moustache);
  if (o.straw) p.band([[hx + 36 * u, hy + 21 * u], [hx + 60 * u, hy + 28 * u + Math.sin(straw * 6) * 2.5 * u]], "#e6c65a", 3.4 * u, 1.2 * u, "round");
  if (expr === "nervous") p.ell(hx - 28 * u, hy - 18 * u, 3.2 * u, 5.2 * u, "#9fd4ff", 2 * u);
};

// ---------------- Western Hats ----------------
const hatOn = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, side: boolean) => {
  if (!o.hat) return;
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 4.6 * u;
  const R = (pts: P2[]) => rotPts(pts, H.rot, cx, hc);
  if (o.hat === "stetson" || o.hat === "stetson_dark") {
    const col = o.hat === "stetson_dark" ? "#342d2f" : "#9c6d44";
    const band = o.hat === "stetson_dark" ? "#b83b32" : "#3a2518";
    const yb = crown + 0.24 * HH, ht = 0.50 * HH;
    const body = R([
      [cx - 38 * u, yb], [cx + 38 * u, yb],
      [cx + 30 * u, yb - ht], [cx + 10 * u, yb - ht * 0.85], [cx - 10 * u, yb - ht * 0.85], [cx - 30 * u, yb - ht],
    ]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, 40 * u, 0.4);
    p.clip(body, () => p.band(R([[cx - 44 * u, yb - 5 * u], [cx + 44 * u, yb - 5 * u]]), band, 8 * u, 1.5 * u));
    p.poly(body, null, ow);
    // Wide curved Stetson brim
    const bw = side ? 68 * u : 76 * u;
    const brim = R(curve([cx - bw, yb - 6 * u], [cx, yb + 7 * u], [cx + bw, yb - 6 * u], 12));
    p.line(brim, shade(col, 0.88), 9 * u, true);
  } else if (o.hat === "bowler") {
    const col = "#403736", yb = crown + 0.22 * HH;
    const dome = R(ellPts(cx, yb, 36 * u, 0.44 * HH, 180, 360));
    p.shadedFill(dome, col, mul(col, SH_FELT), light, 36 * u, 0.4);
    p.poly(dome, null, ow);
    p.line(R([[cx - 48 * u, yb], [cx + 48 * u, yb]]), shade(col, 0.85), 8 * u, true);
  } else if (o.hat === "visor") {
    const yb = crown + 0.25 * HH;
    p.band(R([[cx - 44 * u, yb], [cx + 44 * u, yb]]), "#d8d4c8", 8 * u, 1.8 * u);
    const vis = R(curve([cx - 46 * u, yb + 2 * u], [cx + (side ? 36 * u : 0), yb + 18 * u], [cx + (side ? 70 * u : 46 * u), yb + 2 * u], 10));
    p.poly(vis, "#37a368", 3 * u);
  }
};

// ---------------- Body Front & Side ----------------
const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "stand" | "stroll" | "grab" | "draw" | "facedown" | "sit_poker" | "snatch" | "telegraph";
  look?: number; lookY?: number; blink?: boolean | number; prop?: null | "beers" | "cards" | "phone";
  tilt?: number; headTilt?: number; grabU?: number; light?: number; facing?: -1 | 0 | 1; seed?: number; straw?: number;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "stand", look = 0, lookY = 0, blink = false, prop = null, tilt = 0,
    headTilt = 0, grabU = 0, light = DEF_LIGHT, facing = 0, seed = 1, straw = 0 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  const bob = mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit_poker" || mode === "snatch" || mode === "telegraph" ? sole - 0.55 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;

  // Special pose: sprawled FACE-DOWN in the dirt (boots up in back, torso flat on ground, face pressed sideways in dust)
  if (mode === "facedown") {
    p.rot = null;
    const gy = sole - 24 * u;
    // Boots & legs trailing back behind torso
    for (const [dy, dx] of [[-12 * u, -24 * u], [10 * u, 26 * u]] as const) {
      p.stroke([[300 + dx * 0.5, gy - 8 * u], [300 + dx * 1.1, gy - 26 * u], [300 + dx * 1.4, gy - 12 * u + dy * 0.2]], legW, legCol);
      footStroke(p, [300 + dx * 1.4, gy - 12 * u], [300 + dx * 1.4 + (dx > 0 ? 12 : -12) * u, gy - 26 * u], footW, footCol);
    }
    // Flat torso in the dirt
    const T: Blob = { a: 0.48 * W, b: 0.26 * HH, nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0, rot: 0, noise: 0.008, seed: seed + 7 };
    const tp = blobPts(300, gy - 10 * u, T);
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(tp, ow, thick);
    // Gun still stuck halfway in holster on hip!
    p.poly([[300 + 36 * u, gy - 18 * u], [300 + 52 * u, gy - 10 * u], [300 + 48 * u, gy + 4 * u], [300 + 32 * u, gy - 4 * u]], "#4b2c19", 2.5 * u);
    p.band([[300 + 46 * u, gy - 12 * u], [300 + 58 * u, gy - 22 * u]], "#5a5e68", 5 * u, 1.5 * u, "round");
    // Arms flopped out sideways
    for (const s of [-1, 1]) {
      p.stroke([[300 + s * 42 * u, gy - 12 * u], [300 + s * 78 * u, gy - 2 * u]], 5 * u, armCol);
      p.dot(300 + s * 80 * u, gy - 2 * u, 5.2 * u);
    }
    // Head turned sideways on the ground
    const H2 = { ...H, a: H.a * 0.96, b: H.b * 0.9, rot: rad(-10) };
    const hp = blobPts(300 - 44 * u, gy - 18 * u, H2);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H2.a);
    p.inkRing(hp, ow, thick);
    faceFront(p, 300 - 44 * u, gy - 18 * u, 2 * H2.a, expr, -1, 0, 0, lid, skin, o);
    return;
  }

  // ---- legs + feet ----
  p.rot = null;
  if (mode === "sit_poker" || mode === "snatch" || mode === "telegraph") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 16 * u, hipY], f: P2 = [300 + side * 28 * u, sole - 6 * u];
      p.stroke([h, [300 + side * 24 * u, hipY + 0.25 * HH], f], legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] + u], footW, footCol);
    }
  } else {
    const L = mode === "stroll" ? 36 : 0;
    const spread = mode === "grab" ? 26 * u : 19 * u;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = mode === "stroll" ? Math.max(0, Math.sin(two * (phase + ph))) * L : 0;
      const hx = 300 + side * 15 * u, fx = 300 + side * spread, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.14), (hipY + fy) / 2];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }

  // ---- upper body ----
  const sway = mode === "stroll" ? 1.4 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const sw = mode === "stroll" ? Math.sin(two * phase) : 0;

  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (mode === "grab") {
    // Left arm balances back, right arm lunges down toward holster!
    arms.push({ pts: [sh(-1), [tcx - 1.25 * T.a - 14 * u, chin + 0.48 * HH], [tcx - 1.3 * T.a - 22 * u, chin + 0.72 * HH]], front: false });
    const gx = lerp2([tcx + 1.2 * T.a + 12 * u, chin + 0.88 * HH], [tcx + 0.95 * T.a + 2 * u, torsoBot - 0.05 * HH], clamp(grabU, 0, 1));
    arms.push({ pts: [sh(1), [tcx + 1.35 * T.a + 18 * u, chin + 0.52 * HH], gx], front: true });
  } else if (mode === "draw") {
    // Effortless reflex draw! Right arm whipped out & forward with revolver
    arms.push({ pts: [sh(-1), [tcx - 1.15 * T.a - 6 * u, chin + 0.55 * HH], [tcx - 1.1 * T.a - 8 * u, chin + 0.95 * HH]], front: false });
    const k = clamp(grabU, 0, 1);
    const hd = lerp2([tcx + 1.15 * T.a + 10 * u, chin + 1.04 * HH], [tcx + 1.45 * T.a + 32 * u, chin + 0.55 * HH], k);
    arms.push({ pts: [sh(1), [tcx + 1.28 * T.a + 16 * u, chin + 0.52 * HH], hd], front: true });
  } else if (prop === "beers") {
    for (const s of [-1, 1]) {
      const S = sh(s);
      arms.push({ pts: [S, [tcx + s * (1.15 * T.a + 10 * u), S[1] + 0.35 * HH], [tcx + s * (1.28 * T.a + 18 * u), S[1] + 0.14 * HH]], front: true });
    }
  } else if (mode === "sit_poker") {
    arms.push({ pts: [sh(-1), [tcx - 1.15 * T.a - 8 * u, chin + 0.45 * HH], [tcx - 0.3 * T.a, chin + 0.52 * HH]], front: true });
    arms.push({ pts: [sh(1), [tcx + 1.2 * T.a + 8 * u, chin + 0.55 * HH], [tcx + 0.9 * T.a + 10 * u, chin + 0.85 * HH]], front: false });
  } else if (mode === "snatch") {
    arms.push({ pts: [sh(-1), [tcx - 1.15 * T.a - 8 * u, chin + 0.45 * HH], [tcx - 0.3 * T.a, chin + 0.52 * HH]], front: true });
    const k = clamp(grabU, 0, 1);
    const hd = lerp2([tcx + 1.25 * T.a + 16 * u, chin + 0.72 * HH], [tcx + 1.5 * T.a + 36 * u, chin + 0.36 * HH], k);
    arms.push({ pts: [sh(1), [tcx + 1.3 * T.a + 20 * u, chin + 0.42 * HH], hd], front: true });
  } else if (mode === "telegraph") {
    arms.push({ pts: [sh(-1), [tcx - 1.1 * T.a - 6 * u, chin + 0.55 * HH], [tcx - 0.5 * T.a, chin + 0.72 * HH]], front: true });
    const tap = grabU * 8 * u;
    arms.push({ pts: [sh(1), [tcx + 1.1 * T.a + 10 * u, chin + 0.55 * HH], [tcx + 0.55 * T.a + 8 * u, chin + 0.78 * HH + tap]], front: true });
  } else {
    // Loose relaxed hang wide of holster (Slow Eddie signature)
    for (const s of [-1, 1]) {
      const S = sh(s), f = s === 1 ? sw : -sw;
      arms.push({ pts: [S, [tcx + s * (1.22 * T.a + 12 * u), S[1] + 0.48 * HH], [tcx + s * (1.25 * T.a + 16 * u) - s * 4 * u * f, chin + 1.08 * HH]], front: false });
    }
  }

  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); };
  for (const a of arms) if (!a.front) drawArm(a);

  // Torso + Vest + Bandana + Gunbelt/Holster
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.vest) {
      for (const s of [-1, 1]) {
        p.poly([[tcx + s * 6 * u, chin - 0.1 * HH], [tcx + s * 1.1 * T.a, chin - 0.1 * HH],
          [tcx + s * 1.1 * T.a, torsoBot - 0.18 * HH], [tcx + s * 12 * u, torsoBot - 0.18 * HH]], o.vest, 0);
      }
    }
    if (o.belt) {
      p.band([[tcx - 1.2 * T.a, torsoBot - 0.16 * HH], [tcx + 1.2 * T.a, torsoBot - 0.10 * HH]], o.belt, 10 * u, 2 * u);
      p.poly([[tcx - 8 * u, torsoBot - 0.19 * HH], [tcx + 8 * u, torsoBot - 0.19 * HH], [tcx + 8 * u, torsoBot - 0.08 * HH], [tcx - 8 * u, torsoBot - 0.08 * HH]], "#d4a442", 2 * u);
    }
  });
  p.inkRing(tp, ow, thick);

  // Bandana scarf at collar
  if (o.bandana) {
    p.poly([[tcx - 22 * u, chin - 2 * u], [tcx + 22 * u, chin - 2 * u], [tcx + 4 * u, chin + 30 * u]], o.bandana, 2.5 * u);
  }
  // Leather holster hanging on right hip (outside torso)
  if (o.belt) {
    const hx0 = tcx + 0.85 * T.a, hy0 = torsoBot - 0.12 * HH;
    p.poly([[hx0 - 8 * u, hy0], [hx0 + 12 * u, hy0 + 4 * u], [hx0 + 4 * u, hy0 + 42 * u], [hx0 - 12 * u, hy0 + 38 * u]], "#4b2c19", 2.5 * u);
    if (mode !== "draw" || grabU < 0.35) {
      // Revolver butt sticking out of holster
      p.band([[hx0 + 2 * u, hy0 + 4 * u], [hx0 + 14 * u, hy0 - 10 * u]], "#6b4228", 6 * u, 1.8 * u, "round");
    }
  }

  for (const a of arms) if (a.front) drawArm(a);

  // Held props
  if (prop === "beers") {
    for (const a of arms) {
      const [hx, hy] = a.pts[2];
      p.poly([[hx - 14 * u, hy - 28 * u], [hx + 14 * u, hy - 28 * u], [hx + 12 * u, hy + 10 * u], [hx - 12 * u, hy + 10 * u]], "#e39b2b", 2.5 * u);
      p.ell(hx, hy - 29 * u, 17 * u, 9 * u, "#fff8e8", 2.2 * u);
      p.dot(hx, hy, 5 * u);
    }
  } else if (prop === "cards") {
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 12 * u, hy - 24 * u], [hx + 4 * u, hy - 28 * u], [hx + 8 * u, hy - 4 * u], [hx - 8 * u, hy]], "#faf6ee", 2 * u);
    p.poly([[hx - 2 * u, hy - 26 * u], [hx + 14 * u, hy - 22 * u], [hx + 10 * u, hy + 2 * u], [hx - 6 * u, hy - 2 * u]], "#faf6ee", 2 * u);
    p.dot(hx, hy, 5 * u);
  } else if (mode === "draw" && grabU >= 0.35) {
    const [hx, hy] = arms[1].pts[2];
    // Drawn revolver + crisp speed flicks
    p.band([[hx, hy - 4 * u], [hx + 32 * u, hy - 14 * u]], "#69717d", 6.5 * u, 2.2 * u, "round");
    p.band([[hx, hy - 2 * u], [hx - 8 * u, hy + 11 * u]], "#78482a", 5.5 * u, 2 * u, "round");
    p.line([[hx - 8 * u, hy - 18 * u], [hx + 16 * u, hy - 26 * u]], "#fff5cf", 3 * u, false);
    p.line([[hx - 6 * u, hy + 18 * u], [hx + 14 * u, hy + 10 * u]], "#fff5cf", 2.5 * u, false);
    p.dot(hx, hy, 5.5 * u);
  } else if (prop === "phone" && mode === "snatch") {
    const [hx, hy] = arms[1].pts[2];
    p.poly([[hx - 8 * u, hy - 18 * u], [hx + 10 * u, hy - 18 * u], [hx + 10 * u, hy + 10 * u], [hx - 8 * u, hy + 10 * u]], "#242834", 2.4 * u);
    p.poly([[hx - 5 * u, hy - 14 * u], [hx + 7 * u, hy - 14 * u], [hx + 7 * u, hy + 6 * u], [hx - 5 * u, hy + 6 * u]], "#76c4f8", 0);
    p.dot(hx, hy, 5 * u);
  }

  // ---- Head ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, H, 300, hc, light, false);
  faceFront(p, 300, hc, W, expr, facing, look, lookY, lid, skin, o, straw);
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "stand" | "stroll" | "draw"; blink?: boolean | number;
  light?: number; seed?: number; straw?: number; grabU?: number; prop?: null | "beers";
};

export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "stroll", blink = false, light = DEF_LIGHT, seed = 1, straw = 0, grabU = 0, prop = null } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, hipY = ankY - legLen * 0.99;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.72), footCol = o.boots;
  const step = mode === "stroll" ? 135 : 0;

  p.rot = null;
  for (const [ph, near] of [[0.5, false], [0, true]] as const) {
    const s = mode === "stroll" ? Math.sin(two * (phase + ph)) : (near ? 0.15 : -0.15);
    const lift = mode === "stroll" ? Math.max(0, Math.cos(two * (phase + ph))) * 32 : 0;
    const ax = 300 + s * step, ay = ankY - lift;
    p.stroke([[300, hipY], [(300 + ax) / 2 + 12 * u, (hipY + ay) / 2], [ax, ay]], 5.8 * u, near ? nearCol : farCol);
    footStroke(p, [ax - 3 * u, ay], [ax + 14 * u, ay], 7.5 * u, near ? footCol : shade(footCol, 0.82));
  }

  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b;
  const T: Blob = { a: 0.31 * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06, rot: 0, noise: 0.006, seed: seed + 7 };
  const tp = blobPts(302, torsoBot - T.b, T);
  const S: P2 = [302, chin + 0.14 * HH];
  const sw = mode === "stroll" ? Math.sin(two * phase) * 28 * u : 0;
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);

  if (prop === "beers") {
    p.stroke([S, [324, S[1] + 44 * u], [358, S[1] + 22 * u]], 5 * u, farArm);
    p.poly([[352, S[1] - 4 * u], [374, S[1] - 4 * u], [372, S[1] + 28 * u], [354, S[1] + 28 * u]], "#e39b2b", 2 * u);
    p.ell(363, S[1] - 5 * u, 13 * u, 7 * u, "#fff8e8", 2 * u);
  } else {
    p.stroke([S, [300 - sw * 0.5, S[1] + 44 * u], [300 - sw, S[1] + 92 * u]], 5 * u, farArm);
  }

  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.inkRing(tp, ow, thick);
  if (o.bandana) p.poly([[290, chin], [326, chin], [324, chin + 28 * u]], o.bandana, 2.2 * u);

  if (prop === "beers") {
    p.stroke([S, [322, S[1] + 48 * u], [352, S[1] + 30 * u]], 5.2 * u, armCol);
    p.poly([[346, S[1] + 4 * u], [370, S[1] + 4 * u], [368, S[1] + 38 * u], [348, S[1] + 38 * u]], "#e39b2b", 2.4 * u);
    p.ell(358, S[1] + 3 * u, 14 * u, 7 * u, "#fff8e8", 2.2 * u);
    p.dot(352, S[1] + 30 * u, 5 * u);
  } else if (mode === "draw" && grabU > 0.2) {
    const hx = 304 + 62 * u * grabU, hy = S[1] + 42 * u;
    p.stroke([S, [320, S[1] + 48 * u], [hx, hy]], 5.2 * u, armCol);
    p.band([[hx, hy], [hx + 34 * u, hy - 8 * u]], "#5a5e68", 6 * u, 2 * u, "round");
    p.dot(hx, hy, 5.5 * u);
  } else {
    p.stroke([S, [302 + sw * 0.5, S[1] + 44 * u], [302 + sw, S[1] + 92 * u]], 5.2 * u, armCol);
    p.dot(302 + sw, S[1] + 92 * u, 5.2 * u);
  }

  const hp = blobPts(304, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, H, 304, hc, light, true);
  faceSide(p, 304, hc, W, expr, lid, o, straw);
};

// ---------------- Galloping Horse + Rider (Shot 7) ----------------
export const horseRider = (p: Pen, o: Outfit, horseCol: string, phase: number, light: number) => {
  const gPhase = phase * Math.PI * 2;
  const bob = Math.sin(gPhase * 2) * 16;
  const thick = thickAngle(light);
  p.rot = null;
  // Galloping legs
  for (const [ox, ph, near] of [[240, 0, false], [260, 0.35, true], [480, 0.5, false], [500, 0.85, true]] as const) {
    const sw = Math.sin(gPhase + ph * Math.PI * 2) * 70;
    const fy = 945 - Math.max(0, Math.cos(gPhase + ph * Math.PI * 2)) * 55;
    p.stroke([[ox, 740 + bob], [ox + sw * 0.5, 845 + bob * 0.5], [ox + sw, fy]], 14, near ? shade(horseCol, 0.88) : shade(horseCol, 0.72));
  }
  // Flowing tail
  p.line([[210, 670 + bob], [140, 690 + bob + Math.sin(gPhase) * 20], [105, 755 + bob]], "#362519", 18, true);
  // Horse body & neck/head
  const hb = blobPts(380, 700 + bob, { a: 165, b: 68, nTop: 2.2, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.01, seed: 3 });
  p.shadedFill(hb, horseCol, mul(horseCol, SH_CLOTH), light, 140);
  p.inkRing(hb, 11, thick);
  p.poly([[485, 675 + bob], [545, 575 + bob], [600, 595 + bob], [590, 635 + bob], [530, 710 + bob]], horseCol, 10);
  p.poly([[545, 575 + bob], [558, 540 + bob], [572, 575 + bob]], horseCol, 8); // ear
  p.dot(568, 596 + bob, 5, INK);
  // Saddle + Cowboy rider seated on top
  p.poly([[340, 635 + bob], [420, 635 + bob], [410, 665 + bob], [350, 665 + bob]], "#52321e", 7);
  p.rot = [rad(8), 380, 635 + bob];
  const tb = blobPts(380, 560 + bob, { a: 48, b: 68, nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.05, rot: 0, noise: 0.008, seed: 4 });
  p.gradFill(tb, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.inkRing(tb, 10, thick);
  p.stroke([[388, 515 + bob], [428, 550 + bob], [472, 565 + bob]], 11, mix(o.jacket, INK, 0.5)); // holding reins
  p.stroke([[472, 565 + bob], [555, 610 + bob]], 4, "#3b2314");
  const H = headBlob(5, 76, 1);
  const hp = blobPts(382, 430 + bob, H);
  p.shadedFill(hp, o.skin ?? SKIN, mul(o.skin ?? SKIN, SH_SKIN), light, H.a);
  p.inkRing(hp, 10, thick);
  hatOn(p, o, H, 382, 430 + bob, light, true);
  faceSide(p, 382, 430 + bob, 2 * H.a, "intense", 0, o);
  p.rot = null;
};

// ---------------- Comic Effects & Close-up Cards ----------------
export const fxBullet = (p: Pen) => {
  // Shockwave trail lines behind flying bullet
  p.line([[40, 210], [210, 210]], "rgba(255,245,210,0.8)", 12, false);
  p.line([[70, 160], [230, 175]], "rgba(255,220,140,0.7)", 8, false);
  p.line([[70, 260], [230, 245]], "rgba(255,220,140,0.7)", 8, false);
  // Brass cartridge tip
  p.poly([[200, 168], [320, 168], [380, 185], [420, 210], [380, 235], [320, 252], [200, 252]], "#e09d3e", 10);
  p.poly([[310, 168], [380, 185], [420, 210], [380, 235], [310, 252]], "#f4c864", 8);
  p.line([[235, 190], [355, 190]], "#fff4d2", 7, false);
};

export const fxSpeedLines = (p: Pen, t: number) => {
  const cx = 300, cy = 300;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + (t * 2.5) % (Math.PI / 12);
    const r0 = 120 + (i % 3) * 28, r1 = 290;
    const col = i % 3 === 0 ? "#ff681f" : i % 3 === 1 ? "#ffbb33" : "#fff2b2";
    p.stroke([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], 11 + (i % 2) * 6, col);
  }
};

export const fxDust = (p: Pen, t: number) => {
  const g = p.g;
  g.globalAlpha = Math.max(0, 0.72 * (1 - t * 0.9));
  for (const [ox, oy, rr] of [[-85 * t, -18 * t, 68], [0, -40 * t, 86], [85 * t, -12 * t, 66], [-40 * t, 18, 58], [50 * t, 14, 58]] as const) {
    p.ell(250 + ox, 250 + oy, rr * (0.6 + 0.48 * t), rr * 0.62 * (0.6 + 0.48 * t), "#eedbbc", 0);
  }
  g.globalAlpha = 1;
};

export const fxBurst = (p: Pen, t: number) => {
  const s = 0.4 + 0.85 * Math.sin(Math.min(1, t) * Math.PI), pts: P2[] = [];
  for (let k = 0; k < 16; k++) {
    const r = (k % 2 ? 95 : 225) * s, b = (k * Math.PI) / 8;
    pts.push([250 + r * Math.cos(b), 250 + r * Math.sin(b)]);
  }
  p.poly(pts, "#ffd954", 10);
  const inn: P2[] = [];
  for (let k = 0; k < 16; k++) {
    const r = (k % 2 ? 48 : 120) * s, b = (k * Math.PI) / 8;
    inn.push([250 + r * Math.cos(b), 250 + r * Math.sin(b)]);
  }
  p.poly(inn, "#fff9de", 0);
};

export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 3; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI * 2) / 3, x = 210 + 130 * Math.cos(a), y = 110 + 38 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 15 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

export const fxCreak = (p: Pen, t: number) => {
  const j = 7 * Math.sin(t * 45);
  for (const a of [-35, 0, 35]) {
    const b = rad(a - 90);
    p.stroke([[150 + 62 * Math.cos(b) + j, 220 + 62 * Math.sin(b)], [150 + 110 * Math.cos(b) + j, 220 + 110 * Math.sin(b)]], 9, "#ffd23f");
  }
};

/** Close-up card of challenger's hand hovering & twitching above revolver grip in holster (Shots 8 & 11) */
export const fxHandCU = (p: Pen, twitch: number) => {
  // Shaded denim thigh & gunbelt backdrop
  p.poly([[70, 115], [430, 115], [440, 560], [60, 560]], "#2f3848", 10);
  p.stroke([[250, 130], [250, 540]], 4, "#475368");
  p.band([[60, 165], [440, 185]], "#4b2c19", 40, 8);
  // Leather holster + revolver cylinder, hammer & pearl-inlaid grip
  p.poly([[165, 195], [305, 205], [278, 505], [148, 480]], "#63391e", 11);
  p.poly([[215, 175], [300, 112], [338, 152], [258, 218]], "#875330", 10);
  p.ell(275, 155, 22, 12, "#f0e5d1", 4, 0, 360, -36); // pearl grip inlay
  p.ell(222, 182, 34, 34, "#747b87", 9); // cylinder
  p.dot(222, 182, 10, "#4c515c");
  // Sweating twitching hand hovering poised beside grip
  const tx = 13 * Math.sin(twitch * 36), ty = 7 * Math.cos(twitch * 28);
  p.stroke([[445, 75], [395, 155 + ty * 0.4]], 34, "#c93f37"); // red sleeve
  p.ell(355 + tx, 195 + ty, 44, 33, SKIN, 10, 0, 360, -20); // palm
  for (const [fx, fy] of [[304, 198], [308, 222], [326, 240], [348, 248]] as const) {
    p.line([[335 + tx, 196 + ty], [fx + tx * 1.4, fy + ty * 1.5]], SKIN, 15, true); // twitching fingers
  }
  // Sweat drop + nerve twitch ticks
  p.ell(390, 122, 10, 16, "#9fd4ff", 5);
  if (Math.abs(Math.sin(twitch * 36)) > 0.4) {
    p.stroke([[282, 124], [262, 102]], 7, "#ffd23f");
    p.stroke([[292, 232], [272, 254]], 7, "#ffd23f");
  }
};

export const fxSaloonSign = (p: Pen) => {
  const g = p.g;
  p.poly(rrect(16, 16, 684, 204, 18), "#5a321b", 12);
  p.poly(rrect(30, 30, 670, 190, 12), "#f3dcb2", 6);
  g.fillStyle = "#3a1e10";
  g.font = "900 112px Georgia, serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("SALOON", 350, 114);
};

export const fxBoothSign = (p: Pen) => {
  const g = p.g;
  p.poly(rrect(16, 16, 784, 224, 20), "#f6ecd2", 14);
  p.poly(rrect(30, 30, 770, 210, 14), "#d9922b", 6);
  g.fillStyle = "#241726";
  g.font = "900 54px 'Arial Black', Impact, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("THINK BEFORE", 400, 88);
  g.fillText("YOU DRAW", 400, 160);
};

export const fxMorse = (p: Pen, kind: 0 | 1) => {
  p.ell(100, 100, 84, 64, "#fff6d6", 8);
  if (kind === 0) p.dot(100, 100, 22, "#d95b2b");
  else p.band([[62, 100], [138, 100]], "#d95b2b", 22, 0, "round");
};

export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};
