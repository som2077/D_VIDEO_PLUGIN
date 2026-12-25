// Static 3D Downtown Vice City / Ocean Beach Boulevard, Café Palms Patio & Stylized 3D Vehicles.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SHOTS, camAt } from "./story";
import { asphaltHD, crosswalkHD, sidewalkHD, decoFacadeHD, awningHD, bayWaterHD, signHD } from "./paint";
import { twoTone } from "../gta6_5star/shade";
import { NOINK } from "../gta6_5star/ink";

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

export const makeProp = (kind: "hydrant", s: number) => {
  const red = lam("hydrantR", () => ({ color: "#d63b38" }));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.19 * s, 0.72 * s, 10).translate(0, 0.36 * s, 0), red));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 10, 8).translate(0, 0.72 * s, 0), red));
  return g;
};

const addPalm = (b: Batch, x: number, z: number, h: number, leanX: number, trunkM: THREE.Material, leafM: THREE.Material) => {
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const y0 = (i / segs) * h, y1 = ((i + 1) / segs) * h;
    const x0 = Math.pow(i / segs, 1.5) * leanX, x1 = Math.pow((i + 1) / segs, 1.5) * leanX;
    const r0 = 0.22 - i * 0.022, r1 = 0.20 - i * 0.022;
    const m = new THREE.Matrix4().makeTranslation(x + (x0 + x1) * 0.5, (y0 + y1) * 0.5, z);
    m.multiply(new THREE.Matrix4().makeRotationZ(-Math.atan2(x1 - x0, y1 - y0)));
    b.add(new THREE.CylinderGeometry(r1, r0, (h / segs) * 1.08, 7), trunkM, m);
  }
  const topX = x + leanX, topY = h;
  for (let f = 0; f < 6; f++) {
    const ang = (f / 6) * Math.PI * 2;
    const fm = new THREE.Matrix4().makeTranslation(topX + Math.cos(ang) * 1.05, topY - 0.15, z + Math.sin(ang) * 1.05);
    fm.multiply(new THREE.Matrix4().makeRotationY(-ang));
    fm.multiply(new THREE.Matrix4().makeRotationZ(-0.42));
    b.add(new THREE.BoxGeometry(2.2, 0.10, 0.62), leafM, fm);
  }
};

export const buildDowntown = (root: THREE.Object3D, rays: Ray[]) => {
  const b = new Batch();
  const roadM = lam("asphaltP", () => ({ map: asphaltHD() }));
  const crossM = lam("crossP", () => ({ map: crosswalkHD() }));
  const walkM = lam("sidewalkP", () => ({ map: sidewalkHD() }));
  const waterM = lam("bayWaterP", () => ({ map: bayWaterHD() }));
  const curbM = lam("curbP", () => ({ color: "#c9c1b6" }));
  const trunkM = lam("palmTrP", () => ({ color: "#7a5842" }));
  const leafM = lam("palmLfP", () => ({ color: "#3aa658" }));
  const awningM = lam("awningP", () => ({ map: awningHD() }));
  const tableM = lam("cafeTbl", () => ({ color: "#fff5e6" }));
  const poleM = lam("cafePole", () => ({ color: "#2d3240" }));

  // Main Ocean Beach Boulevard (x = -5.8 .. +5.8, z = -45 .. +85)
  b.add(quad(V(-5.8, 0, 85), V(5.8, 0, 85), V(5.8, 0, -45), V(-5.8, 0, -45), 1, 14), roadM);
  // Crosswalks around intersection (z = -1.5 & z = +12.5)
  b.add(quad(V(-5.6, 0.015, 0.2), V(5.6, 0.015, 0.2), V(5.6, 0.015, -2.0), V(-5.6, 0.015, -2.0), 1, 1), crossM);
  b.add(quad(V(-5.6, 0.015, 13.8), V(5.6, 0.015, 13.8), V(5.6, 0.015, 11.6), V(-5.6, 0.015, 11.6), 1, 1), crossM);

  // Left sidewalk + ocean bay + Right wide café/shop sidewalk
  b.add(quad(V(-10.2, 0.08, 85), V(-5.8, 0.08, 85), V(-5.8, 0.08, -45), V(-10.2, 0.08, -45), 2, 34), walkM);
  b.add(quad(V(5.8, 0.08, 85), V(11.6, 0.08, 85), V(11.6, 0.08, -45), V(5.8, 0.08, -45), 2, 34), walkM);
  b.add(boxGeo(V(-5.95, -0.1, -45), V(-5.7, 0.14, 85)), curbM);
  b.add(boxGeo(V(5.7, -0.1, -45), V(5.95, 0.14, 85)), curbM);
  b.add(quad(V(-110, -0.5, 120), V(-10.2, -0.5, 120), V(-10.2, -0.5, -60), V(-110, -0.5, -60), 22, 40), waterM);
  b.add(boxGeo(V(-10.4, -0.6, -45), V(-10.1, 0.25, 85)), curbM);

  // Palm trees along both sidewalks (spaced clear of café awning z=28..42)
  for (const z of [-28, -14, 0, 16, 48, 64]) {
    addPalm(b, -8.2, z, 6.9, -0.7, trunkM, leafM);
  }
  for (const z of [-22, -4, 18, 56]) {
    addPalm(b, 8.6, z, 7.1, 0.6, trunkM, leafM);
  }

  // Pastel Art Deco Downtown Storefronts & Café Palms on Right (x = 11.2..18.5)
  const shops = [
    { wall: "#ff9aa8", trim: "#fff6ec", neon: "#3cf0e8", z: -20, d: 16, h: 11.2 },
    { wall: "#8ce0d4", trim: "#fff7ea", neon: "#ff66a8", z: 2,   d: 20, h: 12.8 },
    { wall: "#ffd98c", trim: "#ffffff", neon: "#38d8ff", z: 34,  d: 22, h: 10.6 }, // Café Palms building!
    { wall: "#b8a2ff", trim: "#fff4eb", neon: "#ff729f", z: 62,  d: 22, h: 12.2 },
  ];
  shops.forEach((ht, i) => {
    const z0 = ht.z - ht.d / 2, z1 = ht.z + ht.d / 2;
    if (inTheWay(rays, 11.0, 18.5, 0, ht.h, z0, z1)) return;
    const fM = lam(`dp_${i}`, () => ({ map: decoFacadeHD(`dp_${i}`, ht.wall, ht.trim, ht.neon, 4) }));
    const wM = lam(`dpW_${i}`, () => ({ color: ht.wall }));
    b.add(quad(V(11.16, 0, z0), V(11.16, 0, z1), V(11.16, ht.h, z1), V(11.16, ht.h, z0)), fM);
    b.add(boxGeo(V(11.2, 0, z0), V(18.5, ht.h, z1)), wM);
    b.add(boxGeo(V(11.05, ht.h, z0 + 1.5), V(18.5, ht.h + 1.5, z1 - 1.5)), lam(`dpT_${i}`, () => ({ color: ht.trim })));
  });

  // Café Palms Outdoor Patio (x = 7.8..11.2, z = 27..41)
  b.add(boxGeo(V(7.8, 3.05, 27.5), V(11.2, 3.25, 40.5)), awningM);
  for (const pz of [28.0, 34.0, 40.0]) {
    b.add(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8).translate(7.95, 1.55, pz), poleM);
  }
  // Café tables & stools along patio
  for (const tz of [29.8, 36.8]) {
    b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 12).translate(9.35, 0.84, tz), tableM);
    b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.78, 8).translate(9.35, 0.45, tz), poleM);
  }

  // Crisp unlit neon shop signs
  const signs: [string, string, string, string, string, number, number, number][] = [
    ["sg_vc", "VICE AVE",   "#21264a", "#5cf2ff", "#ff66a8", 11.05, 6.4, 4.0],
    ["sg_cf", "CAFÉ PALMS", "#1f3c46", "#ffd23f", "#24b8b0", 10.95, 4.35, 34.0],
    ["sg_ob", "OCEAN BEACH","#341c44", "#ff729f", "#5cf2ff", 11.05, 6.4, 58.0],
  ];
  for (const [key, title, bg, fg, bd, sx, sy, sz] of signs) {
    const sM = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.5),
      new THREE.MeshBasicMaterial({ map: signHD(key, title, bg, fg, bd), side: THREE.DoubleSide }),
    );
    sM.layers.set(NOINK);
    sM.position.set(sx, sy, sz);
    sM.rotation.y = -Math.PI / 2;
    root.add(sM);
  }

  b.build(root);
};

