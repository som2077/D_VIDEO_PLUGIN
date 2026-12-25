// Procedural sets for "Every Second, the Water Doubles" — no external assets:
// painted harbor town, clock-tower hill, quay, boats, seaplane, Himalayan dawn set, ocean swell,
// space bodies (Earth, ocean orbs, Sun, starfield) and the parametric wave walls driven by story.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { D0, TOWER, FACE_Z, HILL, HILL_TOP, TERRACE, hillY, hillPathAt, EVEREST_X, OCEAN_X, SPACE_X, clamp01 } from "./story";
import { rng, ctex, rep, facadeHD, roofHD, stoneHD, cobbleHD, grassHD, brick, cloudHD, waterNear, waterFar } from "./paint";
import { earthTex, oceanTex, sunTex, waveTex, rockPaint, cliffTex } from "./textures";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- materials (shared, cached) ----------------
const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m;
};

// ---------------- geometry helpers ----------------
const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};
export const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
};
/** axis box from min to max, texture tiled every `tile` metres (0 = one image per face) */
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};
/** horizontal quad facing up at absolute height y covering x0..x1, z0..z1 (z0 < z1), uv tiled u x v */
export const slab = (x0: number, x1: number, y: number, z0: number, z1: number, u: number, v: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
/** vertical wall quad from y0..y1 at z facing +z (dir 1) or -z (dir -1), uv tiled by u along x and v (metres/tile) */
export const wallZ = (x0: number, x1: number, z: number, y0: number, y1: number, dir: number, tile = 4) => {
  const g = new THREE.BufferGeometry();
  const s = x1 > x0 ? 1 : -1;
  const nx = dir, pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  g.setAttribute("position", new THREE.Float32BufferAttribute([pts[0], pts[1], pts[2], pts[0], pts[2], pts[3]].flatMap((p) => [p[0], p[1], z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 0, nx]).flat(), 3));
  const u = Math.abs(x1 - x0) / tile, v = (y1 - y0) / tile;
  g.setAttribute("uv", new THREE.Float32BufferAttribute(s > 0 ? [0, 0, u, 0, u, v, 0, 0, u, v, 0, v] : [u, 0, 0, 0, 0, v, u, 0, 0, v, u, v], 2));
  return g;
};

/** collects pieces by material and merges them into one static mesh per material */
export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- painted town pieces (bridge grammar, own palette) ----------------
const STYLES = [
  { wall: "#f0d9b8", shutter: "#2f6a8a", roof: "#c95f45" },
  { wall: "#e9b8a2", shutter: "#3d7a5a", roof: "#5f6f96" },
  { wall: "#9fd0d8", shutter: "#b84a3f", roof: "#d9a441" },
  { wall: "#ddbd78", shutter: "#5a3b2a", roof: "#d27a62" },
  { wall: "#cc9a6c", shutter: "#3f6fb5", roof: "#8e7aa0" },
  { wall: "#e3d2b8", shutter: "#2f6a43", roof: "#c9775a", brick: true },
  { wall: "#f2c66d", shutter: "#8c3b4a", roof: "#4f8a8a" },
];
const roofMat = (col: string) => lam("roof" + col, () => ({ map: roofHD(col, col === "#5d6f9a" || col === "#8f97a8"), side: THREE.DoubleSide }));
const trimM = () => lam("trimStone", () => ({ color: "#efe3c8" }));
const capM = () => lam("chimCap", () => ({ color: "#9a8778" }));

export const house = (b: Batch, x: number, z: number, yaw: number, w: number, d: number, h: number, si: number, y = D0) => {
  const st = STYLES[si % STYLES.length];
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  const front = lam(`hf${si}_${w}_${h}`, () => ({ map: facadeHD(`hf${si}_${w}_${h}`, w, h, { ...st, door: true }) }));
  const side = lam(`hs${si}_${h}`, () => ({ map: facadeHD(`hs${si}_${h}`, 8, h, st) }));
  const wall = lam("wall" + st.wall, () => ({ color: st.brick ? "#c8643f" : st.wall }));
  const hw = w / 2, hd = d / 2, rh = d * 0.42, o = 0.35;
  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), front, m);
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), side, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), side, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), side, m);
  b.add(tri(V(-hw, h, -hd), V(-hw, h, hd), V(-hw, h + rh, 0)), wall, m);
  b.add(tri(V(hw, h, hd), V(hw, h, -hd), V(hw, h + rh, 0)), wall, m);
  const ru = (w + 2 * o) / 4, rv = Math.hypot(hd + o, rh) / 4, rm = roofMat(st.roof);
  b.add(quad(V(-hw - o, h - 0.25, hd + o), V(hw + o, h - 0.25, hd + o), V(hw + o, h + rh, 0), V(-hw - o, h + rh, 0), ru, rv), rm, m);
  b.add(quad(V(hw + o, h - 0.25, -hd - o), V(-hw - o, h - 0.25, -hd - o), V(-hw - o, h + rh, 0), V(hw + o, h + rh, 0), ru, rv), rm, m);
  const cx = hw * 0.45 * (si % 2 ? 1 : -1);
  b.add(boxGeo(V(cx - 0.4, h + rh * 0.3, -hd * 0.35 - 0.4), V(cx + 0.4, h + rh + 1.1, -hd * 0.35 + 0.4), 2), lam("chim", () => ({ map: rep(brick(), 1, 1) })), m);
  // plinth + cornice strips (relief like the bridge houses)
  b.add(boxGeo(V(-hw - 0.07, -0.05, -hd - 0.07), V(hw + 0.07, 0.45, hd + 0.07), 2), lam("plinthHD", () => ({ map: stoneHD("copeHD") })), m);
  b.add(boxGeo(V(-hw - 0.12, h - 0.52, hd), V(hw + 0.12, h - 0.25, hd + 0.17), 1), trimM(), m);
  b.add(boxGeo(V(-hw - 0.12, h - 0.52, -hd - 0.17), V(hw + 0.12, h - 0.25, -hd), 1), trimM(), m);
};

