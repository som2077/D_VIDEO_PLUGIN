// Static 3D Sets & Dynamic Vehicle Prefabs: Vice Back-Alley + Green Dumpster, Rooftop HVAC + Skyline, Coastal Dock Crawlspace, Ocean Drive Blvd + Palm Trees.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ALLEY_ORIG, ROOF_ORIG, DOCK_ORIG, BLVD_ORIG, SHOTS, camAt } from "./story";
import { asphaltHD, brickAlleyHD, dumpsterHD, viceFacadeHD, roofTarHD, woodDockHD, harborWaterHD } from "./paint";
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

export const makeProp = (kind: "trashbin" | "piling", s: number) => {
  const g = new THREE.Group();
  if (kind === "trashbin") {
    const binM = lam("bin", () => ({ color: "#3d4654" }));
    const rimM = lam("binRim", () => ({ color: "#222630" }));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.20 * s, 0.78 * s, 10).translate(0, 0.39 * s, 0), binM));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26 * s, 0.26 * s, 0.08 * s, 10).translate(0, 0.80 * s, 0), rimM));
  } else {
    const wood = lam("fgPiling", () => ({ color: "#5e4330" }));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.19 * s, 1.85 * s, 10).translate(0, 0.92 * s, 0), wood));
  }
  return g;
};

