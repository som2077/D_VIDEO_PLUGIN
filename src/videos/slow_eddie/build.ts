// Static 3D Wild West sets: dusty frontier main street, wooden boardwalks, false-front buildings (Saloon, Bank, Store, Sheriff),
// desert mesas, cacti, barrels, hitching rails, plus indoor Saloon Poker Room and Telegraph "Think Before You Draw" Booth.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { POKER_ORIG, BOOTH_ORIG, SHOTS, camAt } from "./story";
import { dirtRoadHD, desertHD, woodPlanksHD, frontierFacadeHD, feltHD } from "./paint";
import { twoTone } from "./shade";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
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

export type Ray = { o: THREE.Vector3; d: THREE.Vector3; len: number };
export const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) {
    if (s.scene === "poker" || s.scene === "booth") continue;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(s.id, f), o = V(...c.pos), look = V(...c.look);
      const fw = look.clone().sub(o), len = fw.length();
      if (len < 0.1) continue;
      fw.normalize();
      out.push({ o, d: fw, len });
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

const cactusGeo = (h: number) => {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(new THREE.CylinderGeometry(0.18 * h * 0.45, 0.20 * h * 0.45, h, 10).translate(0, h / 2, 0));
  parts.push(new THREE.SphereGeometry(0.18 * h * 0.45, 10, 8).translate(0, h, 0));
  // left arm
  parts.push(new THREE.CylinderGeometry(0.11 * h * 0.45, 0.11 * h * 0.45, 0.35 * h, 8).rotateZ(Math.PI / 2).translate(-0.22 * h, 0.56 * h, 0));
  parts.push(new THREE.CylinderGeometry(0.11 * h * 0.45, 0.11 * h * 0.45, 0.30 * h, 8).translate(-0.37 * h, 0.70 * h, 0));
  parts.push(new THREE.SphereGeometry(0.11 * h * 0.45, 8, 6).translate(-0.37 * h, 0.85 * h, 0));
  // right arm
  parts.push(new THREE.CylinderGeometry(0.11 * h * 0.45, 0.11 * h * 0.45, 0.30 * h, 8).rotateZ(Math.PI / 2).translate(0.19 * h, 0.46 * h, 0));
  parts.push(new THREE.CylinderGeometry(0.11 * h * 0.45, 0.11 * h * 0.45, 0.28 * h, 8).translate(0.32 * h, 0.59 * h, 0));
  parts.push(new THREE.SphereGeometry(0.11 * h * 0.45, 8, 6).translate(0.32 * h, 0.73 * h, 0));
  return mergeGeometries(parts, false);
};

export const makeProp = (kind: "cactus" | "barrel", h: number): THREE.Object3D => {
  const g = new THREE.Group();
  if (kind === "cactus") {
    const m = new THREE.Mesh(cactusGeo(h), lam("cactus", () => ({ color: "#4f8f47" })));
    m.castShadow = true; m.receiveShadow = true; g.add(m);
  } else {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.36, h * 0.34, h, 12).translate(0, h / 2, 0),
      lam("barrelWood", () => ({ map: woodPlanksHD("barrelW", ["#9b693c", "#8c5c32", "#a87446"], "#2d170b") })));
    const hoopMat = lam("ironBand", () => ({ color: "#434752" }));
    for (const fy of [0.18, 0.82]) {
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.372, h * 0.372, h * 0.08, 12).translate(0, h * fy, 0), hoopMat);
      g.add(hoop);
    }
    body.castShadow = true; body.receiveShadow = true; g.add(body);
  }
  return g;
};

type WStyle = { wall: string; trim: string; roof: string; h: number; w: number; d: number; saloon?: boolean };
const FRONTIER: WStyle[] = [
  { wall: "#c47d50", trim: "#4f2f1f", roof: "#70422b", h: 7.4, w: 9.5, d: 8.5, saloon: true },
  { wall: "#dfc69e", trim: "#6e4b32", roof: "#855e42", h: 6.2, w: 8.5, d: 8.0 },
  { wall: "#b85c42", trim: "#ebd8b7", roof: "#6e4b3a", h: 6.8, w: 8.5, d: 8.0 },
  { wall: "#c79e65", trim: "#593824", roof: "#7d5538", h: 5.8, w: 8.0, d: 7.5 },
  { wall: "#d4b487", trim: "#3e5968", roof: "#5b626c", h: 6.6, w: 9.0, d: 8.0 },
];

