// Cast pooling & per-shot choreography synced frame-exact to story.ts landmarks.
import * as THREE from "three";
import {
  Pen, bodyFront, PLAYER, COP, COP_PLAIN,
  fxAlert, fxCone, fxContact, fxShadow, FrontOpts, Outfit,
} from "./toon";
import {
  FPS, ALLEY_ORIG, ROOF_ORIG, DOCK_ORIG, BLVD_ORIG, SHOTS,
  T_DUCK, T_FAN_OUT, T_CHECK_CORNERS, T_SPOT1_BUSTED,
  T_ROOF_HIDE, T_CHOPPER, T_SPOT2_SPOTTED,
  T_DOCK_SLIDE, T_BOOTS_ABOVE, T_FLASHLIGHT_WATER, T_SPOT3_ESCAPED,
  T_WALK_OUT, T_CAR_TEASE, clamp01, smooth,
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
const blob = (out: Stage, lname: LightName, sun: THREE.Vector3, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(sun.x, sun.z) || 1, ox = -sun.x / hl, oz = -sun.z / hl, rot = Math.atan2(-ox, -oz);
  if (lname !== "alley" && lname !== "dock") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, sun.y)));
    const len = Math.min(2.0, Math.max(0.5, 1.4 / Math.tan(el))) * sc, h = len + 0.5 * sc, c = 0.3 * h;
    const tc = hexOf([0.32, 0.32, 0.45], 1);
    out.fx.push({ key: `blob|sh|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.68 * sc, h, flat: true, rot });
  } else {
    const cc = hexOf([0.20, 0.20, 0.32], 1);
    out.fx.push({ key: `blob|ct|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.02, z, w: 0.58 * sc, h: 0.46 * sc, flat: true, rot });
  }
};

