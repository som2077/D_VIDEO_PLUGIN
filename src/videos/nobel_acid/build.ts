// Static 3D Sets: 1940 Copenhagen Nyhavn Canal Quay, Lab 3 Workbench & Bottle Shelf, Micro Stage, and Nobel Hall.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { STREET_ORIG, LAB_ORIG, MICRO_ORIG, HALL_ORIG, SHOTS, camAt } from "./story";
import { cobbleHD, labWoodHD, nyhavnFacadeHD, canalWaterHD } from "./paint";
import { twoTone } from "./shade";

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
    if (s.scene !== "canal" && s.scene !== "escape") continue;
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

export const makeProp = (kind: "bollard", s: number) => {
  const iron = lam("bollard", () => ({ color: "#323842" }));
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 0.72 * s, 10).translate(0, 0.36 * s, 0), iron);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18 * s, 10, 8).translate(0, 0.72 * s, 0), iron);
  g.add(c, cap);
  return g;
};

export const buildStreet = (root: THREE.Object3D, rays: Ray[]) => {
  const b = new Batch();
  const cob = lam("cobble", () => ({ map: cobbleHD() }));
  const water = lam("water", () => ({ map: canalWaterHD() }));
  const quayEdge = lam("quayEdge", () => ({ color: "#9c968c" }));
  const roofM = lam("danishRoof", () => ({ color: "#783c32" }));

  // Copenhagen cobblestone quay + harbor canal water
  b.add(quad(V(-4.5, 0, 140), V(20, 0, 140), V(20, 0, -140), V(-4.5, 0, -140), 7, 70), cob);
  b.add(quad(V(-90, -0.35, 160), V(-4.5, -0.35, 160), V(-4.5, -0.35, -160), V(-90, -0.35, -160), 18, 60), water);
  b.add(boxGeo(V(-4.8, -0.4, -140), V(-4.4, 0.14, 140)), quayEdge);

  // Colorful Nyhavn Danish townhouse facades on right (x = +4.8..10.5)
  const houses = [
    { wall: "#d45d44", trim: "#f5efe6", z: -12, h: 7.5 },
    { wall: "#e3a63b", trim: "#fff7ea", z: -4.2, h: 8.4 },
    { wall: "#528c6e", trim: "#f5efe6", z: 3.6, h: 7.8 },
    { wall: "#5a88b5", trim: "#f5efe6", z: 11.4, h: 8.6 },
    { wall: "#c46d7a", trim: "#fff7ea", z: 19.2, h: 7.4 },
  ];
  houses.forEach((h, i) => {
    if (inTheWay(rays, 4.6, 10.5, 0, h.h, h.z - 3.8, h.z + 3.8)) return;
    const fM = lam(`ny_${i}`, () => ({ map: nyhavnFacadeHD(`ny_${i}`, h.wall, h.trim, 3) }));
    const wM = lam(`nyW_${i}`, () => ({ color: h.wall }));
    b.add(quad(V(4.76, 0, h.z - 3.7), V(4.76, 0, h.z + 3.7), V(4.76, h.h, h.z + 3.7), V(4.76, h.h, h.z - 3.7)), fM);
    b.add(boxGeo(V(4.8, 0, h.z - 3.7), V(10.5, h.h, h.z + 3.7)), wM);
    // Stepped gable & slate roof
    b.add(boxGeo(V(4.7, h.h, h.z - 2.6), V(10.5, h.h + 1.5, h.z + 2.6)), roofM);
  });

  b.build(root);
};

