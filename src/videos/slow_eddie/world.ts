// Three.js scene controller for Slow Eddie: sky shader, fog, two-tone lighting, Wild West main street,
// Saloon poker interior (with sliding/snatched 3D phone), Telegraph booth (with animated lever + sign), and 2D cast.
import * as THREE from "three";
import { V, buildTown, buildInteriors, sightLines, makeProp, lam } from "./build";
import { ctex, cloudHD } from "./paint";
import { Pen, fxSaloonSign, fxBoothSign } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, POKER_ORIG, BOOTH_ORIG, FOREGROUND, camAt, ShotDef, V3,
  T_PHONE_SLIDE, T_PHONE_CATCH, T_TELE_START, clamp01, smooth,
} from "./story";

const discTex = () => ctex("wdDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("wdHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  7: { az: 6, el: 8 },
  9: { az: 40, el: 38 },
  10: { az: 35, el: 40 },
  11: { az: 12, el: 10 },
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#d8dec8", 40, 360);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "saloon", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private phone: THREE.Group;
  private teleLever: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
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
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);

    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }

    this.hemi = new THREE.HemisphereLight("#e6eef8", "#c89f72", 1.1);
    this.sun = new THREE.DirectionalLight("#fff2d8", 2.9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);

    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      saloon: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.saloon.cloud)),
    };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.25, d = 600 + (i % 3) * 55;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.08, 1.08, 1.08), transparent: true, depthWrite: false, fog: false }));
      const w = 135 + (i % 4) * 28;
      m.position.set(Math.cos(a) * d, 115 + (i % 4) * 35, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    buildTown(R, sightLines());
    buildInteriors(R);

    // Unlit SALOON sign above the Saloon porch (faces -x toward main street)
    const salSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.3),
      new THREE.MeshBasicMaterial({ map: ctex("saloonSign", 700, 220, (g) => fxSaloonSign(new Pen(g))), alphaTest: 0.5, side: THREE.DoubleSide }));
    salSign.layers.set(NOINK);
    salSign.position.set(8.35, 6.2, -1.5); salSign.rotation.y = -Math.PI / 2;
    R.add(salSign);

    // Unlit "THINK BEFORE YOU DRAW" booth sign sized cleanly inside booth pillars (faces -z toward camera)
    const boothSign = new THREE.Mesh(new THREE.PlaneGeometry(2.18, 0.72),
      new THREE.MeshBasicMaterial({ map: ctex("boothSign", 800, 240, (g) => fxBoothSign(new Pen(g))), alphaTest: 0.5, side: THREE.DoubleSide }));
    boothSign.layers.set(NOINK);
    boothSign.position.set(BOOTH_ORIG[0], 2.38, BOOTH_ORIG[2] - 0.56); boothSign.rotation.y = Math.PI;
    R.add(boothSign);

    // Dynamic 3D Smartphone prop on Poker Table (slides off left-front edge at T_PHONE_SLIDE, snatched at T_PHONE_CATCH)
    this.phone = new THREE.Group();
    const phCase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.30), twoTone(new THREE.MeshLambertMaterial({ color: "#1e2430" })));
    const phScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.132, 0.256), new THREE.MeshBasicMaterial({ color: "#72d4ff" }));
    phScreen.rotation.x = -Math.PI / 2; phScreen.position.y = 0.013; phScreen.layers.set(NOINK);
    this.phone.add(phCase, phScreen);
    R.add(this.phone);

    // Dynamic brass telegraph lever on booth counter
    this.teleLever = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.24), lam("brass", () => ({ color: "#dfb14b" })));
    this.teleLever.position.set(BOOTH_ORIG[0] + 0.25, 1.24, BOOTH_ORIG[2] - 0.14);
    R.add(this.teleLever);

    for (const fg of FOREGROUND) {
      const o = makeProp(fg.kind, fg.s);
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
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
    let Rr = THREE.MathUtils.clamp(dist * 1.2 + 8, 12, 85);
    if (s.light === "golden") Rr = Math.max(Rr, 28);
    this.sun.position.copy(focus).addScaledVector(sunDir, 200); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 450; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);

    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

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
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    const showSkyClouds = s.light !== "saloon";
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.visible = showSkyClouds;
      if (showSkyClouds) {
        m.lookAt(cam.position.x, m.position.y, cam.position.z);
        mat.map = this.cloudMaps[s.light][i % 4];
      }
    }

    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // Smartphone on poker table: sits -> slides -> drops -> held snatched upright in mid-air from T_PHONE_CATCH
    this.phone.visible = s.scene === "poker";
    if (this.phone.visible) {
      const [px, py, pz] = POKER_ORIG;
      if (t < T_PHONE_SLIDE) {
        this.phone.position.set(px + 0.22, py + 0.80, pz - 0.48);
        this.phone.rotation.set(0, 0.45, 0);
      } else if (t < T_PHONE_CATCH) {
        const u = clamp01((t - T_PHONE_SLIDE) / (T_PHONE_CATCH - T_PHONE_SLIDE));
        const slide = smooth(Math.min(1, u / 0.58));
        const drop = u > 0.58 ? ((u - 0.58) / 0.42) ** 2 : 0;
        this.phone.position.set(px + 0.22 + 0.48 * slide + 0.10 * drop, py + 0.80 - 0.22 * drop, pz - 0.48 - 0.52 * slide - 0.08 * drop);
        this.phone.rotation.set(-0.75 * drop, 0.45, -0.55 * drop);
      } else {
        const lift = smooth(clamp01((t - T_PHONE_CATCH) / 0.16));
        this.phone.position.set(px + 0.82, py + 0.58 + 0.24 * lift, pz - 1.06);
        this.phone.rotation.set(-0.95, 0.25, -0.15);
      }
    }

    // Telegraph lever tap animation (Shot 10)
    if (s.scene === "booth") {
      const tap = Math.max(0, Math.sin((t - T_TELE_START) * 2.5 * Math.PI)) > 0.65 ? -0.14 : 0.04;
      this.teleLever.rotation.x = tap;
    }

    // Stage 2D cast & comic effects
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, f, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));

    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.6))) continue;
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
