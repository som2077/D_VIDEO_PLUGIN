// Static 3D Sets & Dynamic Vehicles: 24/7 Vice Bodega Store, Downtown Armored Truck Ambush, Vice Causeway Bridge Chase, and Ocean Drive Promenade.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { STORE_ORIG, TRUCK_ORIG, CHASE_ORIG, BLVD_ORIG, SHOTS, camAt } from "./story";
import { asphaltHD, tileFloorHD, shelfSnacksHD, viceFacadeHD, armoredSideHD, harborWaterHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m;
};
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
export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat); if (l) l.push(x); else this.g.set(mat, [x]);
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

export type Ray = { o: THREE.Vector3; d: THREE.Vector3; len: number };
export const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) {
    for (let f = s.a; f < s.b; f += 4) {
      const c = camAt(s.id, f), o = V(...c.pos), look = V(...c.look);
      const fw = look.clone().sub(o), len = fw.length();
      if (len < 0.1) continue;
      fw.normalize(); out.push({ o, d: fw, len });
    }
  }
  return out;
};
const inTheWay = (rays: Ray[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
  for (const { o, d, len } of rays) {
    let t0 = 0, t1 = len;
    for (const [oo, dd, a, b] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) {
      if (Math.abs(dd) < 1e-9) { if (oo < a || oo > b) t0 = Infinity; continue; }
      const ta = (a - oo) / dd, tb = (b - oo) / dd;
      t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
    }
    if (t0 <= t1) return true;
  }
  return false;
};

export const makeProp = (_kind: "trashbin", s: number) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.20 * s, 0.78 * s, 10).translate(0, 0.39 * s, 0), lam("bin", () => ({ color: "#3d4654" }))));
  return g;
};

const addPalm = (b: Batch, x: number, y: number, z: number, h: number, rays: Ray[]) => {
  if (inTheWay(rays, x - 0.8, x + 0.8, y, y + h, z - 0.8, z + 0.8)) return;
  const trunk = lam("palmTrunk", () => ({ color: "#8c6548" }));
  const leaf = lam("palmLeaf", () => ({ color: "#398a4a" }));
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const sh = h / segs, cx = x + Math.sin(i * 0.35) * 0.22;
    b.add(new THREE.CylinderGeometry(0.15 - i * 0.015, 0.18 - i * 0.015, sh + 0.04, 8), trunk,
      new THREE.Matrix4().makeTranslation(cx, y + (i + 0.5) * sh, z));
  }
  const tx = x + Math.sin((segs - 1) * 0.35) * 0.22, ty = y + h;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const m = new THREE.Matrix4().makeTranslation(tx + Math.cos(a) * 0.95, ty - 0.1, z + Math.sin(a) * 0.95)
      .multiply(new THREE.Matrix4().makeRotationY(-a))
      .multiply(new THREE.Matrix4().makeRotationZ(-0.28));
    b.add(new THREE.BoxGeometry(1.9, 0.09, 0.42), leaf, m);
  }
};

