// Static 3D Siege Camp (moonlit valley with 10,000 campfires, city fortress wall & gatehouse, barrels/benches,
// Captain's tatami command tent interior, and Cutaway engineering pedestal).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CAMPFIRE_POS, GATE_ORIG, WALL_ORIG, TENT_ORIG, CUTAWAY_ORIG, SHOTS, camAt } from "./story";
import { campEarthHD, tatamiHD, cedarWoodHD, castleStoneHD } from "./paint";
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
    if (s.scene === "tent" || s.scene === "tent_sleep" || s.scene === "cutaway") continue;
    for (let f = s.a; f < s.b; f += 4) {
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

export const makeProp = (kind: "barrel" | "banner", s: number) => {
  const woodM = lam("cedarW", () => ({ map: cedarWoodHD() }));
  const flagM = lam("flagCrimson", () => ({ color: "#a8332c" }));
  const g = new THREE.Group();
  if (kind === "barrel") {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * s, 0.34 * s, 0.9 * s, 12).translate(0, 0.45 * s, 0), woodM);
    g.add(m);
  } else {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.04 * s, 2.8 * s, 8).translate(0, 1.4 * s, 0), woodM);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65 * s, 0.04 * s, 0.04 * s).translate(0.32 * s, 2.65 * s, 0), woodM);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.60 * s, 1.4 * s, 0.02 * s).translate(0.32 * s, 1.9 * s, 0), flagM);
    g.add(pole, arm, flag);
  }
  return g;
};

