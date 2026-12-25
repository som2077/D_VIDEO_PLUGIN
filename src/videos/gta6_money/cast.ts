// Cast pooling & per-shot choreography synced frame-exact to story.ts landmarks.
import * as THREE from "three";
import {
  Pen, bodyFront, PLAYER, CLERK,
  fxCashBills, fxPlusCash, fxMissionSign, fxContact, fxShadow, FrontOpts, Outfit,
} from "./toon";
import {
  FPS, STORE_ORIG, TRUCK_ORIG, CHASE_ORIG, BLVD_ORIG, SHOTS,
  T_SKIP_MISSION, T_REGISTER_GRAB, T_PAST_850, T_TRUCK_HIT, T_DOUBLED, T_LAST_RUN, T_BUZZER, clamp01, smooth,
} from "./story";
import { LightName } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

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
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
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
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 60) => Math.round(v * n) / n;
const tmp = new THREE.Vector3();
const tier = (d: number): [number, number, number] =>
  d < 3.4 ? [1500, 2500, 2.5] : d < 7.0 ? [960, 1600, 1.6] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, freeze = false) => {
  if (freeze) return 0; const f = Math.round(t * FPS); let s = Math.round(-50 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) { const k = f - s; if (k >= 0 && k < 4) return LID[k]; s += Math.round(24 + 54 * hh(i * 31 + n, 13)); }
  return 0;
};
const light2D = (sun: THREE.Vector3, right: THREE.Vector3) =>
  Math.round(Math.atan2(-sun.y, sun.dot(right)) / (Math.PI / 4)) * (Math.PI / 4);
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const person = (cam: CamInfo, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.1, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam.sun, cam.right), seed: okey.length * 7 + 3 };
  return { key: `F|${okey}|${fkey(f2)}`, x, y, z, scale, size: [w, h, k], draw: (p) => bodyFront(p, o, f2) };
};
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, _lname: LightName, sun: THREE.Vector3, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(sun.x, sun.z) || 1, ox = -sun.x / hl, oz = -sun.z / hl, rot = Math.atan2(-ox, -oz);
  const el = Math.asin(Math.min(0.99, Math.max(0.1, sun.y)));
  const len = Math.min(2.0, Math.max(0.5, 1.4 / Math.tan(el))) * sc, h = len + 0.5 * sc, c = 0.3 * h;
  const tc = hexOf([0.34, 0.34, 0.48], 1);
  out.fx.push({ key: `blob|sh|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.68 * sc, h, flat: true, rot });
};

export const stage = (id: number, f: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const lname = SHOTS[id - 1].light;

  // ---- SHOT 1: Rapid montage hook (Store -> Armored Truck -> Ocean Blvd) ----
  if (id === 1) {
    if (f < 45) {
      const [sx, sy, sz] = STORE_ORIG;
      out.places.push(person(cam, PLAYER, "p1s", sx + 0.1, sy, sz - 0.1, { mode: "grab", expr: "intense", blink: 0 }));
      out.places.push(person(cam, CLERK, "c1s", sx - 0.4, sy, sz + 1.65, { mode: "hands_up", expr: "shock", blink: 0 }));
      out.fx.push({ key: `cash1_${q(t, 15)}`, cw: 300, ch: 360, draw: (p) => fxCashBills(p, q(t, 15)), x: sx - 0.1, y: sy + 1.65, z: sz + 0.3, w: 0.9, h: 1.0, soft: true });
    } else if (f < 95) {
      const [tx, ty, tz] = TRUCK_ORIG;
      out.places.push(person(cam, PLAYER, "p1t", tx - 1.35, ty, tz - 0.55, { mode: "bag", expr: "grin", blink: 0 }));
      blob(out, lname, cam.sun, tx - 1.35, ty, tz - 0.55);
      out.fx.push({ key: `cash1t_${q(t, 15)}`, cw: 300, ch: 360, draw: (p) => fxCashBills(p, q(t, 15)), x: tx - 0.8, y: ty + 1.8, z: tz + 0.1, w: 1.0, h: 1.1, soft: true });
    } else {
      const [bx, by, bz] = BLVD_ORIG;
      const u = clamp01((f - 95) / 91);
      const px = bx - 1.8 + u * 3.8;
      out.places.push(person(cam, PLAYER, "p1b", px, by + 0.12, bz + 0.4, { mode: "run", phase: q((t * 2.4) % 1, 24), expr: "grin", facing: 1 }));
      blob(out, lname, cam.sun, px, by + 0.12, bz + 0.4);
    }
    return out;
  }

  // ---- SHOT 2: Rules — Sprinting past glowing Story Mission marker ("NO STORY MISSIONS") ----
  if (id === 2) {
    const [bx, by, bz] = BLVD_ORIG;
    const u = clamp01((f - 186) / 192);
    const px = bx - 1.6 + u * 4.0;
    out.places.push(person(cam, PLAYER, "p2", px, by + 0.12, bz + 0.15, { mode: "run", phase: q((t * 2.3) % 1, 24), expr: "intense", facing: 1, blink: lidAt(t, 1) }));
    blob(out, lname, cam.sun, px, by + 0.12, bz + 0.15);
    if (t >= T_SKIP_MISSION - 0.4) {
      out.fx.push({ key: "skip_m", cw: 400, ch: 148, draw: fxMissionSign, x: bx - 0.85, y: by + 2.65, z: bz + 1.8, w: 1.28, h: 0.48 });
    }
    return out;
  }

  // ---- SHOT 3: 24/7 Bodega Store & Cash Register Grind ($0 -> $875) ----
  if (id === 3) {
    const [sx, sy, sz] = STORE_ORIG;
    const grab = t >= T_REGISTER_GRAB;
    out.places.push(person(cam, CLERK, "clerk3", sx - 0.45, sy, sz + 1.65, { mode: "hands_up", expr: "shock", blink: lidAt(t, 2) }));
    out.places.push(person(cam, PLAYER, "p3", sx + 0.15, sy, sz - 0.15, {
      mode: grab ? "grab" : "run", phase: grab ? 0 : q((t * 2.1) % 1, 24),
      expr: t >= T_PAST_850 ? "squint" : "intense", blink: lidAt(t, 1),
    }));
    blob(out, lname, cam.sun, sx + 0.15, sy, sz - 0.15);
    if (grab) {
      out.fx.push({ key: `bills3_${q(t % 1, 18)}`, cw: 300, ch: 360, draw: (p) => fxCashBills(p, q(t, 18)), x: sx - 0.15, y: sy + 1.55, z: sz + 0.45, w: 0.9, h: 1.0, soft: true });
      out.fx.push({ key: "pop3", cw: 300, ch: 140, draw: (p) => fxPlusCash(p, "+$225"), x: sx - 0.25, y: sy + 2.05, z: sz + 0.2, w: 0.85, h: 0.40 });
    }
    return out;
  }

  // ---- SHOT 4: Armored Truck Hits ($1,920 -> $3,950 doubled!) ----
  if (id === 4) {
    const [tx, ty, tz] = TRUCK_ORIG;
    const hit = t >= T_TRUCK_HIT;
    const px = tx - 1.35;
    out.places.push(person(cam, PLAYER, "p4", px, ty, tz - 0.55, {
      mode: hit ? "bag" : "grab",
      expr: t >= T_DOUBLED ? "grin" : "intense",
      blink: lidAt(t, 1),
    }));
    blob(out, lname, cam.sun, px, ty, tz - 0.55);
    if (hit) {
      out.fx.push({ key: `bills4_${q(t % 1, 18)}`, cw: 300, ch: 360, draw: (p) => fxCashBills(p, q(t, 18)), x: tx - 0.85, y: ty + 1.75, z: tz + 0.1, w: 1.1, h: 1.2, soft: true });
      out.fx.push({ key: "pop4", cw: 300, ch: 140, draw: (p) => fxPlusCash(p, "+$2,030", "#ffd23f"), x: tx - 1.15, y: ty + 2.30, z: tz - 0.2, w: 1.05, h: 0.48 });
    }
    return out;
  }

  // ---- SHOT 5: 3-Star Police Chase (driver visible/cars weaving on causeway in world.ts) ----
  if (id === 5) return out;

  // ---- SHOT 6: Final 10-Min Quick Run -> 00:00 Buzzer -> $4,850 Locked-in CTA ----
  if (id === 6) {
    const [bx, by, bz] = BLVD_ORIG;
    const done = t >= T_BUZZER;
    const u = smooth((t - T_LAST_RUN) / 3.2);
    const px = done ? bx + 0.1 : bx - 2.2 + u * 2.3;
    out.places.push(person(cam, PLAYER, "p6", px, by + 0.12, bz + 0.45, {
      mode: done ? "bag" : "run",
      phase: done ? 0 : q((t * 2.3) % 1, 24),
      expr: done ? "grin" : "intense",
      facing: 1,
      blink: lidAt(t, 1),
    }));
    blob(out, lname, cam.sun, px, by + 0.12, bz + 0.45);
    if (done) {
      out.fx.push({ key: "pop6", cw: 300, ch: 140, draw: (p) => fxPlusCash(p, "$4,850 ✓"), x: px, y: by + 2.15, z: bz + 0.4, w: 1.02, h: 0.46 });
    }
    return out;
  }

  return out;
};
