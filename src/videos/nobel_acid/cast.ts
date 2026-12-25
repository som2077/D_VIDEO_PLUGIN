// Cast pooling & per-shot choreography for Nobel Prizes in Acid.
import * as THREE from "three";
import {
  Pen, bodyFront, CHEMIST, SOLDIER, LAUE, FRANCK,
  fxClock, fxCalendar, fxSwedenSign, fxPapers, fxIon, fxBubbles, fxContact, fxShadow,
  FrontOpts, Outfit,
} from "./toon";
import {
  FPS, LAB_ORIG, MICRO_ORIG, HALL_ORIG, SHOTS,
  T_FINISHED, T_POUR_START, T_DISSOLVED, T_SEARCH_IN, T_WALK_PAST, T_CAL_1945, T_MICRO_HNO3, T_MICRO_HCL, T_PIPETTE, T_PRECIP, T_RECAST, clamp01, smooth,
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
  if (lname !== "gold") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, sun.y)));
    const len = Math.min(2.0, Math.max(0.5, 1.4 / Math.tan(el))) * sc, h = len + 0.5 * sc, c = 0.3 * h;
    const tc = hexOf([0.36, 0.36, 0.48], 1);
    out.fx.push({ key: `blob|sh|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.68 * sc, h, flat: true, rot });
  } else {
    const cc = hexOf([0.22, 0.19, 0.30], 1);
    out.fx.push({ key: `blob|ct|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.02, z, w: 0.56 * sc, h: 0.44 * sc, flat: true, rot });
  }
};

