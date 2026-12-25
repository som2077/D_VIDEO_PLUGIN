// The whole place as one three.js scene: painted harbor town + clock-tower hill (harbor set at x = 0),
// dawn Everest massif (EVEREST_X), open-ocean swell (OCEAN_X) and the space orrery (SPACE_X).
// Every set is built once (build.ts, procedural: no external assets); update(id, f, cam, scene) poses the
// rising sea, the towering wave walls, boats, seaplane, clock hands, Earth / ocean orbs / Sun and the cast,
// as a pure function of shot id + frame f (story.ts).
import * as THREE from "three";
import { LIGHTS, LOOK, LightName, LightPreset } from "./lights";
import { TONE, CHAR, LFB, untone } from "./shade";
import { NOINK } from "./ink";
import { cloudHD, ctex, waterNear, waterFar } from "./paint";
import {
  lam, buildHarbor, buildEverest, buildSpace, wallGeo, waveMat, glowTex, makeBoat, makeSeaplane,
  HarborSet, EverestSet, SpaceSet,
} from "./build";
import { Actor, Fx, Pool, stage } from "./cast";
import {
  FPS, SHOTS, EVEREST_X, OCEAN_X, SPACE_X, D0, TOWER, FACE_Z, ShotDef,
  camAt, seaAt, backWallAt, finalBackAt, finalTideAt, everestWallAt, boatAt, planeAt, clamp01, smooth, V3,
} from "./story";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// wave walls (geometry built once per wall; uniform scale = growth progress)
const HB = 46, BACK_X = 8, BACK_Z = -62;        // harbor back wall, behind the hill
const TB = 9.5, TIDE_X = 2, TIDE_Z = 13;        // final-shot tide wall in front of the hill
const EV_H = 31, EV_Z = -16;                    // Everest wall (local to EVEREST_X)
const OA_H = 19, OA_Z = -9.5;                   // boats shot wall (local to OCEAN_X)
const OB_H = 23, OB_Z = -7.0;                   // planes shot wall (local to OCEAN_X)

