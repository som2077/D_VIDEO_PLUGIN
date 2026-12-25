// Static Vice City 3D Sets & Dynamic Stylized 3D Vehicles (Sports Coupe, Street Tuner, PD Cruisers, Armored SWAT Vans, Police Chopper).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { OCEAN_ORIG, ALLEY_ORIG, BRIDGE_ORIG, DEADEND_ORIG, SHOTS, camAt } from "./story";
import { asphaltHD, alleyFloorHD, sidewalkHD, decoFacadeHD, brickAlleyHD, bayWaterHD, signHD, hazardHD } from "./paint";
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
    if (s.scene !== "ocean" && s.scene !== "roadblock" && s.scene !== "swap") continue;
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

export const makeProp = (kind: "cone", s: number) => {
  const orange = lam("coneOr", () => ({ color: "#ff6622" }));
  const stripe = lam("coneWh", () => ({ color: "#f6f6fa" }));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.45 * s, 0.05 * s, 0.45 * s).translate(0, 0.025 * s, 0), orange));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.18 * s, 0.65 * s, 10).translate(0, 0.35 * s, 0), orange));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.10 * s, 0.13 * s, 0.16 * s, 10).translate(0, 0.40 * s, 0), stripe));
  return g;
};

const addPalm = (b: Batch, x: number, z: number, h: number, leanX: number, trunkM: THREE.Material, leafM: THREE.Material) => {
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const y0 = (i / segs) * h, y1 = ((i + 1) / segs) * h;
    const x0 = Math.pow(i / segs, 1.5) * leanX, x1 = Math.pow((i + 1) / segs, 1.5) * leanX;
    const r0 = 0.24 - i * 0.025, r1 = 0.22 - i * 0.025;
    const m = new THREE.Matrix4().makeTranslation(x + (x0 + x1) * 0.5, (y0 + y1) * 0.5, z);
    m.multiply(new THREE.Matrix4().makeRotationZ(-Math.atan2(x1 - x0, y1 - y0)));
    b.add(new THREE.CylinderGeometry(r1, r0, (h / segs) * 1.08, 7), trunkM, m);
  }
  const topX = x + leanX, topY = h;
  for (let f = 0; f < 6; f++) {
    const ang = (f / 6) * Math.PI * 2;
    const fm = new THREE.Matrix4().makeTranslation(topX + Math.cos(ang) * 1.1, topY - 0.15, z + Math.sin(ang) * 1.1);
    fm.multiply(new THREE.Matrix4().makeRotationY(-ang));
    fm.multiply(new THREE.Matrix4().makeRotationZ(-0.42));
    b.add(new THREE.BoxGeometry(2.3, 0.10, 0.65), leafM, fm);
  }
};

