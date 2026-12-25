// Dynamic Downtown Vice City World: Sports Car Donut Spins, Blocked Traffic Sedan & Taxi, Parked Café Coupe & Crowd Cast.
import * as THREE from "three";
import { LIGHTS, LOOK, LightName, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "../gta6_5star/shade";
import { NOINK } from "../gta6_5star/ink";
import { cloudHD } from "./paint";
import { buildDowntown, makeProp, sightLines, makeCar, CarHandle } from "./build";
import { FPS, SHOTS, FOREGROUND, camAt, ShotDef } from "./story";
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

const spinWheels = (c: CarHandle, a: number) => { for (const w of c.wheels) w.rotation.x = a; };

export class World {
  root = new THREE.Group();
  private skyMat = skyShader();
  private sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), this.skyMat);
  private fog = new THREE.Fog("#bce0f5", 48, 320);
  private sun = new THREE.DirectionalLight("#fff6e3", 2.8);
  private hemi = new THREE.HemisphereLight("#e2f0fa", "#8f8578", 0.64);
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

  private heroCar: CarHandle;    // Coral-red Vice sports coupe doing donuts
  private cafeCar: CarHandle;    // Parked turquoise coupe outside Café Palms
  private trafficBlue: CarHandle;// Blocked blue sedan
  private trafficTaxi: CarHandle;// Blocked yellow Vice taxi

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
      day:    [0, 1, 2, 3].map((i) => cloudHD(`pd_${i}`, LOOK.day.cloud, i)),
      street: [0, 1, 2, 3].map((i) => cloudHD(`ps_${i}`, LOOK.street.cloud, i)),
      cafe:   [0, 1, 2, 3].map((i) => cloudHD(`pc_${i}`, LOOK.cafe.cloud, i)),
    };
    const cg = new THREE.PlaneGeometry(1, 0.5);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], transparent: true, depthWrite: false, fog: false }));
      const a = (i / 8) * Math.PI * 2;
      m.position.set(Math.sin(a) * 340, 62 + (i % 3) * 14, Math.cos(a) * 340); m.scale.setScalar(65); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    const rays = sightLines();
    buildDowntown(R, rays);

    this.heroCar = makeCar("#eb4d55", "coral", true);
    this.cafeCar = makeCar("#2dc4b6", "teal", false);
    this.trafficBlue = makeCar("#428ce8", "blue", false);
    this.trafficTaxi = makeCar("#f2c230", "taxi", false);
    for (const c of [this.heroCar, this.cafeCar, this.trafficBlue, this.trafficTaxi]) R.add(c.group);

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

    const showSun = s.light === "cafe";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900); this.sunDisc.scale.setScalar(80);
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(260);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.visible = true;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // Static background vehicles along boulevard
    this.cafeCar.group.visible = true;
    this.cafeCar.group.position.set(4.2, 0, 33.5);
    this.cafeCar.group.rotation.set(0, 0, 0);

    // Blocked traffic stopped behind intersection during Test 1 & Overview & Audience
    const showTraffic = id === 2 || id === 3 || id === 4 || id === 8;
    this.trafficBlue.group.visible = showTraffic;
    this.trafficBlue.group.position.set(-2.5, 0, 16.5);
    this.trafficBlue.group.rotation.set(0, Math.PI, 0);
    this.trafficTaxi.group.visible = showTraffic;
    this.trafficTaxi.group.position.set(2.4, 0, 19.2);
    this.trafficTaxi.group.rotation.set(0, Math.PI, 0);

    // Hero sports car spinning 360° donuts in Shots 3 & 4!
    if (id === 3 || id === 4) {
      const ang = (f - 398) * 0.22;
      const rad = 1.65;
      this.heroCar.group.visible = true;
      this.heroCar.group.position.set(0.2 + Math.cos(ang) * rad, 0, 5.5 + Math.sin(ang) * rad);
      this.heroCar.group.rotation.set(0, -ang + 0.35, 0);
      spinWheels(this.heroCar, f * 0.85);
    } else {
      this.heroCar.group.visible = false;
    }

    // Cast & Effects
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
