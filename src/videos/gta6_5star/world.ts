// Dynamic Vice City World: Animated Sports Coupe, Street Tuner, Pursuing PD Cruisers, Armored SWAT Vans, and Police Chopper Searchlight!
import * as THREE from "three";
import { LIGHTS, LOOK, LightName, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { cloudHD } from "./paint";
import {
  buildViceCity, makeProp, sightLines, makeSportsCar, makePoliceCruiser, makeSwatTruck, makeChopper,
  CarHandle, ChopperHandle,
} from "./build";
import {
  FPS, SHOTS, ALLEY_ORIG, BRIDGE_ORIG, DEADEND_ORIG, FOREGROUND, camAt, ShotDef,
  s2CarZ, s3CarZ, s4CarZ, s5CarZ, s8CarZ, s10CarZ, s11CarZ,
  T_SWAP_JUMP, T_CAR2_LAUNCH, T_RAM_IMPACT, T_CRASH, clamp01, smooth,
} from "./story";
import { Actor, Fx, Pool, stage } from "./cast";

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

const pulseBars = (c: CarHandle, f: number, phase = 0) => {
  const flip = Math.floor((f + phase) / 4) % 2 === 0;
  if (c.redBar) (c.redBar.material as THREE.MeshBasicMaterial).color.setRGB(flip ? 2.8 : 0.35, 0.15, 0.18);
  if (c.blueBar) (c.blueBar.material as THREE.MeshBasicMaterial).color.setRGB(0.18, flip ? 0.3 : 0.72, flip ? 0.45 : 3.0);
};
const spinWheels = (c: CarHandle, angle: number) => {
  for (const w of c.wheels) w.rotation.x = angle;
};

export class World {
  root = new THREE.Group();
  private skyMat = skyShader();
  private sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), this.skyMat);
  private fog = new THREE.Fog("#f29b82", 45, 320);
  private sun = new THREE.DirectionalLight("#ffcaa0", 2.8);
  private hemi = new THREE.HemisphereLight("#f7b296", "#6b5466", 0.68);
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

  // Dynamic 3D Fleet
  private car1: CarHandle;       // Coral-red Vice sports coupe
  private car2: CarHandle;       // Sunburst-yellow street tuner
  private copA: CarHandle;       // Pursuing Vice PD Cruiser 1
  private copB: CarHandle;       // Pursuing Vice PD Cruiser 2
  private swatL: CarHandle;      // Armored SWAT Van Left
  private swatR: CarHandle;      // Armored SWAT Van Right
  private chopper: ChopperHandle;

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
      sunset: [0, 1, 2, 3].map((i) => cloudHD(`vs_${i}`, LOOK.sunset.cloud, i)),
      day:    [0, 1, 2, 3].map((i) => cloudHD(`vd_${i}`, LOOK.day.cloud, i)),
      dusk:   [0, 1, 2, 3].map((i) => cloudHD(`vk_${i}`, LOOK.dusk.cloud, i)),
      bridge: [0, 1, 2, 3].map((i) => cloudHD(`vb_${i}`, LOOK.bridge.cloud, i)),
      alley:  [0, 1, 2, 3].map((i) => cloudHD(`va_${i}`, LOOK.alley.cloud, i)),
    };
    const cg = new THREE.PlaneGeometry(1, 0.5);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: this.cloudMaps.sunset[i % 4], transparent: true, depthWrite: false, fog: false }));
      const a = (i / 8) * Math.PI * 2;
      m.position.set(Math.sin(a) * 340, 62 + (i % 3) * 14, Math.cos(a) * 340); m.scale.setScalar(65); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    const rays = sightLines();
    buildViceCity(R, rays);

    this.car1 = makeSportsCar("#eb4d55", "coral");
    this.car2 = makeSportsCar("#f5be2e", "yellow");
    this.copA = makePoliceCruiser("a");
    this.copB = makePoliceCruiser("b");
    this.swatL = makeSwatTruck("l");
    this.swatR = makeSwatTruck("r");
    this.chopper = makeChopper();
    for (const h of [this.car1, this.car2, this.copA, this.copB, this.swatL, this.swatR]) R.add(h.group);
    R.add(this.chopper.group);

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
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 12, 16, 95);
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

    const showSun = s.light === "sunset" || s.light === "bridge";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900); this.sunDisc.scale.setScalar(80);
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(280);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.visible = s.light !== "alley";
      if (m.visible) { m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4]; }
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // Reset fleet visibility
    for (const h of [this.car1, this.car2, this.copA, this.copB, this.swatL, this.swatR]) {
      h.group.visible = false; h.group.rotation.set(0, 0, 0);
    }
    this.chopper.group.visible = false;

    const wheelSpin = f * 0.65;
    pulseBars(this.copA, f, 0); pulseBars(this.copB, f, 2);
    pulseBars(this.swatL, f, 1); pulseBars(this.swatR, f, 3);

    // ---- Pose Vehicles per Shot ----
    if (id === 1 || id === 12) {
      const [dx, dy, dz] = DEADEND_ORIG;
      this.car2.group.visible = true;
      this.car2.group.position.set(dx + 0.1, dy, dz + 6.4);
      this.car2.group.rotation.set(0, -0.18, 0);
      this.swatL.group.visible = true;
      this.swatL.group.position.set(dx - 2.55, dy, dz - 0.8);
      this.swatL.group.rotation.set(0, 0.58, 0);
      this.swatR.group.visible = true;
      this.swatR.group.position.set(dx + 2.55, dy, dz - 0.6);
      this.swatR.group.rotation.set(0, -0.60, 0);
    } else if (id === 2) {
      const z = s2CarZ(f);
      this.car1.group.visible = true;
      this.car1.group.position.set(Math.sin(f * 0.08) * 1.4, 0, z);
      this.car1.group.rotation.y = Math.cos(f * 0.08) * 0.12;
      spinWheels(this.car1, wheelSpin);
      this.copA.group.visible = true; this.copA.group.position.set(-1.5, 0, z - 8.5); spinWheels(this.copA, wheelSpin);
    } else if (id === 3) {
      const z = s3CarZ(f);
      this.car1.group.visible = true; this.car1.group.position.set(Math.sin(f * 0.1) * 1.1, 0, z); spinWheels(this.car1, wheelSpin);
      this.copA.group.visible = true; this.copA.group.position.set(-1.6, 0, z - 6.8); spinWheels(this.copA, wheelSpin);
      this.copB.group.visible = true; this.copB.group.position.set(1.8, 0, z - 10.5); spinWheels(this.copB, wheelSpin);
    } else if (id === 4) {
      const z = s4CarZ(f);
      this.car1.group.visible = true; this.car1.group.position.set(0.3, 0, z); spinWheels(this.car1, wheelSpin);
      // Normal patrol cruiser peels away left as 5th star triggers tactical units!
      const peel = smooth((f - 220) / 48);
      this.copA.group.visible = true;
      this.copA.group.position.set(-1.5 - peel * 3.8, 0, z - 6.0 - peel * 4.0);
      this.copA.group.rotation.y = -peel * 0.45;
      spinWheels(this.copA, wheelSpin);
    } else if (id === 5) {
      const z = s5CarZ(f);
      this.car1.group.visible = true; this.car1.group.position.set(Math.sin((f - 296) * 0.14) * 1.1, 0, z);
      this.car1.group.rotation.y = Math.cos((f - 296) * 0.14) * 0.12;
      spinWheels(this.car1, wheelSpin);
      this.swatL.group.visible = true; this.swatL.group.position.set(-3.4, 0, 84.2); this.swatL.group.rotation.y = 0.52;
      this.swatR.group.visible = true; this.swatR.group.position.set(3.4, 0, 84.8); this.swatR.group.rotation.y = -0.50;
    } else if (id === 6) {
      this.car1.group.visible = true; this.car1.group.position.set(-1.6, 0, 114.6); this.car1.group.rotation.y = 0.72;
      this.car2.group.visible = true; this.car2.group.position.set(2.2, 0, 116.2); this.car2.group.rotation.y = -0.15;
    } else if (id === 7) {
      const u = smooth((t - T_CAR2_LAUNCH) / 1.5);
      this.car2.group.visible = true; this.car2.group.position.set(1.8 - u * 1.8, 0, 116.2 + u * 28.0);
      spinWheels(this.car2, wheelSpin);
      this.copA.group.visible = true; this.copA.group.position.set(-2.2, 0, 128.0 - u * 16.0); this.copA.group.rotation.y = Math.PI;
      spinWheels(this.copA, wheelSpin);
    } else if (id === 8) {
      const z = s8CarZ(f);
      this.car2.group.visible = true; this.car2.group.position.set(ALLEY_ORIG[0] + Math.sin(f * 0.12) * 1.0, 0, z);
      this.car2.group.rotation.y = Math.cos(f * 0.12) * 0.10;
      spinWheels(this.car2, wheelSpin);
    } else if (id === 9) {
      const [ax, ay, az] = ALLEY_ORIG;
      this.car2.group.visible = true; this.car2.group.position.set(ax - 2.35, ay, az + 19.5); this.car2.group.rotation.y = 0.1;
      this.chopper.group.visible = true;
      const hu = (f - 736) / 80;
      this.chopper.group.position.set(ax + 1.4 - hu * 2.2, ay + 10.6, az + 26.0 - hu * 5.0);
      this.chopper.group.rotation.set(0.18, Math.PI - 0.35, -0.08);
      this.chopper.mainRotor.rotation.y = f * 0.9;
      this.chopper.tailRotor.rotation.x = f * 1.4;
      this.chopper.beamPivot.rotation.z = Math.sin(f * 0.16) * 0.42;
      this.chopper.beamPivot.rotation.x = 0.18 + Math.cos(f * 0.11) * 0.15;
    } else if (id === 10) {
      const z = s10CarZ(f);
      const squeeze = smooth((t - T_RAM_IMPACT + 0.5) / 0.8) * (1 - 0.35 * smooth((t - T_RAM_IMPACT - 0.5) / 0.8));
      this.car2.group.visible = true; this.car2.group.position.set(BRIDGE_ORIG[0], 0, z); spinWheels(this.car2, wheelSpin);
      this.swatL.group.visible = true;
      this.swatL.group.position.set(BRIDGE_ORIG[0] - 3.6 + squeeze * 1.45, 0, z - 0.4);
      this.swatL.group.rotation.y = 0.18 * squeeze;
      spinWheels(this.swatL, wheelSpin);
      this.swatR.group.visible = true;
      this.swatR.group.position.set(BRIDGE_ORIG[0] + 3.6 - squeeze * 1.45, 0, z + 0.3);
      this.swatR.group.rotation.y = -0.18 * squeeze;
      spinWheels(this.swatR, wheelSpin);
      this.copA.group.visible = true; this.copA.group.position.set(BRIDGE_ORIG[0] - 2.6, 0, BRIDGE_ORIG[2] + 44.0); this.copA.group.rotation.y = 1.1;
      this.copB.group.visible = true; this.copB.group.position.set(BRIDGE_ORIG[0] + 2.6, 0, BRIDGE_ORIG[2] + 44.0); this.copB.group.rotation.y = -1.1;
    } else if (id === 11) {
      const [dx, dy, dz] = DEADEND_ORIG;
      const z = s11CarZ(f);
      this.car2.group.visible = true;
      this.car2.group.position.set(dx + 0.1, dy, z);
      this.car2.group.rotation.y = -0.18 * smooth((f - 1012) / 14);
      spinWheels(this.car2, t < T_CRASH ? wheelSpin : 0);
      this.swatL.group.visible = true;
      this.swatL.group.position.set(dx - 1.8, dy, Math.min(dz - 9.0, z - 12.5));
      spinWheels(this.swatL, wheelSpin);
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