const addPalm = (b: Batch, x: number, y: number, z: number, h: number, rays: Ray[]) => {
  if (inTheWay(rays, x - 0.8, x + 0.8, y, y + h, z - 0.8, z + 0.8)) return;
  const trunk = lam("palmTrunk", () => ({ color: "#8c6548" }));
  const leaf = lam("palmLeaf", () => ({ color: "#398a4a" }));
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const sh = h / segs, cx = x + Math.sin(i * 0.35) * 0.25;
    b.add(new THREE.CylinderGeometry(0.15 - i * 0.015, 0.18 - i * 0.015, sh + 0.04, 8), trunk,
      new THREE.Matrix4().makeTranslation(cx, y + (i + 0.5) * sh, z));
  }
  const tx = x + Math.sin((segs - 1) * 0.35) * 0.25, ty = y + h;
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
  const alleyFloorM = lam("alleyFloor", () => ({ map: asphaltHD(false) }));
  const brickM = lam("brickAlley", () => ({ map: brickAlleyHD() }));
  const dumpM = lam("dumpster", () => ({ map: dumpsterHD() }));
  const lidM = lam("dumpLid", () => ({ color: "#1d2229" }));
  const crateM = lam("crate", () => ({ color: "#9c7246" }));
  const tarM = lam("roofTar", () => ({ map: roofTarHD() }));
  const concreteM = lam("concrete", () => ({ color: "#9599a6" }));
  const hvacM = lam("hvac", () => ({ color: "#76808f" }));
  const dockM = lam("woodDock", () => ({ map: woodDockHD() }));
  const pilingM = lam("piling", () => ({ color: "#5e412e" }));
  const waterM = lam("harborWater", () => ({ map: harborWaterHD() }));
  const sandM = lam("shoreLedge", () => ({ color: "#7a7770" }));
  const sidewalkM = lam("sidewalk", () => ({ color: "#ccc0b4" }));

  // -------- 1) ALLEY DUMPSTER SET (ALLEY_ORIG = [0, 0, 0]) --------
  const [ax, ay, az] = ALLEY_ORIG;
  b.add(quad(V(ax - 4, ay, az + 8), V(ax + 4, ay, az + 8), V(ax + 4, ay, az - 14), V(ax - 4, ay, az - 14), 2, 4), alleyFloorM);
  // Crossing street outside alley mouth (z = +8..+18)
  b.add(quad(V(ax - 55, ay, az + 18), V(ax + 55, ay, az + 18), V(ax + 55, ay, az + 8), V(ax - 55, ay, az + 8), 16, 1), roadM);
  // Brick alley walls left & right (kept out of camera rays)
  b.add(boxGeo(V(ax - 5.2, ay, az - 10), V(ax - 3.6, ay + 9.2, az + 7.8), 3.5), brickM);
  b.add(boxGeo(V(ax + 3.6, ay, az - 10), V(ax + 5.2, ay + 9.2, az + 7.8), 3.5), brickM);
  // Distant buildings across crossing street (z = +20..+26)
  b.add(boxGeo(V(ax - 18, ay, az + 19), V(ax - 4, ay + 12, az + 25)), lam("ab1", () => ({ map: viceFacadeHD("ab1", "#6c769c", "#ff5992", 4) })));
  b.add(boxGeo(V(ax + 2, ay, az + 19), V(ax + 16, ay + 14, az + 25)), lam("ab2", () => ({ map: viceFacadeHD("ab2", "#5a8696", "#4ff2ff", 4) })));
  // Hero Green Dumpster at (ax + 0.45, 0, az + 0.8)
  b.add(boxGeo(V(ax - 0.55, ay + 0.1, az + 0.2), V(ax + 1.45, ay + 1.25, az + 1.4)), dumpM);
  b.add(boxGeo(V(ax - 0.60, ay + 1.25, az + 0.16), V(ax + 1.50, ay + 1.38, az + 1.44)), lidM);
  // Alley crates & trash barrels along side walls
  b.add(boxGeo(V(ax - 3.3, ay, az + 1.6), V(ax - 2.3, ay + 0.85, az + 2.6)), crateM);
  b.add(boxGeo(V(ax + 2.4, ay, az + 3.4), V(ax + 3.3, ay + 0.95, az + 4.3)), crateM);
  // Unlit Neon "VICE ALLEY" sign on right wall
  const signM = new THREE.MeshBasicMaterial({ color: "#ff4db8" });
  const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 2.2), signM);
  neonStrip.position.set(ax + 3.52, ay + 3.4, az + 3.5);
  neonStrip.layers.set(NOINK);
  root.add(neonStrip);

  // -------- 2) HIGH ROOFTOP LEDGE SET (ROOF_ORIG = [120, 0, 0]) --------
  const [rx, ry, rz] = ROOF_ORIG;
  const rY = ry + 14.0;
  // Building shaft + roof deck
  b.add(boxGeo(V(rx - 5.5, ry, rz - 7.5), V(rx + 5.5, rY, rz + 4.0), 4), lam("roofTower", () => ({ map: viceFacadeHD("rfB", "#525878", "#ff6ea6", 5) })));
  b.add(quad(V(rx - 5.5, rY + 0.02, rz + 4.0), V(rx + 5.5, rY + 0.02, rz + 4.0), V(rx + 5.5, rY + 0.02, rz - 7.5), V(rx - 5.5, rY + 0.02, rz - 7.5), 3, 3), tarM);
  // Parapet walls (leave -Z edge low/absent where cameras sit at z=-5.6)
  b.add(boxGeo(V(rx - 5.5, rY, rz + 3.65), V(rx + 5.5, rY + 0.85, rz + 4.0)), concreteM);
  b.add(boxGeo(V(rx - 5.5, rY, rz - 7.5), V(rx - 5.15, rY + 0.85, rz + 3.65)), concreteM);
  b.add(boxGeo(V(rx + 5.15, rY, rz - 7.5), V(rx + 5.5, rY + 0.85, rz + 3.65)), concreteM);
  // Hero Rooftop AC / HVAC Unit at (rx + 0.3, rY, rz + 0.9)
  b.add(boxGeo(V(rx - 0.8, rY, rz + 0.3), V(rx + 1.4, rY + 1.35, rz + 1.55)), hvacM);
  b.add(boxGeo(V(rx + 1.4, rY, rz + 0.55), V(rx + 2.0, rY + 0.72, rz + 1.2)), concreteM);
  // Street avenue far below (y = 0, z = +7..+18)
  b.add(quad(V(rx - 55, ry, rz + 18), V(rx + 55, ry, rz + 18), V(rx + 55, ry, rz + 6.5), V(rx - 55, ry, rz + 6.5), 16, 1), roadM);
  // Surrounding Vice Downtown skyline towers
  const towers = [
    [-16, 20, 18, "#4b698f", "#4cf0ff"], [15, 22, 22, "#784f7d", "#ff6eb8"],
    [-6, 26, 20, "#5e6a8c", "#ffd466"], [7, 24, 17, "#4d7873", "#52ffba"],
  ] as const;
  towers.forEach(([tx, tz, th, wCol, nCol], i) => {
    b.add(boxGeo(V(rx + tx - 4.2, ry, rz + tz), V(rx + tx + 4.2, ry + th, rz + tz + 7)),
      lam(`skyT_${i}`, () => ({ map: viceFacadeHD(`skyT_${i}`, wCol, nCol, 5) })));
  });

  // -------- 3) LOW DOCK / BRIDGE CRAWLSPACE SET (DOCK_ORIG = [240, 0, 0]) --------
  const [dx, dy, dz] = DOCK_ORIG;
  b.add(quad(V(dx - 65, dy, dz + 60), V(dx + 65, dy, dz + 60), V(dx + 65, dy, dz - 45), V(dx - 65, dy, dz - 45), 18, 16), waterM);
  // Low concrete crawlspace bank / tidal beam under dock (y = 0.25)
  b.add(boxGeo(V(dx - 3.6, dy - 0.2, dz - 0.1), V(dx + 3.6, dy + 0.25, dz + 3.2)), sandM);
  // Overhead Low Dock / Bridge Deck at y = 1.50..1.66 (leaving ~1.25m crawlspace underneath & boots clearly visible above!)
  b.add(boxGeo(V(dx - 6.5, dy + 1.50, dz + 0.15), V(dx + 6.5, dy + 1.66, dz + 3.4), 2.5), dockM);
  for (const px of [-5.2, -2.5, 2.5, 5.2]) {
    for (const pz of [0.35, 2.9]) {
      b.add(new THREE.CylinderGeometry(0.18, 0.21, 2.2, 10), pilingM,
        new THREE.Matrix4().makeTranslation(dx + px, dy + 0.9, dz + pz));
    }
  }
  // Distant Vice causeway bridge / skyline across bay (z = +32)
  b.add(boxGeo(V(dx - 24, dy, dz + 32), V(dx - 10, dy + 14, dz + 39)), lam("db1", () => ({ map: viceFacadeHD("db1", "#5a6b94", "#ff77b7", 4) })));
  b.add(boxGeo(V(dx + 6, dy, dz + 32), V(dx + 22, dy + 17, dz + 39)), lam("db2", () => ({ map: viceFacadeHD("db2", "#4b7b8c", "#5cf2ff", 5) })));

  // -------- 4) OCEAN DRIVE PROMENADE SET (BLVD_ORIG = [360, 0, 0]) --------
  const [bx, by, bz] = BLVD_ORIG;
  b.add(quad(V(bx - 65, by, bz + 12), V(bx + 65, by, bz + 12), V(bx + 65, by, bz + 1.4), V(bx - 65, by, bz + 1.4), 16, 1), roadM);
  b.add(boxGeo(V(bx - 65, by - 0.1, bz - 8), V(bx + 65, by + 0.12, bz + 1.4), 4), sidewalkM);
  // Pastel Art Deco Vice Hotels along far curb (z = +13..+20)
  const hotels = [
    { x: -16, w: 9.5, h: 11, col: "#f08a7e", neon: "#52f7ff" },
    { x: -4.5, w: 9.5, h: 13.5, col: "#66c7b4", neon: "#ff5ec4" },
    { x: 7.0, w: 9.5, h: 10.5, col: "#f2c86b", neon: "#52f7ff" },
    { x: 18.5, w: 9.5, h: 12.5, col: "#c484c7", neon: "#ffd466" },
  ];
  hotels.forEach((ht, i) => {
    b.add(boxGeo(V(bx + ht.x - ht.w / 2, by, bz + 13), V(bx + ht.x + ht.w / 2, by + ht.h, bz + 20)),
      lam(`ht_${i}`, () => ({ map: viceFacadeHD(`ht_${i}`, ht.col, ht.neon, 4) })));
  });
  for (const px of [-14, -6, 4.5, 13, 22]) addPalm(b, bx + px, by + 0.12, bz + 1.0, 5.4, rays);
  for (const px of [-10, 0, 10, 20]) addPalm(b, bx + px, by, bz + 12.3, 5.8, rays);

  b.build(root);
};