export const buildSiegeCamp = (root: THREE.Object3D, rays: Ray[]) => {
  const b = new Batch();
  const groundM = lam("campEarth", () => ({ map: campEarthHD() }));
  const stoneM = lam("castleStone", () => ({ map: castleStoneHD() }));
  const woodM = lam("cedarW", () => ({ map: cedarWoodHD() }));
  const roofM = lam("roofTile", () => ({ color: "#384152" }));
  const redCloth = lam("samuraiTent", () => ({ color: "#8f322a" }));
  const navyCloth = lam("samuraiNavy", () => ({ color: "#2d3c5c" }));
  const goldM = lam("coinGold", () => ({ color: "#e6b945" }));
  const glowEmber = new THREE.MeshBasicMaterial({ color: "#ff9d3b" });

  // Vast moonlit siege valley earth
  b.add(quad(V(-320, 0, 320), V(320, 0, 320), V(320, 0, -320), V(-320, 0, -320), 65, 65), groundM);

  // City fortress wall & open timber gatehouse (GATE_ORIG at z=-8, WALL_ORIG at z=-26)
  const [wx, wy, wz] = WALL_ORIG;
  for (const sx of [-18, 18]) {
    b.add(boxGeo(V(wx + sx - 14, wy, wz - 2.2), V(wx + sx + 14, wy + 5.2, wz + 2.2), 3), stoneM);
    b.add(boxGeo(V(wx + sx - 14.2, wy + 5.2, wz - 2.4), V(wx + sx + 14.2, wy + 5.9, wz + 2.4)), roofM);
  }
  // Wooden city gate frame at GATE_ORIG (pillars left/right clear of road center)
  const [gx, gy, gz] = GATE_ORIG;
  for (const sx of [-2.4, 2.4]) {
    if (!inTheWay(rays, gx + sx - 0.3, gx + sx + 0.3, 0, 3.8, gz - 0.3, gz + 0.3)) {
      b.add(boxGeo(V(gx + sx - 0.22, gy, gz - 0.22), V(gx + sx + 0.22, gy + 3.6, gz + 0.22)), woodM);
    }
  }
  b.add(boxGeo(V(gx - 2.9, gy + 3.5, gz - 0.45), V(gx + 2.9, gy + 4.1, gz + 0.45)), woodM);
  b.add(boxGeo(V(gx - 3.3, gy + 4.1, gz - 0.7), V(gx + 3.3, gy + 4.6, gz + 0.7)), roofM);

  // Main campfire pit at CAMPFIRE_POS (0, 0, 8.5)
  const [fx, fy, fz] = CAMPFIRE_POS;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const m = new THREE.Matrix4()
      .makeTranslation(fx + Math.cos(a) * 0.62, fy + 0.055, fz + Math.sin(a) * 0.62)
      .multiply(new THREE.Matrix4().makeScale(1.15, 0.45, 0.95));
    b.add(new THREE.SphereGeometry(0.14, 8, 6), stoneM, m);
  }
  for (const r of [-0.5, 0.4, 1.2]) {
    b.add(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 8).rotateZ(Math.PI / 2), woodM,
      new THREE.Matrix4().makeRotationY(r).setPosition(fx, fy + 0.09, fz));
  }
  b.add(new THREE.CylinderGeometry(0.32, 0.40, 0.08, 12), glowEmber, new THREE.Matrix4().makeTranslation(fx, fy + 0.06, fz));

  // Cover props around campfire (barrels & wooden benches — placed clear of camera rays!)
  const props = [[-1.9, fz + 0.6], [1.9, fz + 0.2], [2.4, fz + 1.8]] as const;
  for (const [bx, bz] of props) {
    if (!inTheWay(rays, bx - 0.5, bx + 0.5, 0, 1.0, bz - 0.5, bz + 0.5)) {
      b.add(new THREE.CylinderGeometry(0.42, 0.39, 0.92, 12).translate(0, 0.46, 0), woodM,
        new THREE.Matrix4().makeTranslation(bx, 0, bz));
    }
  }
  // Wooden bench behind campfire right for diving cover (z = fz + 2.1, x = -1.6)
  b.add(boxGeo(V(-2.6, 0.38, fz + 1.9), V(-0.9, 0.48, fz + 2.45)), woodM);
  for (const lx of [-2.4, -1.1]) b.add(boxGeo(V(lx - 0.08, 0, fz + 2.0), V(lx + 0.08, 0.38, fz + 2.35)), woodM);

  // Betting barrel with golden coins stacked cleanly beside center action (Shots 7 & 8)
  const bbx = -1.45, bbz = fz - 0.55;
  b.add(new THREE.CylinderGeometry(0.34, 0.32, 0.82, 12).translate(0, 0.41, 0), woodM, new THREE.Matrix4().makeTranslation(bbx, 0, bbz));
  for (const [cx, cz, ch] of [[-0.08, 0.04, 0.14], [0.09, -0.05, 0.11], [0.02, 0.09, 0.10]] as const) {
    b.add(new THREE.CylinderGeometry(0.06, 0.06, ch, 10).translate(0, 0.82 + ch / 2, 0), goldM,
      new THREE.Matrix4().makeTranslation(bbx + cx, 0, bbz + cz));
  }

  // Hundreds of stylized distant samurai tents, clan banners & campfires spanning the siege valley (Shot 1 & 2 "10,000 samurai")
  const bannerGeo = new THREE.BoxGeometry(0.56, 1.9, 0.03).translate(0.28, 2.2, 0);
  const poleGeo = new THREE.CylinderGeometry(0.03, 0.03, 3.2, 6).translate(0, 1.6, 0);
  const tentGeo = new THREE.ConeGeometry(1.6, 1.9, 4).rotateY(Math.PI / 4).translate(0, 0.95, 0);
  const fireDotGeo = new THREE.SphereGeometry(0.26, 6, 5).translate(0, 0.22, 0);

  for (let row = 0; row < 8; row++) {
    const zz = 14 + row * 12;
    const count = 9 + row * 2;
    for (let c = 0; c < count; c++) {
      const xx = (c - (count - 1) / 2) * (6.2 + row * 0.45) + ((row * 3 + c * 7) % 5 - 2) * 0.8;
      if (Math.abs(xx) < 3.2 && zz < 22) continue;
      if (inTheWay(rays, xx - 1.5, xx + 1.5, 0, 3.2, zz - 1.5, zz + 1.5)) continue;
      if ((c + row) % 2 === 0) {
        b.add(tentGeo, (c + row) % 4 === 0 ? redCloth : navyCloth, new THREE.Matrix4().makeTranslation(xx, 0, zz));
      }
      if ((c + row) % 3 === 0) {
        b.add(poleGeo, woodM, new THREE.Matrix4().makeTranslation(xx + 1.4, 0, zz));
        b.add(bannerGeo, c % 2 ? redCloth : navyCloth, new THREE.Matrix4().makeTranslation(xx + 1.4, 0, zz));
      }
      // Twinkling warm distant campfire dot!
      b.add(fireDotGeo, glowEmber, new THREE.Matrix4().makeTranslation(xx - 1.1, 0, zz - 1.3));
    }
  }

  b.build(root);
};