export const buildViceCity = (root: THREE.Object3D, rays: Ray[]) => {
  const b = new Batch();
  const roadM = lam("asphalt", () => ({ map: asphaltHD() }));
  const alleyM = lam("alleyFl", () => ({ map: alleyFloorHD() }));
  const walkM = lam("sidewalk", () => ({ map: sidewalkHD() }));
  const waterM = lam("bayWater", () => ({ map: bayWaterHD() }));
  const curbM = lam("curb", () => ({ color: "#c4bdb3" }));
  const trunkM = lam("palmTr", () => ({ color: "#7a5842" }));
  const leafM = lam("palmLf", () => ({ color: "#3b9e56" }));
  const brickM = lam("brick", () => ({ map: brickAlleyHD() }));
  const dumpM = lam("dumpster", () => ({ color: "#2d6e54" }));
  const metalM = lam("metal", () => ({ color: "#4b5263" }));
  const hazardM = lam("hazard", () => ({ map: hazardHD() }));

  // -------- 1) OCEAN DRIVE (OCEAN_ORIG = [0, 0, 0], z = -60..+180) --------
  b.add(quad(V(-5.5, 0, 180), V(5.5, 0, 180), V(5.5, 0, -60), V(-5.5, 0, -60), 1, 20), roadM);
  b.add(quad(V(-9.5, 0.08, 180), V(-5.5, 0.08, 180), V(-5.5, 0.08, -60), V(-9.5, 0.08, -60), 2, 48), walkM);
  b.add(quad(V(5.5, 0.08, 180), V(10.5, 0.08, 180), V(10.5, 0.08, -60), V(5.5, 0.08, -60), 2, 48), walkM);
  b.add(boxGeo(V(-5.65, -0.1, -60), V(-5.4, 0.14, 180)), curbM);
  b.add(boxGeo(V(5.4, -0.1, -60), V(5.65, 0.14, 180)), curbM);
  b.add(quad(V(-110, -0.5, 190), V(-9.5, -0.5, 190), V(-9.5, -0.5, -70), V(-110, -0.5, -70), 22, 46), waterM);
  b.add(boxGeo(V(-9.7, -0.6, -60), V(-9.4, 0.25, 180)), curbM);

  // Palm trees along Ocean Drive boardwalk
  for (let z = -42; z <= 165; z += 14) {
    addPalm(b, -7.2, z, 6.8 + ((z * 7) % 3) * 0.5, -0.8, trunkM, leafM);
    if (z % 28 === 0) addPalm(b, 6.9, z + 5, 7.2, 0.7, trunkM, leafM);
  }

  // Pastel Art Deco Miami hotels on right side (x = 7.6..15.5)
  const hotels = [
    { wall: "#ff9ca8", trim: "#fff4eb", neon: "#3cf0e8", z: -20, d: 16, h: 11.0 },
    { wall: "#8be0d4", trim: "#fff7ea", neon: "#ff5ea8", z: 0,   d: 16, h: 13.5 },
    { wall: "#ffe08c", trim: "#ffffff", neon: "#42d8ff", z: 22,  d: 18, h: 10.2 },
    { wall: "#b4a0ff", trim: "#fff4eb", neon: "#ff729f", z: 46,  d: 18, h: 12.6 },
    { wall: "#ffab85", trim: "#fff7ea", neon: "#3cf0e8", z: 70,  d: 16, h: 11.4 },
    { wall: "#96d8ff", trim: "#ffffff", neon: "#ffd23f", z: 98,  d: 20, h: 12.0 },
    { wall: "#f8a6c8", trim: "#fff4eb", neon: "#42ffe0", z: 128, d: 22, h: 11.8 },
  ];
  hotels.forEach((ht, i) => {
    const z0 = ht.z - ht.d / 2, z1 = ht.z + ht.d / 2;
    if (inTheWay(rays, 7.4, 15.5, 0, ht.h, z0, z1)) return;
    const fM = lam(`dc_${i}`, () => ({ map: decoFacadeHD(`dc_${i}`, ht.wall, ht.trim, ht.neon, 4) }));
    const wM = lam(`dcW_${i}`, () => ({ color: ht.wall }));
    b.add(quad(V(7.46, 0, z0), V(7.46, 0, z1), V(7.46, ht.h, z1), V(7.46, ht.h, z0)), fM);
    b.add(boxGeo(V(7.5, 0, z0), V(15.5, ht.h, z1)), wM);
    b.add(boxGeo(V(7.35, ht.h, z0 + 1.5), V(15.5, ht.h + 1.6, z1 - 1.5)), lam(`dcT_${i}`, () => ({ color: ht.trim })));
  });

  // Unlit neon Art Deco hotel signs along Ocean Drive (always crisp!)
  const signs: [string, string, string, string, string, number, number][] = [
    ["s_ov", "OCEAN VIEW", "#21264a", "#3cf0e8", "#ff5ea8", 7.35, -18],
    ["s_vp", "VICE PALMS", "#3b1d45", "#ff74b8", "#3cf0e8", 7.35, 22],
    ["s_h6", "PALM HOTEL", "#1f344d", "#ffd23f", "#ff6859", 7.35, 98],
  ];
  for (const [key, title, bg, fg, bd, sx, sz] of signs) {
    const sM = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 1.7),
      new THREE.MeshBasicMaterial({ map: signHD(key, title, bg, fg, bd), side: THREE.DoubleSide }),
    );
    sM.layers.set(NOINK);
    sM.position.set(sx, 7.2, sz);
    sM.rotation.y = -Math.PI / 2;
    root.add(sM);
  }

  // Tactical Roadblock Barricades at Ocean Drive Intersection (z = 83, Shot 5)
  for (const bx of [-3.4, 0.0, 3.4]) {
    b.add(boxGeo(V(bx - 1.35, 0.32, 82.8), V(bx + 1.35, 1.05, 83.2)), hazardM);
    b.add(boxGeo(V(bx - 1.25, 0, 82.9), V(bx - 1.10, 0.35, 83.1)), metalM);
    b.add(boxGeo(V(bx + 1.10, 0, 82.9), V(bx + 1.25, 0.35, 83.1)), metalM);
  }
  // Spike strip across lane at z = 78.5
  b.add(boxGeo(V(-4.8, 0, 78.3), V(4.8, 0.14, 78.7)), metalM);
  for (let sx = -4.5; sx <= 4.5; sx += 0.45) {
    b.add(new THREE.ConeGeometry(0.08, 0.22, 4).translate(sx, 0.22, 78.5), metalM);
  }

  // -------- 2) NARROW VICE CITY BACK-ALLEY (ALLEY_ORIG = [160, 0, 0]) --------
  const [ax, ay, az] = ALLEY_ORIG;
  b.add(quad(V(ax - 4.4, ay, az + 50), V(ax + 4.4, ay, az + 50), V(ax + 4.4, ay, az - 50), V(ax - 4.4, ay, az - 50), 2, 20), alleyM);
  b.add(boxGeo(V(ax - 9.0, ay, az - 50), V(ax - 4.4, ay + 9.2, az + 50), 4), brickM);
  b.add(boxGeo(V(ax + 4.4, ay, az - 50), V(ax + 9.0, ay + 9.2, az + 50), 4), brickM);
  // Metal fire escape & alley awning overhang (hides car from chopper at z = +18..+24!)
  b.add(boxGeo(V(ax - 4.4, ay + 3.6, az + 14), V(ax - 1.4, ay + 3.85, az + 25)), metalM);
  b.add(boxGeo(V(ax - 4.4, ay + 3.85, az + 14), V(ax - 4.2, ay + 4.6, az + 25)), metalM);
  // Green alley dumpsters hugging the edges
  for (const [dx, dz] of [[ax - 3.3, az - 10], [ax + 3.3, az + 2], [ax - 3.3, az + 11], [ax + 3.3, az + 26]]) {
    b.add(boxGeo(V(dx - 0.85, ay, dz - 1.15), V(dx + 0.85, ay + 1.25, dz + 1.15)), dumpM);
  }

  // -------- 3) VICE BAY CAUSEWAY BRIDGE (BRIDGE_ORIG = [-160, 0, 0]) --------
  const [bx, by, bz] = BRIDGE_ORIG;
  b.add(quad(V(bx - 7.2, by, bz + 80), V(bx + 7.2, by, bz + 80), V(bx + 7.2, by, bz - 80), V(bx - 7.2, by, bz - 80), 2, 18), roadM);
  b.add(boxGeo(V(bx - 7.4, by - 0.6, bz - 80), V(bx - 7.0, by + 0.95, bz + 80)), curbM);
  b.add(boxGeo(V(bx + 7.0, by - 0.6, bz - 80), V(bx + 7.4, by + 0.95, bz + 80)), curbM);
  b.add(quad(V(bx - 130, by - 4.5, bz + 120), V(bx + 130, by - 4.5, bz + 120), V(bx + 130, by - 4.5, bz - 120), V(bx - 130, by - 4.5, bz - 120), 26, 26), waterM);
  // Steel bridge truss towers & overhead arches (at y = 6.8, plenty of clearance!)
  for (let z = -48; z <= 64; z += 16) {
    b.add(boxGeo(V(bx - 7.4, by, bz + z - 0.45), V(bx - 6.8, by + 6.8, bz + z + 0.45)), metalM);
    b.add(boxGeo(V(bx + 6.8, by, bz + z - 0.45), V(bx + 7.4, by + 6.8, bz + z + 0.45)), metalM);
    b.add(boxGeo(V(bx - 7.4, by + 6.3, bz + z - 0.4), V(bx + 7.4, by + 6.9, bz + z + 0.4)), metalM);
  }
  // Bridge roadblock sealing far end (z = +46)
  for (const rx of [-4.5, -1.5, 1.5, 4.5]) {
    b.add(boxGeo(V(bx + rx - 1.35, by + 0.3, bz + 46), V(bx + rx + 1.35, by + 1.08, bz + 46.45)), hazardM);
  }

  // -------- 4) DEAD-END BRICK ALLEY (DEADEND_ORIG = [320, 0, 0]) --------
  const [ex, ey, ez] = DEADEND_ORIG;
  b.add(quad(V(ex - 4.6, ey, ez + 12), V(ex + 4.6, ey, ez + 12), V(ex + 4.6, ey, ez - 45), V(ex - 4.6, ey, ez - 45), 2, 12), alleyM);
  b.add(boxGeo(V(ex - 9.2, ey, ez - 45), V(ex - 4.6, ey + 9.2, ez + 13)), brickM);
  b.add(boxGeo(V(ex + 4.6, ey, ez - 45), V(ex + 9.2, ey + 9.2, ez + 13)), brickM);
  // Solid brick dead-end wall at z = +8.8!
  b.add(boxGeo(V(ex - 4.8, ey, ez + 8.8), V(ex + 4.8, ey + 8.5, ez + 12.0), 4), brickM);
  // Dumpster against dead-end wall + DEAD END sign
  b.add(boxGeo(V(ex - 3.9, ey, ez + 6.5), V(ex - 2.0, ey + 1.3, ez + 8.6)), dumpM);
  b.add(boxGeo(V(ex + 2.0, ey, ez + 6.5), V(ex + 3.9, ey + 1.3, ez + 8.6)), dumpM);
  const deadSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.95),
    new THREE.MeshBasicMaterial({ map: signHD("deadend", "DEAD END", "#d9a61e", "#1a141c", "#1a141c"), side: THREE.DoubleSide }),
  );
  deadSign.layers.set(NOINK);
  deadSign.position.set(ex, 3.6, ez + 8.72);
  deadSign.rotation.y = Math.PI;
  root.add(deadSign);

  b.build(root);
};