export const stage = (id: number, f: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const lname = SHOTS[id - 1].light;

  // ---- SHOT 1: Split-flash montage previews (Alley -> Rooftop -> Under Dock -> Vice Chase) ----
  if (id === 1) {
    if (f < 35) {
      const [ax, ay, az] = ALLEY_ORIG;
      out.places.push(person(cam, PLAYER, "p1_a", ax + 0.45, ay, az - 0.35, { mode: "crouch", expr: "nervous", blink: 0 }));
      out.places.push(person(cam, COP, "c1_a", ax - 1.2, ay, az + 3.0, { mode: "patrol", phase: q((t * 1.4) % 1, 20), expr: "intense" }));
      out.fx.push({ key: "cone_y", cw: 256, ch: 256, draw: (p) => fxCone(p, "#ffe36e"), x: ax - 0.7, y: ay + 0.04, z: az + 1.5, w: 2.2, h: 3.4, flat: true, rot: 0.25, soft: true });
    } else if (f < 70) {
      const [rx, ry, rz] = ROOF_ORIG;
      out.places.push(person(cam, PLAYER, "p1_r", rx - 0.1, ry + 14.0, rz - 0.15, { mode: "crouch", expr: "nervous", blink: 0 }));
    } else if (f < 108) {
      const [dx, dy, dz] = DOCK_ORIG;
      out.places.push(person(cam, PLAYER, "p1_d", dx - 0.15, dy + 0.25, dz + 1.15, { mode: "crawl", expr: "nervous", blink: 0 }));
    } else {
      const [bx, by, bz] = BLVD_ORIG;
      const u = clamp01((f - 108) / 56);
      const px = bx - 2.2 + u * 4.5;
      out.places.push(person(cam, PLAYER, "p1_b", px, by + 0.12, bz + 0.4, { mode: "run", phase: q((t * 2.2) % 1, 24), expr: "nervous", facing: 1 }));
      blob(out, lname, cam.sun, px, by + 0.12, bz + 0.4);
    }
    return out;
  }

  // ---- SHOT 2: Vice Ocean Drive Blvd — running past palms ----
  if (id === 2) {
    const [bx, by, bz] = BLVD_ORIG;
    const u = clamp01((f - 164) / 78);
    const px = bx - 1.2 + u * 4.4;
    out.places.push(person(cam, PLAYER, "p2", px, by + 0.12, bz + 0.4, { mode: "run", phase: q((t * 2.3) % 1, 24), expr: "nervous", facing: 1, blink: lidAt(t, 1) }));
    blob(out, lname, cam.sun, px, by + 0.12, bz + 0.4);
    return out;
  }

  // ---- SHOT 3: SPOT 1 — Alley Dumpster (Officers fan out, check corners, spot in 11s) ----
  if (id === 3) {
    const [ax, ay, az] = ALLEY_ORIG;
    const ducked = t >= T_DUCK;
    const runU = smooth((t - 8.2) / (T_DUCK - 8.2));
    const pz = ducked ? az - 0.35 : az - 2.4 + runU * 2.05;
    const busted = t >= T_SPOT1_BUSTED;
    const pExpr = busted ? "shock" : t >= T_CHECK_CORNERS ? "nervous" : "squint";
    out.places.push(person(cam, PLAYER, "p3", ax + 0.45, ay, pz, {
      mode: ducked ? "crouch" : "run",
      phase: ducked ? 0 : q((t * 2.1) % 1, 24),
      expr: pExpr,
      look: busted ? -1 : 0,
      blink: lidAt(t, 1, busted),
    }));
    blob(out, lname, cam.sun, ax + 0.45, ay, pz);

    // Sweeping ground search cone in alley
    if (!busted) {
      const sweepAng = Math.sin((t - 10) * 1.45) * 0.42;
      out.fx.push({
        key: "cone_search", cw: 256, ch: 256, draw: (p) => fxCone(p, t >= T_FAN_OUT ? "#ff5268" : "#ffe066"),
        x: ax - 0.25, y: ay + 0.04, z: az + 3.2, w: 2.8, h: 4.5, flat: true, rot: sweepAng, soft: true,
      });
    } else {
      // Cone locks red directly onto the player!
      out.fx.push({
        key: "cone_lock", cw: 256, ch: 256, draw: (p) => fxCone(p, "#ff2e4c"),
        x: ax - 0.45, y: ay + 0.04, z: az + 0.2, w: 2.4, h: 3.6, flat: true, rot: -0.95, soft: true,
      });
      out.fx.push({
        key: "alert_spot1", cw: 300, ch: 300, draw: (p) => fxAlert(p, "spotted"),
        x: ax + 0.45, y: ay + 1.95, z: pz, w: 0.56, h: 0.56,
      });
    }

    // Two officers fanning out & checking dumpster corner
    if (t >= T_FAN_OUT - 1.2) {
      const fanU = smooth((t - (T_FAN_OUT - 1.2)) / 2.2);
      const checkU = smooth((t - T_CHECK_CORNERS) / 1.1);
      const c1x = ax - 0.45 - fanU * 0.95 - checkU * 0.25;
      const c1z = az + 6.4 - fanU * 5.2 - checkU * 1.25;
      out.places.push(person(cam, COP, "cop3a", c1x, ay, c1z, {
        mode: "patrol", phase: busted ? 0.1 : q((t * 1.45) % 1, 20),
        expr: busted ? "intense" : "squint", facing: 1, blink: 0,
      }));
      blob(out, lname, cam.sun, c1x, ay, c1z);

      const c2x = ax + 1.5 + fanU * 0.45;
      const c2z = az + 6.8 - fanU * 3.8;
      out.places.push(person(cam, COP_PLAIN, "cop3b", c2x, ay, c2z, {
        mode: "radio", phase: 0, expr: "intense", facing: -1, blink: 0,
      }));
      blob(out, lname, cam.sun, c2x, ay, c2z);
    }
    return out;
  }

  // ---- SHOT 4: SPOT 2 — Rooftop AC Ledge (Patrol cars below -> Chopper spots player -> Bail) ----
  if (id === 4) {
    const [rx, ry, rz] = ROOF_ORIG;
    const rY = ry + 14.0;
    const climbU = smooth((t - 21.1) / (T_ROOF_HIDE - 21.1));
    const spotted = t >= T_SPOT2_SPOTTED;
    const bailing = t >= T_SPOT2_SPOTTED + 0.35;
    const bailU = smooth((t - (T_SPOT2_SPOTTED + 0.35)) / 0.85);

    if (f >= 735 && f < 808) {
      // Peeking over parapet ledge while patrol cars pass below
      out.places.push(person(cam, PLAYER, "p4_peek", rx + 0.1, rY, rz + 2.8, { mode: "crouch", expr: "calm", blink: lidAt(t, 1) }));
    } else {
      const px = bailing ? rx - 0.1 - bailU * 1.8 : rx - 0.1;
      const py = bailing ? rY + Math.sin(bailU * Math.PI) * 1.1 - bailU * 1.4 : rY;
      const pz = climbU < 1 ? rz - 1.8 + climbU * 1.65 : rz - 0.15;
      out.places.push(person(cam, PLAYER, "p4", px, py, pz, {
        mode: bailing ? "bail" : "crouch",
        expr: spotted ? "shock" : t >= T_CHOPPER ? "nervous" : "calm",
        blink: lidAt(t, 1, spotted),
      }));
      if (spotted) {
        out.fx.push({ key: "alert_spot2", cw: 300, ch: 300, draw: (p) => fxAlert(p, "spotted"), x: px, y: py + 1.95, z: pz, w: 0.62, h: 0.62 });
      }
    }
    return out;
  }

  // ---- SHOT 5: SPOT 3 — Under Low Dock / Bridge Crawlspace (Boots above, lights on water, stars blink out!) ----
  if (id === 5) {
    const [dx, dy, dz] = DOCK_ORIG;
    const slideU = smooth((t - 29.8) / (T_DOCK_SLIDE - 29.8));
    const px = dx + 3.2 - slideU * 3.35;
    const pz = dz + 0.85 + slideU * 0.30;
    const escaped = t >= T_SPOT3_ESCAPED;
    const pExpr = escaped ? "smile" : t >= T_FLASHLIGHT_WATER ? "nervous" : t >= T_BOOTS_ABOVE ? "squint" : "nervous";

    out.places.push(person(cam, PLAYER, "p5", px, dy + 0.25, pz, {
      mode: slideU < 0.95 ? "run" : "crawl",
      phase: slideU < 0.95 ? q((t * 2.0) % 1, 20) : 0,
      expr: pExpr,
      lookY: t >= T_BOOTS_ABOVE && !escaped ? -1 : 0,
      blink: lidAt(t, 1),
    }));
    blob(out, lname, cam.sun, px, dy + 0.25, pz);

    if (escaped) {
      out.fx.push({ key: "alert_spot3", cw: 300, ch: 300, draw: (p) => fxAlert(p, "escaped"), x: px, y: dy + 1.50, z: pz - 0.1, w: 0.52, h: 0.52 });
    }
    return out;
  }

  // ---- SHOT 6: Calm Walkout + Fastest Supercar Tease ----
  if (id === 6) {
    const [bx, by, bz] = BLVD_ORIG;
    const walkU = smooth((t - T_WALK_OUT) / 2.2);
    const px = bx - 0.65 + walkU * 0.95;
    if (t < T_CAR_TEASE + 1.35) {
      const hopU = smooth((t - T_CAR_TEASE) / 1.35);
      out.places.push(person(cam, PLAYER, "p6", px + hopU * 0.85, by + 0.12 + Math.sin(hopU * Math.PI) * 0.35, bz + 0.5 + hopU * 2.6, {
        mode: hopU > 0.05 ? "run" : "stand",
        phase: q((t * 1.4) % 1, 24),
        expr: "grin",
        facing: 1,
        blink: lidAt(t, 1),
      }));
      blob(out, lname, cam.sun, px + hopU * 0.85, by + 0.12, bz + 0.5 + hopU * 2.6);
    }
    return out;
  }

  return out;
};