const addFrontierBuilding = (b: Batch, rays: Ray[], x: number, z: number, facing: 1 | -1, st: WStyle, idx: number) => {
  const hw = st.d / 2, hd = st.w / 2;
  if (inTheWay(rays, x - hw - 0.5, x + hw + 0.5, 0, st.h + 2.5, z - hd - 0.5, z + hd + 0.5)) return;
  const yaw = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const frontMat = lam(`wf_${idx}`, () => ({ map: frontierFacadeHD(`wf_${idx}`, st.w, st.h, { wall: st.wall, trim: st.trim, door: true, saloon: st.saloon }) }));
  const wallMat = lam(`ww_${st.wall}`, () => ({ color: st.wall }));
  const roofMat = lam(`wr_${st.roof}`, () => ({ color: st.roof }));
  const trimMat = lam(`wt_${st.trim}`, () => ({ color: st.trim }));

  // main building box (front at local +z = +hd)
  const w2 = st.w / 2, d2 = st.d / 2;
  b.add(quad(V(-w2, 0, d2), V(w2, 0, d2), V(w2, st.h, d2), V(-w2, st.h, d2)), frontMat, m);
  b.add(quad(V(w2, 0, -d2), V(-w2, 0, -d2), V(-w2, st.h, -d2), V(w2, st.h, -d2)), wallMat, m);
  b.add(quad(V(-w2, 0, -d2), V(-w2, 0, d2), V(-w2, st.h, d2), V(-w2, st.h, -d2)), wallMat, m);
  b.add(quad(V(w2, 0, d2), V(w2, 0, -d2), V(w2, st.h, -d2), V(w2, st.h, d2)), wallMat, m);
  b.add(quad(V(-w2, st.h, d2), V(w2, st.h, d2), V(w2, st.h, -d2), V(-w2, st.h, -d2)), roofMat, m);

  // stepped Western false-front parapet
  const fh = st.saloon ? 2.1 : 1.45;
  b.add(boxGeo(V(-w2 - 0.1, st.h, d2 - 0.35), V(w2 + 0.1, st.h + fh * 0.72, d2 + 0.12), 2), wallMat, m);
  b.add(boxGeo(V(-w2 * 0.56, st.h + fh * 0.72, d2 - 0.35), V(w2 * 0.56, st.h + fh, d2 + 0.12), 2), wallMat, m);
  b.add(boxGeo(V(-w2 * 0.60, st.h + fh, d2 - 0.42), V(w2 * 0.60, st.h + fh + 0.22, d2 + 0.22)), trimMat, m);

  // porch overhang + posts over boardwalk
  const pw = 2.6, ph = 3.2;
  b.add(boxGeo(V(-w2 - 0.1, ph, d2), V(w2 + 0.1, ph + 0.22, d2 + pw)), roofMat, m);
  for (const px of [-w2 + 0.4, 0, w2 - 0.4]) {
    b.add(boxGeo(V(px - 0.1, 0.2, d2 + pw - 0.25), V(px + 0.1, ph, d2 + pw - 0.05)), trimMat, m);
  }
};