// ---------------- Stylized 3D Vehicles ----------------
export type CarHandle = {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  redBar?: THREE.Mesh;
  blueBar?: THREE.Mesh;
};

const addWheel = (g: THREE.Group, wheels: THREE.Mesh[], x: number, y: number, z: number, r: number, w: number) => {
  const tireM = lam("tire", () => ({ color: "#22242c" }));
  const rimM = lam("rim", () => ({ color: "#c2c9d6" }));
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2), tireM);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 10).rotateZ(Math.PI / 2), rimM);
  tire.add(rim);
  tire.position.set(x, y, z);
  tire.castShadow = true;
  wheels.push(tire);
  g.add(tire);
};

export const makeSportsCar = (bodyHex: string, key: string): CarHandle => {
  const g = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const bodyM = lam(`car_${key}`, () => ({ color: bodyHex }));
  const glassM = lam("carGlass", () => ({ color: "#25344d" }));
  const trimM = lam("carTrim", () => ({ color: "#2a2c38" }));
  const headM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.7, 1.35) });
  const tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.25, 0.22) });

  // Lower wedge chassis
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.52, 4.15), bodyM);
  hull.position.set(0, 0.52, 0); hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
  // Sloped cabin
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 1.95), bodyM);
  cab.position.set(0, 0.96, -0.15); cab.castShadow = true; g.add(cab);
  // Windshield & rear glass
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.36, 1.62), glassM);
  ws.position.set(0, 0.97, -0.15); g.add(ws);
  // Rear GT spoiler
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.07, 0.34), trimM);
  wing.position.set(0, 0.98, -1.85); g.add(wing);
  for (const sx of [-0.65, 0.65]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.2), trimM);
    strut.position.set(sx, 0.85, -1.85); g.add(strut);
  }
  // HDR Headlights (+Z front) & Taillights (-Z rear)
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