export const buildSets = (root: THREE.Object3D, rays: Ray[]) => {
  const b = new Batch();
  const roadM = lam("asphaltLanes", () => ({ map: asphaltHD(true) }));
  const concreteM = lam("concrete", () => ({ color: "#c8bfb2" }));
  const tileM = lam("tileFloor", () => ({ map: tileFloorHD() }));
  const shelfM = lam("shelfSnacks", () => ({ map: shelfSnacksHD() }));
  const counterM = lam("counterWood", () => ({ color: "#a6633c" }));
  const regM = lam("cashReg", () => ({ color: "#2b3242" }));
  const wallStoreM = lam("storeWall", () => ({ color: "#f5ebd8" }));
  const waterM = lam("harborWater", () => ({ map: harborWaterHD() }));
  const bridgeSideM = lam("bridgeSide", () => ({ color: "#b6bcc9" }));

  // -------- 1) 24/7 BODEGA STORE (STORE_ORIG = [0, 0, 0]) --------
  const [sx, sy, sz] = STORE_ORIG;
  b.add(quad(V(sx - 6, sy, sz + 4), V(sx + 6, sy, sz + 4), V(sx + 6, sy, sz - 8), V(sx - 6, sy, sz - 8), 3, 3), tileM);
  b.add(quad(V(sx + 6, sy, sz + 3.2), V(sx - 6, sy, sz + 3.2), V(sx - 6, sy + 4.4, sz + 3.2), V(sx + 6, sy + 4.4, sz + 3.2)), wallStoreM);
  b.add(quad(V(sx + 5.2, sy, sz + 3.2), V(sx + 5.2, sy, sz - 7), V(sx + 5.2, sy + 4.4, sz - 7), V(sx + 5.2, sy + 4.4, sz + 3.2)), wallStoreM);
  b.add(quad(V(sx - 5.2, sy, sz - 7), V(sx - 5.2, sy, sz + 3.2), V(sx - 5.2, sy + 4.4, sz + 3.2), V(sx - 5.2, sy + 4.4, sz - 7)), wallStoreM);
  // Colorful snack shelves along back & right wall
  b.add(boxGeo(V(sx - 4.4, sy, sz + 2.4), V(sx + 4.4, sy + 2.1, sz + 3.1), 2), shelfM);
  // Checkout counter & open 3D cash register
  b.add(boxGeo(V(sx - 1.6, sy, sz + 0.45), V(sx + 1.1, sy + 0.96, sz + 1.25)), counterM);
  b.add(boxGeo(V(sx - 0.55, sy + 0.96, sz + 0.62), V(sx + 0.05, sy + 1.32, sz + 1.08)), regM);
  // Unlit 24/7 MART neon banner on back wall
  const martNeon = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.14), new THREE.MeshBasicMaterial({ color: "#32f58e" }));
  martNeon.position.set(sx, sy + 2.75, sz + 3.05); martNeon.layers.set(NOINK);
  root.add(martNeon);

  // -------- 2) DOWNTOWN ARMORED TRUCK AMBUSH (TRUCK_ORIG = [120, 0, 0]) --------
  const [tx, ty, tz] = TRUCK_ORIG;
  b.add(quad(V(tx - 55, ty, tz + 14), V(tx + 55, ty, tz + 14), V(tx + 55, ty, tz - 12), V(tx - 55, ty, tz - 12), 14, 2), roadM);
  b.add(boxGeo(V(tx - 55, ty - 0.1, tz + 7.5), V(tx + 55, ty + 0.14, tz + 14)), concreteM);
  b.add(boxGeo(V(tx - 14, ty, tz + 10), V(tx - 2, ty + 13, tz + 16)), lam("dt1", () => ({ map: viceFacadeHD("dt1", "#6c769c", "#ff5992", 4) })));
  b.add(boxGeo(V(tx + 1, ty, tz + 10), V(tx + 15, ty + 15, tz + 16)), lam("dt2", () => ({ map: viceFacadeHD("dt2", "#4e8094", "#52f7ff", 5) })));
  addPalm(b, tx - 6.5, ty + 0.14, tz + 8.2, 5.4, rays);
  addPalm(b, tx + 6.5, ty + 0.14, tz + 8.2, 5.8, rays);

  // -------- 3) VICE CAUSEWAY BRIDGE CHASE (CHASE_ORIG = [240, 0, 0]) --------
  const [cx, cy, cz] = CHASE_ORIG;
  b.add(quad(V(cx - 75, cy - 1.8, cz + 65), V(cx + 75, cy - 1.8, cz + 65), V(cx + 75, cy - 1.8, cz - 40), V(cx - 75, cy - 1.8, cz - 40), 18, 16), waterM);
  b.add(boxGeo(V(cx - 70, cy - 0.5, cz - 1.5), V(cx + 70, cy, cz + 8.5)), concreteM);
  b.add(quad(V(cx - 70, cy + 0.02, cz + 8.2), V(cx + 70, cy + 0.02, cz + 8.2), V(cx + 70, cy + 0.02, cz - 1.2), V(cx - 70, cy + 0.02, cz - 1.2), 18, 1), roadM);
  b.add(boxGeo(V(cx - 70, cy, cz + 8.1), V(cx + 70, cy + 0.68, cz + 8.5)), bridgeSideM);
  for (let lx = -24; lx <= 24; lx += 8) {
    b.add(new THREE.CylinderGeometry(0.08, 0.10, 3.6, 8), bridgeSideM, new THREE.Matrix4().makeTranslation(cx + lx, cy + 2.4, cz + 8.3));
  }
  b.add(boxGeo(V(cx - 24, cy - 1.8, cz + 44), V(cx - 8, cy + 19, cz + 51)), lam("cb1", () => ({ map: viceFacadeHD("cb1", "#785284", "#ff6eb8", 5) })));
  b.add(boxGeo(V(cx + 8, cy - 1.8, cz + 44), V(cx + 26, cy + 22, cz + 51)), lam("cb2", () => ({ map: viceFacadeHD("cb2", "#4e7694", "#52f7ff", 5) })));

  // -------- 4) OCEAN DRIVE PROMENADE (BLVD_ORIG = [360, 0, 0]) --------
  const [bx, by, bz] = BLVD_ORIG;
  b.add(quad(V(bx - 65, by, bz + 12), V(bx + 65, by, bz + 12), V(bx + 65, by, bz + 1.4), V(bx - 65, by, bz + 1.4), 16, 1), roadM);
  b.add(boxGeo(V(bx - 65, by - 0.1, bz - 8), V(bx + 65, by + 0.12, bz + 1.4), 4), concreteM);
  const hotels = [
    { x: -16, w: 9.5, h: 11, col: "#f08a7e", neon: "#52f7ff" },
    { x: -4.5, w: 9.5, h: 13.5, col: "#66c7b4", neon: "#ff5ec4" },
    { x: 7.0, w: 9.5, h: 10.5, col: "#f2c86b", neon: "#52f7ff" },
    { x: 18.5, w: 9.5, h: 12.5, col: "#c484c7", neon: "#ffd466" },
  ];
  hotels.forEach((ht, i) => {
    b.add(boxGeo(V(bx + ht.x - ht.w / 2, by, bz + 13), V(bx + ht.x + ht.w / 2, by + ht.h, bz + 20)),
      lam(`mh_${i}`, () => ({ map: viceFacadeHD(`mh_${i}`, ht.col, ht.neon, 4) })));
  });
  for (const px of [-14, -6, 5.0, 14, 22]) addPalm(b, bx + px, by + 0.12, bz + 1.0, 5.4, rays);
  for (const px of [-10, 0, 10, 20]) addPalm(b, bx + px, by, bz + 12.3, 5.8, rays);

  b.build(root);
};

