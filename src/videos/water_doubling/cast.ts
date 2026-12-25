// Our cast as lit flat sprites in the 3D world (same construction as the bridge / gta6 shorts):
// each character asks the Pool for a drawing each frame (key + draw call), Actor/Fx quads live on NOINK,
// characters are yaw-only billboards shaded by cardShade(); effects are unlit cards; ground contact blobs
// (multiply) keep everyone planted. Choreography is timed to voice/words.json (frame numbers in the comments).
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, INK, mul, fxRing, fxSplash, fxBurst, fxStars, fxCloud, fxShadow, fxContact, fxPuff,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import {
  FPS, D0, TERRACE, HILL_TOP, OCEAN_X, SHOTS, PATH_LEN, hillPathAt, seaAt, backWallAt, finalBackAt, finalTideAt, planeAt, clamp01, smooth, V3, LightName,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>(); private free: Entry[] = []; private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) { const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw }; this.reqs.push(r); return r; }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g)); e.tex.needsUpdate = true; this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat); this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat); this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex; if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; scale?: number; mirror?: boolean; yaw?: number; roll?: number; size: [number, number, number] };
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

// ---------------- our three + dog + gulls ----------------
export const GRANDPA: Outfit = { jacket: "#2f8577", pants: "#4b4a66", boots: "#5a3b2a", hat: "cap", cap: "#b8563a", hair: "#e6e1d8", moustache: "#ece7df", skin: "#f7cfa9", buttons: "#f0d27a" };
export const KID: Outfit = { jacket: "#f2b23a", pants: "#3d6fa8", boots: "#f4f1ea", hat: "cap", cap: "#2f7f96", skin: "#ffd7b6", build: "kid" };
export const DOG_SCALE = 0.46;

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 60) => Math.round(v * n) / n;
const tmp = new THREE.Vector3();
const tier = (d: number): [number, number, number] =>
  d < 4 ? [1260, 2100, 2.1] : d < 8 ? [840, 1400, 1.4] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round(ts * FPS); if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s; if (k >= 0 && k < 4) return LID[k];
    s += Math.round(18 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---------------- the dog: scruffy harbour mutt drawn in 600 x 1000 design space (feet at y = 975) ----------------
type DogOpts = { pose?: "stand" | "sit"; phase?: number; wag?: number; bark?: number; run?: number; tilt?: number; look?: number };
const rotAbout = (pt: [number, number], a: number, c: [number, number]): [number, number] => {
  const dx = pt[0] - c[0], dy = pt[1] - c[1];
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)];
};
export const drawDog = (p: Pen, o: DogOpts) => {
  const { pose = "stand", phase = 0, wag = 0, bark = 0, run = 0, tilt = 0, look = 0 } = o;
  const FUR = "#d99a54", FUR_D = "#b3733a", FUR_L = "#f0c17e", CREAM = "#fae8c8", TONGUE = "#ee7a84";
  const OL = 11;
  const sole = 975;
  const two = Math.PI * 2;
  if (pose === "sit") {
    // tail sweeping the boards behind, wagging about the rump
    const tb: [number, number] = [150, 830];
    const tp = (pt: [number, number]) => rotAbout([pt[0], pt[1]], wag, tb);
    p.line([tp(tb), tp([92, 800]), tp([58, 742]), tp([92, 706])], FUR, 46, true);
    p.dot(...tp([92, 706]), 26, FUR_L);
    for (const [x, c] of [[418, FUR_D]] as const) p.line([[x, 730], [x + 20, 850], [x + 26, sole - 18]], c, 44, true);
    // haunch + body (upright, sitting on the rump)
    p.ell(182, 800, 104, 112, FUR, OL, 0, 360, -0.25);
    p.ell(262, 706, 138, 150, FUR, OL, 0, 360, 0.22);
    p.clip([[130, 560], [410, 560], [410, 900], [130, 900]], () => { p.ell(205, 640, 70, 96, FUR_D, 0, 0, 360, 0.3); });
    // chest fluff + near front leg (from the chest down to the boards)
    p.ell(344, 716, 84, 106, FUR_L, 0, 0, 360, 0.1);
    p.line([[332, 742], [352, 860], [352, sole - 20]], FUR, 46, true);
    p.ell(364, sole - 16, 42, 24, CREAM, 9);
    p.ell(296, sole - 14, 38, 22, CREAM, 9);
    // collar
    p.line([[300, 596], [372, 648]], "#c9483c", 30);
    p.dot(360, 664, 15, "#f2c84b");
  } else {
    // ---- standing / trotting dog: tail, far legs, body, near legs, neck, head ----
    const tb: [number, number] = [140, 640];
    const tp = (pt: [number, number]) => rotAbout([pt[0], pt[1]], wag, tb);
    p.line([tp(tb), tp([92, 560]), tp([104, 470]), tp([152, 452])], FUR, 48, true);
    p.dot(...tp([152, 452]), 27, CREAM);
    const leg = (x: number, offs: number, col: string, front: boolean) => {
      const a = two * (phase + offs), sw = run * (front ? 60 : 50) * Math.sin(a), lift = run * Math.max(0, Math.cos(a)) * 58;
      const y0 = 690, kx = x + sw * 0.35, ky = (y0 + sole) / 2 - lift * 0.3, px = x + sw, py = sole - 16 - lift;
      p.line([[x, y0], [kx, ky], [px, py]], col, 46, true);
      p.ell(px + 12, py + 4, 40, 24, CREAM, 9);
    };
    leg(212, 0.5, FUR_D, false); leg(392, 0.0, FUR_D, true);
    p.ell(255, 636, 152, 94, FUR, OL, 0, 360, -0.06);
    p.clip([[110, 548], [400, 548], [400, 730], [110, 730]], () => { p.ell(212, 606, 66, 46, FUR_D, 0, 0, 360, -0.2); });
    p.ell(346, 676, 76, 80, FUR_L, 0, 0, 360, 0.1);
    p.ell(172, 678, 76, 80, FUR, 0, 0, 360, 0.2);
    leg(166, 0.0, FUR, false); leg(338, 0.5, FUR, true);
    // collar + tag
    p.line([[330, 566], [388, 604]], "#c9483c", 30);
    p.dot(378, 620, 15, "#f2c84b");
  }
  // ---- head (same for both poses): bobs / tilts about the neck ----
  const hx = pose === "sit" ? 432 : 436, hy = pose === "sit" ? 474 : 442, hc: [number, number] = [hx - 30, hy + 86];
  const Hp = (pt: [number, number]) => rotAbout(pt, tilt, hc);
  const hp = (x: number, y: number) => Hp([hx + x, hy + y]);
  // far ear
  p.poly([hp(28, -78), hp(86, -44), hp(74, 36), hp(36, -4)], FUR_D, OL);
  // neck (thick, ink-rimmed) then head
  p.line([Hp([hx - 92, hy + 100]), hp(-30, 44)], FUR, 108, true);
  p.ell(hx, hy, 96, 90, FUR, OL, 0, 360, tilt * 0.15);
  // muzzle, nose, mouth / tongue
  const mz = Hp([hx + 66, hy + 46]);
  p.ell(mz[0], mz[1], 66, 44, CREAM, 9, 0, 360, tilt * 0.15 + 0.1);
  const ns = Hp([hx + 112, hy + 22]);
  p.ell(ns[0], ns[1], 26, 20, INK, 0, 0, 360, tilt * 0.15);
  p.dot(ns[0] - 8, ns[1] - 7, 6, "#8a7a86");
  const mo = Hp([hx + 84, hy + 62]);
  if (bark > 0.25) p.ell(mo[0] + 6, mo[1] + 26, 24, 32 * Math.min(1, bark + 0.2), TONGUE, 7, 0, 360, 0.3);
  p.stroke([Hp([hx + 40, hy + 68]), Hp([hx + 70, hy + 76]), Hp([hx + 96, hy + 68])], 8);
  // near ear (floppy, in front of the head)
  p.poly([hp(-26, -76), hp(-70, -28), hp(-64, 78), hp(-6, 44)], FUR_D, OL);
  // eye + brow
  const ey = Hp([hx + 38, hy - 16 + 6 * look]);
  p.ell(ey[0], ey[1], 22, 25, "#ffffff", 6);
  p.dot(ey[0] + 6, ey[1] + 2, 11, INK); p.dot(ey[0] + 10, ey[1] - 4, 4, "#ffffff");
  p.dot(...Hp([hx + 34, hy - 56]), 9, FUR_D);
};