// ---------------- Stylized 3D Vehicles ----------------
export type CarHandle = { group: THREE.Group; wheels: THREE.Mesh[] };

const addWheel = (g: THREE.Group, wheels: THREE.Mesh[], x: number, y: number, z: number, r: number, w: number) => {
  const tireM = lam("tireP", () => ({ color: "#22242c" }));
  const rimM = lam("rimP", () => ({ color: "#c4cbd8" }));
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2), tireM);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 10).rotateZ(Math.PI / 2), rimM);
  tire.add(rim); tire.position.set(x, y, z); tire.castShadow = true;
  wheels.push(tire); g.add(tire);
};

export const makeCar = (bodyHex: string, key: string, sport = true): CarHandle => {
  const g = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const bodyM = lam(`cp_${key}`, () => ({ color: bodyHex }));
  const glassM = lam("glassP", () => ({ color: "#283954" }));
  const trimM = lam("trimP", () => ({ color: "#2a2c38" }));
  const headM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.65, 1.35) });
  const tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.85, 0.25, 0.22) });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.52, 4.15), bodyM);
  hull.position.set(0, 0.52, 0); hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, sport ? 1.92 : 2.25), bodyM);
  cab.position.set(0, 0.96, -0.15); cab.castShadow = true; g.add(cab);
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.36, sport ? 1.60 : 1.92), glassM);
  ws.position.set(0, 0.97, -0.15); g.add(ws);
  if (sport) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.07, 0.34), trimM);
    wing.position.set(0, 0.98, -1.85); g.add(wing);
    for (const sx of [-0.65, 0.65]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.2), trimM);
      strut.position.set(sx, 0.85, -1.85); g.add(strut);
    }
  } else if (key === "taxi") {
    const topSign = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.26), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, 0.5) }));
    topSign.layers.set(NOINK); topSign.position.set(0, 1.26, 0.15); g.add(topSign);
  }
  for (const lx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.06), headM);
    hl.layers.set(NOINK); hl.position.set(lx, 0.56, 2.08); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.06), tailM);
    tl.layers.set(NOINK); tl.position.set(lx, 0.58, -2.08); g.add(tl);
  }
  for (const [wx, wz] of [[-0.95, 1.28], [0.95, 1.28], [-0.95, -1.25], [0.95, -1.25]]) {
    addWheel(g, wheels, wx, 0.34, wz, 0.34, 0.24);
  }
  return { group: g, wheels };
};