export const buildTown = (root: THREE.Object3D, rays: Ray[]) => {
  const b = new Batch();
  const dirt = lam("dirtRoad", () => ({ map: dirtRoadHD() }));
  const desert = lam("desertGround", () => ({ map: desertHD() }));
  const bw = lam("boardwalk", () => ({ map: woodPlanksHD("boardwalk") }));
  const wood = lam("postWood", () => ({ color: "#734628" }));
  const cacM = lam("cactus", () => ({ color: "#4f8f47" }));
  const mesaA = lam("mesaA", () => ({ color: "#be764b" }));
  const mesaB = lam("mesaB", () => ({ color: "#a85f3e" }));

  // Ground: desert plane + dusty main street + raised wooden boardwalks
  const roadG = quad(V(-5.2, 0, 220), V(5.2, 0, 220), V(5.2, 0, -220), V(-5.2, 0, -220), 2, 70);
  b.add(roadG, dirt);
  b.add(quad(V(-550, -0.02, 550), V(-5.2, -0.02, 550), V(-5.2, -0.02, -550), V(-550, -0.02, -550), 90, 180), desert);
  b.add(quad(V(5.2, -0.02, 550), V(550, -0.02, 550), V(550, -0.02, -550), V(5.2, -0.02, -550), 90, 180), desert);
  b.add(boxGeo(V(5.0, 0, -65), V(8.5, 0.22, 65), 3), bw);
  b.add(boxGeo(V(-8.5, 0, -65), V(-5.0, 0.22, 65), 3), bw);

  // Saloon (focal building on right side at z=-1.5, x=+12.75 so front facade sits at x=+8.5)
  addFrontierBuilding(b, rays, 12.75, -1.5, -1, FRONTIER[0], 0);
  // Left & right rows of frontier buildings
  const zs = [-36, -24, -12, 11, 23, 35];
  zs.forEach((z, k) => {
    addFrontierBuilding(b, rays, -12.6, z, 1, FRONTIER[(k + 1) % FRONTIER.length], k + 10);
    if (Math.abs(z + 1.5) > 10) {
      addFrontierBuilding(b, rays, 12.6, z, -1, FRONTIER[(k + 2) % FRONTIER.length], k + 20);
    }
  });

  // Hitching rails & barrels along boardwalks
  for (const [hx, hz] of [[4.7, -14], [4.7, 15], [-4.7, -5], [-4.7, 12]] as const) {
    if (inTheWay(rays, hx - 0.5, hx + 0.5, 0, 1.3, hz - 1.5, hz + 1.5)) continue;
    b.add(boxGeo(V(hx - 0.08, 0, hz - 1.3), V(hx + 0.08, 1.05, hz - 1.14)), wood);
    b.add(boxGeo(V(hx - 0.08, 0, hz + 1.14), V(hx + 0.08, 1.05, hz + 1.3)), wood);
    b.add(boxGeo(V(hx - 0.06, 0.92, hz - 1.4), V(hx + 0.06, 1.04, hz + 1.4)), wood);
  }
  for (const [bx, bz] of [[5.5, 6.2], [5.7, -9.2], [-5.6, -15.5], [-5.5, 4.5]] as const) {
    if (inTheWay(rays, bx - 0.6, bx + 0.6, 0, 1.1, bz - 0.6, bz + 0.6)) continue;
    const cyl = new THREE.CylinderGeometry(0.36, 0.34, 0.95, 12).translate(0, 0.475, 0);
    b.add(cyl, lam("barrelWood", () => ({ map: woodPlanksHD("barrelW", ["#9b693c", "#8c5c32", "#a87446"], "#2d170b") })),
      new THREE.Matrix4().makeTranslation(bx, 0.22, bz));
  }

  // Saguaro cacti scattered in desert & street edges
  const cacti: [number, number, number][] = [
    [-18, -50, 3.4], [19, -56, 3.8], [-24, 52, 3.6], [22, 48, 3.1],
    [-40, -18, 4.0], [42, 22, 4.2], [-34, 80, 3.7], [36, -85, 3.9],
    [-5.8, -44, 2.5], [5.8, 44, 2.7],
  ];
  for (const [cx, cz, ch] of cacti) {
    if (inTheWay(rays, cx - 1, cx + 1, 0, ch, cz - 1, cz + 1)) continue;
    b.add(cactusGeo(ch), cacM, new THREE.Matrix4().compose(V(cx, 0, cz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), cx * 0.7), V(1, 1, 1)));
  }

  // Distant desert mesas / buttes framing the horizon with open sky gap down main street
  const mesas: [number, number, number, number, number][] = [
    [-92, 210, 56, 20, 40], [108, 220, 64, 26, 44], [-185, 255, 82, 32, 50],
    [-160, -230, 75, 28, 48], [155, -220, 72, 30, 46], [260, 40, 70, 26, 85], [-260, -20, 80, 28, 90],
  ];
  mesas.forEach(([x, z, sx, sy, sz], i) => {
    const g = new THREE.CylinderGeometry(0.62, 1.0, 1, 12).translate(0, 0.5, 0);
    b.add(g, i % 2 ? mesaA : mesaB, new THREE.Matrix4().compose(V(x, -0.5, z), new THREE.Quaternion(), V(sx, sy, sz)));
  });

  b.build(root);
};

