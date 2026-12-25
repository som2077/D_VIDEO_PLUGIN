// Dynamic World: Glowing Story Mission Halo, Openable Armored Truck Rear Doors, Police Cruisers with Flashing Sirens,
// Causeway Chase Supercar, and Final Cash Stack Pile.
import * as THREE from "three";
import { LIGHTS, LOOK, LightName, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { cloudHD } from "./paint";
import { buildSets, makeProp, sightLines, makeCopCar, makeSuperCar, makeArmoredTruck, lam } from "./build";
import {
  FPS, SHOTS, TRUCK_ORIG, CHASE_ORIG, BLVD_ORIG, FOREGROUND, camAt, ShotDef,
  T_TRUCK_HIT, clamp01, smooth,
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

export class World {
  root = new THREE.Group();
  private skyMat = skyShader();
  private sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), this.skyMat);
  private fog = new THREE.Fog("#a8d8f8", 45, 320);
  private sun = new THREE.DirectionalLight("#fff1d4", 2.75);
  private hemi = new THREE.HemisphereLight("#cbe4fc", "#8c7d72", 0.68);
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

  // Dynamic Money Challenge Props & Vehicles
  private missionHalo: THREE.Mesh;
  private armored: ReturnType<typeof makeArmoredTruck>;
  private superCar: THREE.Group;
  private cars: ReturnType<typeof makeCopCar>[] = [];
  private cashPile: THREE.Group;

  constructor() {
    const R = this.root;
    this.sky.layers.set(NOINK); R.add(this.sky);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.sun, this.sun.target, this.hemi);

    const discMat = new THREE.SpriteMaterial({ map: softTex([[0, "rgba(255,252,235,1)"], [0.78, "rgba(255,238,195,0.9)"], [1, "rgba(255,220,170,0)"]]), fog: false, depthWrite: false });
    const haloMat = new THREE.SpriteMaterial({ map: softTex([[0, "rgba(255,240,210,0.5)"], [0.35, "rgba(255,220,180,0.2)"], [1, "rgba(255,220,180,0)"]]), fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
    this.sunDisc = new THREE.Sprite(discMat); this.sunHalo = new THREE.Sprite(haloMat);
    this.sunDisc.layers.set(NOINK); this.sunHalo.layers.set(NOINK); R.add(this.sunDisc, this.sunHalo);

    this.cloudMaps = {
      viceSun: [0, 1, 2, 3].map((i) => cloudHD(`vs_${i}`, LOOK.viceSun.cloud, i)),
      bodega: [0, 1, 2, 3].map((i) => cloudHD(`bd_${i}`, LOOK.bodega.cloud, i)),
      armored: [0, 1, 2, 3].map((i) => cloudHD(`ar_${i}`, LOOK.armored.cloud, i)),
      chase: [0, 1, 2, 3].map((i) => cloudHD(`ch_${i}`, LOOK.chase.cloud, i)),
    };
    const cg = new THREE.PlaneGeometry(1, 0.5);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: this.cloudMaps.viceSun[i % 4], transparent: true, depthWrite: false, fog: false }));
      const a = (i / 8) * Math.PI * 2;
      m.position.set(Math.sin(a) * 340, 68 + (i % 3) * 14, Math.cos(a) * 340); m.scale.setScalar(64); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    buildSets(R, sightLines());

    // 1) Glowing Yellow GTA Story Mission Cylinder Halo (Shot 2)
    this.missionHalo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 2.2, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: "#ffd23f", transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    this.missionHalo.position.set(BLVD_ORIG[0] - 0.85, 1.22, BLVD_ORIG[2] + 1.8);
    this.missionHalo.layers.set(NOINK);
    R.add(this.missionHalo);

    // 2) Armored Truck (TRUCK_ORIG) angled cleanly so open rear doors & cash face camera
    this.armored = makeArmoredTruck();
    this.armored.g.position.set(TRUCK_ORIG[0] + 1.6, 0, TRUCK_ORIG[2] + 1.9);
    this.armored.g.rotation.y = -0.52;
    R.add(this.armored.g);

    // 3) Supercar & 2 Police Cruisers (Chase & Blvd Outro)
    this.superCar = makeSuperCar();
    this.superCar.visible = false;
    R.add(this.superCar);
    for (let i = 0; i < 2; i++) {
      const c = makeCopCar();
      c.g.visible = false;
      this.cars.push(c);
      R.add(c.g);
    }

    // 4) Cash Stack Pile on Promenade (Outro Shot 6)
    this.cashPile = new THREE.Group();
    const stackM = lam("cashStack", () => ({ color: "#2eb85c" }));
    for (const [cx, cy, cz, r] of [[0, 0.14, 0, 0.1], [0.42, 0.14, 0.15, -0.3], [-0.38, 0.14, 0.2, 0.4], [0.1, 0.38, 0.1, 0.2]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.28), stackM);
      b.position.set(cx, cy, cz); b.rotation.y = r;
      this.cashPile.add(b);
    }
    this.cashPile.position.set(BLVD_ORIG[0] + 0.85, 0.12, BLVD_ORIG[2] + 0.75);
    this.cashPile.visible = false;
    R.add(this.cashPile);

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
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 12, 14, 90);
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

    const showSun = s.light === "viceSun" || s.light === "armored";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 600); this.sunDisc.scale.setScalar(54);
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(185);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.visible = s.light !== "bodega";
      if (m.visible) {
        m.position.x = cam.position.x + Math.sin((i / 8) * Math.PI * 2) * 340;
        m.position.z = cam.position.z + Math.cos((i / 8) * Math.PI * 2) * 340;
        m.lookAt(cam.position.x, m.position.y, cam.position.z);
        (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      }
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // 1) Story mission halo visible in Shot 2
    this.missionHalo.visible = id === 2;
    if (this.missionHalo.visible) this.missionHalo.rotation.y = t * 2.0;

    // 2) Armored truck rear doors open on hit
    const openU = id === 1 ? 1.0 : smooth((t - T_TRUCK_HIT + 0.3) / 0.6);
    this.armored.doorL.rotation.y = openU * 2.0;
    this.armored.doorR.rotation.y = -openU * 2.0;

    // 3) Supercar & Police Cruisers in Shot 5 (Causeway Chase) and Shot 6 (Blvd Outro)
    const flashPhase = Math.floor(t * 7) % 2 === 0;
    this.superCar.visible = id === 5 || id === 6;
    this.cars.forEach((car) => {
      car.g.visible = id === 5;
      (car.barRed.material as THREE.MeshBasicMaterial).color.set(flashPhase ? "#ff2e4c" : "#440814");
      (car.barBlue.material as THREE.MeshBasicMaterial).color.set(flashPhase ? "#0b224f" : "#3694ff");
    });

    if (id === 5) {
      const cu = clamp01((t - 28.9) / 3.9);
      const sx = CHASE_ORIG[0] - 2.2 + cu * 9.5;
      const sz = CHASE_ORIG[2] + 3.0 + Math.sin(cu * Math.PI * 2) * 0.8;
      this.superCar.position.set(sx, 0, sz);
      this.superCar.rotation.y = -Math.cos(cu * Math.PI * 2) * 0.14;
      this.cars[0].g.position.set(sx - 4.4, 0, CHASE_ORIG[2] + 2.0);
      this.cars[0].g.rotation.y = 0.05;
      this.cars[1].g.position.set(sx - 5.2, 0, CHASE_ORIG[2] + 5.0);
      this.cars[1].g.rotation.y = -0.06;
    } else if (id === 6) {
      this.superCar.position.set(BLVD_ORIG[0] - 2.6, 0, BLVD_ORIG[2] + 3.8);
      this.superCar.rotation.y = 0.04;
    }
    this.cashPile.visible = id === 6;

    // Cast & Comic Effects
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, f, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));

    let ai = 0; const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.8))) continue;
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
