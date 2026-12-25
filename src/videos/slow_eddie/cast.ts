// Cast pooling & per-shot choreography for Slow Eddie. Every reaction lands 0-3 frames before its word in words.json.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, horseRider, EDDIE, CHAL_RED, CHAL_VARS, BEER_GUY, POKER_PLAYER, OPERATOR,
  fxBullet, fxSpeedLines, fxDust, fxBurst, fxStars, fxCreak, fxHandCU, fxMorse, fxContact, fxShadow,
  Expr, FrontOpts, SideOpts, Outfit,
} from "./toon";
import {
  FPS, EDDIE_POS, CHAL_POS, POKER_ORIG, BOOTH_ORIG, SHOTS, bulletPos,
  T_NOD, T_GRAB, T_FACEPLANT, T_BEER_PASS, T_RIDERS_DROP1, T_RIDERS_DROP2, T_RIDERS_DROP3,
  T_TWITCH1, T_PHONE_CATCH, T_TELE_START, T_TWITCH2, T_EDDIE_DRAW, clamp01, smooth,
} from "./story";
import { LightName } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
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
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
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
    const t = this.r?.tex;
    if (!t) return;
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
const lidAt = (t: number, i: number, freezeBlink = false) => {
  if (freezeBlink) return 0;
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

const person = (cam: CamInfo, o: Outfit, okey: string, x: number, y: number, z: number,
  side: boolean, mirror: boolean, fo: FrontOpts, so: SideOpts, scale = 1, roll = 0): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.1, z)) / scale;
  const [w, h, k] = tier(d);
  const l = light2D(cam.sun, cam.right, side && mirror);
  const f2: FrontOpts = { ...fo, light: l, seed: okey.length * 7 + 3 };
  const s2: SideOpts = { ...so, light: l, seed: okey.length * 7 + 3 };
  const key = side ? `S|${okey}|${fkey(s2)}` : `F|${okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, mirror: side && mirror, roll, size: [w, h, k], draw: (p) => (side ? bodySide(p, o, s2) : bodyFront(p, o, f2)) };
};

const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");

const blob = (out: Stage, lname: LightName, sun: THREE.Vector3, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(sun.x, sun.z) || 1, ox = -sun.x / hl, oz = -sun.z / hl, rot = Math.atan2(-ox, -oz);
  if (lname !== "golden") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, sun.y)));
    const len = Math.min(2.2, Math.max(0.5, 1.5 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf([0.42, 0.39, 0.52], 1);
    out.fx.push({ key: `blob|sh|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.7 * sc, h, flat: true, rot });
  }
  const cc = hexOf([0.22, 0.19, 0.30], 1);
  out.fx.push({ key: `blob|ct|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.54 * sc, h: 0.42 * sc, flat: true, rot });
};

const fallenHat = (p: Pen) => {
  p.ell(100, 115, 76, 22, "#342d2f", 8);
  p.poly([[62, 110], [72, 65], [128, 65], [138, 110]], "#342d2f", 8);
  p.band([[68, 102], [132, 102]], "#b83b32", 9, 2);
};

export const stage = (id: number, f: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const sh = SHOTS[id - 1];
  const lname = sh.light;
  const eddieStraw = q(t, 20);

  // ---------------- SHOT 1: Street + Flying Bullet + Eddie in distance ----------------
  if (id === 1) {
    out.places.push(person(cam, EDDIE, "eddie", EDDIE_POS[0], EDDIE_POS[1], EDDIE_POS[2], false, false,
      { mode: "stand", expr: "calm", blink: lidAt(t, 1), straw: eddieStraw }, {}));
    blob(out, lname, cam.sun, EDDIE_POS[0], EDDIE_POS[1], EDDIE_POS[2]);
    if (f >= 20) {
      const bp = bulletPos(f);
      out.fx.push({ key: "bullet", cw: 460, ch: 420, draw: fxBullet, x: bp[0], y: bp[1], z: bp[2], w: 0.65, h: 0.58 });
    }
    return out;
  }

  // ---------------- SHOTS 2, 3, 4, 5, 8: Duel on dusty street ----------------
  if (id === 2 || id === 3 || id === 4 || id === 5 || id === 8) {
    // Slow Eddie at EDDIE_POS
    const nodK = id === 3 && t >= T_NOD ? Math.sin(clamp01((t - T_NOD) / 0.7) * Math.PI) * 14 : 0;
    const eddieExpr: Expr = id === 3 && t >= T_NOD + 0.15 ? "squint" : id === 8 ? "calm" : "calm";
    const lookDown = id === 8 && f >= 1020 ? 1 : 0; // Eddie looks straight down at challenger's hand!
    out.places.push(person(cam, EDDIE, "eddie", EDDIE_POS[0], EDDIE_POS[1], EDDIE_POS[2], false, false,
      { mode: "stand", expr: eddieExpr, lookY: lookDown, headTilt: nodK, blink: lidAt(t, 1), straw: eddieStraw }, {}));
    blob(out, lname, cam.sun, EDDIE_POS[0], EDDIE_POS[1], EDDIE_POS[2]);

    // Red-shirt challenger at CHAL_POS
    if (id === 4) {
      const grabU = smooth((t - T_GRAB) / 1.4);
      out.places.push(person(cam, CHAL_RED, "chal_red", CHAL_POS[0], CHAL_POS[1], CHAL_POS[2], false, false,
        { mode: "grab", expr: grabU > 0.3 ? "intense" : "nervous", grabU, blink: lidAt(t, 2) }, {}));
      blob(out, lname, cam.sun, CHAL_POS[0], CHAL_POS[1], CHAL_POS[2]);
      const su = q((t * 3) % 1, 20);
      out.fx.push({ key: `speed_${su}`, cw: 600, ch: 600, draw: (p) => fxSpeedLines(p, su), x: CHAL_POS[0] - 0.15, y: 1.15, z: CHAL_POS[2] + 0.35, w: 2.3, h: 2.3, soft: true });
    } else if (id === 5) {
      // Face-down in the dirt!
      out.places.push(person(cam, CHAL_RED, "chal_red", CHAL_POS[0], CHAL_POS[1], CHAL_POS[2], false, false,
        { mode: "facedown", expr: "dazed", blink: 0 }, {}));
      out.fx.push({ key: "fhat", cw: 200, ch: 180, draw: fallenHat, x: CHAL_POS[0] + 0.65, y: 0.16, z: CHAL_POS[2] + 0.35, w: 0.42, h: 0.38 });
      const du = clamp01((t - T_FACEPLANT) / 1.1);
      if (du < 1) {
        out.fx.push({ key: `dust_${q(du, 25)}`, cw: 500, ch: 500, draw: (p) => fxDust(p, q(du, 25)), x: CHAL_POS[0] + 0.42, y: 0.42, z: CHAL_POS[2] + 0.25, w: 1.5, h: 1.3, soft: true });
      }
      const stU = q((t * 0.9) % 1, 25);
      out.fx.push({ key: `stars_${stU}`, cw: 420, ch: 210, draw: (p) => fxStars(p, stU), x: CHAL_POS[0] - 0.35, y: 0.62, z: CHAL_POS[2], w: 0.72, h: 0.36 });
    } else if (id === 8) {
      out.places.push(person(cam, CHAL_RED, "chal_red", CHAL_POS[0], CHAL_POS[1], CHAL_POS[2], false, false,
        { mode: "stand", expr: "nervous", look: 0, blink: lidAt(t, 2) }, {}));
      blob(out, lname, cam.sun, CHAL_POS[0], CHAL_POS[1], CHAL_POS[2]);
      // When zooming to hand (f >= 1086), overlay crisp hand-twitch close-up card right on the holster spot
      if (f >= 1086) {
        const tw = q(t - T_TWITCH1, 30);
        out.fx.push({ key: `handcu_${tw}`, cw: 500, ch: 560, draw: (p) => fxHandCU(p, tw), x: CHAL_POS[0] - 0.30, y: 0.96, z: CHAL_POS[2] + 0.25, w: 0.64, h: 0.72 });
      }
    }
    return out;
  }

  // ---------------- SHOT 6: Race to Saloon (Eddie vs guy carrying 2 beers) ----------------
  if (id === 6) {
    // Run on open dusty roadside outside boardwalk (x < 5.0): Eddie trailing behind at z~5.3 while Beer Guy passes cleanly ahead at z~2.5
    const ez = 6.2 - (f - 606) * 0.008;
    out.places.push(person(cam, EDDIE, "eddie", 4.75, 0, ez, true, true, {},
      { mode: "stroll", phase: q((t * 0.55) % 1, 30), expr: f > 720 ? "squint" : "calm", blink: lidAt(t, 1), straw: eddieStraw }));
    blob(out, lname, cam.sun, 4.75, 0, ez);

    // Beer guy briskly outruns Eddie from z=+6.6 to z=-1.5 on clear inner lane x=2.45!
    const bu = smooth((t - (T_BEER_PASS - 0.8)) / 2.6);
    const bz = 6.4 - bu * 7.9, bx = 2.45 + Math.max(0, (bu - 0.8) * 5) * 1.4;
    if (bu < 0.98) {
      out.places.push(person(cam, BEER_GUY, "beerguy", bx, 0, bz, true, true, {},
        { mode: "stroll", phase: q((t * 1.9) % 1, 30), expr: "grin", prop: "beers", blink: lidAt(t, 4) }));
      blob(out, lname, cam.sun, bx, 0, bz);
    }
    return out;
  }

  // ---------------- SHOT 7: Golden Hour — 3 Challengers Ride In & Hit the Dirt ----------------
  if (id === 7) {
    // Eddie waiting calmly at +10
    out.places.push(person(cam, EDDIE, "eddie", 0, 0, 10, false, false,
      { mode: "stand", expr: "calm", blink: lidAt(t, 1), straw: eddieStraw }, {}));
    blob(out, lname, cam.sun, 0, 0, 10);

    const horseCols = ["#8a5430", "#4f3a2e", "#b57e46"];
    const lanes: [number, number, number][] = [[-2.4, -22, T_RIDERS_DROP1], [0.1, -24, T_RIDERS_DROP2], [2.4, -21, T_RIDERS_DROP3]];
    lanes.forEach(([lx, z0, tDrop], idx) => {
      const chOut = CHAL_VARS[idx];
      if (f < 876) {
        // Galloping toward Eddie from z0 -> z=-6
        const ru = smooth((f - 780) / 94);
        const cz = z0 + ru * 15, gp = q((t * 2.4 + idx * 0.33) % 1, 25);
        const [w, h, k] = tier(cam.pos.distanceTo(tmp.set(lx, 1.2, cz)));
        out.places.push({
          key: `rider_${idx}_${gp}`, x: lx, y: 0, z: cz, scale: 1.12, size: [w, h, k],
          draw: (p) => horseRider(p, chOut, horseCols[idx], gp, light2D(cam.sun, cam.right, false)),
        });
        blob(out, lname, cam.sun, lx, 0, cz, 1.3);
        const du = q((t * 1.8 + idx * 0.4) % 1, 15);
        out.fx.push({ key: `rdust_${du}`, cw: 400, ch: 400, draw: (p) => fxDust(p, du), x: lx, y: 0.25, z: cz - 0.8, w: 1.2, h: 1.0, soft: true });
      } else {
        // Face-down in the dirt one after another in tight cluster!
        const wz = -9.2 + idx * 1.35, wx = (idx - 1) * 1.05;
        const fallen = t >= tDrop;
        out.places.push(person(cam, chOut, `chal_${idx}`, wx, 0, wz, false, false,
          { mode: fallen ? "facedown" : "grab", expr: fallen ? "dazed" : "intense", grabU: fallen ? 1 : 0.7, blink: 0 }, {}));
        if (fallen) {
          out.fx.push({ key: `st_${idx}_${q((t + idx * 0.3) % 1, 20)}`, cw: 420, ch: 210, draw: (p) => fxStars(p, q((t + idx * 0.3) % 1, 20)),
            x: wx - 0.25, y: 0.58, z: wz, w: 0.65, h: 0.32 });
          const du = clamp01((t - tDrop) / 0.9);
          if (du < 1) out.fx.push({ key: `fd_${idx}_${q(du, 20)}`, cw: 500, ch: 500, draw: (p) => fxDust(p, q(du, 20)), x: wx, y: 0.4, z: wz + 0.1, w: 1.6, h: 1.3, soft: true });
        } else {
          blob(out, lname, cam.sun, wx, 0, wz);
        }
      }
    });
    return out;
  }

  // ---------------- SHOT 9: Inside Saloon Poker Table — Phone Slide & Snatch ----------------
  if (id === 9) {
    const [px, py, pz] = POKER_ORIG;
    const caught = t >= T_PHONE_CATCH;
    // Blink happens AFTER catching it (around 40.8s = f1224), completely unblinking before & during catch!
    const freezeBlink = t >= T_PHONE_CATCH - 1.2 && t < T_PHONE_CATCH + 0.8;
    const snU = caught ? smooth((t - T_PHONE_CATCH) / 0.16) : 0;
    const pExpr: Expr = caught && t < T_PHONE_CATCH + 1.2 ? "shock" : t >= T_PHONE_CATCH + 1.2 ? "smile" : "calm";
    out.places.push(person(cam, POKER_PLAYER, "poker", px + 1.24, py + 0.18, pz - 0.94, false, false,
      { mode: caught ? "snatch" : "sit_poker", expr: pExpr, prop: "cards", grabU: snU, blink: lidAt(t, 7, freezeBlink) }, {}));
    // Extra poker buddy sitting across the right edge
    out.places.push(person(cam, CHAL_VARS[1], "poker2", px - 1.05, py + 0.18, pz + 0.62, false, false,
      { mode: "sit_poker", expr: caught ? "shock" : "smile_closed", prop: "cards", blink: lidAt(t, 8) }, {}));
    if (caught && t < T_PHONE_CATCH + 0.28) {
      const bu = (t - T_PHONE_CATCH) / 0.28;
      out.fx.push({ key: `catch_${q(bu, 25)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(bu, 25)), x: px + 0.82, y: py + 0.84, z: pz - 0.72, w: 0.30, h: 0.30 });
    }
    return out;
  }

  // ---------------- SHOT 10: Telegraph Booth ("THINK BEFORE YOU DRAW") ----------------
  if (id === 10) {
    const [bx, by, bz] = BOOTH_ORIG;
    // Operator sits on tall stool tapping key slowly (~1.2 Hz deliberate tap)
    const tap = Math.max(0, Math.sin((t - T_TELE_START) * 2.5 * Math.PI)) > 0.65 ? 1 : 0;
    out.places.push(person(cam, OPERATOR, "operator", bx, by + 0.42, bz + 0.52, false, false,
      { mode: "telegraph", expr: "squint", grabU: tap, blink: lidAt(t, 9) }, {}));
    // Floating Morse dots/dashes rising slowly above the telegraph key
    for (let k = 0; k < 3; k++) {
      const age = ((t - T_TELE_START + k * 0.7) % 2.1) / 2.1;
      const mk = (k % 2) as 0 | 1;
      out.fx.push({ key: `morse_${mk}`, cw: 200, ch: 200, draw: (p) => fxMorse(p, mk),
        x: bx + 0.25 + Math.sin(age * 4 + k) * 0.12, y: by + 1.48 + age * 0.62, z: bz - 0.1, w: 0.22, h: 0.22 });
    }
    return out;
  }

  // ---------------- SHOT 11: Golden Showdown — Hand Twitch -> Eddie Reflex Draw ----------------
  if (id === 11) {
    // Eddie at EDDIE_POS
    const drew = t >= T_EDDIE_DRAW;
    const drawU = drew ? smooth((t - T_EDDIE_DRAW) / 0.14) : 0;
    out.places.push(person(cam, EDDIE, "eddie", EDDIE_POS[0], EDDIE_POS[1], EDDIE_POS[2], false, false,
      { mode: drew ? "draw" : "stand", expr: drew ? "squint" : "calm", grabU: drawU, blink: lidAt(t, 1, drew) }, {}));
    blob(out, lname, cam.sun, EDDIE_POS[0], EDDIE_POS[1], EDDIE_POS[2]);

    // Challenger at CHAL_POS
    out.places.push(person(cam, CHAL_RED, "chal_red", CHAL_POS[0], CHAL_POS[1], CHAL_POS[2], false, false,
      { mode: drew ? "facedown" : "stand", expr: drew ? "dazed" : "nervous", blink: lidAt(t, 2) }, {}));
    if (!drew) blob(out, lname, cam.sun, CHAL_POS[0], CHAL_POS[1], CHAL_POS[2]);

    // Close-up twitching hand in sub-shot 11b (f 1580..1626)
    if (f >= 1580 && f < 1626) {
      const tw = t >= T_TWITCH2 ? q(t - T_TWITCH2, 30) : 0;
      out.fx.push({ key: `handcu2_${tw}`, cw: 500, ch: 560, draw: (p) => fxHandCU(p, tw),
        x: CHAL_POS[0] - 0.30, y: 0.96, z: CHAL_POS[2] + 0.25, w: 0.64, h: 0.72 });
    }
    // Crisp cartoon snap flash behind Eddie's drawn revolver on screen-right
    if (drew && t < T_EDDIE_DRAW + 0.35) {
      const bu = (t - T_EDDIE_DRAW) / 0.35;
      out.fx.push({ key: `edburst_${q(bu, 25)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(bu, 25)),
        x: EDDIE_POS[0] - 0.48, y: 1.15, z: EDDIE_POS[2] + 0.18, w: 0.44, h: 0.44 });
    }
    return out;
  }

  return out;
};