/** Indoor Saloon Poker Room centered at POKER_ORIG + Indoor Telegraph Booth centered at BOOTH_ORIG */
export const buildInteriors = (root: THREE.Object3D) => {
  const b = new Batch();
  const floorM = lam("saloonFloor", () => ({ map: woodPlanksHD("saloonFloor", ["#8a5733", "#7d4d2c", "#96613b"], "#2c170b") }));
  const wallM = lam("saloonWall", () => ({ map: woodPlanksHD("saloonWall", ["#6e4226", "#633b21", "#78482a"], "#24130a") }));
  const trimM = lam("saloonTrim", () => ({ color: "#422414" }));
  const feltM = lam("pokerFelt", () => ({ map: feltHD() }));
  const goldM = lam("brass", () => ({ color: "#dfb14b" }));
  const glassM = lam("bottle", () => ({ color: "#4f8d58" }));

  // -------- 1) SALOON POKER ROOM (at POKER_ORIG) --------
  const [px, py, pz] = POKER_ORIG;
  b.add(quad(V(px - 7, py, pz + 7), V(px + 7, py, pz + 7), V(px + 7, py, pz - 7), V(px - 7, py, pz - 7), 4, 4), floorM);
  b.add(quad(V(px - 7, py, pz + 4.5), V(px + 7, py, pz + 4.5), V(px + 7, py + 5.5, pz + 4.5), V(px - 7, py + 5.5, pz + 4.5), 4, 2), wallM);
  b.add(quad(V(px + 6.5, py, pz - 6), V(px + 6.5, py, pz + 6), V(px + 6.5, py + 5.5, pz + 6), V(px + 6.5, py + 5.5, pz - 6), 4, 2), wallM);
  b.add(quad(V(px - 6.5, py, pz + 6), V(px - 6.5, py, pz - 6), V(px - 6.5, py + 5.5, pz - 6), V(px - 6.5, py + 5.5, pz + 6), 4, 2), wallM);
  // Bar counter in background (z = +3.2)
  b.add(boxGeo(V(px - 4.2, py, pz + 2.6), V(px + 4.2, py + 1.12, pz + 3.4), 2), trimM);
  b.add(boxGeo(V(px - 4.35, py + 1.12, pz + 2.5), V(px + 4.35, py + 1.24, pz + 3.5), 2), floorM);
  // Round poker table at (px, py, pz)
  const tblR = 1.18, tblH = 0.78;
  b.add(new THREE.CylinderGeometry(0.16, 0.24, tblH - 0.08, 12).translate(0, (tblH - 0.08) / 2, 0), trimM, new THREE.Matrix4().makeTranslation(px, py, pz));
  b.add(new THREE.CylinderGeometry(tblR + 0.08, tblR + 0.05, 0.09, 24).translate(0, tblH - 0.045, 0), trimM, new THREE.Matrix4().makeTranslation(px, py, pz));
  b.add(new THREE.CylinderGeometry(tblR - 0.05, tblR - 0.05, 0.02, 24).translate(0, tblH + 0.005, 0), feltM, new THREE.Matrix4().makeTranslation(px, py, pz));
  // Poker chip stacks + bottle on table (kept clear of front-right edge where the phone slides!)
  const chipCols = ["#d43c3c", "#3a6cb8", "#efe7d4"];
  for (const [cx, cz, ch, ci] of [[-0.35, 0.25, 0.14, 0], [-0.22, 0.32, 0.10, 1], [-0.45, 0.12, 0.09, 2], [0.18, 0.42, 0.11, 0]] as const) {
    b.add(new THREE.CylinderGeometry(0.055, 0.055, ch, 12).translate(0, tblH + 0.015 + ch / 2, 0),
      lam(`chip${ci}`, () => ({ color: chipCols[ci] })), new THREE.Matrix4().makeTranslation(px + cx, py, pz + cz));
  }
  b.add(new THREE.CylinderGeometry(0.06, 0.07, 0.24, 10).translate(0, tblH + 0.13, 0), glassM, new THREE.Matrix4().makeTranslation(px - 0.55, py, pz - 0.1));
  b.add(new THREE.CylinderGeometry(0.022, 0.03, 0.09, 8).translate(0, tblH + 0.29, 0), glassM, new THREE.Matrix4().makeTranslation(px - 0.55, py, pz - 0.1));

  // -------- 2) TELEGRAPH BOOTH ("THINK BEFORE YOU DRAW", at BOOTH_ORIG) --------
  const [bx, by, bz] = BOOTH_ORIG;
  const boothW = lam("boothWall", () => ({ map: woodPlanksHD("boothW", ["#b4814e", "#a57242", "#c28e59"], "#331b0e") }));
  b.add(quad(V(bx - 6, by, bz + 6), V(bx + 6, by, bz + 6), V(bx + 6, by, bz - 6), V(bx - 6, by, bz - 6), 3, 3), floorM);
  b.add(quad(V(bx - 6, by, bz + 3.0), V(bx + 6, by, bz + 3.0), V(bx + 6, by + 5.2, bz + 3.0), V(bx - 6, by + 5.2, bz + 3.0), 3, 2), wallM);
  // Booth counter & window frame sized cleanly for 9:16 framing (front at z = bz - 0.45)
  b.add(boxGeo(V(bx - 1.26, by, bz - 0.55), V(bx + 1.26, by + 1.04, bz + 0.55), 2), boothW);
  b.add(boxGeo(V(bx - 1.36, by + 1.04, bz - 0.65), V(bx + 1.36, by + 1.13, bz + 0.65), 2), trimM);
  for (const sx of [-1.20, 1.20]) {
    b.add(boxGeo(V(bx + sx - 0.09, by + 1.13, bz - 0.48), V(bx + sx + 0.09, by + 2.85, bz - 0.28)), trimM);
  }
  b.add(boxGeo(V(bx - 1.38, by + 2.75, bz - 0.55), V(bx + 1.38, by + 2.98, bz + 0.45)), trimM);
  // Brass telegraph key base on counter
  b.add(boxGeo(V(bx + 0.08, by + 1.13, bz - 0.28), V(bx + 0.42, by + 1.18, bz + 0.04)), trimM);
  b.add(boxGeo(V(bx + 0.18, by + 1.18, bz - 0.18), V(bx + 0.32, by + 1.23, bz - 0.02)), goldM);

  b.build(root);
};