export const makePoliceCruiser = (key: string): CarHandle => {
  const g = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const blackM = lam("pdBlack", () => ({ color: "#222633" }));
  const whiteM = lam("pdWhite", () => ({ color: "#f0f2f8" }));
  const glassM = lam("carGlass", () => ({ color: "#25344d" }));
  const headM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.65, 1.35) });

  // Black hood/trunk + White center cabin/doors
  const front = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.56, 1.35), blackM);
  front.position.set(0, 0.56, 1.45); front.castShadow = true; g.add(front);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.56, 1.65), whiteM);
  mid.position.set(0, 0.56, -0.05); mid.castShadow = true; g.add(mid);
  const rear = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.56, 1.30), blackM);
  rear.position.set(0, 0.56, -1.52); rear.castShadow = true; g.add(rear);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.48, 2.05), whiteM);
  cab.position.set(0, 1.06, -0.10); cab.castShadow = true; g.add(cab);
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.38, 1.72), glassM);
  ws.position.set(0, 1.07, -0.10); g.add(ws);

  // HDR Red & Blue roof lightbar
  const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.28), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.18, 0.22) }));
  redBar.layers.set(NOINK); redBar.position.set(-0.34, 1.38, -0.10); g.add(redBar);
  const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.28), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.65, 2.8) }));
  blueBar.layers.set(NOINK); blueBar.position.set(0.34, 1.38, -0.10); g.add(blueBar);

  for (const lx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), headM);
    hl.layers.set(NOINK); hl.position.set(lx, 0.60, 2.13); g.add(hl);
  }
  for (const [wx, wz] of [[-0.96, 1.35], [0.96, 1.35], [-0.96, -1.35], [0.96, -1.35]]) {
    addWheel(g, wheels, wx, 0.36, wz, 0.36, 0.24);
  }
  const decalM = new THREE.MeshBasicMaterial({ map: signHD(`pd_${key}`, "VICE PD", "#f0f2f8", "#1c2640", "#1c2640"), side: THREE.DoubleSide });
  for (const [sx, ry] of [[-0.98, -Math.PI / 2], [0.98, Math.PI / 2]] as const) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.42), decalM);
    p.layers.set(NOINK); p.position.set(sx, 0.58, -0.05); p.rotation.y = ry; g.add(p);
  }
  return { group: g, wheels, redBar, blueBar };
};