export const buildTentAndCutaway = (root: THREE.Object3D) => {
  const b = new Batch();
  const tatamiM = lam("tatami", () => ({ map: tatamiHD() }));
  const canvasM = lam("tentWall", () => ({ color: "#e8dac0" }));
  const trimM = lam("cedarW", () => ({ map: cedarWoodHD() }));
  const bannerM = lam("samuraiTent", () => ({ color: "#9c3028" }));
  const futonM = lam("futon", () => ({ color: "#3d5378" }));
  const studioM = lam("cutWall", () => ({ color: "#1c233a" }));
  const pedM = lam("pedWood", () => ({ map: cedarWoodHD("pedW", ["#785236", "#6c482e", "#82593b"], "#2c170b") }));

  // -------- 1) CAPTAIN'S TENT (TENT_ORIG = [140, 0, 0]) --------
  const [tx, ty, tz] = TENT_ORIG;
  b.add(quad(V(tx - 5, ty, tz + 5), V(tx + 5, ty, tz + 5), V(tx + 5, ty, tz - 5), V(tx - 5, ty, tz - 5), 3, 3), tatamiM);
  b.add(quad(V(tx - 4.5, ty, tz + 3.2), V(tx + 4.5, ty, tz + 3.2), V(tx + 4.5, ty + 4.2, tz + 3.2), V(tx - 4.5, ty + 4.2, tz + 3.2)), canvasM);
  b.add(quad(V(tx + 3.8, ty, tz - 4), V(tx + 3.8, ty, tz + 4), V(tx + 3.8, ty + 4.2, tz + 4), V(tx + 3.8, ty + 4.2, tz - 4)), canvasM);
  b.add(quad(V(tx - 3.8, ty, tz + 4), V(tx - 3.8, ty, tz - 4), V(tx - 3.8, ty + 4.2, tz - 4), V(tx - 3.8, ty + 4.2, tz + 4)), canvasM);
  // War banner hanging at back + low table + sleeping futon cot on right (-X seen from -Z? wait: +X is screen-left when cam at -Z)
  b.add(boxGeo(V(tx - 0.9, ty + 1.8, tz + 3.05), V(tx + 0.9, ty + 3.6, tz + 3.15)), bannerM);
  b.add(boxGeo(V(tx - 0.85, ty, tz + 0.4), V(tx + 0.55, ty + 0.42, tz + 1.1)), trimM);
  b.add(boxGeo(V(tx + 0.85, ty, tz + 0.35), V(tx + 2.35, ty + 0.34, tz + 1.65)), futonM);

  // -------- 2) CUTAWAY DISPLAY CHAMBER (CUTAWAY_ORIG = [-140, 0, 0]) --------
  const [cx, cy, cz] = CUTAWAY_ORIG;
  b.add(quad(V(cx - 5, cy, cz + 5), V(cx + 5, cy, cz + 5), V(cx + 5, cy, cz - 5), V(cx - 5, cy, cz - 5), 2, 2), pedM);
  b.add(quad(V(cx - 5, cy, cz + 3.4), V(cx + 5, cy, cz + 3.4), V(cx + 5, cy + 5.2, cz + 3.4), V(cx - 5, cy + 5.2, cz + 3.4)), studioM);
  // Display plinth beneath floating cutaway bomb sphere (y = 0..0.72)
  b.add(new THREE.CylinderGeometry(0.45, 0.52, 0.72, 16).translate(0, 0.36, 0), pedM, new THREE.Matrix4().makeTranslation(cx, cy, cz));

  b.build(root);
};