// ---------------- the gull: white harbour gull, wings flapping, beak open when squawking (500 x 360) ----------------
export const drawGull = (p: Pen, flap: number, squawk: number) => {
  const WH = "#f8f6ee", SH = "#cdd8ea", TIP = "#3d4458", BK = "#f3a63a";
  // wings: far wing goes right, near wing left; flap 0 = raised, 1 = swept down
  const wf: [number, number][] = [[276, 190], [340, 132 + 66 * flap], [462, 86 + 132 * flap]];
  const wn: [number, number][] = [[232, 194], [156, 128 + 62 * flap], [30, 96 + 136 * flap]];
  p.line(wf, WH, 46, true); p.line(wn, WH, 46, true);
  p.line([wf[1], wf[2]], TIP, 24, true); p.line([wn[1], wn[2]], TIP, 24, true);
  // tail
  p.poly([[190, 200], [96, 180], [104, 232], [196, 226]], WH, 8);
  // body + belly shade
  p.ell(252, 206, 92, 48, WH, 9, 0, 360, -0.06);
  p.ell(250, 232, 62, 20, SH, 0, 0, 360, -0.06);
  // head + neck
  p.ell(336, 176, 42, 38, WH, 9);
  // beak: open (two mandibles) or closed
  if (squawk > 0.2) {
    p.poly([[368, 164], [438, 148], [374, 186]], BK, 7);
    p.poly([[368, 192], [430, 216], [372, 208]], BK, 7);
  } else p.poly([[368, 170], [436, 194], [368, 200]], BK, 7);
  p.dot(350, 168, 6, INK);
  p.stroke([[330, 142], [356, 136]], 6);
};