export const makeCopCar = () => {
  const g = new THREE.Group();
  const bodyM = lam("copWhite", () => ({ color: "#eef2f8" }));
  const darkM = lam("copBlack", () => ({ color: "#1d2230" }));
  const glassM = lam("carGlass", () => ({ color: "#2b425c" }));
  const tireM = lam("tire", () => ({ color: "#15171e" }));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.72, 1.85).translate(0, 0.56, 0), bodyM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.55, 1.62).translate(-0.15, 1.15, 0), glassM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.74, 1.88).translate(-0.1, 0.56, 0), darkM));
  for (const [wx, wz] of [[-1.35, 0.92], [-1.35, -0.92], [1.35, 0.92], [1.35, -0.92]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14).rotateX(Math.PI / 2), tireM);
    w.position.set(wx, 0.36, wz); g.add(w);
  }
  const barRed = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.68), new THREE.MeshBasicMaterial({ color: "#ff2e4c" }));
  barRed.position.set(-0.15, 1.54, 0.36); barRed.layers.set(NOINK);
  const barBlue = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.68), new THREE.MeshBasicMaterial({ color: "#2e8bff" }));
  barBlue.position.set(-0.15, 1.54, -0.36); barBlue.layers.set(NOINK);
  g.add(barRed, barBlue);
  return { g, barRed, barBlue };
};

