// Dynamic World: 3D Aqua Regia Jar (color-shifting orange acid + sinking/shrinking gold medals + gold dust pile),
// animated sliding Search Drawer, 3D Engraved Medal Plinth, 3D Microscopic Gold Lattice, and Restored Ceremony Medals.
import * as THREE from "three";
import { LIGHTS, LOOK, LightName, LightPreset } from "./lights";
import { TONE, CHAR, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { cloudHD, ctex } from "./paint";
import { buildStreet, buildInteriors, makeProp, sightLines, lam } from "./build";
import {
  FPS, SHOTS, LAB_ORIG, MICRO_ORIG, HALL_ORIG, FOREGROUND, camAt, ShotDef,
  T_POUR_START, T_DISSOLVED, T_SEARCH_IN, T_WALK_PAST, T_PRECIP, T_RECAST, clamp01, smooth,
} from "./story";
import { Actor, Fx, Pool, stage } from "./cast";
import { Pen, fxMedalsCU, fxAquaLabel } from "./toon";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const skyShader = () => {
  const mk = () => [0, 1, 2, 3, 4].map(() => new THREE.Color());
  return new THREE.ShaderMaterial({
    depthWrite: false, side: THREE.BackSide,
    uniforms: { c0: { value: mk()[0] }, c1: { value: mk()[1] }, c2: { value: mk()[2] }, c3: { value: mk()[3] }, c4: { value: mk()[4] }, e: { value: new THREE.Vector4() } },
    vertexShader: "varying vec3 wd;void main(){vec4 p=modelMatrix*vec4(position,1.0);wd=position;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: "uniform vec3 c0,c1,c2,c3,c4;uniform vec4 e;varying vec3 wd;void main(){float a=asin(clamp(normalize(wd).y,-1.0,1.0));vec3 c=mix(c0,c1,smoothstep(0.0,e.x,a));c=mix(c,c2,smoothstep(e.x,e.y,a));c=mix(c,c3,smoothstep(e.y,e.z,a));c=mix(c,c4,smoothstep(e.z,e.w,a));gl_FragColor=vec4(c,1.0);}",
  });
};
const softTex = (stops: [number, string][], size = 256) => {
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  const g = cv.getContext("2d")!, h = size / 2, gr = g.createRadialGradient(h, h, 0, h, h, h);
  for (const [r, c] of stops) gr.addColorStop(r, c);
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};

export class World {
  root = new THREE.Group();
  private skyMat = skyShader();
  private sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), this.skyMat);
  private fog = new THREE.Fog("#c5d6e8", 60, 380);
  private sun = new THREE.DirectionalLight("#fff4e0", 2.75);
  private hemi = new THREE.HemisphereLight("#dce8f6", "#8f8478", 0.60);
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<LightName, THREE.CanvasTexture[]>;
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private sph = new THREE.Sphere();
  private v = new THREE.Vector3();

  // Lab & Science 3D Hero Props
  private medalsCUPlate: THREE.Mesh;
  private jarGroup: THREE.Group;
  private jarLiquid: THREE.Mesh;
  private jarLiquidMat: THREE.MeshLambertMaterial;
  private jarCoins: THREE.Mesh[] = [];
  private goldPile: THREE.Mesh;
  private searchDrawer: THREE.Mesh;
  private microAtoms: THREE.Mesh[] = [];
  private hallMedals: THREE.Group;

  constructor() {
    const R = this.root;
    this.sky.layers.set(NOINK); R.add(this.sky);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.sun, this.sun.target, this.hemi);

    const discMat = new THREE.SpriteMaterial({ map: softTex([[0, "rgba(255,252,240,1)"], [0.78, "rgba(255,244,215,1)"], [0.95, "rgba(255,244,215,0.45)"], [1, "rgba(255,244,215,0)"]]), fog: false, depthWrite: false });
    const haloMat = new THREE.SpriteMaterial({ map: softTex([[0, "rgba(255,255,255,0.6)"], [0.3, "rgba(255,255,255,0.22)"], [1, "rgba(255,255,255,0)"]]), fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
    this.sunDisc = new THREE.Sprite(discMat); this.sunHalo = new THREE.Sprite(haloMat);
    this.sunDisc.layers.set(NOINK); this.sunHalo.layers.set(NOINK); R.add(this.sunDisc, this.sunHalo);

    this.cloudMaps = {
      street: [0, 1, 2, 3].map((i) => cloudHD(`ns_${i}`, LOOK.street.cloud, i)),
      lab: [0, 1, 2, 3].map((i) => cloudHD(`nl_${i}`, LOOK.lab.cloud, i)),
      micro: [0, 1, 2, 3].map((i) => cloudHD(`nm_${i}`, LOOK.micro.cloud, i)),
      gold: [0, 1, 2, 3].map((i) => cloudHD(`ng_${i}`, LOOK.gold.cloud, i)),
    };
    const cg = new THREE.PlaneGeometry(1, 0.5);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: this.cloudMaps.street[i % 4], transparent: true, depthWrite: false, fog: false }));
      const a = (i / 8) * Math.PI * 2;
      m.position.set(Math.sin(a) * 340, 62 + (i % 3) * 14, Math.cos(a) * 340); m.scale.setScalar(65); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    const rays = sightLines();
    buildStreet(R, rays);
    buildInteriors(R);

    // 1) Engraved Nobel Medals Plate (Shot 2)
    this.medalsCUPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72),
      new THREE.MeshBasicMaterial({ map: ctex("medalsCU", 700, 440, (g) => fxMedalsCU(new Pen(g))), alphaTest: 0.5, side: THREE.DoubleSide }));
    this.medalsCUPlate.layers.set(NOINK);
    this.medalsCUPlate.position.set(LAB_ORIG[0], 1.15, LAB_ORIG[2] - 0.22);
    this.medalsCUPlate.rotation.set(0.32, Math.PI, 0);
    R.add(this.medalsCUPlate);

    // 2) Dynamic 3D Glass Aqua Regia Jar (on bench Shots 3 & 8, on shelf Shots 4 & 6)
    this.jarGroup = new THREE.Group();
    const glassM = new THREE.MeshLambertMaterial({ color: "#dcf0ff", transparent: true, opacity: 0.30, depthWrite: false });
    const jarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.40, 20), glassM);
    jarBody.layers.set(NOINK);
    const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.04, 16).translate(0, 0.22, 0), lam("cork", () => ({ color: "#8c5c32" })));
    this.jarLiquidMat = twoTone(new THREE.MeshLambertMaterial({ color: "#c2e0f5", transparent: true, opacity: 0.56, depthWrite: false }));
    this.jarLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.28, 18), this.jarLiquidMat);
    this.jarLiquid.layers.set(NOINK);
    this.jarLiquid.position.y = -0.05;
    // Unlit readable label on jar front (-Z facing)
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.095),
      new THREE.MeshBasicMaterial({ map: ctex("aquaLbl", 600, 240, (g) => fxAquaLabel(new Pen(g))), alphaTest: 0.5, side: THREE.DoubleSide }));
    lbl.layers.set(NOINK); lbl.position.set(0, 0.05, -0.15); lbl.rotation.y = Math.PI;
    this.jarGroup.add(jarBody, jarLid, this.jarLiquid, lbl);

    const goldCoinMat = lam("goldM", () => ({ color: "#ffd947" }));
    for (const [cx, rot] of [[-0.035, 0.4], [0.035, -0.5]] as const) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 16), goldCoinMat);
      m.position.set(cx, -0.13, 0.01); m.rotation.set(Math.PI / 2 - 0.3, rot, 0);
      this.jarCoins.push(m); this.jarGroup.add(m);
    }
    this.goldPile = new THREE.Mesh(new THREE.ConeGeometry(0.118, 0.14, 14).translate(0, -0.125, 0),
      new THREE.MeshBasicMaterial({ color: "#ffd842" }));
    this.goldPile.visible = false;
    this.jarGroup.add(this.goldPile);
    R.add(this.jarGroup);

    // 3) Animated Workbench Drawer (yanked out by soldiers in Shot 4)
    this.searchDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.55), lam("drW", () => ({ color: "#6b472b" })));
    this.searchDrawer.position.set(LAB_ORIG[0] + 0.55, 0.62, LAB_ORIG[2] - 0.55);
    R.add(this.searchDrawer);

    // 4) Microscopic 3D Gold Atom Cluster (Shot 7 at MICRO_ORIG)
    const auMat = lam("auSphere", () => ({ color: "#ffe04a" }));
    const offsets: [number, number, number][] = [
      [0, 0, 0], [0.36, 0.2, 0.1], [-0.36, 0.2, -0.1], [0.22, -0.34, 0.15], [-0.22, -0.34, -0.15],
      [0, 0.42, -0.15], [0, -0.44, 0.12], [0.46, -0.12, -0.12], [-0.46, -0.12, 0.12],
    ];
    offsets.forEach((p) => {
      const a = new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 14), auMat);
      a.position.set(MICRO_ORIG[0] + p[0], 1.45 + p[1], MICRO_ORIG[2] + p[2]);
      this.microAtoms.push(a); R.add(a);
    });

    // 5) Recast Engraved Gold Trophy Medals in Nobel Hall (Shot 9 at HALL_ORIG)
    this.hallMedals = new THREE.Group();
    const engrave = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.70),
      new THREE.MeshBasicMaterial({ map: ctex("hallMedalsCU", 700, 440, (g) => fxMedalsCU(new Pen(g))), alphaTest: 0.5, side: THREE.DoubleSide }));
    engrave.layers.set(NOINK);
    engrave.position.set(HALL_ORIG[0], 1.24, HALL_ORIG[2] - 0.18);
    engrave.rotation.set(0.22, Math.PI, 0);
    this.hallMedals.add(engrave);
    R.add(this.hallMedals);

    for (const fg of FOREGROUND) {
      const o = makeProp(fg.kind, fg.s); o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id); if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 4) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);

    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 8, 12, 85);
    this.sun.position.copy(focus).addScaledVector(sunDir, 200); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 450; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);

    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; scene.fog = this.fog; scene.background = null;

    const showSun = false;
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    const showSkyClouds = s.light === "street";
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.visible = showSkyClouds;
      if (showSkyClouds) { m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4]; }
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // 1) Engraved Nobel medals plate in Shot 2
    this.medalsCUPlate.visible = id === 2;

    // 2) Aqua Regia Jar positioning + liquid dissolving / precipitation physics!
    const inLab = s.scene === "dissolve" || s.scene === "shelf" || s.scene === "cal1945" || s.scene === "precip";
    this.jarGroup.visible = inLab;
    if (inLab) {
      const [lx, ly, lz] = LAB_ORIG;
      const onShelf = id === 4 || id === 6;
      if (onShelf) this.jarGroup.position.set(lx + 0.12, ly + 1.90, lz + 2.95);
      else this.jarGroup.position.set(lx + 0.14, ly + 1.12, lz - 0.12);

      const dissU = smooth((t - T_POUR_START) / (T_DISSOLVED - T_POUR_START));
      const precU = smooth((t - T_PRECIP) / 1.4);
      const orangeMix = onShelf ? (id === 6 ? 1 : 1) : dissU * (1 - precU * 0.75);
      // Liquid shifts from pale clear acid -> vivid glowing orange liquid -> clears back out upon precipitation!
      this.jarLiquidMat.color.set("#cde8f8").lerp(new THREE.Color("#f07818"), orangeMix);
      this.jarCoins.forEach((m, idx) => {
        const scC = onShelf ? 0 : Math.max(0.001, 1 - dissU);
        m.visible = !onShelf && dissU < 0.98;
        m.scale.setScalar(scC);
        m.rotation.y = 0.4 * (idx ? -1 : 1) + t * 0.6;
      });
      this.goldPile.visible = id === 8 && precU > 0.05;
      if (this.goldPile.visible) this.goldPile.scale.set(precU, precU, precU);
    }

    // 3) Drawer pull open during soldier search (Shot 4)
    const pull = id === 4 && t >= T_SEARCH_IN ? smooth((t - T_SEARCH_IN) / 0.8) * (1 - smooth((t - T_WALK_PAST) / 0.8) * 0.3) : 0;
    this.searchDrawer.position.z = LAB_ORIG[2] - 0.55 - pull * 0.38;

    // 4) Micro Gold Cluster pulsing gently (Shot 7)
    if (id === 7) {
      this.microAtoms.forEach((a, idx) => {
        a.scale.setScalar(1 + 0.04 * Math.sin(t * 4 + idx));
      });
    }

    // 5) Recast Ceremony Medals spinning gleamingly (Shot 9a before handoff)
    this.hallMedals.visible = id === 9 && t < T_RECAST + 1.8;
    if (this.hallMedals.visible) {
      this.hallMedals.children.forEach((m, k) => { m.rotation.y = Math.PI + Math.sin(t * 2 + k) * 0.12; });
    }

    // Cast & Comic Effects
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, f, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));

    let ai = 0; const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.6))) continue;
      const a = this.actor(ai++); const [w, h, k] = p.size;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2); a.mesh.castShadow = L.actorShadow; used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;

    let fi = 0; const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h) + 0.5))) continue;
      const e = this.fx(fi++); e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); e.use(!!p.soft);
      e.mesh.visible = true; e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1); fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;

    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