// ---------------- light + placement helpers ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: LightName = "day";
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};
type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = ((who.i * 5 + 3) % 7) + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, mirror, tierKey: `${w}`, size: [w, h, k], draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)) };
};
const dogPlace = (cam: CamInfo, x: number, y: number, z: number, o: DogOpts, scale = DOG_SCALE, mirror = false): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.9, z));
  const [w, h, k] = tier(d * 2);
  const o2: DogOpts = { ...o, wag: q(o.wag ?? 0, 30), phase: q(o.phase ?? 0, 40), bark: q(o.bark ?? 0, 20), run: q(o.run ?? 0, 20), tilt: q(o.tilt ?? 0, 30) };
  return { key: `D|${fkey(o2)}`, x, y, z, scale, mirror, size: [w, h, k], draw: (p) => drawDog(p, o2) };
};

const CONTACT: Record<LightName, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], space: [0.2, 0.22, 0.4] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.2, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const addGull = (out: Stage, x: number, y: number, z: number, s: number, t: number, seed: number, sq = 0) => {
  const fl = q((Math.sin(t * 7.2 + seed * 1.7) + 1) / 2, 12);
  const sqk = sq ? Math.round((0.5 + 0.5 * Math.sin(t * 11 + seed)) * 2) : 0;
  out.fx.push({ key: `gull|${fl}|${sqk}`, cw: 500, ch: 360, draw: (p) => drawGull(p, fl, sqk), x, y, z, w: s, h: s * 0.72, rot: -0.12 + 0.24 * Math.sin(t * 1.3 + seed) });
};
const addRing = (out: Stage, x: number, y: number, z: number, w: number, u: number) => {
  const uq = q(u, 30);
  out.fx.push({ key: `ring${uq}`, cw: 600, ch: 600, draw: (p) => fxRing(p, uq), x, y: y + 0.03, z, w, h: w, flat: true });
};

// ---------------- choreography (timed to voice/words.json, frames at 30 fps) ----------------
const TY = TERRACE.y;
const T_GP: V3 = [16.42, TY, -27.55], T_KD: V3 = [17.24, TY, -27.08], T_DG: V3 = [17.98, TY, -27.40];
const W_GP: Who = { i: 11, o: GRANDPA, okey: "gp" }, W_KD: Who = { i: 12, o: KID, okey: "kid" };
const KID_SCALE = 0.76;