export const makeSwatTruck = (key: string): CarHandle => {
  const g = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const armorM = lam("swatArmor", () => ({ color: "#252c3e" }));
  const steelM = lam("swatSteel", () => ({ color: "#444c5e" }));
  const glassM = lam("carGlass", () => ({ color: "#1d2738" }));
  const headM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.9, 1.5) });

  // Heavy armored tactical hull
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.55, 5.20), armorM);
  body.position.set(0, 1.22, -0.2); body.castShadow = true; body.receiveShadow = true; g.add(body);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.92, 1.35), armorM);
  hood.position.set(0, 0.92, 2.25); hood.castShadow = true; g.add(hood);
  // Slanted armored bullbar ram
  const bull = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.55, 0.32), steelM);
  bull.position.set(0, 0.65, 2.98); bull.castShadow = true; g.add(bull);
  // Armored windshield slit
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.40, 0.15), glassM);
  ws.position.set(0, 1.62, 2.38); g.add(ws);
  // Roof strobes
  const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.30), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.2, 0.25) }));
  redBar.layers.set(NOINK); redBar.position.set(-0.45, 2.08, 1.65); g.add(redBar);
  const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.30), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.72, 2.9) }));
  blueBar.layers.set(NOINK); blueBar.position.set(0.45, 2.08, 1.65); g.add(blueBar);
  for (const lx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.20, 0.08), headM);
    hl.layers.set(NOINK); hl.position.set(lx, 0.95, 2.94); g.add(hl);
  }
  for (const [wx, wz] of [[-1.15, 1.85], [1.15, 1.85], [-1.15, -1.65], [1.15, -1.65]]) {
    addWheel(g, wheels, wx, 0.48, wz, 0.48, 0.34);
  }
  const decalM = new THREE.MeshBasicMaterial({ map: signHD(`swat_${key}`, "SWAT", "#1e2436", "#f0f4ff", "#495a7a"), side: THREE.DoubleSide });
  for (const [sx, ry] of [[-1.20, -Math.PI / 2], [1.20, Math.PI / 2]] as const) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.72), decalM);
    p.layers.set(NOINK); p.position.set(sx, 1.32, -0.2); p.rotation.y = ry; g.add(p);
  }
  return { group: g, wheels, redBar, blueBar };
};

export type ChopperHandle = {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  beamPivot: THREE.Group;
};

export const makeChopper = (): ChopperHandle => {
  const g = new THREE.Group();
  const hullM = lam("heliHull", () => ({ color: "#1f2636" }));
  const stripeM = lam("heliStripe", () => ({ color: "#f0f2f8" }));
  const glassM = lam("carGlass", () => ({ color: "#2d4466" }));

  const pod = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 3.6), hullM);
  pod.castShadow = true; g.add(pod);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.28, 3.4), stripeM);
  stripe.position.y = -0.2; g.add(stripe);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 0.8), glassM);
  nose.position.set(0, -0.05, 1.9); g.add(nose);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 3.2), hullM);
  tail.position.set(0, 0.2, -3.2); tail.castShadow = true; g.add(tail);
  // Landing skids
  for (const sx of [-0.9, 0.9]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 3.1), stripeM);
    skid.position.set(sx, -1.05, 0.2); g.add(skid);
  }

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 0.95, 0);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 0.26), stripeM);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 6.8), stripeM);
  mainRotor.add(blade1, blade2);
  g.add(mainRotor);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.32, 0.28, -4.65);
  tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.4, 0.16), stripeM));
  g.add(tailRotor);

  // Volumetric searchlight cone (NOINK, additive soft beam!)
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, -0.75, 1.3);
  const coneGeo = new THREE.ConeGeometry(3.2, 12.5, 20, 1, true).translate(0, -6.25, 0);
  const coneMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.45, 1.38, 1.05),
    transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.layers.set(NOINK);
  beamPivot.add(cone);
  g.add(beamPivot);

  return { group: g, mainRotor, tailRotor, beamPivot };
};