export const stage = (id: number, f: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const lname = SHOTS[id - 1].light;

  // ---- SHOT 1: Copenhagen Canal — Soldiers marching on street; Chemist peeking at window ----
  if (id === 1) {
    const u = smooth(f / 155);
    for (let i = 0; i < 4; i++) {
      const sx = -2.2 + (i % 2) * 1.15, sz = -8.5 + i * 2.1 + u * 9.5;
      out.places.push(person(cam, SOLDIER, `s1_${i}`, sx, 0, sz, { mode: "march", phase: q((t * 1.5 + i * 0.25) % 1, 25), expr: "intense", blink: 0 }));
      blob(out, lname, cam.sun, sx, 0, sz);
    }
    // Chemist standing worried in open doorway on cobblestone side (+3.8, z=2.0)
    out.places.push(person(cam, CHEMIST, "chem1", 3.85, 0, 2.0, { mode: "stand", expr: "nervous", look: -1, blink: lidAt(t, 1) }));
    blob(out, lname, cam.sun, 3.85, 0, 2.0);
    return out;
  }

  // ---- SHOT 2: Gold Medals CU (World 3D medals cushion) ----
  if (id === 2) return out;

  // ---- SHOT 3: Sweating Chemist pouring acid into AQUA REGIA jar while clock spins hours ----
  if (id === 3) {
    const [lx, ly, lz] = LAB_ORIG;
    const pouring = t >= T_POUR_START && t < T_DISSOLVED;
    const pExpr = t >= T_DISSOLVED ? "smile" : t >= T_FINISHED - 0.5 && t < T_POUR_START ? "nervous" : "squint";
    out.places.push(person(cam, CHEMIST, "chem3", lx - 0.25, ly, lz + 0.65,
      { mode: pouring ? "pour" : "stand", expr: pExpr, grabU: q(clamp01((t - T_POUR_START) / 1.5), 25), blink: lidAt(t, 1) }));
    // Spinning wall clock on shelf wall (y=2.45) once acid is poured
    if (t >= T_POUR_START) {
      const cu = clamp01((t - T_POUR_START) / (T_DISSOLVED - T_POUR_START));
      out.fx.push({ key: `clk_${q(cu, 40)}`, cw: 400, ch: 400, draw: (p) => fxClock(p, q(cu, 40)), x: lx + 0.75, y: ly + 2.45, z: lz + 2.5, w: 0.90, h: 0.90 });
      out.fx.push({ key: `bub_${q(t % 1, 20)}`, cw: 300, ch: 400, draw: (p) => fxBubbles(p, q(t, 20)), x: lx + 0.14, y: ly + 1.18, z: lz - 0.12, w: 0.24, h: 0.34, soft: true });
    }
    return out;
  }

  // ---- SHOT 4: Orange Jar on Bottle Shelf next to April 1940 Calendar; Soldiers Search & Walk Past! ----
  if (id === 4) {
    const [lx, ly, lz] = LAB_ORIG;
    out.fx.push({ key: "cal_apr40", cw: 400, ch: 400, draw: (p) => fxCalendar(p, "APRIL 1940"), x: lx + 1.35, y: ly + 2.35, z: lz + 2.5, w: 0.68, h: 0.68 });
    if (t < T_SEARCH_IN - 0.4) {
      out.places.push(person(cam, CHEMIST, "chem4", lx - 0.85, ly, lz + 0.95, { mode: "stand", expr: "calm", look: 1, blink: lidAt(t, 1) }));
    } else {
      // Soldiers burst in rifling workbench drawers & walking past the shelf!
      const wp = smooth((t - T_SEARCH_IN) / 5.2);
      const sx1 = lx - 2.4 + wp * 4.8;
      out.places.push(person(cam, SOLDIER, "sol4a", sx1, ly, lz + 0.65,
        { mode: t < T_WALK_PAST ? "search" : "march", phase: q((t * 1.4) % 1, 25), expr: "intense", blink: 0 }));
      out.places.push(person(cam, SOLDIER, "sol4b", lx - 0.2 + wp * 1.2, ly, lz + 1.15,
        { mode: "search", phase: q((t * 1.1) % 1, 25), expr: "squint", blink: 0 }));
      if (t >= T_SEARCH_IN + 0.4 && t < T_WALK_PAST + 0.6) {
        const pu = ((t - T_SEARCH_IN) % 1.8) / 1.8;
        out.fx.push({ key: `pap_${q(pu, 20)}`, cw: 420, ch: 420, draw: (p) => fxPapers(p, q(pu, 20)), x: lx + 0.25, y: ly + 1.35, z: lz - 0.1, w: 1.0, h: 1.0, soft: true });
      }
    }
    return out;
  }

  // ---- SHOT 5: Chemist fleeing along pier past SWEDEN -> sign ----
  if (id === 5) {
    const cu = smooth((f - 982) / 70);
    out.places.push(person(cam, CHEMIST, "chem5", -1.2 + cu * 3.8, 0, 1.2, { mode: "march", phase: q((t * 1.7) % 1, 25), expr: "nervous", blink: 0 }));
    blob(out, lname, cam.sun, -1.2 + cu * 3.8, 0, 1.2);
    out.fx.push({ key: "sw_sign", cw: 560, ch: 200, draw: fxSwedenSign, x: 2.35, y: 1.95, z: 1.8, w: 1.15, h: 0.42 });
    return out;
  }

  // ---- SHOT 6: Shelf Calendar Rapid Flip 1940 -> MAY 1945 ----
  if (id === 6) {
    const [lx, ly, lz] = LAB_ORIG;
    const years = ["APRIL 1940", "OCT 1941", "JUNE 1943", "DEC 1944", "MAY 1945"];
    const idx = Math.min(4, Math.floor(clamp01((f - 1054) / 72) * 4.99));
    out.fx.push({ key: `cal_${idx}`, cw: 400, ch: 400, draw: (p) => fxCalendar(p, years[idx]), x: lx + 0.76, y: ly + 2.28, z: lz + 2.5, w: 0.72, h: 0.72 });
    if (t >= T_CAL_1945 + 0.5) {
      out.places.push(person(cam, CHEMIST, "chem6", lx - 0.85, ly, lz + 1.25, { mode: "stand", expr: "smile", look: 1, blink: lidAt(t, 1) }));
    }
    return out;
  }

  // ---- SHOT 7: Microscopic Gold Atoms + Expressive Red HNO3 Prying & Green HCl Grabbing Ions! ----
  if (id === 7) {
    const [mx, my, mz] = MICRO_ORIG;
    const hnoU = clamp01((t - T_MICRO_HNO3 + 0.8) / 2.2);
    const hclU = clamp01((t - T_MICRO_HCL + 0.3) / 2.8);
    // Red HNO3 molecules zipping in from left to pry gold atoms loose
    out.fx.push({ key: "ion_hno", cw: 300, ch: 300, draw: (p) => fxIon(p, "HNO3"), x: mx - 1.25 + hnoU * 0.92, y: my + 1.55, z: mz - 0.35, w: 0.52, h: 0.52 });
    out.fx.push({ key: "ion_hno2", cw: 300, ch: 300, draw: (p) => fxIon(p, "HNO3"), x: mx - 1.45 + hnoU * 1.05, y: my + 1.12, z: mz - 0.35, w: 0.44, h: 0.44 });
    // Liberated Au atom drifting out when pried
    if (hnoU > 0.35) {
      const auX = mx + 0.15 + smooth((t - T_MICRO_HNO3) / 1.8) * 0.55;
      out.fx.push({ key: "ion_au", cw: 300, ch: 300, draw: (p) => fxIon(p, "Au"), x: auX, y: my + 1.50, z: mz - 0.4, w: 0.34, h: 0.34 });
    }
    // Green HCl claw ions grabbing & carrying freed Au atoms away right!
    if (hclU > 0.05) {
      out.fx.push({ key: "ion_hcl", cw: 300, ch: 300, draw: (p) => fxIon(p, "HCl"), x: mx + 1.35 - Math.sin(hclU * Math.PI) * 0.65, y: my + 1.48, z: mz - 0.45, w: 0.50, h: 0.50 });
    }
    return out;
  }

  // ---- SHOT 8: Pipette drops reagent -> Gold precipitates out as sparkly pile of dust! ----
  if (id === 8) {
    const [lx, ly, lz] = LAB_ORIG;
    const pip = t >= T_PIPETTE && t < T_PRECIP + 0.8;
    out.places.push(person(cam, CHEMIST, "chem8", lx - 0.50, ly, lz + 0.65,
      { mode: pip ? "pipette" : "stand", expr: t >= T_PRECIP ? "grin" : "smile", blink: lidAt(t, 1) }));
    out.fx.push({ key: `bub8_${q(t % 1, 20)}`, cw: 300, ch: 400, draw: (p) => fxBubbles(p, q(t, 20)), x: lx + 0.14, y: ly + 1.18, z: lz - 0.12, w: 0.24, h: 0.34, soft: true });
    return out;
  }

  // ---- SHOT 9: Stockholm Ceremonial Hall — Recast Medals Restored to Max von Laue & James Franck! ----
  if (id === 9) {
    const [hx, hy, hz] = HALL_ORIG;
    if (t >= T_RECAST + 1.8) {
      out.places.push(person(cam, CHEMIST, "chem9", hx, hy, hz + 0.95, { mode: "stand", expr: "smile", blink: lidAt(t, 1) }));
      out.places.push(person(cam, LAUE, "laue", hx - 0.78, hy, hz + 0.55, { mode: "hold_medal", expr: "grin", blink: lidAt(t, 2) }));
      out.places.push(person(cam, FRANCK, "franck", hx + 0.78, hy, hz + 0.55, { mode: "hold_medal", expr: "grin", blink: lidAt(t, 3) }));
      blob(out, lname, cam.sun, hx, hy, hz + 0.95);
      blob(out, lname, cam.sun, hx - 0.78, hy, hz + 0.55);
      blob(out, lname, cam.sun, hx + 0.78, hy, hz + 0.55);
    }
    return out;
  }

  return out;
};