/** someone (or the dog) on the hill path at parameter u + du */
const pathWalker = (cam: CamInfo, out: Stage, u: number, du: number, W: Who, scale: number,
  o: { moving: boolean; dist: number; blink: number | boolean; exprRun: Expr; exprStop: Expr; dog?: boolean }) => {
  const [px, py, pz] = hillPathAt(u + du);
  const [ax, , az] = hillPathAt(u + du - 0.012), [bx2, , bz2] = hillPathAt(u + du + 0.012);
  const tx = bx2 - ax, tz = bz2 - az, tl = Math.hypot(tx, tz) || 1;
  const v = viewOf(cam, px, pz, tx / tl, tz / tl);
  if (o.dog) {
    out.places.push(dogPlace(cam, px, py + 0.02, pz, { phase: (o.dist / 0.95) % 1, run: o.moving ? 1 : 0, wag: 0.4 * Math.sin(t2(o.dist)), bark: o.moving ? 0.6 : 0.1 }, scale, v.mirror));
    blob(out, px, py, pz, 0.5);
    return;
  }
  const expr = o.moving ? o.exprRun : o.exprStop;
  out.places.push(person(cam, W, px, py + 0.04, pz, v, { expr, blink: o.blink },
    { mode: o.moving ? "march" : "stand", phase: (o.dist / 2.0) % 1, expr, stomp: 0.85, stride: Math.max(0.3, v.fs * 1.25), blink: o.blink }, scale));
  blob(out, px, py, pz, scale);
};
const t2 = (d: number) => d * 9 + 1;

