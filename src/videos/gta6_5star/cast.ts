// Cast pooling & per-shot choreography for GTA 6 5-Star Survival Experiment.
import * as THREE from "three";
import { Pen, bodyFront, DRIVER, OFFICER, SWAT, fxSparks, fxSmoke, fxContact, fxShadow, FrontOpts, Outfit } from "./toon";
import { FPS, BRIDGE_ORIG, DEADEND_ORIG, SHOTS, T_SPIKE_HIT, T_SWAP_JUMP, T_CAR2_LAUNCH, T_RAM_IMPACT, T_CRASH, clamp01, smooth } from "./story";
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
const blob = (out: Stage, lname: LightName, sun: THREE.Vector3, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(sun.x, sun.z) || 1, ox = -sun.x / hl, oz = -sun.z / hl, rot = Math.atan2(-ox, -oz);
  const el = Math.asin(Math.min(0.99, Math.max(0.1, sun.y)));
  const len = Math.min(2.0, Math.max(0.5, 1.4 / Math.tan(el))) * sc, h = len + 0.5 * sc, c = 0.3 * h;
  const tc = hexOf([0.36, 0.36, 0.48], 1);
  out.fx.push({ key: `blob|sh|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.68 * sc, h, flat: true, rot });
};

export const stage = (id: number, _f: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const lname = SHOTS[id - 1].light;

  // ---- SHOT 1 (Cold-open flash) & SHOT 12 (Boxed-in Finale) ----
  if (id === 1 || id === 12) {
    const [dx, dy, dz] = DEADEND_ORIG;
    // Driver surrendering with hands raised next to wrecked yellow car
    out.places.push(person(cam, DRIVER, "drv_end", dx - 1.35, dy, dz + 5.1, { mode: "surrender", expr: "shock", blink: lidAt(t, 1) }));
    blob(out, lname, cam.sun, dx - 1.35, dy, dz + 5.1);
    // Two Tactical SWAT Officers flanking the boxed-in entrance!
    out.places.push(person(cam, SWAT, "swat_e1", dx - 2.1, dy, dz + 3.4, { mode: "aim", expr: "intense", facing: 1, blink: 0 }));
    out.places.push(person(cam, SWAT, "swat_e2", dx + 2.0, dy, dz + 3.6, { mode: "aim", expr: "intense", facing: -1, blink: 0 }));
    blob(out, lname, cam.sun, dx - 2.1, dy, dz + 3.4);
    blob(out, lname, cam.sun, dx + 2.0, dy, dz + 3.6);
    out.fx.push({ key: `smk_end_${q(t % 1, 15)}`, cw: 300, ch: 300, draw: (p) => fxSmoke(p, q(t, 15)), x: dx, y: dy + 1.45, z: dz + 7.2, w: 1.6, h: 1.6, soft: true });
    if (id === 1 || t < T_CRASH + 1.1) {
      out.fx.push({ key: `spk_end_${q(t % 1, 20)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(t, 20)), x: dx + 0.3, y: dy + 0.75, z: dz + 7.9, w: 1.35, h: 1.35, soft: true });
    }
    return out;
  }

  // ---- SHOT 5: Tactical SWAT Roadblock & Spike Strip Sparks ----
  if (id === 5) {
    out.places.push(person(cam, SWAT, "swat_rb1", -2.6, 0, 82.0, { mode: "aim", expr: "intense", facing: 1, blink: 0 }));
    out.places.push(person(cam, OFFICER, "cop_rb2", 2.8, 0, 82.2, { mode: "aim", expr: "intense", facing: -1, blink: 0 }));
    blob(out, lname, cam.sun, -2.6, 0, 82.0);
    blob(out, lname, cam.sun, 2.8, 0, 82.2);
    if (t >= T_SPIKE_HIT - 0.1) {
      const su = clamp01((t - T_SPIKE_HIT) / 0.8);
      out.fx.push({ key: `spk5_${q(su, 20)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(su, 20)), x: 0.7, y: 0.35, z: 78.6 + su * 8, w: 1.6, h: 1.6, soft: true });
      out.fx.push({ key: `smk5_${q(t % 1, 15)}`, cw: 300, ch: 300, draw: (p) => fxSmoke(p, q(t, 15)), x: -0.7, y: 0.85, z: 79.0 + su * 8, w: 1.8, h: 1.8, soft: true });
    }
    return out;
  }

  // ---- SHOT 6: 30s Car Swap! Driver Leaping out of Smoking Car 1 into Yellow Car 2 ----
  if (id === 6) {
    out.fx.push({ key: `smk6_${q(t % 1, 15)}`, cw: 300, ch: 300, draw: (p) => fxSmoke(p, q(t, 15)), x: -1.4, y: 1.25, z: 113.8, w: 2.0, h: 2.0, soft: true });
    const jumpU = smooth((t - T_SWAP_JUMP) / 1.45);
    const px = -1.2 + jumpU * 3.1;
    const py = Math.sin(jumpU * Math.PI) * 0.95;
    const mode = jumpU > 0.08 && jumpU < 0.90 ? "leap" : "run";
    out.places.push(person(cam, DRIVER, "drv_swap", px, py, 115.6, { mode, phase: q((t * 2.2) % 1, 20), expr: "nervous", tilt: mode === "leap" ? 12 : 6, blink: 0 }));
    blob(out, lname, cam.sun, px, 0, 115.6);
    return out;
  }

  // ---- SHOT 7: Yellow Street Tuner Launching Past Incoming Cruiser ----
  if (id === 7) {
    const u = smooth((t - T_CAR2_LAUNCH) / 1.5);
    out.fx.push({ key: `smk7_${q(t % 1, 15)}`, cw: 300, ch: 300, draw: (p) => fxSmoke(p, q(t, 15)), x: 1.6, y: 0.55, z: 115.0 + u * 8, w: 1.4, h: 1.4, soft: true });
    return out;
  }

  // ---- SHOT 10: Causeway Bridge Armored Truck Ramming Sparks ----
  if (id === 10 && t >= T_RAM_IMPACT - 0.15 && t < T_RAM_IMPACT + 1.5) {
    const bz = -160 - 42 + ((t * 30 - 816) / 150) * 66;
    out.fx.push({ key: `spk10_${q(t % 1, 20)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(t, 20)), x: -161.2, y: 0.75, z: bz, w: 1.8, h: 1.8, soft: true });
    out.fx.push({ key: `spk10b_${q(t % 1, 20)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(t, 20)), x: -158.8, y: 0.75, z: bz, w: 1.8, h: 1.8, soft: true });
  }

  // ---- SHOT 11: Dead-End Crash Sparks ----
  if (id === 11 && t >= T_CRASH - 0.08) {
    const [dx, dy, dz] = DEADEND_ORIG;
    out.fx.push({ key: `spk11_${q(t % 1, 20)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(t, 20)), x: dx + 0.25, y: dy + 0.72, z: dz + 7.9, w: 1.35, h: 1.35, soft: true });
    out.fx.push({ key: `smk11_${q(t % 1, 15)}`, cw: 300, ch: 300, draw: (p) => fxSmoke(p, q(t, 15)), x: dx - 0.2, y: dy + 1.35, z: dz + 7.4, w: 1.7, h: 1.7, soft: true });
  }

  // ---- SHOT 5..12 Roadblock / Officer fallback ----
  if (id === 10) {
    out.places.push(person(cam, SWAT, "swat_br1", BRIDGE_ORIG[0] - 3.0, 0, BRIDGE_ORIG[2] + 45.2, { mode: "aim", expr: "intense", blink: 0 }));
    out.places.push(person(cam, SWAT, "swat_br2", BRIDGE_ORIG[0] + 3.0, 0, BRIDGE_ORIG[2] + 45.2, { mode: "aim", expr: "intense", blink: 0 }));
  }

  return out;
};