const skyMat = () => {
  const mk = () => [0, 1, 2, 3, 4].map(() => new THREE.Color());
  return new THREE.ShaderMaterial({
    uniforms: { c0: { value: mk()[0] }, c1: { value: mk()[1] }, c2: { value: mk()[2] }, c3: { value: mk()[3] }, c4: { value: mk()[4] }, e: { value: new THREE.Vector4() } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
      void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
        vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
        c = mix(c, c2, smoothstep(e.x, e.y, el));
        c = mix(c, c3, smoothstep(e.y, e.z, el));
        c = mix(c, c4, smoothstep(e.z, e.w, el));
        gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
};
const discTex = () => ctex("wd_sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 56, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("wd_sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

// water shader (same painted river/sea material as the bridge world: depth-angle gradient + drifting crest/glint marks)
const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.22 * wTime, 0.06 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 9.0), texture2D(wFarTex, wp / 44.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;

type WU = Record<string, THREE.IUniform>;
const makeWater = (WU: WU) => {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, WU);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", WATER_DECL)
      .replace("#include <map_fragment>", WATER_COL)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
  };
  m.customProgramCacheKey = () => "seaWater1";
  return m;
};

// ---------------- space layout tables ----------------
type P2 = [number, number];
const GRID: Record<number, P2[]> = {
  1: [[0, 0.02]],
  2: [[-0.66, 0.02], [0.66, 0.02]],
  4: [[-0.60, -0.46], [0.60, -0.46], [-0.60, 0.46], [0.60, 0.46]],
  8: [[-1.34, -0.42], [-0.45, -0.42], [0.45, -0.42], [1.34, -0.42], [-1.34, 0.42], [-0.45, 0.42], [0.45, 0.42], [1.34, 0.42]],
};
const GRAD = [0.72, 0.55, 0.40, 0.325]; // orb radius for 1, 2, 4, 8 oceans
const MINI_SP = 0.70, MINI_R = 0.35, MINI_Y = -3.35, GLOBE_R = 2.85, GLOBE_Y = 1.85; // shot 20
// mini-Earth hex cluster for shot 20 (26 globes: rows 3,4,5,6,5,3)
const MINI_POS: P2[] = (() => {
  const rows = [3, 4, 5, 6, 5, 3], out: P2[] = [], sp = MINI_SP, dy = sp * Math.sqrt(3) / 2;
  rows.forEach((n, r) => { for (let i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * sp, (2.5 - r) * dy]); });
  return out;
})();

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private discCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightName, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private WU: WU;
  private wGeo = new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2);
  private wHarbor: THREE.Mesh; private wEverest: THREE.Mesh; private wOcean: THREE.Mesh;
  // sets
  private harborSet: HarborSet;
  private everestSet: EverestSet;
  private spaceSet: SpaceSet;
  private oceanGroup = new THREE.Group();
  private oceanBoat: THREE.Group;
  private oceanPlane: THREE.Group; private oceanProp: THREE.Group;
  private wallBack: THREE.Mesh; private wallTide: THREE.Mesh; private wallEv: THREE.Mesh; private wallOA: THREE.Mesh; private wallOB: THREE.Mesh;
  // space extras
  private stars: THREE.Points; private starMat: THREE.PointsMaterial;
  private earthGlow: THREE.Sprite; private orbGlows: THREE.Sprite[] = []; private sunGlows: THREE.Sprite[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    // ---- sky + light rig ----
    this.skyMat = skyMat();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      space: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.space.cloud)),
    };
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: 0xffffff, transparent: true, depthWrite: false, fog: false }));
      const w = 150 + (i % 4) * 34;
      m.scale.set(w, w * 0.5, 1); m.layers.set(NOINK); m.renderOrder = 2;
      this.clouds.push(m); R.add(m);
    }

    // ---- water (three planes sharing one shader: harbor, Everest, ocean) ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = makeWater(this.WU);
    const mkWater = (x: number) => { const m = new THREE.Mesh(this.wGeo, waterM); m.position.set(x, 0, -25); m.receiveShadow = true; m.frustumCulled = false; R.add(m); return m; };
    this.wHarbor = mkWater(0);
    this.wEverest = mkWater(EVEREST_X); this.wEverest.visible = false;
    this.wOcean = mkWater(OCEAN_X); this.wOcean.visible = false;

    // ---- sets ----
    this.harborSet = buildHarbor(); R.add(this.harborSet.group);
    this.everestSet = buildEverest(); this.everestSet.group.position.set(EVEREST_X, 0, 0); this.everestSet.group.visible = false; R.add(this.everestSet.group);
    this.spaceSet = buildSpace(); this.spaceSet.group.position.set(SPACE_X, 0, 0); this.spaceSet.group.visible = false; R.add(this.spaceSet.group);

    // ---- ocean set (boats shot + planes shot share the place) ----
    R.add(this.oceanGroup); this.oceanGroup.visible = false;
    this.oceanBoat = makeBoat("#cf4a3c", "#f6ecd6", "#2f6f9a"); this.oceanBoat.visible = false; this.oceanGroup.add(this.oceanBoat);
    this.oceanPlane = makeSeaplane(); this.oceanPlane.visible = false; this.oceanGroup.add(this.oceanPlane);
    this.oceanProp = this.oceanPlane.getObjectByName("prop") as THREE.Group;

    // ---- wave walls ----
    const mkWall = (geo: THREE.BufferGeometry) => {
      const m = new THREE.Mesh(geo, waveMat()); m.visible = false; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; R.add(m); return m;
    };
    this.wallBack = mkWall(wallGeo(224, HB, 0.0012));
    this.wallTide = mkWall(wallGeo(140, TB, 0.0016));
    this.wallEv = mkWall(wallGeo(136, EV_H, 0.0015));
    this.wallOA = mkWall(wallGeo(110, OA_H, 0.0015));
    this.wallOB = mkWall(wallGeo(130, OB_H, 0.0014));

    // ---- space extras: starfield, atmosphere glows ----
    const sg = new THREE.BufferGeometry();
    const NS = 1200, pos = new Float32Array(NS * 3), col = new Float32Array(NS * 3);
    let seed = 137;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < NS; i++) {
      const u = rnd() * 2 - 1, a = rnd() * TAU, r = 520 + rnd() * 190, s = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(a) * s * r; pos[i * 3 + 1] = u * r * 0.85 + 60; pos[i * 3 + 2] = Math.sin(a) * s * r;
      const t = rnd(), b = 0.55 + rnd() * 0.9;
      const c = t < 0.62 ? [1, 0.97, 0.93] : t < 0.84 ? [0.72, 0.84, 1] : [1, 0.86, 0.68];
      col[i * 3] = c[0] * b; col[i * 3 + 1] = c[1] * b; col[i * 3 + 2] = c[2] * b;
    }
    sg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    sg.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.starMat = new THREE.PointsMaterial({ size: 9, map: glowTex("star", [[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,0.95)"], [0.75, "rgba(255,255,255,0.28)"], [1, "rgba(255,255,255,0)"]]),
      vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: false, fog: false, blending: THREE.AdditiveBlending });
    this.stars = new THREE.Points(sg, this.starMat); this.stars.frustumCulled = false; this.stars.layers.set(NOINK); this.stars.renderOrder = -0.6;
    R.add(this.stars);
    const glow = (key: string, stops: [number, string][], scale = 1) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(key, stops), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: new THREE.Color(scale, scale, scale) }));
      sp.layers.set(NOINK); sp.renderOrder = 0.5; R.add(sp); return sp;
    };
    const atmoStops = (r: number, g: number, b: number): [number, string][] => [[0, `rgba(${r},${g},${b},0.95)`], [0.40, `rgba(${r - 20},${g - 30},${b},0.70)`], [0.58, `rgba(${r - 50},${g - 60},${b},0.40)`], [0.70, `rgba(${r - 80},${g - 90},${b},0.13)`], [0.78, `rgba(${r - 100},${g - 100},${b},0)`], [1, `rgba(${r - 100},${g - 100},${b},0)`]];
    this.earthGlow = glow("atmoE", atmoStops(140, 205, 255)); this.earthGlow.material.depthTest = true;
    for (let i = 0; i < 8; i++) this.orbGlows.push(glow("atmoO", atmoStops(170, 238, 255)));
    for (let i = 0; i < 2; i++) { const g = glow("haloS", [[0, "rgba(255,238,178,0.9)"], [0.28, "rgba(255,192,88,0.58)"], [0.48, "rgba(255,146,56,0.26)"], [0.66, "rgba(255,112,40,0.08)"], [0.76, "rgba(255,100,30,0)"], [1, "rgba(255,100,30,0)"]]); g.renderOrder = -0.2; this.sunGlows.push(g); }
  }

  /** camera-relative sun, frozen per shot (same rig as the bridge world) */
  private shotSun(id: number, s: ShotDef, L: LightPreset, disc = false) {
    const cache = disc ? this.discCache : this.sunCache;
    let v = cache.get(id);
    if (v) return v;
    const azDeg = disc ? (L.disc ?? { az: L.az, el: L.el }).az : L.az, elDeg = disc ? (L.disc ?? { az: L.az, el: L.el }).el : L.el;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(azDeg), el = THREE.MathUtils.degToRad(elDeg);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    cache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** grow / sway a wave wall (uniform scale = progress so the curling profile shrinks with the height) */
  private poseWall(m: THREE.Mesh, x: number, z: number, yBase: number, Hmax: number, p: number, t: number, ph: number) {
    if (p <= 0.004) { m.visible = false; return; }
    m.visible = true;
    m.position.set(x + 0.8 * Math.sin(t * 0.55 + ph) * p, yBase - 0.035 * Hmax * p, z);
    m.scale.setScalar(p);
    m.rotation.set(0, 0.014 * Math.sin(t * 0.5 + ph * 1.7), 0.007 * Math.sin(t * 0.85 + ph));
  }

  /** space orrery: Earth, ocean orbs (1 -> 2 -> 4 -> 8, the 10 s and 20 s line-ups) and the Sun comparison. Local to SPACE_X. */
  private poseSpace(id: number, f: number, t: number) {
    const sp = this.spaceSet, earth = sp.earth, sun = sp.sun;
    earth.visible = false; sun.visible = false;
    for (const o of sp.orbs) o.visible = false;
    for (const m of sp.minis) m.visible = false;
    this.earthGlow.visible = false;
    for (const g of this.orbGlows) g.visible = false;
    for (const g of this.sunGlows) g.visible = false;
    const showEarth = (x: number, y: number, r: number, rotY: number, tilt = 0.16) => {
      earth.visible = true; earth.position.set(x, y, 0); earth.scale.setScalar(r); earth.rotation.set(tilt, rotY, -0.12);
      this.earthGlow.visible = true; this.earthGlow.position.set(SPACE_X + x, y, -0.3 * r); this.earthGlow.scale.setScalar(r * 3.15);
    };
    const showOrb = (i: number, x: number, y: number, z: number, r: number, rotY: number, glowK = 3.0) => {
      if (r <= 0.001) return;
      const o = sp.orbs[i]; o.visible = true; o.position.set(x, y, z); o.scale.setScalar(r); o.rotation.set(0.12, rotY, 0.16);
      const g = this.orbGlows[i]; g.visible = true; g.position.set(SPACE_X + x, y, z - 0.3 * r); g.scale.setScalar(r * glowK);
    };

    if (id === 7 || id === 8) {
      // Earth + one whole ocean; on "another ocean" a second orb pops in
      const spin = id === 7 ? 0.5 + (f - 524) * 0.0042 : 0.5 + (f - 524) * 0.0062;
      showEarth(0.34 + 0.015 * Math.sin(t * 0.7), -0.66 + 0.02 * Math.sin(t * 0.9), 1.27, spin);
      showOrb(0, -0.86 + 0.02 * Math.sin(t * 0.85 + 1), 0.98 + 0.04 * Math.sin(t * 1.15), 0.2, 0.5, -t * 0.3);
      if (id === 8) {
        const u = smooth((f - 702) / 18);
        const pop = u * (1 + 0.24 * Math.sin(u * Math.PI));
        const pulse = 1 + 0.03 * Math.exp(-Math.max(0, f - 706) / 8) * Math.sin((f - 706) * 0.7);
        showOrb(1, 0.42, 1.15 + 0.035 * Math.sin(t * 1.0), 0.15, 0.5 * pop * pulse, t * 0.32);
      }
    } else if (id === 18) {
      // 1 ocean -> 2 -> 4 -> 8: every split sends two smaller orbs out of one parent
      const TR = [0, smooth((f - 1396) / 18), smooth((f - 1436) / 18), smooth((f - 1472) / 20)];
      let ks = 0;
      for (let k = 1; k <= 3; k++) if (TR[k] > 0) ks = k;
      const n = 1 << ks, p = ks === 0 ? 1 : TR[ks];
      const pop = 1 + 0.16 * Math.sin(p * Math.PI) * (ks > 0 ? 1 : 0);
      for (let j = 0; j < n; j++) {
        let x: number, y: number, r: number;
        if (ks === 0) { x = GRID[1][0][0]; y = GRID[1][0][1]; r = GRAD[0]; }
        else {
          const a = GRID[n / 2][j >> 1], b = GRID[n][j];
          x = a[0] + (b[0] - a[0]) * p; y = a[1] + (b[1] - a[1]) * p;
          r = (GRAD[ks - 1] + (GRAD[ks] - GRAD[ks - 1]) * p) * pop;
        }
        const bob = 0.022 * Math.sin(t * 2.1 + j * 1.37);
        showOrb(j, x, y + bob, (j % 2) * 0.05, r, -t * 0.28 + j * 0.8, 3.0);
      }
    } else if (id === 19) {
      // ten seconds: Earth and one water globe a third larger than the Earth (1.31 Earths by volume)
      const u = smooth((f - 1505) / 95);
      showEarth(-0.95 + 0.02 * Math.sin(t * 0.7), -1.20 + 0.03 * Math.sin(t * 0.9), 0.94, 1.0 + (f - 1505) * 0.0045, 0.14);
      const bump = 1 + 0.014 * Math.sin(t * 2.3) + 0.022 * smooth((f - 1548) / 10) * Math.exp(-Math.max(0, f - 1548) / 22);
      showOrb(0, 0.68 + 0.02 * Math.sin(t * 0.85 + 1), 0.94 + 0.04 * Math.sin(t * 1.1), 0.22, 1.04 * bump, -t * 0.3 - 0.6, 2.85);
      void u;
    } else if (id === 20) {
      // twenty seconds: a giant water globe above a cluster of 26 mini-Earths (over a thousand fit inside)
      const g = smooth((f - 1606) / 16);
      showOrb(0, 0.0, GLOBE_Y + 0.03 * Math.sin(t * 0.9), 0, GLOBE_R * (0.72 + 0.28 * g), -t * 0.17, 2.35);
      for (let i = 0; i < 26; i++) {
        const u = smooth((f - (1608 + i * 1.45)) / 9);
        if (u <= 0) continue;
        const m = sp.minis[i], [mx, my] = MINI_POS[i], pop = u * (1 + 0.28 * Math.sin(u * Math.PI));
        m.visible = true;
        m.position.set(mx + 0.02 * Math.sin(t * 1.25 + i), MINI_Y + my + 0.024 * Math.sin(t * 1.6 + i * 0.87), 0.9 + 0.07 * Math.sin(i * 2.1));
        m.scale.setScalar(MINI_R * pop);
        m.rotation.set(0.12, i * 0.83 + t * 0.36, -0.1);
      }
    } else if (id === 21) {
      // half a minute: the water globe is a shade bigger than the Sun
      sun.visible = true; sun.position.set(0.86 + 0.02 * Math.sin(t * 0.6), -1.38 + 0.03 * Math.sin(t * 0.8), 0); sun.scale.setScalar(1.12);
      sun.rotation.set(0.1, 0.4 + (f - 1710) * 0.005, 0.1);
      const s0 = this.sunGlows[0], s1 = this.sunGlows[1];
      s0.visible = s1.visible = true;
      s0.position.set(SPACE_X + sun.position.x, sun.position.y, -0.35); s0.scale.setScalar(3.0 + 0.14 * Math.sin(t * 1.8));
      s1.position.set(SPACE_X + sun.position.x, sun.position.y, -0.55); s1.scale.setScalar(5.0 + 0.24 * Math.sin(t * 1.3 + 1));
      const bp = 1 + 0.012 * Math.sin(t * 2.1) + 0.022 * smooth((f - 1744) / 10) * Math.exp(-Math.max(0, f - 1744) / 20);
      showOrb(0, -0.62 + 0.02 * Math.sin(t * 0.9 + 1), 1.02 + 0.04 * Math.sin(t * 1.05), 0.30, 1.42 * bp, -t * 0.27 + 0.5, 2.75);
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc + halo, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      const discDir = this.shotSun(id, s, L, true);
      this.sunDisc.position.copy(cam.position).addScaledVector(discDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    const isHarbor = s.set === "harbor", isEv = s.set === "everest", isOcean = s.set === "ocean", isSpace = s.set === "space";
    const ccx = isEv ? EVEREST_X : isOcean ? OCEAN_X : 0;
    const showClouds = s.light !== "space";
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.visible = showClouds;
      if (!showClouds) continue;
      const a = (i / this.clouds.length) * TAU + 0.35, d = 545 + (i % 3) * 72, y = 150 + (i % 4) * 46;
      m.position.set(ccx + Math.cos(a) * d, y, Math.sin(a) * d);
      m.lookAt(ccx, y, 0);
      const mat = m.material as THREE.MeshBasicMaterial; mat.map = this.cloudMaps[s.light][i % 4];
      if (s.light === "golden") mat.color.setRGB(1.12, 1.0, 0.94); else mat.color.setRGB(1.06, 1.04, 1.0);
    }
    // ---- water colours (on-screen targets, tone-map inverted) ----
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;

    // ---- sets visibility + story physics ----
    this.harborSet.group.visible = isHarbor;
    this.everestSet.group.visible = isEv;
    this.oceanGroup.visible = isOcean;
    this.spaceSet.group.visible = isSpace;
    this.stars.visible = isSpace; this.stars.position.x = SPACE_X;
    if (!isSpace) { this.earthGlow.visible = false; for (const g of this.orbGlows) g.visible = false; for (const g of this.sunGlows) g.visible = false; }
    this.wHarbor.visible = isHarbor; this.wEverest.visible = isEv; this.wOcean.visible = isOcean;
    const sea = isEv ? seaAt(15, f) : seaAt(id, f);
    this.wHarbor.position.y = sea;
    this.wEverest.position.set(EVEREST_X, sea, -25);
    this.wOcean.position.set(OCEAN_X, 0, -25);

    // wave walls
    const pB = id === 26 ? finalBackAt(f) : backWallAt(id, f);
    const pT = id === 26 ? finalTideAt(f) : 0;
    this.poseWall(this.wallBack, BACK_X, BACK_Z, sea, HB, isHarbor ? pB : 0, t, 0);
    this.poseWall(this.wallTide, TIDE_X, TIDE_Z, sea, TB, isHarbor ? pT : 0, t, 1.7);
    this.poseWall(this.wallEv, EVEREST_X, EV_Z, sea, EV_H, isEv ? everestWallAt(f) : 0, t, 0.6);
    this.poseWall(this.wallOA, OCEAN_X, OA_Z, 0, OA_H, id === 16 ? 1 : 0, t, 0.4);
    this.poseWall(this.wallOB, OCEAN_X + 0.8, OB_Z, 0, OB_H, id === 17 ? 1 : 0, t, 1.1);

    // harbor life: bobbing boats, floating seaplane, clock hands
    if (isHarbor) {
      this.harborSet.boats.forEach((b, i) => {
        const yaw = (b.userData.yaw as number) ?? 0;
        b.position.y = 0.03 + 0.045 * Math.sin(t * 1.25 + i * 1.9);
        b.rotation.set(0.028 * Math.sin(t * 1.05 + i * 1.3), yaw + 0.02 * Math.sin(t * 0.6 + i), 0.022 * Math.sin(t * 0.85 + i * 2.1));
      });
      this.harborSet.plane.position.y = 0.05 * Math.sin(t * 1.15 + 0.4) + 0.02;
      this.harborSet.plane.rotation.set(0.02 * Math.sin(t * 1.0), -0.22, 0.025 * Math.sin(t * 0.9 + 1));
      this.harborSet.prop.rotation.x = t * 34;
      // clock: 10:09, second hand sweeps in to 12 exactly on the second tick (f 2050), then flicks past with a springy overshoot
      const hA = (10 + 9 / 60) * 30, mA = 54 + (f - 2020) * 0.004;
      let sA = -0.2 * (2050 - f);
      const n = f - 2050;
      if (n > 0) sA = 0.2 * n + 6.5 * Math.exp(-n / 4.2) * Math.sin(n * 0.72) * smooth(n / 3);
      const D = Math.PI / 180;
      this.harborSet.hands.hour.rotation.z = -hA * D;
      this.harborSet.hands.minute.rotation.z = -mA * D;
      this.harborSet.hands.second.rotation.z = -sA * D;
    }
    // open-ocean chase: fishing boat (shot 16) and seaplane (shot 17)
    if (isOcean) {
      if (id === 16) {
        this.oceanBoat.visible = true; this.oceanPlane.visible = false;
        const b = boatAt(f);
        this.oceanBoat.position.set(OCEAN_X + b.x, b.y, b.z);
        this.oceanBoat.rotation.set(b.roll, 0.05, b.pitch);
      } else if (id === 17) {
        this.oceanBoat.visible = false; this.oceanPlane.visible = true;
        const p = planeAt(f);
        this.oceanPlane.position.set(OCEAN_X + p.x, p.y, p.z);
        this.oceanPlane.rotation.set(p.roll, 0.03, p.pitch);
        this.oceanProp.rotation.x = t * 48;
      }
    }
    // space orrery
    if (isSpace) this.poseSpace(id, f, t);

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, f, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.8))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h) + 0.5))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