/** grandpa, kid and dog on the lookout terrace, acting one of the beats */
const terrace = (cam: CamInfo, id: number, f: number, t: number, out: Stage, mode: "plenty" | "tick" | "relief" | "unlucky" | "call" | "final") => {
  const FR = { side: false, mirror: false };
  let gp: FrontOpts, kd: FrontOpts, dg: DogOpts;
  let gHop = 0, kHop = 0, dHop = 0;
  if (mode === "plenty") {
    const waving = f >= 482 && f < 502;
    gp = { expr: f < 478 ? "neutral" : f < 502 ? "grin" : "smile", look: f >= 477 && f < 512 ? 1 : 0, tilt: waving ? 3 : 0,
      wave: waving ? q(0.5 + 0.45 * Math.sin(t * 9), 12) : undefined, headTilt: waving ? -5 : 0, blink: lidAt(t, 11) };
    kd = { expr: f < 484 ? "neutral" : f < 514 ? "grin" : "smile_closed", look: f >= 484 ? -1 : 0, tilt: f < 484 ? 6 : 0, headTilt: f < 484 ? 7 : 0, blink: lidAt(t, 12) };
    dg = { pose: "sit", wag: 0.42 * Math.sin(t * 10), bark: f >= 484 && f < 496 ? 1 : 0, tilt: -0.06 + (f >= 484 && f < 496 ? 0.12 * Math.sin(t * 16) : 0) };
  } else if (mode === "tick") {
    const up = f >= 800;
    gp = { expr: f < 792 ? "smile_closed" : f < 814 ? "nervous" : "shock", look: 0, blink: lidAt(t, 11), tilt: up ? -2 : 0 };
    kd = { expr: f < 796 ? "grin" : "shock", look: 0, blink: up ? 0 : lidAt(t, 12) };
    kHop = up ? Math.max(0, Math.sin((f - 798) * 0.5)) * 0.22 : 0;
    dg = { pose: up ? "stand" : "sit", wag: 0.3 * Math.sin(t * 8), bark: f >= 800 && f < 820 ? 1 : 0 };
  } else if (mode === "relief") {
    const wiping = f >= 877 && f < 899;
    gp = { expr: f < 877 ? "nervous" : f < 900 ? "relief_open" : f < 912 ? "relief" : "grin", look: 0, tilt: wiping ? -2 : 0,
      wave: wiping ? q(0.62 + 0.3 * Math.sin(t * 9), 12) : undefined, headTilt: wiping ? -6 : 0, blink: lidAt(t, 11) };
    kd = { expr: f < 888 ? "nervous" : f < 902 ? "grin" : "laugh", look: f >= 882 && f < 906 ? -1 : 0, blink: f >= 902 ? 0 : lidAt(t, 12) };
    kHop = (f >= 890 && f < 898) || (f >= 904 && f < 913) ? Math.abs(Math.sin((f - 890) * 0.55)) * 0.24 : 0;
    dg = { pose: f < 890 ? "sit" : "stand", wag: 0.55 * Math.sin(t * 13), bark: f >= 892 && f < 903 ? 1 : 0, run: f >= 890 && f < 906 ? 0.4 : 0, phase: (f - 890) * 0.05 };
    dHop = f >= 892 && f < 902 ? Math.abs(Math.sin((f - 892) * 0.6)) * 0.16 : 0;
  } else if (mode === "unlucky") {
    gp = { expr: f < 948 ? "nervous" : "shock", look: 0, blink: f < 948 ? lidAt(t, 11) : 0, tilt: f >= 966 ? -3 : 0 };
    kd = { expr: f < 950 ? "nervous" : "shock", look: 0, blink: f < 950 ? lidAt(t, 12) : 0 };
    kHop = f >= 967 && f < 977 ? Math.abs(Math.sin((f - 967) * 0.6)) * 0.18 : 0;
    dg = { pose: "stand", wag: 0.14 * Math.sin(t * 16), bark: f >= 952 ? 1 : 0, phase: (f - 930) * 0.06, run: 0.25 };
  } else if (mode === "call") {
    gp = { expr: "smile", look: 0, wave: q(0.45 + 0.4 * Math.sin(t * 7), 12), blink: lidAt(t, 11) };
    kd = { expr: "grin", look: 0, blink: lidAt(t, 12) };
    kHop = f >= 1951 && f < 1962 ? Math.abs(Math.sin((f - 1951) * 0.55)) * 0.2 : 0;
    dg = { pose: "sit", wag: 0.5 * Math.sin(t * 11), bark: 0, tilt: 0.05 * Math.sin(t * 3) };
  } else {
    const panic = f >= 2049;
    gp = { expr: f < 2049 ? "smile_closed" : "shock", look: 0, wave: panic ? q(0.72 + 0.42 * Math.sin(t * 17), 12) : undefined,
      blink: panic ? 0 : lidAt(t, 11), tilt: panic ? 2.5 * Math.sin(t * 13) : 0 };
    kd = { expr: f < 2048 ? "grin" : "shock", look: 0, blink: f < 2048 ? lidAt(t, 12) : 0 };
    kHop = panic ? Math.abs(Math.sin((f - 2049) * 0.42)) * 0.3 * Math.min(1, (f - 2049) / 8) : 0;
    dg = { pose: "stand", wag: panic ? 0.75 * Math.sin(t * 18) : 0.35 * Math.sin(t * 10), bark: panic ? 1 : 0, run: panic ? 0.5 : 0, phase: (f - 2048) * 0.07 };
    dHop = panic ? Math.abs(Math.sin((f - 2049) * 0.5)) * 0.2 : 0;
  }
  out.places.push(person(cam, W_GP, T_GP[0], T_GP[1], T_GP[2], FR, gp, {}));
  blob(out, T_GP[0], T_GP[1], T_GP[2]);
  out.places.push(person(cam, W_KD, T_KD[0], T_KD[1] + kHop, T_KD[2], FR, kd, {}, KID_SCALE));
  blob(out, T_KD[0], T_KD[1], T_KD[2], KID_SCALE, kHop > 0 ? 0.5 : 1);
  out.places.push(dogPlace(cam, T_DG[0], T_DG[1] + dHop, T_DG[2], dg));
  blob(out, T_DG[0], T_DG[1], T_DG[2], 0.5, dHop > 0 ? 0.5 : 1);
  // bark puffs by the dog's head on the loud beats
  if (dg.bark && dg.bark > 0.5 && f > 0 && (mode === "relief" || mode === "tick" || mode === "final") && id !== 24) {
    const u = ((f % 9) / 9);
    out.fx.push({ key: `puff${q(u, 20)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(u, 20)), x: T_DG[0] + 0.42, y: T_DG[1] + 0.78 + 0.2 * u, z: T_DG[2] + 0.1, w: 0.5, h: 0.5 });
  }
};

/** everything with a face (or a wing) in shot `id` at frame f */
export const stage = (id: number, f: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  SUN.copy(cam.sun).normalize();
  const FR = { side: false, mirror: false };

  if (id === 1) {
    // hook: calm bay, gulls, and a single drop ringing the water
    addGull(out, -4 + 0.02 * f, 19.5, -6, 1.9, t, 1); addGull(out, 9 - 0.025 * f, 25, -12, 1.7, t, 2); addGull(out, 15 + 0.02 * f, 15.5, 7, 1.4, t, 3);
    for (let k = 0; k < 3; k++) { const u = (f - 16 - k * 17) / 62; if (u > 0 && u < 1) addRing(out, -2.4, 0, 16.5, 4.5 + 14 * u, u); }
    return out;
  }

  if (id === 2) {
    // quiet morning stroll along the sunny quay, heading screen-left; kid hops on "walk uphill" (294-314)
    const xc = 4.35 - 1.05 * ((f - 106) / FPS), d = 0.035 * (f - 106), ph = d / 1.6;
    const up = f >= 288 && f < 322;
    const gx = xc + 0.24, gz = 1.12, gv = viewOf(cam, gx, gz, -1, 0);
    const gpE: Expr = f > 300 ? "smile_closed" : "smile";
    out.places.push(person(cam, W_GP, gx, D0, gz, gv, { expr: gpE }, { mode: "march", phase: ph, expr: gpE, stomp: 0.55, stride: gv.fs, blink: lidAt(t, 11) }));
    blob(out, gx, D0, gz);
    const kx = xc - 0.50, kz = 1.0, kv = viewOf(cam, kx, kz, -1, 0);
    const kHop = up ? Math.abs(Math.sin((f - 288) * 0.36)) * 0.26 * Math.min(1, (f - 288) / 6) : 0;
    const kE: Expr = f >= 292 ? "laugh" : "grin";
    out.places.push(person(cam, W_KD, kx, D0 + kHop, kz, kv, { expr: kE }, { mode: "march", phase: ph, expr: kE, stomp: 0.6, stride: kv.fs, blink: kHop > 0 ? 0 : lidAt(t, 12) }, KID_SCALE));
    blob(out, kx, D0, kz, KID_SCALE, kHop > 0 ? 0.5 : 1);
    const dx2 = xc - 1.24, dz2 = 0.86;
    out.places.push(dogPlace(cam, dx2, D0, dz2, { phase: (d / 0.95) % 1, run: 1, wag: 0.42 * Math.sin(t * 13), bark: f >= 205 && f < 240 ? 0.8 : 0 }, DOG_SCALE, true));
    blob(out, dx2, D0, dz2, 0.5);
    addGull(out, xc - 3.4 + 0.02 * (f - 106), 6.6, 6.5, 1.25, t, 4); addGull(out, xc + 2.8 - 0.015 * (f - 106), 8.2, 2.0, 1.05, t, 5);
    addGull(out, xc - 6.4 + 0.02 * (f - 106), 9.6, -4.5, 1.0, t, 6);
    return out;
  }

  if (id === 3) {
    // wide harbor: the trio + dog are tiny, climbing the first stretch of the path
    const u = 0.10 + 0.0006 * (f - 240), d = (u - 0.10) * PATH_LEN;
    const o = { moving: true, dist: d, blink: 0, exprRun: "smile" as Expr, exprStop: "smile" as Expr };
    pathWalker(cam, out, u, 0.018, W_KD, KID_SCALE, { ...o, exprRun: "laugh", blink: lidAt(t, 12) });
    pathWalker(cam, out, u, 0.0, W_GP, 1, { ...o, blink: lidAt(t, 11) });
    pathWalker(cam, out, u, -0.012, { i: 0, o: GRANDPA, okey: "dg" }, 1, { ...o, dog: true });
    addGull(out, 1 + 0.03 * (f - 240), 29, -18, 1.9, t, 7); addGull(out, 17 - 0.02 * (f - 240), 36, -27, 1.7, t, 8); addGull(out, -11, 23, 2, 1.4, t, 9);
    return out;
  }

  if (id === 4) {
    // quay close: "Grab the kid. Grab the dog. Head for the hill." (328-347, 358-381, 391)
    const uK = smooth((f - 334) / 12), uD = smooth((f - 362) / 12);
    const kx = 0.98 - 0.4 * uK, dx4 = -1.06 + 0.46 * uD, gx = -0.14;
    // grandpa
    const tilt = 9 * smooth((f - 326) / 5) * (1 - smooth((f - 350) / 4)) - 9 * smooth((f - 354) / 5) * (1 - smooth((f - 383) / 4));
    const gpE: Expr = f < 327 ? "neutral" : f < 353 ? "shock" : f < 384 ? "stern" : "grin";
    const wave = f >= 327 && f < 353 ? q(0.55 + 0.45 * Math.sin(t * 16), 10) : f >= 355 && f < 384 ? -0.75 : undefined;
    const gp: FrontOpts = { expr: gpE, look: f >= 326 && f < 351 ? 1 : f >= 354 && f < 385 ? -1 : 0, tilt, wave, blink: lidAt(t, 11) };
    out.places.push(person(cam, W_GP, gx, D0, 1.12, FR, gp, {}));
    blob(out, gx, D0, 1.12);
    // kid (hops on "kid", leans toward grandpa)
    const kHop = f >= 335 && f < 353 ? Math.abs(Math.sin((f - 335) * 0.55)) * 0.34 : 0;
    const kdE: Expr = f < 334 ? "neutral" : f < 353 ? "laugh" : "grin";
    const kd: FrontOpts = { expr: kdE, look: f >= 352 && f < 388 ? -1 : 0, tilt: f >= 334 && f < 354 ? -7 : 0, blink: kHop > 0 ? 0 : lidAt(t, 12) };
    out.places.push(person(cam, W_KD, kx, D0 + kHop, 0.96, FR, kd, {}, KID_SCALE));
    blob(out, kx, D0, 0.96, KID_SCALE, kHop > 0 ? 0.5 : 1);
    // dog (barks and bounces on "dog")
    const dHop = f >= 362 && f < 382 ? Math.abs(Math.sin((f - 362) * 0.52)) * 0.3 : 0;
    {
      const dgOpts: DogOpts = { pose: f >= 383 ? "sit" : "stand", phase: (f - 360) * 0.06, run: f >= 360 && f < 382 ? 1 : 0,
        wag: 0.5 * Math.sin(t * 14), bark: f >= 363 && f < 381 ? 1 : 0, tilt: f >= 363 && f < 381 ? 0.1 * Math.sin(t * 18) : 0 };
      out.places.push(dogPlace(cam, dx4, D0 + dHop, 0.92, dgOpts));
      blob(out, dx4, D0, 0.92, 0.5, dHop > 0 ? 0.5 : 1);
    }
    if (f >= 363 && f < 381) {
      const u = ((f - 363) % 9) / 9;
      out.fx.push({ key: `puff${q(u, 20)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(u, 20)), x: dx4 + 0.5, y: D0 + 0.85 + 0.2 * u, z: 1.0, w: 0.55, h: 0.55 });
    }
    return out;
  }

  if (id === 5) {
    // low wide: the three dash up the hill path, slow on "forty meters high" (430-459)
    let d = 0;
    for (let k = 391; k < f; k++) d += (3.5 * (1 - smooth((k - 428) / 20))) / FPS;
    const spd = 3.5 * (1 - smooth((f - 428) / 20)), moving = spd > 0.5;
    const u = 0.03 + d / PATH_LEN;
    pathWalker(cam, out, u, 0.086, { i: 0, o: GRANDPA, okey: "dg" }, 1, { moving, dist: d, blink: 0, exprRun: "shock", exprStop: "shock", dog: true });
    pathWalker(cam, out, u, 0.044, W_KD, KID_SCALE, { moving, dist: d, blink: moving ? 0 : lidAt(t, 12), exprRun: "laugh", exprStop: "nervous" });
    pathWalker(cam, out, u, 0.0, W_GP, 1, { moving, dist: d, blink: moving ? 0 : lidAt(t, 11), exprRun: "shock", exprStop: "nervous" });
    return out;
  }

  if (id === 6) { terrace(cam, id, f, t, out, "plenty"); return out; }
  if (id === 9) { terrace(cam, id, f, t, out, "tick"); return out; }
  if (id === 10) { terrace(cam, id, f, t, out, "relief"); return out; }
  if (id === 11) { terrace(cam, id, f, t, out, "unlucky"); return out; }

  if (id === 16) {
    // boats can't outrun it: splash + spray when the swell folds over the fishing boat (hit 1253-1261)
    const u = (f - 1254) / 14;
    if (u > 0 && u < 1) {
      out.fx.push({ key: `splashB${q(u, 30)}`, cw: 800, ch: 800, draw: (p) => fxSplash(p, q(u, 30)), x: OCEAN_X + 1.3, y: 0.6, z: -0.2, w: 8.5, h: 8.5 });
    }
    return out;
  }
  if (id === 17) {
    const u = (f - 1303) / 16;
    if (u > 0 && u < 1) {
      const p = planeAt(f), uq = q(u, 30);
      out.fx.push({ key: `splashP${uq}`, cw: 800, ch: 800, draw: (p2) => fxSplash(p2, uq), x: OCEAN_X + p.x + 0.1, y: p.y - 0.9, z: p.z - 0.2, w: 11.5, h: 11.5 });
      out.fx.push({ key: `burstP${uq}`, cw: 500, ch: 500, draw: (p2) => fxBurst(p2, uq, "#ffffff"), x: OCEAN_X + p.x - 0.4, y: p.y + 0.5, z: p.z + 0.3, w: 3.6, h: 3.6 });
    }
    return out;
  }

  if (id === 22) {
    // callback: that quiet morning on the quay ("remember" 1819, "coast" 1859-1872)
    const gest = f >= 1857 && f < 1877;
    const gp: FrontOpts = { expr: f < 1834 ? "smile_closed" : f < 1858 ? "smile" : "grin", look: gest ? 1 : 0, wave: gest ? q(0.62 + 0.36 * Math.sin(t * 6.5), 12) : undefined, blink: lidAt(t, 11), tilt: gest ? 2 : 0 };
    out.places.push(person(cam, W_GP, 0.0 + 0.25 * Math.sin((f - 1805) * 0.03), D0, 1.12, FR, gp, {}));
    blob(out, 0.0, D0, 1.12);
    const kHop = (f >= 1844 && f < 1852) || (f >= 1861 && f < 1870) ? Math.abs(Math.sin((f - 1844) * 0.55)) * 0.22 : 0;
    const kd: FrontOpts = { expr: f < 1858 ? "grin" : "laugh", look: f >= 1844 && f < 1856 ? -1 : 0, wave: gest ? q(0.55 + 0.35 * Math.sin(t * 7 + 1), 12) : undefined, blink: kHop > 0 ? 0 : lidAt(t, 12) };
    out.places.push(person(cam, W_KD, 0.66, D0 + kHop, 0.95, FR, kd, {}, KID_SCALE));
    blob(out, 0.66, D0, 0.95, KID_SCALE, kHop > 0 ? 0.5 : 1);
    out.places.push(dogPlace(cam, -0.7, D0, 0.92, { pose: "sit", wag: 0.55 * Math.sin(t * 12), bark: (f >= 1846 && f < 1854) || (f >= 1859 && f < 1866) ? 1 : 0 }, DOG_SCALE));
    blob(out, -0.7, D0, 0.92, 0.5);
    addGull(out, 3.2 + 0.025 * (f - 1805), 7.2, 6.5, 1.2, t, 21); addGull(out, -2.8 - 0.02 * (f - 1805), 8.6, 2.6, 1.05, t, 22);
    return out;
  }

  if (id === 23) {
    // low over the flat sea, loud gulls wheeling right in front of the lens
    const u = f - 1880;
    addGull(out, -0.15 + 0.02 * u, 6.9, 15.0, 1.3, t, 31, 1);
    addGull(out, -1.95 - 0.012 * u, 5.55, 10.5, 1.05, t, 32, 0);
    addGull(out, 1.15 - 0.015 * u, 6.25, 7.5, 1.0, t, 33, 1);
    addGull(out, -1.2 + 0.02 * u, 5.05, 1.0, 0.95, t, 34, 0);
    addGull(out, -3.1 + 0.03 * u, 7.9, 4.0, 0.9, t, 35, 1);
    return out;
  }

  if (id === 24) { terrace(cam, id, f, t, out, "call"); addGull(out, 3.5 + 0.03 * (f - 1930), 24, -10, 1.9, t, 41); addGull(out, 14 - 0.03 * (f - 1930), 33, -4, 1.7, t, 42); addGull(out, -1.5, 15, 3, 1.3, t, 43); return out; }

  if (id === 26) {
    terrace(cam, id, f, t, out, "final");
    addGull(out, -6 + 0.04 * (f - 2020), 24, 2, 1.8, t, 51, 1); addGull(out, 9 - 0.03 * (f - 2020), 31, -8, 1.7, t, 52, 1); addGull(out, 2, 38, -16, 1.5, t, 53, 0);
    return out;
  }
  return out;
};

export { FPS };
export const TIPS: V3[] = [T_GP, T_KD, T_DG];

