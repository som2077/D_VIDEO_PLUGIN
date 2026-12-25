// Dynamic World Controller: Animated rolling iron sphere, 3D Flying Thunder Cutaway with helical creeping burning fuse, sky, sun & 2D cast.
import * as THREE from "three";
import { LIGHTS, LOOK, LightName, LightPreset } from "./lights";
import { TONE, CHAR, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { cloudHD } from "./paint";
import { buildSiegeCamp, buildTentAndCutaway, makeProp, sightLines, lam } from "./build";
import {
  FPS, SHOTS, CAMPFIRE_POS, TENT_ORIG, CUTAWAY_ORIG, FOREGROUND, camAt, ShotDef, V3,
  bombShot1Pos, T_TOSS, T_GATE_ROLL, T_STOP, T_CUTAWAY, T_BOOM, clamp01, smooth,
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
  private fog = new THREE.Fog("#3e5385", 45, 320);
  private sun = new THREE.DirectionalLight("#cfe0ff", 2.35);
  private hemi = new THREE.HemisphereLight("#94aee6", "#5c4c48", 0.65);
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

  // Dynamic 3D Bomb + 3D Cutaway "Flying Thunder"
  private bomb: THREE.Group;
  private cutGroup: THREE.Group;
  private fuseCoils: { mesh: THREE.Mesh; uPos: number }[] = [];
  private emberHead: THREE.Mesh;
  private emberGlow: THREE.Sprite;

  constructor() {
    const R = this.root;
    this.sky.layers.set(NOINK); R.add(this.sky);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.sun, this.sun.target, this.hemi);

    const discMat = new THREE.SpriteMaterial({ map: softTex([[0, "rgba(255,252,240,1)"], [0.78, "rgba(255,244,215,1)"], [0.95, "rgba(255,244,215,0.45)"], [1, "rgba(255,244,215,0)"]]), fog: false, depthWrite: false });
    const haloMat = new THREE.SpriteMaterial({ map: softTex([[0, "rgba(255,255,255,0.6)"], [0.3, "rgba(255,255,255,0.22)"], [1, "rgba(255,255,255,0)"]]), fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
    this.sunDisc = new THREE.Sprite(discMat); this.sunHalo = new THREE.Sprite(haloMat);
    this.sunDisc.layers.set(NOINK); this.sunHalo.layers.set(NOINK);
    R.add(this.sunDisc, this.sunHalo);

    this.cloudMaps = {
      moon: [0, 1, 2, 3].map((i) => cloudHD(`cm_${i}`, LOOK.moon.cloud, i)),
      tent: [0, 1, 2, 3].map((i) => cloudHD(`ct_${i}`, LOOK.tent.cloud, i)),
      cutaway: [0, 1, 2, 3].map((i) => cloudHD(`cc_${i}`, LOOK.cutaway.cloud, i)),
      dawn: [0, 1, 2, 3].map((i) => cloudHD(`cd_${i}`, LOOK.dawn.cloud, i)),
    };
    const cg = new THREE.PlaneGeometry(1, 0.5);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: this.cloudMaps.moon[i % 4], transparent: true, depthWrite: false, fog: false }));
      const a = (i / 8) * Math.PI * 2;
      m.position.set(Math.sin(a) * 340, 62 + (i % 3) * 14, Math.cos(a) * 340);
      m.scale.setScalar(65); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    const rays = sightLines();
    buildSiegeCamp(R, rays);
    buildTentAndCutaway(R);

    // 1) Rolling Iron Bomb Sphere (Shots 1, 3, 5, 6, 7, 8, 10)
    this.bomb = new THREE.Group();
    const bShell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), lam("ironBomb", () => ({ color: "#282c36" })));
    const bBand = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.018, 8, 24), lam("brassB", () => ({ color: "#c9963b" })));
    const bPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 10).translate(0, 0.25, 0), lam("plugW", () => ({ color: "#8c5b32" })));
    this.bomb.add(bShell, bBand, bPlug);
    R.add(this.bomb);

    // 2) 3D Cross-Section "Flying Thunder" Sphere with Wooden Spool & 14 Helical Fuse Coils (CUTAWAY_ORIG = [-140, 0, 0])
    this.cutGroup = new THREE.Group();
    this.cutGroup.position.set(CUTAWAY_ORIG[0], 1.38, CUTAWAY_ORIG[2]);
    const ironOuter = lam("cutIron", () => ({ color: "#2e3340", side: THREE.DoubleSide }));
    const rimIron = lam("cutRim", () => ({ color: "#586070", side: THREE.DoubleSide }));
    const powderM = lam("cutPowder", () => ({ color: "#1c1e26", side: THREE.DoubleSide }));
    const spoolM = lam("cutSpool", () => ({ color: "#be7e44" }));

    // Rear open cast-iron hemisphere facing -Z camera (slice away front dome toward camera so interior is crisp!)
    const outerDome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20, -Math.PI * 0.12, Math.PI * 1.24), ironOuter);
    const powderBack = new THREE.Mesh(new THREE.SphereGeometry(0.51, 24, 18, -Math.PI * 0.12, Math.PI * 1.24), powderM);
    // Cutaway flat annulus cross-section face angled slightly toward camera
    const cutFace = new THREE.Mesh(new THREE.RingGeometry(0.51, 0.62, 32), rimIron);
    cutFace.rotation.y = Math.PI;
    // Sparkling powder flat cross-section disc behind wooden spool
    const powderDisc = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.51, 32), powderM);
    powderDisc.position.z = 0.02; powderDisc.rotation.y = Math.PI;

    // Central turned wooden tube spool + top/bottom flanges
    const spoolCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.90, 20), spoolM);
    const topFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 20).translate(0, 0.44, 0), spoolM);
    const botFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 20).translate(0, -0.44, 0), spoolM);
    this.cutGroup.add(outerDome, powderBack, cutFace, powderDisc, spoolCyl, topFlange, botFlange);

    // 12 Helical coiled fuse segments wrapping continuously around the wooden spool from top (+0.38) down to bottom (-0.38)
    const turns = 12, segsPerTurn = 24, totalSegs = turns * segsPerTurn;
    const coilGeo = new THREE.SphereGeometry(0.024, 7, 6);
    for (let s = 0; s < totalSegs; s++) {
      const u = s / totalSegs;
      const y = 0.38 - u * 0.76, ang = u * turns * Math.PI * 2;
      const dot = new THREE.Mesh(coilGeo, new THREE.MeshLambertMaterial({ color: "#dec488" }));
      dot.position.set(Math.cos(ang) * 0.175, y, -Math.sin(ang) * 0.175);
      dot.layers.set(NOINK);
      this.cutGroup.add(dot);
      this.fuseCoils.push({ mesh: dot, uPos: u });
    }
    // Glowing HDR spark head + additive bloom halo creeping down the spool!
    this.emberHead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.3, 0.3) }));
    this.emberGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex([[0, "rgba(255,215,95,1)"], [0.35, "rgba(255,115,25,0.65)"], [1, "rgba(255,80,0,0)"]]), blending: THREE.AdditiveBlending, depthWrite: false }));
    this.emberGlow.scale.setScalar(0.32);
    this.emberHead.layers.set(NOINK); this.emberGlow.layers.set(NOINK);
    this.cutGroup.add(this.emberHead, this.emberGlow);
    R.add(this.cutGroup);

    for (const fg of FOREGROUND) {
      const o = makeProp(fg.kind, fg.s);
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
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
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;

    const showDisc = s.light === "moon" || s.light === "dawn";
    this.sunDisc.visible = this.sunHalo.visible = showDisc;
    if (showDisc) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.8)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(22)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.2);
    }
    const showSkyClouds = s.light === "moon" || s.light === "dawn";
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.visible = showSkyClouds;
      if (showSkyClouds) { m.lookAt(cam.position.x, m.position.y, cam.position.z); mat.map = this.cloudMaps[s.light][i % 4]; }
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // 1) Dynamic 3D Bomb position per shot
    this.bomb.visible = id === 1 || (id === 3 && t >= T_TOSS) || (id === 5 && t >= T_GATE_ROLL) || id === 6 || (id === 7 && (t < 26.73 || t >= 31.8)) || id === 8 || (id === 10 && t < T_BOOM);
    if (this.bomb.visible) {
      if (id === 1) {
        const bp = bombShot1Pos(f);
        this.bomb.position.set(...bp); this.bomb.rotation.x = bp[2] * 3.8;
      } else if (id === 3) {
        const bu = smooth((t - T_TOSS) / 0.65);
        const arcY = Math.sin(bu * Math.PI) * 0.72;
        this.bomb.position.set(TENT_ORIG[0] + 0.45 - bu * 0.95, 0.24 + arcY, TENT_ORIG[2] + 0.35 - bu * 0.2);
        this.bomb.rotation.set(bu * 6, 0, bu * 3);
      } else if (id === 5) {
        const u = smooth((t - T_GATE_ROLL) / 1.4);
        this.bomb.position.set(-0.1, 0.24, -4.5 + u * 8.0); this.bomb.rotation.x = u * 18;
      } else if (id === 6) {
        const u = smooth((f - 602) / (T_STOP * 30 - 602));
        this.bomb.position.set(-0.15, 0.24, CAMPFIRE_POS[2] - 4.2 + u * 3.3); this.bomb.rotation.x = u * 12;
      } else {
        this.bomb.position.set(-0.1, 0.24, CAMPFIRE_POS[2] - 0.9); this.bomb.rotation.set(0, 0.4, 0);
      }
    }

    // 2) Dynamic 3D Cutaway Bomb Helical Burning Fuse (Shot 9 + Shot 10b peek!)
    const showCut = id === 9 || (id === 10 && f >= 1732 && f < 1766);
    this.cutGroup.visible = showCut;
    if (showCut) {
      const burnProgress = id === 9 ? 0.15 + 0.73 * clamp01((t - T_CUTAWAY) / 13.0) : 0.88 + 0.115 * clamp01((f - 1732) / 34);
      for (const seg of this.fuseCoils) {
        const mat = seg.mesh.material as THREE.MeshLambertMaterial;
        if (seg.uPos < burnProgress - 0.025) mat.color.set("#363740"); // charred spent cord
        else if (seg.uPos < burnProgress) mat.color.set("#ff6e1f"); // glowing hot ash
        else mat.color.set("#dfc588"); // unburned hemp cord
      }
      const turns = 12, ang = burnProgress * turns * Math.PI * 2, hy = 0.38 - burnProgress * 0.76;
      const jx = Math.sin(t * 48) * 0.012;
      this.emberHead.position.set(Math.cos(ang) * 0.18 + jx, hy, -Math.sin(ang) * 0.18);
      this.emberGlow.position.copy(this.emberHead.position);
      this.emberGlow.scale.setScalar(0.28 + 0.08 * Math.sin(t * 36));
    }

    // 3) 2D Cast & Comic Effects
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
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2); a.mesh.castShadow = L.actorShadow;
      used.push(a);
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