/** Build reusable 3D Police Cruiser with red/blue lightbar refs for flashing animation */
export const makeCopCar = () => {
  const g = new THREE.Group();
  const bodyM = lam("copWhite", () => ({ color: "#eef2f8" }));
  const darkM = lam("copBlack", () => ({ color: "#1d2230" }));
  const glassM = lam("carGlass", () => ({ color: "#2b425c" }));
  const tireM = lam("tire", () => ({ color: "#15171e" }));

  g.add(new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.72, 1.85).translate(0, 0.56, 0), bodyM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.55, 1.62).translate(-0.15, 1.15, 0), glassM));
  // Dark police doors & bumper
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.74, 1.88).translate(-0.1, 0.56, 0), darkM));
  for (const [wx, wz] of [[-1.35, 0.92], [-1.35, -0.92], [1.35, 0.92], [1.35, -0.92]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14).rotateX(Math.PI / 2), tireM);
    w.position.set(wx, 0.36, wz);
    g.add(w);
  }
  const barRed = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.68), new THREE.MeshBasicMaterial({ color: "#ff2e4c" }));
  barRed.position.set(-0.15, 1.54, 0.36); barRed.layers.set(NOINK);
  const barBlue = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.68), new THREE.MeshBasicMaterial({ color: "#2e8bff" }));
  barBlue.position.set(-0.15, 1.54, -0.36); barBlue.layers.set(NOINK);
  g.add(barRed, barBlue);
  return { g, barRed, barBlue };
};