// ---------------- tree / bush (faceted painted blobs) ----------------
const LEAF = ["#4f9a3c", "#67b24a", "#3f8a46", "#7cbf55"];
const leafM = (i: number) => lam("leaf" + (i % 4), () => ({ color: LEAF[i % 4] }));
const trunkM = () => lam("trunk", () => ({ color: "#7a5236" }));
const ico = new THREE.IcosahedronGeometry(1, 1);
export const tree = (b: Batch, x: number, y: number, z: number, s = 1, seed = 1) => {
  const r = rng(seed * 7 + 3);
  const th = 2.2 * s;
  b.add(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, th, 7).translate(0, th / 2, 0), trunkM(), new THREE.Matrix4().makeTranslation(x, y, z));
  for (let k = 0; k < 3; k++) {
    const rr = (1.15 - k * 0.22) * s * (0.85 + r() * 0.3), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 0.5, r() * 6, r() * 0.4));
    b.add(ico, leafM(seed + k), new THREE.Matrix4().compose(V(x + (r() - 0.5) * 0.7 * s, y + th + (0.35 + k * 0.62) * s, z + (r() - 0.5) * 0.5 * s), q, V(rr, rr * 0.92, rr)));
  }
};
export const bush = (b: Batch, x: number, y: number, z: number, s = 1, c = 0) => {
  b.add(ico, leafM(c), new THREE.Matrix4().compose(V(x, y + 0.42 * s, z), new THREE.Quaternion(), V(0.72 * s, 0.5 * s, 0.66 * s)));
};

// ---------------- radial painted hill / mountain mesh ----------------
/** grid heightfield mesh with optional vertex colours; uv in metres/tile */
export const heightMesh = (
  x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, hf: (x: number, z: number) => number,
  uvTile = 4, col?: (x: number, z: number, y: number) => [number, number, number],
) => {
  const n = (nx + 1) * (nz + 1);
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), cols = col ? new Float32Array(n * 3) : null;
  let p = 0, u = 0;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz, y = hf(x, z);
    pos[p++] = x; pos[p++] = y; pos[p++] = z;
    uv[u++] = x / uvTile; uv[u++] = z / uvTile;
    if (cols && col) { const c = col(x, z, y); cols[(i + j * (nx + 1)) * 3] = c[0]; cols[(i + j * (nx + 1)) * 3 + 1] = c[1]; cols[(i + j * (nx + 1)) * 3 + 2] = c[2]; }
  }
  const idx: number[] = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = i + j * (nx + 1), b = a + 1, c = a + (nx + 1), d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (cols) g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
/** big soft painted backdrop mountain with its own colour ramp (no map needed: vertex colours + two-tone) */
export const backdropHill = (b: Batch, cx: number, cz: number, w: number, d: number, h: number, col: string, seed = 1) => {
  const geo = heightMesh(-w, w, -d, d, 26, 18, (x, z) => {
    const rho = Math.hypot(x / w, z / d);
    if (rho >= 1) return 0;
    const a = Math.atan2(z, x);
    const ridge = 0.78 + 0.14 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 7 + seed * 2.3);
    return h * Math.pow(1 - rho, 1.35) * ridge;
  });
  const mat = lam("backdrop" + col + seed, () => ({ color: col }));
  b.add(geo, mat, new THREE.Matrix4().makeTranslation(cx, D0 - 0.5, cz));
};

// ---------------- boats, seaplane (procedural props, origin = waterline / float base) ----------------
const shadowed = <T extends THREE.Object3D>(o: T): T => { o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
export const makeBoat = (hullCol: string, cabinCol: string, trimCol: string) => {
  const g = new THREE.Group();
  const hullM = lam("boatHull" + hullCol, () => ({ color: hullCol })), cabM = lam("boatCab" + cabinCol, () => ({ color: cabinCol }));
  const trimM = lam("boatTrim" + trimCol, () => ({ color: trimCol })), woodM = lam("boatDeck", () => ({ color: "#c99a5f" }));
  const glass = lam("boatGlass", () => ({ color: "#2d4a68" }));
  const half = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const hull = new THREE.Mesh(half, hullM); hull.scale.set(2.5, 1.0, 0.9); hull.position.y = 0.72; g.add(hull);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 18), woodM); deck.scale.set(2.42, 1, 0.86); deck.position.y = 0.74; g.add(deck);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 0.16, 18, 1, true), lam("boatStripe" + trimCol, () => ({ color: trimCol, side: THREE.DoubleSide })));
  stripe.scale.set(2.5, 1, 0.9); stripe.position.y = 0.48; g.add(stripe);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 1.0), cabM); cab.position.set(-0.55, 1.28, 0); g.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.25), trimM); roof.position.set(-0.55, 1.82, 0); g.add(roof);
  for (const s of [-1, 1]) for (const x of [-0.88, -0.3]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.06), glass); w.position.set(x, 1.42, s * 0.51); g.add(w);
  }
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.85, 12), lam("boatFunnel", () => ({ color: "#e2a13c" }))); funnel.position.set(-1.0, 2.15, 0); g.add(funnel);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.2, 12), lam("boatBand", () => ({ color: "#c0353a" }))); band.position.set(-1.0, 2.4, 0); g.add(band);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.3, 8), woodM); mast.position.set(0.55, 1.9, 0); g.add(mast);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.04), lam("boatFlag", () => ({ color: trimCol }))); flag.position.set(0.86, 2.85, 0); g.add(flag);
  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.07, 8, 16), lam("boatBuoy", () => ({ color: "#f4f0e6" }))); buoy.position.set(0.1, 1.1, 0.53); g.add(buoy);
  return shadowed(g);
};

