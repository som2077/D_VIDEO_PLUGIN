// Cast pooling & per-shot choreography for Samurai Bomb ("Flying Thunder").
import * as THREE from "three";
import {
  Pen, bodyFront, HERO, CAPTAIN, SAMURAI_CURIOUS, SAMURAI_VARS, GIANT_SAMURAI,
  fxCampfire, fxZzz, fxGoldBubble, fxSwordSnap, fxBoom, fxContact, fxShadow,
  Expr, FrontOpts, Outfit,
} from "./toon";
import {
  FPS, HERO_POS, CAMPFIRE_POS, GATE_ORIG, TENT_ORIG, SHOTS,
  T_ROLL_END, T_TOSS, T_SLEEP, T_DIVE, T_PICKUP, T_SHAKE, T_SWING1, T_SNAP, T_HAMMER_UP, T_BOOM, clamp01, smooth,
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
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw }; this.reqs.push(r); return r;
  }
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
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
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
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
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
  if (freeze) return 0;
  const f = Math.round(t * FPS);
  let s = Math.round(-50 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(24 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const light2D = (sun: THREE.Vector3, right: THREE.Vector3, mirror: boolean) => {
  const sx = sun.dot(right) * (mirror ? -1 : 1), sy = -sun.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const person = (cam: CamInfo, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.1, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam.sun, cam.right, false), seed: okey.length * 7 + 3 };
  return { key: `F|${okey}|${fkey(f2)}`, x, y, z, scale, size: [w, h, k], draw: (p) => bodyFront(p, o, f2) };
};
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, lname: LightName, sun: THREE.Vector3, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(sun.x, sun.z) || 1, ox = -sun.x / hl, oz = -sun.z / hl, rot = Math.atan2(-ox, -oz);
  if (lname === "dawn") {
    const cc = hexOf([0.22, 0.19, 0.30], 1);
    out.fx.push({ key: `blob|ct|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.02, z, w: 0.56 * sc, h: 0.44 * sc, flat: true, rot });
    return;
  }
  const el = Math.asin(Math.min(0.99, Math.max(0.1, sun.y)));
  const len = Math.min(2.0, Math.max(0.5, 1.4 / Math.tan(el))) * sc, h = len + 0.5 * sc, c = 0.3 * h;
  const tc = hexOf([0.32, 0.30, 0.44], 1);
  out.fx.push({ key: `blob|sh|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.68 * sc, h, flat: true, rot });
};

export const stage = (id: number, f: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const lname = SHOTS[id - 1].light;
  const fireU = q((t * 1.4) % 1, 20);

  // Add campfire flame billboard in outdoor camp shots (except Shot 10 boom wash)
  if ([1, 2, 6, 7, 8].includes(id) || (id === 10 && t < T_BOOM)) {
    out.fx.push({ key: `fire_${fireU}`, cw: 500, ch: 500, draw: (p) => fxCampfire(p, fireU), x: CAMPFIRE_POS[0], y: 0.52, z: CAMPFIRE_POS[2], w: 0.95, h: 0.95, soft: true });
  }

  // ---- SHOT 1: Hero rolls iron bomb into camp toward 3 guards around campfire ----
  if (id === 1) {
    out.places.push(person(cam, HERO, "hero", -0.35, 0, -2.0, { mode: "crouch_roll", expr: "squint", blink: lidAt(t, 1) }));
    blob(out, lname, cam.sun, -0.35, 0, -2.0);
    for (const [i, [gx, gz]] of [[-1.1, CAMPFIRE_POS[2] + 0.9], [0.85, CAMPFIRE_POS[2] + 1.1], [1.4, CAMPFIRE_POS[2] - 0.3]].entries()) {
      const shocked = t >= T_ROLL_END - 0.8;
      out.places.push(person(cam, SAMURAI_VARS[i], `g1_${i}`, gx, 0, gz, { mode: "stand", expr: shocked ? "shock" : "calm", blink: lidAt(t, i + 2) }));
      blob(out, lname, cam.sun, gx, 0, gz);
    }
    return out;
  }

  // ---- SHOT 2: Overlook — battlements & distant ranks of samurai ----
  if (id === 2) {
    for (let r = 0; r < 6; r++) {
      for (let c = -2; c <= 2; c++) {
        const sx = c * 3.8 + (r % 2) * 1.6, sz = 10 + r * 6.5;
        out.places.push(person(cam, SAMURAI_VARS[(r + c + 10) % 4], `army_${r}_${c}`, sx, 0, sz,
          { mode: "stand", expr: "neutral", blink: 0 }));
      }
    }
    return out;
  }

  // ---- SHOT 3: Captain's Tent — Defender presents bomb; Captain tosses it back ----
  if (id === 3) {
    const [tx, ty, tz] = TENT_ORIG;
    const tossed = t >= T_TOSS;
    out.places.push(person(cam, HERO, "hero3", tx - 0.65, ty, tz + 0.15,
      { mode: tossed ? "stand" : "hold_bomb", expr: tossed ? "nervous" : "smile", blink: lidAt(t, 1) }));
    out.places.push(person(cam, CAPTAIN, "capt3", tx + 0.72, ty, tz + 0.45,
      { mode: tossed ? "toss" : "stand", expr: tossed || f >= 320 ? "intense" : "squint", blink: lidAt(t, 3) }));
    return out;
  }

  // ---- SHOT 4: Captain snores in bed; Hero creeps past holding bomb ----
  if (id === 4) {
    const [tx, ty, tz] = TENT_ORIG;
    out.places.push(person(cam, CAPTAIN, "capt4", tx + 1.3, ty + 0.12, tz + 0.85, { mode: "sleep_cot", expr: "sleep", blink: 0 }));
    out.fx.push({ key: `zzz_${q(t % 1, 20)}`, cw: 280, ch: 300, draw: (p) => fxZzz(p, q(t, 20)), x: tx + 1.1, y: ty + 1.2, z: tz + 0.6, w: 0.75, h: 0.8, soft: true });
    const snekU = smooth((t - T_SLEEP + 0.3) / 1.4);
    out.places.push(person(cam, HERO, "hero4", tx - 0.4 - snekU * 1.1, ty, tz - 0.25,
      { mode: "hold_bomb", expr: "squint", tilt: -4, blink: lidAt(t, 1) }));
    return out;
  }

  // ---- SHOT 5: Gatehouse sneak past sleeping samurai sentry ----
  if (id === 5) {
    const [gx, gy, gz] = GATE_ORIG;
    out.places.push(person(cam, SAMURAI_VARS[0], "sentry5", gx + 1.3, gy, gz + 0.4, { mode: "stand", expr: "sleep", headTilt: 14, blink: 1 }));
    out.fx.push({ key: `zz5_${q(t % 1, 20)}`, cw: 280, ch: 300, draw: (p) => fxZzz(p, q(t, 20)), x: gx + 1.3, y: gy + 2.0, z: gz + 0.3, w: 0.62, h: 0.68, soft: true });
    const pass = smooth((f - 514) / 78);
    out.places.push(person(cam, HERO, "hero5", gx - 1.2 + pass * 1.1, gy, gz - 1.2 + pass * 4.5,
      { mode: pass > 0.55 ? "crouch_roll" : "sneak", phase: q((t * 1.1) % 1, 25), expr: "squint", blink: lidAt(t, 1) }));
    blob(out, lname, cam.sun, gx - 1.2 + pass * 1.1, gy, gz - 1.2 + pass * 4.5);
    return out;
  }

  // ---- SHOT 6: Stops beside campfire -> Guards dive for cover! -> "...nothing happens" ----
  if (id === 6) {
    const dived = t >= T_DIVE;
    const guards: [number, number, number][] = [[-1.7, CAMPFIRE_POS[2] + 1.9, 0], [1.65, CAMPFIRE_POS[2] + 0.4, 1], [1.95, CAMPFIRE_POS[2] + 1.8, 2]];
    guards.forEach(([sx, sz, idx]) => {
      out.places.push(person(cam, SAMURAI_VARS[idx], `dive_${idx}`, sx, 0, sz,
        { mode: dived ? "dive_cover" : "stand", expr: dived ? "shock" : "nervous", blink: lidAt(t, idx + 4) }));
      if (!dived) blob(out, lname, cam.sun, sx, 0, sz);
    });
    return out;
  }

  // ---- SHOT 7: Curious soldier shakes dud, imagines gold -> Katana swing & SNAP! ----
  if (id === 7) {
    const [fx, , fz] = CAMPFIRE_POS;
    const bx = fx - 0.1, bz = fz - 0.9;
    const picked = t >= T_PICKUP && t < T_SWING1 - 0.4;
    const swinging = t >= T_SWING1 && t < T_SNAP;
    const snapped = t >= T_SNAP;

    let mode: FrontOpts["mode"] = "sneak";
    let expr: Expr = "calm";
    let gU = 0;
    if (picked) { mode = t >= T_SHAKE ? "shake" : "hold_bomb"; gU = t - T_SHAKE; expr = t >= 29.5 ? "grin" : "squint"; }
    else if (swinging) { mode = "katana_swing"; expr = "intense"; gU = smooth((t - T_SWING1) / (T_SNAP - T_SWING1)); }
    else if (snapped) { mode = "katana_snap"; expr = "shock"; }
    else { mode = "sneak"; expr = "nervous"; }

    const sx = picked || swinging || snapped ? bx + 0.05 : bx + 0.95 - smooth((t - 25.1) / 1.4) * 0.9;
    out.places.push(person(cam, SAMURAI_CURIOUS, "curious", sx, 0, bz - 0.15,
      { mode, expr, grabU: gU, phase: q(t * 1.1 % 1, 25), blink: lidAt(t, 2, swinging || snapped) }));
    blob(out, lname, cam.sun, sx, 0, bz - 0.15);

    if (t >= 29.4 && t < T_SWING1 - 0.15) {
      out.fx.push({ key: `gold_${q(t % 1, 15)}`, cw: 440, ch: 360, draw: (p) => fxGoldBubble(p, q(t, 15)), x: sx - 0.42, y: 1.72, z: bz - 0.2, w: 0.82, h: 0.68, soft: true });
    }
    if (snapped && t < T_SNAP + 1.1) {
      const su = (t - T_SNAP) / 1.1;
      out.fx.push({ key: `snap_${q(su, 30)}`, cw: 500, ch: 500, draw: (p) => fxSwordSnap(p, q(su, 30)), x: bx, y: 0.78, z: bz, w: 1.1, h: 1.1, soft: true });
    }
    return out;
  }

  // ---- SHOT 8: Entire camp crowds around betting barrel & taking swings ----
  if (id === 8) {
    const [, , fz] = CAMPFIRE_POS;
    const swingerU = (t * 0.95) % 1;
    const swinging = swingerU < 0.72;
    out.places.push(person(cam, SAMURAI_CURIOUS, "sw8", 0.2, 0, fz - 0.85,
      { mode: swinging ? "katana_swing" : "katana_snap", expr: swinging ? "intense" : "shock", grabU: swingerU / 0.72, blink: 0 }));
    blob(out, lname, cam.sun, 0.2, 0, fz - 0.85);
    if (!swinging) {
      out.fx.push({ key: `sn8_${q(swingerU, 20)}`, cw: 500, ch: 500, draw: (p) => fxSwordSnap(p, (swingerU - 0.72) / 0.28), x: -0.05, y: 0.82, z: fz - 0.7, w: 0.95, h: 0.95, soft: true });
    }
    // Semicircle crowd cheering & betting!
    const ring: [number, number][] = [[-2.1, fz - 1.1], [-1.8, fz + 0.5], [-0.9, fz + 1.2], [0.4, fz + 1.4], [1.45, fz + 0.8], [2.1, fz - 0.4], [1.85, fz - 1.4], [-2.5, fz - 0.1]];
    ring.forEach(([rx, rz], i) => {
      out.places.push(person(cam, SAMURAI_VARS[i % 4], `mob_${i}`, rx, 0, rz,
        { mode: i % 2 ? "bet_cheer" : "stand", phase: q((t + i * 0.23) % 1, 20), expr: i % 3 ? "grin" : "smile", blink: lidAt(t, i + 10) }));
      blob(out, lname, cam.sun, rx, 0, rz);
    });
    return out;
  }

  // ---- SHOT 9: Pure 3D Cutaway sphere (handled in world.ts cutaway mesh!) ----
  if (id === 9) return out;

  // ---- SHOT 10: Dawn Climax — Giant horned-helmet warrior raises mallet -> Comic Boom! ----
  if (id === 10) {
    const [, , fz] = CAMPFIRE_POS;
    const boomed = t >= T_BOOM;
    if (!boomed) {
      const raiseU = smooth((t - (T_HAMMER_UP - 1.2)) / 2.2);
      out.places.push(person(cam, GIANT_SAMURAI, "giant", 0.2, 0, fz - 0.5,
        { mode: "hammer_raise", expr: "intense", grabU: raiseU, blink: 0 }, 1.45));
      blob(out, lname, cam.sun, 0.2, 0, fz - 0.5, 1.45);
      for (const [i, [rx, rz]] of [[-1.8, fz - 0.3], [1.9, fz - 0.2], [-1.3, fz + 0.9]].entries()) {
        out.places.push(person(cam, SAMURAI_VARS[i], `c10_${i}`, rx, 0, rz, { mode: "bet_cheer", phase: q(t % 1, 15), expr: "grin", blink: 0 }));
        blob(out, lname, cam.sun, rx, 0, rz);
      }
    } else {
      const bu = clamp01((t - T_BOOM) / 0.85);
      out.fx.push({ key: `boom_${q(bu, 30)}`, cw: 600, ch: 600, draw: (p) => fxBoom(p, q(bu, 30)), x: 0, y: 1.65, z: fz - 0.3, w: 3.4, h: 3.4 });
    }
    return out;
  }

  return out;
};
