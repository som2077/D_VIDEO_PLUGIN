// Cast pooling & crowd choreography for GTA 6 NPC Phone-Filming Experiment.
import * as THREE from "three";
import {
  Pen, bodyFront, HERO, NPC_PINK, NPC_GOLD, NPC_CYAN, NPC_LILAC, NPC_ORANGE,
  fxTireSmoke, fxSkidRing, fxContact, fxShadow, FrontOpts, Outfit,
} from "./toon";
import {
  FPS, SHOTS, clamp01, smooth, heroApproachX, npcBackOffX, cafeBackNpcZ,
  T_HOOK_PHONES, T_NPC_TRACK, T_REC, T_CALL, T_STARE, T_LOWER,
} from "./story";
import { LightName } from "./lights";
import { NOINK } from "../gta6_5star/ink";
import { cardShade, blobMaterial, CARD_K } from "../gta6_5star/cardshade";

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
  const tc = hexOf([0.36, 0.36, 0.48], 1);
  out.fx.push({ key: `blob|sh|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.68 * sc, h, flat: true, rot });
};

export const stage = (id: number, f: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const lname = SHOTS[id - 1].light;

  // ---- SHOT 1: Hook — 4 Vice City bystanders pulling out glowing phones ----
  if (id === 1) {
    const raise = smooth((t - 1.2) / 1.0);
    const mode = raise > 0.35 ? "film" : "stand";
    const row: [Outfit, string, number, number][] = [
      [NPC_PINK, "hk_p", 6.8, 4.8],
      [NPC_GOLD, "hk_g", 7.3, 6.4],
      [NPC_CYAN, "hk_c", 7.1, 7.9],
      [NPC_LILAC, "hk_l", 7.6, 9.3],
    ];
    row.forEach(([o, k, x, z], i) => {
      out.places.push(person(cam, o, k, x, 0.08, z, { mode, expr: raise > 0.3 ? "curious" : "neutral", blink: lidAt(t, i + 1) }));
      blob(out, lname, cam.sun, x, 0.08, z);
    });
    return out;
  }

  // ---- SHOT 2: Overview of Downtown Vice City crowd ----
  if (id === 2) {
    const u = smooth((f - 174) / 224);
    out.places.push(person(cam, HERO, "hero2", -1.2 + u * 1.4, 0, 5.5 + u * 2.5, { mode: "walk", phase: q((t * 1.5) % 1, 20), expr: "curious", blink: lidAt(t, 1) }));
    const crowd: [Outfit, string, number, number][] = [
      [NPC_PINK, "ov1", 6.8, 5.0], [NPC_GOLD, "ov2", 7.3, 8.5], [NPC_CYAN, "ov3", 6.7, 13.0],
      [NPC_LILAC, "ov4", -6.9, 6.5], [NPC_ORANGE, "ov5", -7.2, 12.0],
    ];
    crowd.forEach(([o, k, x, z], i) => {
      out.places.push(person(cam, o, k, x, 0.08, z, { mode: i < 2 ? "film" : "walk", phase: q((t * 1.1 + i * 0.2) % 1, 20), expr: "curious", blink: lidAt(t, i + 2) }));
      blob(out, lname, cam.sun, x, 0.08, z);
    });
    return out;
  }

  // ---- SHOT 3 & SHOT 4: Test 1 — Spinning Donuts + Sidewalk NPCs Tracking Car ----
  if (id === 3 || id === 4) {
    out.fx.push({ key: "skid_ring", cw: 512, ch: 512, draw: fxSkidRing, x: 0.2, y: 0.02, z: 5.5, w: 6.4, h: 6.4, flat: true });
    out.fx.push({ key: `smk_d_${q(t % 1, 15)}`, cw: 300, ch: 300, draw: (p) => fxTireSmoke(p, q(t, 15)), x: Math.cos(f * 0.25) * 1.8, y: 0.75, z: 5.5 + Math.sin(f * 0.25) * 1.8, w: 2.0, h: 2.0, soft: true });
    const aim = Math.sin(f * 0.22); // Tracks the spinning car left-right!
    const tracking = t >= T_NPC_TRACK - 0.8;
    const row: [Outfit, string, number, number][] = [
      [NPC_PINK, "t1_p", 6.8, 4.9],
      [NPC_GOLD, "t1_g", 7.2, 6.7],
      [NPC_CYAN, "t1_c", 7.0, 8.4],
      [NPC_LILAC, "t1_l", 7.5, 10.1],
    ];
    row.forEach(([o, k, x, z], i) => {
      out.places.push(person(cam, o, k, x, 0.08, z, {
        mode: tracking ? "film" : "stand",
        phoneAim: tracking ? q(aim * 0.85, 16) : 0,
        look: tracking ? q(aim, 12) : 0,
        expr: tracking ? "curious" : "shock",
        blink: lidAt(t, i + 1),
      }));
      blob(out, lname, cam.sun, x, 0.08, z);
    });
    return out;
  }

  // ---- SHOT 5 & SHOT 6: Test 2 — Hero Standing on Parked Café Car + 3 Distinct NPC Reactions ----
  if (id === 5 || id === 6) {
    // Hero standing on top of parked turquoise coupe (car roof y ~ 1.18 at x=4.2, z=33.5)
    out.places.push(person(cam, HERO, "hero_roof", 4.2, 1.18, 33.4, { mode: "hero_roof", expr: "grin", blink: lidAt(t, 1) }));
    const rActive = t >= T_REC - 0.5;
    const cActive = t >= T_CALL - 0.6;
    // 1) Guy recording right on sidewalk edge
    out.places.push(person(cam, NPC_GOLD, "cf_rec", 6.7, 0.08, 31.8, { mode: rActive ? "film" : "stand", expr: "curious", blink: lidAt(t, 2) }));
    blob(out, lname, cam.sun, 6.7, 0.08, 31.8);
    // 2) Guy backing away while filming
    const bz = cafeBackNpcZ(f);
    out.places.push(person(cam, NPC_PINK, "cf_back", 7.4, 0.08, bz, { mode: "film_back", phase: q((t * 1.4) % 1, 20), expr: "shock", blink: lidAt(t, 3) }));
    blob(out, lname, cam.sun, 7.4, 0.08, bz);
    // 3) Bystander near café table calling it in!
    out.places.push(person(cam, NPC_CYAN, "cf_call", 8.7, 0.08, 34.4, { mode: cActive ? "call" : "stand", expr: cActive ? "nervous" : "curious", blink: lidAt(t, 4) }));
    blob(out, lname, cam.sun, 8.7, 0.08, 34.4);
    return out;
  }

  // ---- SHOT 7: Test 3 — Hero Walks Up Staring; Filming NPC Lowers Phone & Backs Off ----
  if (id === 7) {
    const hx = heroApproachX(f);
    const nx = npcBackOffX(f);
    const walking = f < 1185;
    out.places.push(person(cam, HERO, "hero_t3", hx, 0.08, 49.0, {
      mode: walking ? "walk" : "stare",
      phase: q((t * 1.6) % 1, 20),
      expr: t >= T_STARE - 0.3 ? "stare" : "neutral",
      facing: 1,
      look: 1,
      blink: lidAt(t, 1),
    }));
    blob(out, lname, cam.sun, hx, 0.08, 49.0);

    const dropU = clamp01((t - T_LOWER) / 1.0);
    const backing = f >= 1215 && f < 1288;
    out.places.push(person(cam, NPC_ORANGE, "npc_t3", nx, 0.08, 49.0, {
      mode: backing ? "lower_phone" : dropU > 0.02 ? "lower_phone" : "film",
      dropU: q(dropU, 20),
      expr: dropU > 0.2 ? "nervous" : "curious",
      facing: -1,
      look: -1,
      blink: lidAt(t, 2),
    }));
    blob(out, lname, cam.sun, nx, 0.08, 49.0);
    return out;
  }

  // ---- SHOT 8: Closer — "GTA 6 doesn't just spawn bystanders anymore—it spawns an audience" ----
  if (id === 8) {
    out.places.push(person(cam, HERO, "hero_end", 0.2, 0, 5.2, { mode: "hero_roof", expr: "grin", blink: lidAt(t, 1) }));
    blob(out, lname, cam.sun, 0.2, 0, 5.2);
    const crowd: [Outfit, string, number, number, number][] = [
      [NPC_PINK,   "au1", 6.7, 0.08, 3.8],
      [NPC_GOLD,   "au2", 7.1, 0.08, 5.6],
      [NPC_CYAN,   "au3", 6.9, 0.08, 7.6],
      [NPC_LILAC,  "au4", 7.6, 0.08, 9.6],
      [NPC_ORANGE, "au5", 6.5, 0.08, 11.4],
      [NPC_GOLD,   "au6", -6.5, 0.08, 4.2],
      [NPC_PINK,   "au7", -6.9, 0.08, 6.4],
      [NPC_CYAN,   "au8", -6.6, 0.08, 8.6],
      [NPC_ORANGE, "au9", -7.2, 0.08, 10.8],
      [NPC_LILAC,  "au10", 2.4, 0.08, 13.4],
    ];
    crowd.forEach(([o, k, x, y, z], i) => {
      out.places.push(person(cam, o, k, x, y, z, { mode: i === 9 ? "stand" : "film", expr: "curious", blink: lidAt(t, i + 2) }));
      blob(out, lname, cam.sun, x, y, z);
    });
    return out;
  }

  return out;
};