export const makeSeaplane = () => {
  const g = new THREE.Group();
  const bodyM = lam("spBody", () => ({ color: "#f2b632" })), accM = lam("spAccent", () => ({ color: "#d64535" }));
  const trimM = lam("spTrim", () => ({ color: "#f7f1e1" })), darkM = lam("spDark", () => ({ color: "#3a3f52" }));
  const fuse = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), bodyM); fuse.scale.set(1.55, 0.42, 0.42); fuse.position.set(0, 1.15, 0); g.add(fuse);
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.34, 16).rotateZ(Math.PI / 2), accM); cowl.position.set(1.3, 1.15, 0); g.add(cowl);
  const spin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 12).rotateZ(-Math.PI / 2), trimM); spin.position.set(1.6, 1.15, 0); g.add(spin);
  const prop = new THREE.Group(); prop.position.set(1.62, 1.15, 0);
  for (const a of [0, Math.PI / 2]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.55, 0.14), darkM); bl.rotation.x = a; prop.add(bl); }
  prop.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), darkM)); prop.name = "prop"; g.add(prop);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 3.5), bodyM); wing.position.set(-0.05, 1.84, 0); g.add(wing);
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.11, 0.34), accM); tip.position.set(-0.05, 1.84, s * 1.62); g.add(tip);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.82, 0.07), darkM); strut.position.set(0.32, 1.04, s * 0.55); strut.rotation.x = s * 0.16; g.add(strut);
    const strut2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.65, 0.07), darkM); strut2.position.set(-0.42, 1.1, s * 0.55); strut2.rotation.x = s * 0.16; g.add(strut2);
  }
  const glass = lam("spGlass", () => ({ color: "#2d4a68" }));
  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.5), glass); wind.position.set(0.22, 1.52, 0); g.add(wind);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.09), accM); fin.position.set(-1.36, 1.62, 0); g.add(fin);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 1.45), bodyM); stab.position.set(-1.36, 1.26, 0); g.add(stab);
  for (const s of [-1, 1]) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), trimM); fl.scale.set(1.15, 0.24, 0.24); fl.position.set(0.12, 0.3, s * 0.62); g.add(fl);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), accM); nose.scale.set(0.3, 0.22, 0.22); nose.position.set(1.22, 0.3, s * 0.62); g.add(nose);
  }
  return shadowed(g);
};

// ---------------- harbor clock face + hands ----------------
const clockFaceTex = () => ctex("wd_clockface", 512, 512, (g) => {
  const c = 256;
  g.fillStyle = "#f8f1dd"; g.beginPath(); g.arc(c, c, 250, 0, 7); g.fill();
  g.strokeStyle = "#26324e"; g.lineWidth = 16; g.beginPath(); g.arc(c, c, 232, 0, 7); g.stroke();
  g.strokeStyle = "#c8963c"; g.lineWidth = 5; g.beginPath(); g.arc(c, c, 204, 0, 7); g.stroke();
  g.lineCap = "round"; g.strokeStyle = "#26324e";
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30, big = i % 5 === 0;
    g.lineWidth = big ? 13 : 4;
    const r0 = big ? 168 : 190, r1 = 216;
    g.beginPath(); g.moveTo(c + r0 * Math.sin(a), c - r0 * Math.cos(a)); g.lineTo(c + r1 * Math.sin(a), c - r1 * Math.cos(a)); g.stroke();
  }
  g.fillStyle = "#c8963c";
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; g.beginPath(); g.arc(c + 138 * Math.sin(a), c - 138 * Math.cos(a), 13, 0, 7); g.fill(); }
  // painted inner shade ring
  g.strokeStyle = "rgba(120,110,140,0.18)"; g.lineWidth = 22; g.beginPath(); g.arc(c, c, 200, Math.PI * 0.9, Math.PI * 1.6); g.stroke();
});
/** hands pivot at the clock centre; geometry points to 12 o'clock (+y); caller sets rotation.z = -angle */
export const buildClockHands = (parent: THREE.Object3D) => {
  const mk = (w: number, len: number, col: string, z: number, tail = 0.18) => {
    const geo = new THREE.BoxGeometry(w, len, 0.05); geo.translate(0, len / 2 - tail, 0);
    const m = new THREE.Mesh(geo, lam("hand" + col, () => ({ color: col })));
    m.position.set(TOWER.x, TOWER.clockY, FACE_Z + z); m.castShadow = false; parent.add(m); return m;
  };
  const hour = mk(0.16, 1.0, "#26324e", 0.11), minute = mk(0.12, 1.42, "#26324e", 0.15), second = mk(0.055, 1.52, "#c73a36", 0.19, 0.32);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16).rotateX(Math.PI / 2), lam("handHub", () => ({ color: "#d9a441" })));
  hub.position.set(TOWER.x, TOWER.clockY, FACE_Z + 0.23); parent.add(hub);
  return { hour, minute, second };
};

// ---------------- harbor set (local origin) ----------------
export type ClockHands = { hour: THREE.Mesh; minute: THREE.Mesh; second: THREE.Mesh };
export type HarborSet = { group: THREE.Group; boats: THREE.Group[]; plane: THREE.Group; prop: THREE.Group; hands: ClockHands };
const QUAY_Z = 2.6; // south face of the stone quay