export const makeSuperCar = () => {
  const g = new THREE.Group();
  const bodyM = lam("superPink", () => ({ color: "#ff388c" }));
  const trimM = lam("superDark", () => ({ color: "#191c29" }));
  const glassM = lam("superGlass", () => ({ color: "#2c4c70" }));
  const tireM = lam("tire", () => ({ color: "#15171e" }));
  const rimM = lam("rim", () => ({ color: "#d8e2f0" }));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.44, 1.98).translate(0, 0.44, 0), bodyM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 1.88).translate(1.35, 0.62, 0).rotateZ(-0.14), bodyM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 1.56).translate(-0.35, 0.88, 0), glassM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 1.96).translate(-2.08, 1.04, 0), trimM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.12).translate(-2.02, 0.84, 0.72), trimM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.12).translate(-2.02, 0.84, -0.72), trimM));
  for (const [wx, wz] of [[-1.40, 0.98], [-1.40, -0.98], [1.44, 0.98], [1.44, -0.98]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14).rotateX(Math.PI / 2), tireM);
    w.position.set(wx, 0.36, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.28, 12).rotateX(Math.PI / 2), rimM);
    hub.position.set(wx, 0.36, wz); g.add(w, hub);
  }
  const underM = new THREE.MeshBasicMaterial({ color: "#52f7ff" });
  const ug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.05, 1.75), underM); ug.position.set(0, 0.18, 0); ug.layers.set(NOINK);
  g.add(ug);
  return g;
};

/** 3D Armored Money Truck with hinged rear doors & glowing green cash bags inside */
export const makeArmoredTruck = () => {
  const g = new THREE.Group();
  const sideM = lam("armSide", () => ({ map: armoredSideHD() }));
  const bodyM = lam("armDark", () => ({ color: "#273042" }));
  const stripeM = lam("armGold", () => ({ color: "#f2c138" }));
  const glassM = lam("armGlass", () => ({ color: "#4e7a9e" }));
  const tireM = lam("tire", () => ({ color: "#15171e" }));
  const bagM = lam("cashBag", () => ({ color: "#299e52" }));

  // Cargo box (open back on -X side so camera sees inside!) + cab (+X)
  g.add(new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.25, 2.25).translate(-0.5, 1.55, 0), sideM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.65, 2.15).translate(2.35, 1.25, 0), bodyM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 1.95).translate(2.55, 1.62, 0), glassM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.28, 2.18).translate(2.35, 0.92, 0), stripeM));
  for (const [wx, wz] of [[-1.6, 1.12], [-1.6, -1.12], [2.1, 1.12], [2.1, -1.12]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14).rotateX(Math.PI / 2), tireM);
    w.position.set(wx, 0.42, wz); g.add(w);
  }
  // Hinged rear doors on -X (-2.5)
  const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.95, 1.02).translate(0, 1.48, -0.52), bodyM);
  doorL.position.set(-2.52, 0, -0.52);
  const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.95, 1.02).translate(0, 1.48, 0.52), bodyM);
  doorR.position.set(-2.52, 0, 0.52);
  g.add(doorL, doorR);

  // Cash bags spilling out behind rear doors
  for (const [bx, by, bz] of [[-2.9, 0.35, -0.35], [-3.2, 0.32, 0.3], [-2.55, 0.72, 0.1]]) {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), bagM);
    bag.scale.set(1.1, 0.85, 0.95);
    bag.position.set(bx, by, bz);
    g.add(bag);
  }
  return { g, doorL, doorR };
};