/** Build reusable 3D Police Helicopter with spinning rotor & volumetric searchlight beam */
export const makeChopper = () => {
  const g = new THREE.Group();
  const bodyM = lam("heliBody", () => ({ color: "#242c42" }));
  const stripeM = lam("heliStripe", () => ({ color: "#eef2f8" }));
  const glassM = lam("heliGlass", () => ({ color: "#5cb8e6" }));

  g.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 1.45), bodyM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.92, 1.32).translate(1.8, -0.1, 0), glassM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.26, 1.48).translate(0, -0.15, 0), stripeM));
  // Tail boom
  g.add(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 0.34).translate(-2.8, 0.18, 0), bodyM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.18).translate(-4.1, 0.48, 0), stripeM));
  // Main Rotor
  const rotor = new THREE.Group();
  rotor.position.set(0, 0.85, 0);
  rotor.add(new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 0.24), bodyM));
  rotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 6.6), bodyM));
  g.add(rotor);
  // Sweeping searchlight beam cone (unlit additive glow, NOINK)
  const coneMat = new THREE.MeshBasicMaterial({
    color: "#e6faff", transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const coneGeo = new THREE.CylinderGeometry(0.22, 2.35, 10.5, 18, 1, true);
  coneGeo.translate(0, -5.25, 0);
  const beam = new THREE.Mesh(coneGeo, coneMat);
  beam.position.set(1.5, -0.65, 0);
  beam.layers.set(NOINK);
  g.add(beam);
  return { g, rotor, beam, coneMat };
};

/** Build sleek 3D Vice Supercar for the outro tease */
export const makeSuperCar = () => {
  const g = new THREE.Group();
  const bodyM = lam("superPink", () => ({ color: "#ff388c" }));
  const trimM = lam("superDark", () => ({ color: "#191c29" }));
  const glassM = lam("superGlass", () => ({ color: "#2c4c70" }));
  const tireM = lam("tire", () => ({ color: "#15171e" }));
  const rimM = lam("rim", () => ({ color: "#d8e2f0" }));

  // Lower chassis + sloped hood wedge + cabin
  g.add(new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.44, 1.98).translate(0, 0.44, 0), bodyM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 1.88).translate(1.35, 0.62, 0).rotateZ(-0.14), bodyM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 1.56).translate(-0.35, 0.88, 0), glassM));
  // Rear spoiler
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 1.96).translate(-2.08, 1.04, 0), trimM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.12).translate(-2.02, 0.84, 0.72), trimM));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.12).translate(-2.02, 0.84, -0.72), trimM));
  for (const [wx, wz] of [[-1.40, 0.98], [-1.40, -0.98], [1.44, 0.98], [1.44, -0.98]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14).rotateX(Math.PI / 2), tireM);
    w.position.set(wx, 0.36, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.28, 12).rotateX(Math.PI / 2), rimM);
    hub.position.set(wx, 0.36, wz);
    g.add(w, hub);
  }
  const headM = new THREE.MeshBasicMaterial({ color: "#9ef8ff" });
  const tailM = new THREE.MeshBasicMaterial({ color: "#ff2e4c" });
  const underM = new THREE.MeshBasicMaterial({ color: "#52f7ff" });
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 1.55), headM); hl.position.set(2.26, 0.48, 0); hl.layers.set(NOINK);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 1.65), tailM); tl.position.set(-2.26, 0.56, 0); tl.layers.set(NOINK);
  const ug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.05, 1.75), underM); ug.position.set(0, 0.18, 0); ug.layers.set(NOINK);
  g.add(hl, tl, ug);
  return g;
};