export const buildHarbor = (): HarborSet => {
  const group = new THREE.Group(), b = new Batch();
  const grassM = lam("grassH", () => ({ map: grassHD() }));
  const cobbleM = lam("cobbleH", () => ({ map: cobbleHD() }));
  const wallM = lam("wallH", () => ({ map: stoneHD("wd_wallH", ["#d6c4a8", "#cab89c", "#dfcfb4", "#c0ae94"], "#93826c") }));
  const copeM = lam("copeH", () => ({ map: stoneHD("wd_copeH", ["#eadfcc", "#e0d4c0", "#efe5d4", "#d8cbb7"], "#a89a88") }));
  const towerM = lam("towerH", () => ({ map: stoneHD("wd_towerH", ["#e6d8c4", "#d9cab4", "#eee2d0", "#cfc0aa"], "#9a8a7a") }));
  const slateM = roofMat("#5d6f9a");
  const ironM = lam("ironH", () => ({ color: "#3d4250" }));

  // land block (stone sides), quay paving, grass, coping lip
  b.add(boxGeo(V(-100, -5, -130), V(100, D0 - 0.04, QUAY_Z), 4), wallM);
  b.add(slab(-100, 100, D0, QUAY_Z - 0.05, QUAY_Z + 0.42, 100 / 3, 0.5 / 3), copeM);
  // promenade paving with a lighter band, grass behind
  b.add(slab(-100, 100, D0 + 0.015, -5.6, QUAY_Z, 100 / 3, 8.2 / 3), cobbleM);
  b.add(slab(-100, 100, D0 - 0.06, -140, -5.6, 50, 33.6), grassM);

  // harbor houses on the flat ground in front of the hill (visible in the quay and wide shots)
  const ROW: [number, number, number, number, number, number, number][] = [
    [-30.0, -8.4, 0.05, 8.0, 7.0, 8.4, 1], [-21.6, -8.8, -0.04, 8.2, 7.0, 9.6, 4], [-13.0, -8.0, 0.03, 8.0, 7.0, 8.6, 0],
    [-4.6, -7.8, 0.0, 8.2, 7.0, 9.7, 5], [4.2, -7.7, -0.02, 8.4, 7.0, 8.5, 2], [12.2, -8.3, -0.06, 7.8, 6.6, 8.0, 3],
    [-38.5, -8.6, 0.06, 7.8, 7.0, 9.2, 6], [-47.0, -8.4, 0.0, 8.4, 7.0, 10.4, 3],
    [-26.0, -19.0, 0.02, 9.0, 8.0, 11.6, 2], [-15.5, -19.2, -0.03, 9.0, 8.0, 12.4, 5], [-5.0, -19.4, 0.0, 8.6, 8.0, 11.2, 0],
    [5.0, -20.2, 0.03, 8.4, 7.6, 10.8, 1], [14.5, -20.5, -0.02, 8.0, 7.2, 10.2, 6],
    [54.5, -9.5, -0.16, 8.0, 7.0, 8.4, 3], [63.4, -9.8, -0.1, 8.6, 7.0, 9.8, 4], [58.0, -20.5, -0.1, 9.0, 8.0, 11.2, 2],
  ];
  for (const [x, z, yaw, w, d, h, si] of ROW) house(b, x, z, yaw, w, d, h, si);

  // hill surface (grass) with the path ribbon, terrace, houses and trees
  const hillYMesh = (x: number, z: number) => {
    const rho = Math.hypot((x - HILL.cx) / HILL.rx, (z - HILL.cz) / HILL.rz);
    return rho >= 1.0 ? D0 - 0.5 : hillY(x, z) - 0.02;
  };
  b.add(heightMesh(HILL.cx - HILL.rx * 1.03, HILL.cx + HILL.rx * 1.03, HILL.cz - HILL.rz * 1.03, HILL.cz + HILL.rz * 1.03, 72, 72, hillYMesh, 4),
    lam("grassHill", () => ({ map: grassHD() })));

  // path ribbon
  {
    const N = 72, W = 2.1, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let len = 0, prev: [number, number] | null = null;
    for (let i = 0; i <= N; i++) {
      const u = i / N, [px, , pz] = hillPathAt(u), [qx, , qz] = hillPathAt(Math.min(1, u + 0.01)), [rx, , rz] = hillPathAt(Math.max(0, u - 0.01));
      let tx = qx - rx, tz = qz - rz; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const nx = -tz, nz = tx, hw = W / 2 * (1 + 0.25 * Math.abs(Math.sin(u * 21)));
      const lx = px + nx * hw, lz = pz + nz * hw, rxp = px - nx * hw, rzp = pz - nz * hw;
      if (prev) len += Math.hypot(px - prev[0], pz - prev[1]); prev = [px, pz];
      pos.push(lx, hillY(lx, lz) + 0.08, lz, rxp, hillY(rxp, rzp) + 0.08, rzp);
      uv.push(0, len / 2.2, W / 2.2, len / 2.2);
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    b.add(g, lam("pathCobble", () => ({ map: cobbleHD() })));
  }

  // hillside houses (bases follow the slope)
  const HILLHOUSES: [number, number, number, number, number, number, number][] = [
    [6.8, -19.0, 0.32, 6.6, 5.6, 5.8, 0], [37.6, -25.0, -0.42, 7.6, 6.0, 6.2, 3], [28.6, -16.8, -0.3, 6.2, 5.4, 5.4, 2],
    [12.4, -43.0, 0.2, 6.8, 5.6, 5.6, 1], [31.0, -45.0, -0.25, 7.4, 6.0, 6.2, 4], [42.5, -32.0, -0.6, 5.8, 5.2, 5.0, 6],
  ];
  for (const [x, z, yaw, w, d, h, si] of HILLHOUSES) house(b, x, z, yaw, w, d, h, si, hillY(x, z) - 0.35);

  // trees & bushes on the hill and by the town
  const TREES: [number, number, number][] = [
    [10.5, -13.6, 1.05], [36.5, -15.5, 1.15], [42.5, -20.5, 0.95], [9.0, -25.0, 0.9], [33.0, -22.0, 0.85],
    [4.8, -34.0, 1.1], [38.5, -39.0, 1.0], [19.5, -46.5, 0.9], [26.5, -51.0, 1.1], [-1.5, -22.0, 1.15],
    [-4.5, -29.5, 1.25], [44.0, -44.0, 1.05], [15.5, -12.6, 0.85], [39.5, -8.6, 1.0], [-12.5, -13.2, 1.1],
    [-23.5, -14.4, 1.2], [-34.0, -14.0, 1.15], [52.0, -17.0, 1.1], [49.5, -28.0, 1.0], [-8.5, -36.5, 1.2],
  ];
  TREES.forEach(([x, z, s], i) => tree(b, x, z, hillY(x, z) - 0.05, s, i + 1));
  const BUSHES: [number, number, number][] = [
    [11.8, -11.2, 1.1], [35.0, -12.4, 1.0], [41.0, -17.4, 0.9], [10.6, -21.0, 0.95], [32.5, -19.4, 0.8], [15.0, -16.5, 0.9],
    [25.5, -12.6, 1.0], [44.5, -24.5, 0.9], [4.0, -28.0, 0.9], [36.0, -33.0, 0.95], [-9.0, -11.0, 0.9], [-19.0, -11.6, 0.9],
  ];
  BUSHES.forEach(([x, z, s], i) => bush(b, x, hillY(x, z) - 0.02, z, s, i));

  // lookout terrace: slab, side + back parapets, corner pillars
  {
    const tx0 = TERRACE.x - TERRACE.w / 2, tx1 = TERRACE.x + TERRACE.w / 2, tz0 = TERRACE.z - TERRACE.d / 2, tz1 = TERRACE.z + TERRACE.d / 2, ty = TERRACE.y;
    b.add(boxGeo(V(tx0, ty - 0.5, tz0), V(tx1, ty, tz1), 3), copeM);
    b.add(slab(tx0 + 0.25, tx1 - 0.25, ty + 0.012, tz0 + 0.25, tz1 - 0.25, TERRACE.w / 2.4, TERRACE.d / 2.4), cobbleM);
    b.add(boxGeo(V(tx0, ty, tz0 - 0.32), V(tx1, ty + 0.72, tz0), 2), towerM);
    b.add(boxGeo(V(tx0 - 0.32, ty, tz0), V(tx0, ty + 0.72, tz1 + 0.1), 2), towerM);
    b.add(boxGeo(V(tx1, ty, tz0), V(tx1 + 0.32, ty + 0.72, tz1 + 0.1), 2), towerM);
    for (const px of [tx0 - 0.1, tx1 + 0.1]) {
      b.add(boxGeo(V(px - 0.42, ty, tz1 - 0.42), V(px + 0.42, ty + 1.25, tz1 + 0.42), 2), towerM);
      b.add(new THREE.SphereGeometry(0.34, 12, 9), copeM, new THREE.Matrix4().makeTranslation(px, ty + 1.55, tz1));
    }
  }

  // clock tower: plinth, shaft, string courses, cornice, belfry, spire, clock
  {
    const cx = TOWER.x, cz = TOWER.z, hw = TOWER.w / 2, y0 = 29.4;
    b.add(boxGeo(V(cx - hw - 0.75, y0, cz - hw - 0.75), V(cx + hw + 0.75, TOWER.clockY - 4.6, cz + hw + 0.75), 3), towerM);
    b.add(boxGeo(V(cx - hw, TOWER.clockY - 4.9, cz - hw), V(cx + hw, TOWER.bodyTop, cz + hw), 3), towerM);
    for (const yy of [TOWER.clockY - 5.2, TOWER.clockY + 2.3]) b.add(boxGeo(V(cx - hw - 0.16, yy, cz - hw - 0.16), V(cx + hw + 0.16, yy + 0.34, cz + hw + 0.16), 2), copeM);
    b.add(boxGeo(V(cx - hw - 0.38, TOWER.bodyTop, cz - hw - 0.38), V(cx + hw + 0.38, TOWER.bodyTop + 0.62, cz + hw + 0.38), 2), copeM);
    // belfry
    const by = TOWER.bodyTop + 0.62;
    b.add(boxGeo(V(cx - 2.05, by, cz - 2.05), V(cx + 2.05, by + 2.3, cz + 2.05), 2.4), towerM);
    const dark = lam("belfryDark", () => ({ color: "#2c3550" }));
    const bz = 2.07, ba = 0.66, bl = 1.7;
    // one dark arched opening plane on each face, 1 cm proud of the belfry wall
    b.add(quad(V(cx - ba, by + 0.3, cz + bz + 0.01), V(cx + ba, by + 0.3, cz + bz + 0.01), V(cx + ba, by + 0.3 + bl, cz + bz + 0.01), V(cx - ba, by + 0.3 + bl, cz + bz + 0.01)), dark);
    b.add(quad(V(cx + ba, by + 0.3, cz - bz - 0.01), V(cx - ba, by + 0.3, cz - bz - 0.01), V(cx - ba, by + 0.3 + bl, cz - bz - 0.01), V(cx + ba, by + 0.3 + bl, cz - bz - 0.01)), dark);
    b.add(quad(V(cx + bz + 0.01, by + 0.3, cz - ba), V(cx + bz + 0.01, by + 0.3, cz + ba), V(cx + bz + 0.01, by + 0.3 + bl, cz + ba), V(cx + bz + 0.01, by + 0.3 + bl, cz - ba)), dark);
    b.add(quad(V(cx - bz - 0.01, by + 0.3, cz + ba), V(cx - bz - 0.01, by + 0.3, cz - ba), V(cx - bz - 0.01, by + 0.3 + bl, cz - ba), V(cx - bz - 0.01, by + 0.3 + bl, cz + ba)), dark);
    b.add(boxGeo(V(cx - 2.35, by + 2.3, cz - 2.35), V(cx + 2.35, by + 2.62, cz + 2.35), 2), copeM);
    // spire + finial
    const sp = new THREE.ConeGeometry(2.75, TOWER.apex - (by + 2.62), 4, 1); sp.rotateY(Math.PI / 4);
    b.add(sp, slateM, new THREE.Matrix4().makeTranslation(cx, (TOWER.apex + by + 2.62) / 2, cz));
    b.add(new THREE.SphereGeometry(0.22, 10, 8), lam("goldFinial", () => ({ color: "#e7b84a" })), new THREE.Matrix4().makeTranslation(cx, TOWER.apex + 0.12, cz));
    b.add(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6), ironM, new THREE.Matrix4().makeTranslation(cx, TOWER.apex + 0.7, cz));
    // clock surround + face
    const ring = new THREE.TorusGeometry(1.66, 0.17, 10, 40);
    b.add(ring, lam("clockRing", () => ({ color: "#e2ae42" })), new THREE.Matrix4().makeTranslation(cx, TOWER.clockY, FACE_Z + 0.075));
    const backDisc = new THREE.CylinderGeometry(1.8, 1.8, 0.12, 40).rotateX(Math.PI / 2);
    b.add(backDisc, copeM, new THREE.Matrix4().makeTranslation(cx, TOWER.clockY, FACE_Z - 0.03));
  }
  // breakwater + lighthouse on the right of the bay (seen in wide shots / lifted by the flood)
  b.add(boxGeo(V(50, -3, QUAY_Z), V(54.4, 2.0, 26), 3.5), lam("cliffBW", () => ({ map: cliffTex() })));
  b.add(new THREE.CylinderGeometry(2.3, 2.6, 5.0, 14), lam("cliffBW", () => ({ map: cliffTex() })), new THREE.Matrix4().makeTranslation(52.2, 0.4, 27.2));
  {
    const lx = 52.2, lz = 27.2, ly = 2.8;
    const white = lam("lhWhite", () => ({ color: "#f3eee2" })), red = lam("lhRed", () => ({ color: "#cf4a3f" }));
    const bands: [number, number, number, number][] = [[1.55, 1.4, 3.4, 0], [1.35, 1.25, 3.0, 1], [1.2, 1.05, 2.6, 0], [1.02, 0.95, 2.2, 1]];
    let yy = ly;
    for (const [rb, rt, h, c] of bands) { b.add(new THREE.CylinderGeometry(rt, rb, h, 16), c ? red : white, new THREE.Matrix4().makeTranslation(lx, yy + h / 2, lz)); yy += h; }
    b.add(new THREE.CylinderGeometry(1.3, 1.3, 0.24, 16), ironM, new THREE.Matrix4().makeTranslation(lx, yy + 0.12, lz)); yy += 0.24;
    b.add(new THREE.CylinderGeometry(0.82, 0.82, 1.35, 12), lam("lhGlass", () => ({ color: "#ffe6a0" })), new THREE.Matrix4().makeTranslation(lx, yy + 0.68, lz)); yy += 1.35;
    b.add(new THREE.ConeGeometry(1.05, 1.2, 14), red, new THREE.Matrix4().makeTranslation(lx, yy + 0.6, lz));
    // keeper's cottage
    house(b, 56.2, 21.5, -0.4, 5.2, 4.6, 4.2, 0, 2.0);
  }

  // quay furniture: bollards, lamp posts, a bench
  for (let x = -56.25; x <= 56.25; x += 7.5) {
    b.add(new THREE.CylinderGeometry(0.17, 0.21, 0.46, 10), ironM, new THREE.Matrix4().makeTranslation(x, D0 + 0.23, QUAY_Z - 0.36));
    b.add(new THREE.SphereGeometry(0.19, 10, 8), ironM, new THREE.Matrix4().makeTranslation(x, D0 + 0.5, QUAY_Z - 0.36));
  }
  for (const x of [-26, -9.5, 9.5, 30]) {
    b.add(new THREE.CylinderGeometry(0.075, 0.11, 4.0, 8), lam("lampPost", () => ({ color: "#31525a" })), new THREE.Matrix4().makeTranslation(x, D0 + 2.0, -3.6));
    b.add(new THREE.BoxGeometry(0.62, 0.1, 0.1), ironM, new THREE.Matrix4().makeTranslation(x - 0.25, D0 + 3.95, -3.6));
    b.add(new THREE.BoxGeometry(0.32, 0.42, 0.32), lam("lampGlow", () => ({ color: "#ffe8a6" })), new THREE.Matrix4().makeTranslation(x - 0.5, D0 + 3.68, -3.6));
    b.add(new THREE.ConeGeometry(0.28, 0.2, 4).rotateY(Math.PI / 4), ironM, new THREE.Matrix4().makeTranslation(x - 0.5, D0 + 3.97, -3.6));
  }
  b.add(boxGeo(V(-31.8, D0, -2.9), V(-29.4, D0 + 0.46, -2.3), 1), lam("benchWood", () => ({ color: "#a86c44" })));
  b.add(boxGeo(V(-31.8, D0 + 0.46, -3.02), V(-29.4, D0 + 1.12, -2.86), 1), lam("benchWood", () => ({ color: "#a86c44" })));
  for (const x of [-31.6, -29.6]) b.add(boxGeo(V(x - 0.08, D0, -3.02), V(x + 0.08, D0 + 1.1, -2.3), 1), ironM);

  // backdrop headlands far behind the town
  backdropHill(b, -68, -150, 80, 40, 46, "#7fae86", 1.3);
  backdropHill(b, 84, -160, 92, 44, 56, "#6f9e8c", 2.1);
  b.build(group);

  // clock face (lit) placed at the front wall
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.56, 48), lam("clockFace", () => ({ map: clockFaceTex() })));
  face.position.set(TOWER.x, TOWER.clockY, FACE_Z + 0.045); group.add(face);
  const hands = buildClockHands(group);

  // boats & seaplane
  const boats: THREE.Group[] = [];
  const addBoat = (o: THREE.Object3D, x: number, z: number, yaw: number, s = 1) => { o.position.set(x, 0, z); o.rotation.y = yaw; o.userData.yaw = yaw; o.scale.setScalar(s); group.add(o); boats.push(o as THREE.Group); };
  addBoat(makeBoat("#cf4a3c", "#f6ecd6", "#2f6f9a"), 1.8, 15.5, 0.32);
  addBoat(makeBoat("#2f7f96", "#f6ecd6", "#e2a13c"), -18.5, 17.0, -0.5);
  addBoat(makeBoat("#e2a13c", "#f6ecd6", "#b8452f"), 5.6, 6.2, 0.1);
  addBoat(makeBoat("#3f78b8", "#f6ecd6", "#cf4a3c"), 15.6, 5.7, -0.08);
  addBoat(makeBoat("#8f4a6a", "#f6ecd6", "#f0c14b"), -20.5, 6.4, 0.2, 0.74);
  const plane = makeSeaplane(); plane.position.set(27.5, 0, 5.7); plane.rotation.y = -0.22; group.add(plane);
  const prop = plane.getObjectByName("prop") as THREE.Group;
  return { group, boats, plane, prop, hands };
};