export const buildInteriors = (root: THREE.Object3D) => {
  const b = new Batch();
  const floorM = lam("labFloor", () => ({ map: labWoodHD() }));
  const wallM = lam("labWall", () => ({ color: "#dfd5c3" }));
  const benchM = lam("benchW", () => ({ map: labWoodHD("benchW", ["#6b472b", "#5c3c24", "#785132"], "#29160a") }));
  const velvetM = lam("velvet", () => ({ color: "#1c2d4a" }));
  const steelM = lam("steel", () => ({ color: "#68707d" }));

  // -------- 1) LAB 3 WORKBENCH & BOTTLE SHELVES (LAB_ORIG = [140, 0, 0]) --------
  const [lx, ly, lz] = LAB_ORIG;
  b.add(quad(V(lx - 6, ly, lz + 6), V(lx + 6, ly, lz + 6), V(lx + 6, ly, lz - 6), V(lx - 6, ly, lz - 6), 3, 3), floorM);
  b.add(quad(V(lx - 6, ly, lz + 3.4), V(lx + 6, ly, lz + 3.4), V(lx + 6, ly + 5.2, lz + 3.4), V(lx - 6, ly + 5.2, lz + 3.4)), wallM);
  b.add(quad(V(lx + 5.5, ly, lz - 6), V(lx + 5.5, ly, lz + 4), V(lx + 5.5, ly + 5.2, lz + 4), V(lx + 5.5, ly + 5.2, lz - 6)), wallM);
  b.add(quad(V(lx - 5.5, ly, lz + 4), V(lx - 5.5, ly, lz - 6), V(lx - 5.5, ly + 5.2, lz - 6), V(lx - 5.5, ly + 5.2, lz + 4)), wallM);

  // Foreground chemistry workbench (top at y = 0.88, centered at z = lz - 0.15)
  b.add(boxGeo(V(lx - 1.55, ly, lz - 0.65), V(lx + 1.55, ly + 0.82, lz + 0.35), 2), benchM);
  b.add(boxGeo(V(lx - 1.65, ly + 0.82, lz - 0.72), V(lx + 1.65, ly + 0.92, lz + 0.42), 2), benchM);
  // Navy velvet medal cushion tray on left side of bench for Shot 2
  b.add(boxGeo(V(lx - 0.72, ly + 0.92, lz - 0.45), V(lx + 0.72, ly + 0.98, lz + 0.05)), velvetM);
  // Lab retort stand placed far left of workbench so it frames cleanly without blocking Shot 4 faces
  b.add(boxGeo(V(lx + 1.10, ly + 0.92, lz + 0.08), V(lx + 1.40, ly + 0.95, lz + 0.24)), steelM);
  b.add(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 8).translate(0, 1.30, 0), steelM, new THREE.Matrix4().makeTranslation(lx + 1.25, ly, lz + 0.16));

  // Wall shelf cabinet behind bench (z = lz + 2.8, shelves at y = 1.62 & y = 2.18)
  b.add(boxGeo(V(lx - 2.4, ly, lz + 2.65), V(lx + 2.4, ly + 1.25, lz + 3.35), 2), benchM);
  for (const sy of [1.62, 2.18]) {
    b.add(boxGeo(V(lx - 2.3, ly + sy, lz + 2.75), V(lx + 2.3, ly + sy + 0.08, lz + 3.35), 2), benchM);
  }
  // Dozens of colorful lab bottles packing shelves (leaving spot at (lx + 0.12, y=1.70, lz + 2.95) for Orange Aqua Regia Jar!)
  const botCols = ["#3d82b8", "#4ca36d", "#9c4352", "#6e5196", "#c4a34f", "#3f9694"];
  for (const sy of [1.70, 2.26]) {
    for (let k = -8; k <= 8; k++) {
      const bx = lx + k * 0.25;
      if (sy === 1.70 && Math.abs(bx - (lx + 0.12)) < 0.24) continue; // gap for hero orange jar!
      const bh = 0.24 + ((Math.abs(k) * 3) % 4) * 0.05;
      const mat = lam(`bot_${(Math.abs(k) + Math.round(sy * 10)) % 6}`, () => ({ color: botCols[(Math.abs(k) + Math.round(sy * 10)) % 6] }));
      b.add(new THREE.CylinderGeometry(0.065, 0.072, bh, 10).translate(0, bh / 2, 0), mat, new THREE.Matrix4().makeTranslation(bx, ly + sy, lz + 2.95));
      b.add(new THREE.CylinderGeometry(0.025, 0.032, 0.06, 8).translate(0, bh + 0.03, 0), mat, new THREE.Matrix4().makeTranslation(bx, ly + sy, lz + 2.95));
    }
  }

  // -------- 2) MICROSCOPIC STAGE (MICRO_ORIG = [-140, 0, 0]) --------
  const [mx, my, mz] = MICRO_ORIG;
  b.add(quad(V(mx - 6, my, mz + 4), V(mx + 6, my, mz + 4), V(mx + 6, my + 5, mz + 4), V(mx - 6, my + 5, mz + 4)),
    lam("microBg", () => ({ color: "#142c5c" })));

  // -------- 3) NOBEL CEREMONY HALL (HALL_ORIG = [280, 0, 0]) --------
  const [hx, hy, hz] = HALL_ORIG;
  const hallFloor = lam("hallFloor", () => ({ map: labWoodHD("hallFl", ["#8c5d34", "#784c27", "#9c6a3e"], "#361e0c") }));
  const hallWall = lam("hallWall", () => ({ color: "#6e1f2a" }));
  const hallTrim = lam("hallTrim", () => ({ color: "#d49b35" }));
  b.add(quad(V(hx - 8, hy, hz + 8), V(hx + 8, hy, hz + 8), V(hx + 8, hy, hz - 8), V(hx - 8, hy, hz - 8), 4, 4), hallFloor);
  // Tall back & angled side walls facing camera (-Z/+X/-X) so sky/horizon never leaks inside the ceremony room
  b.add(quad(V(hx + 8, hy, hz + 3.6), V(hx - 8, hy, hz + 3.6), V(hx - 8, hy + 8.5, hz + 3.6), V(hx + 8, hy + 8.5, hz + 3.6)), hallWall);
  b.add(quad(V(hx + 5.5, hy, hz + 4), V(hx + 5.5, hy, hz - 6), V(hx + 5.5, hy + 8.5, hz - 6), V(hx + 5.5, hy + 8.5, hz + 4)), hallWall);
  b.add(quad(V(hx - 5.5, hy, hz - 6), V(hx - 5.5, hy, hz + 4), V(hx - 5.5, hy + 8.5, hz + 4), V(hx - 5.5, hy + 8.5, hz - 6)), hallWall);
  // Ceremonial gold pillars & wainscoting behind podium
  b.add(boxGeo(V(hx - 2.6, hy, hz + 3.4), V(hx - 2.25, hy + 5.0, hz + 3.6)), hallTrim);
  b.add(boxGeo(V(hx + 2.25, hy, hz + 3.4), V(hx + 2.6, hy + 5.0, hz + 3.6)), hallTrim);
  b.add(boxGeo(V(hx - 6.0, hy + 2.8, hz + 3.45), V(hx + 6.0, hy + 3.02, hz + 3.6)), hallTrim);
  // Velvet presentation podium at (hx, hy, hz - 0.1)
  b.add(boxGeo(V(hx - 0.78, hy, hz - 0.42), V(hx + 0.78, hy + 0.92, hz + 0.25), 2), benchM);
  b.add(boxGeo(V(hx - 0.70, hy + 0.92, hz - 0.36), V(hx + 0.70, hy + 0.99, hz + 0.20)), velvetM);

  b.build(root);
};