// ---------------- towering wave wall (shared by harbor, ocean, Everest) ----------------
/** curved sheet: deep foot in front, face leaning back, a lip curling forward at the top. Origin = base centre. */
export const wallGeo = (width: number, H: number, arc = 0.004) => {
  const PY = [0, 0.1, 0.28, 0.48, 0.68, 0.84, 0.94, 1.0, 0.95];
  const PZ = [0.34, 0.25, 0.1, 0.0, -0.1, -0.17, -0.18, -0.07, 0.09];
  const NX = 44, NV = PY.length - 1;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NX; i++) {
    const fx = i / NX - 0.5, x = fx * width;
    for (let j = 0; j <= NV; j++) {
      pos.push(x, PY[j] * H, PZ[j] * H * 0.3 + arc * x * x);
      uv.push(x / 26 + 0.5, PY[j]);
    }
  }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + 1, c = a + NV + 1, d = c + 1;
    idx.push(a, c, d, a, d, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
export const waveMat = () => lam("waveWall", () => ({ map: waveTex(), color: "#6d97d2", side: THREE.DoubleSide }));

// ---------------- Everest (local origin at the foot of the massif; world places the group at EVEREST_X) ----------------
const bump = (x: number, z: number, cx: number, cz: number, h: number, r: number, p = 1.15) => {
  const d = Math.hypot(x - cx, z - cz) / r; return d >= 1 ? 0 : h * Math.pow(1 - d, p);
};
export const everestH = (x: number, z: number) => {
  let y = bump(x, z, 0, -3, 47.5, 25, 1.04);
  y = Math.max(y, bump(x, z, -12, 3, 30, 16, 1.06), bump(x, z, 11, 5, 33, 18, 1.06), bump(x, z, 2, 12, 19, 14, 1.2),
    bump(x, z, -5, -14, 38, 20, 1.1), bump(x, z, -25, 13, 13, 13, 1.1), bump(x, z, 24, 15, 15, 14, 1.1), bump(x, z, -9, -27, 24, 16, 1.2));
  const amp = Math.min(1, Math.max(0, y / 22));
  // sharp painted aretes running down from the summits
  const r1 = 1 - Math.abs(Math.sin(x * 0.17 + z * 0.09 + 1.5 * Math.sin(z * 0.06 + 0.7)));
  const r2 = 1 - Math.abs(Math.sin(x * 0.29 - z * 0.21 + 0.9 * Math.sin(x * 0.08)));
  y += amp * (3.3 * Math.pow(r1, 1.7) + 1.9 * Math.pow(r2, 2.0) - 1.5);
  y += amp * (0.55 * Math.sin(x * 1.05 + z * 0.6) + 0.45 * Math.sin(z * 1.25 - x * 0.7));
  return Math.max(0, y);
};
// vertex colours encode the DESIRED sunlit (golden-light) colour: the shader multiplies them by the
// rockPaint base (~0.78 linear) and the golden key light, so we divide that back out and let two-tone
// shading turn the shaded side into deep blue-violet snow and slate.
const EV_RT = 0.78, EV_LIT: [number, number, number] = [1.52, 0.86, 0.48];
const evC = (r: number, g: number, b: number): [number, number, number] => [
  Math.min(3.2, r / (EV_RT * EV_LIT[0])), Math.min(3.2, g / (EV_RT * EV_LIT[1])), Math.min(3.2, b / (EV_RT * EV_LIT[2])),
];
const EV_SNOW = evC(0.97, 0.985, 1.02), EV_SNOW2 = evC(0.82, 0.87, 0.97), EV_SNOW3 = evC(0.64, 0.72, 0.9);
const EV_ROCK = evC(0.42, 0.41, 0.56), EV_ROCK2 = evC(0.27, 0.28, 0.46), EV_ROCK3 = evC(0.5, 0.43, 0.5), EV_ROCK4 = evC(0.36, 0.29, 0.34);
const evMix = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export type EverestSet = { group: THREE.Group };
export const buildEverest = (): EverestSet => {
  const group = new THREE.Group();
  const geo = heightMesh(-48, 48, -34, 38, 150, 116, everestH, 12, (x, z, y) => {
    const e = 0.6, gx = (everestH(x + e, z) - everestH(x - e, z)) / (2 * e), gz = (everestH(x, z + e) - everestH(x, z - e)) / (2 * e);
    const g = Math.hypot(gx, gz), ny = 1 / Math.sqrt(1 + g * g); // 1 = flat, 0 = cliff
    const sl = 16.5 + 3.1 * Math.sin(x * 0.27 + z * 0.19) + 1.7 * Math.sin(x * 0.57 - z * 0.41 + 1.3) + 0.9 * Math.sin(z * 0.9 + x * 0.3);
    // painted finger pattern that decides where rock breaks through the snow
    const finger = 0.6 * Math.sin(x * 0.62 + z * 0.34 + 2.3 * Math.sin(z * 0.17 + 0.4)) + 0.4 * Math.sin(x * 1.25 - z * 0.72 + 0.8);
    const gully = 0.5 * Math.sin(x * 0.42 - z * 0.58 + 1.1) + 0.5 * Math.sin(z * 0.95 + x * 0.2);
    const high = y - sl;
    let c: [number, number, number];
    if (high > -3.2) {
      // snow zone: heavy snow on gentler faces, warm-grey rock on cliffs and in leaping fingers
      const steep = clamp01((0.72 - ny) / 0.34);            // steepness 0..1
      const edge = clamp01((high + 3.2) / 4.5);              // fade the snow line in
      const streak = clamp01((finger - 0.18 + 0.35 * steep) / 0.5);
      const snowAmt = clamp01(edge * (1 - 0.86 * steep) * (1 - 0.8 * streak));
      const snowCol = evMix(EV_SNOW3, EV_SNOW, clamp01(0.25 + 0.5 * ny + high / 26 + 0.15 * gully));
      const rockCol = evMix(EV_ROCK2, EV_ROCK, clamp01(0.45 + 0.4 * gully));
      c = evMix(rockCol, snowCol, snowAmt);
    } else {
      // rock zone: slate faces with warmer bands and snow dusting in the gullies
      const band = 0.5 + 0.5 * Math.sin(y * 0.42 + x * 0.13 + 0.8 * Math.sin(z * 0.22) + 1.2 * gully);
      c = evMix(EV_ROCK2, EV_ROCK, band);
      c = evMix(c, EV_ROCK3, clamp01(gully * 0.9) * 0.55);
      c = evMix(c, EV_ROCK4, clamp01((10 - y) / 10) * 0.5);
      // low snow tongues spilling down the couloirs
      const tongue = clamp01((gully - 0.18) / 0.4) * clamp01((y - 7) / 9) * clamp01(ny * 1.4);
      c = evMix(c, EV_SNOW2, tongue * 0.85);
    }
    // subtle painted blotches
    const mott = 0.94 + 0.08 * Math.sin(x * 0.31 + z * 0.27) * Math.sin(z * 0.19 - x * 0.11 + 1.7);
    return [c[0] * mott, c[1] * mott, c[2] * mott];
  });
  const mesh = new THREE.Mesh(geo, lam("everest", () => ({ map: rockPaint(), vertexColors: true })));
  mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  return { group };
};

// ---------------- space bodies (local to SPACE_X) ----------------
export type SpaceSet = { group: THREE.Group; earth: THREE.Mesh; orbs: THREE.Mesh[]; minis: THREE.Mesh[]; sun: THREE.Mesh };
export const buildSpace = (): SpaceSet => {
  const group = new THREE.Group();
  const sg = new THREE.SphereGeometry(1, 48, 32);
  const earthM = lam("earthM", () => ({ map: earthTex() }));
  const oceanM = lam("oceanM", () => ({ map: oceanTex() }));
  const sunM = new THREE.MeshBasicMaterial({ map: sunTex(), color: new THREE.Color(1.14, 1.0, 0.82), fog: false });
  const mk = (m: THREE.Material, lit = true) => { const o = new THREE.Mesh(sg, m); o.receiveShadow = lit; group.add(o); return o; };
  const earth = mk(earthM), sun = mk(sunM, false);
  const orbs = Array.from({ length: 8 }, () => mk(oceanM));
  const minis = Array.from({ length: 26 }, () => mk(earthM));
  return { group, earth, orbs, minis, sun };
};

/** soft radial glow texture (atmospheres, sun halo, space dust) */
export const glowTex = (key: string, stops: [number, string][]) => ctex("glow_" + key, 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
