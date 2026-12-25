// Dynamic World: Animated Police Cruisers with flashing red/blue lightbars, Police Helicopter with sweeping searchlight cone,
// Dock Overhead Officer Boots + Water-Scanning Flashlights, Alley Sweeping Flashlights, and Vice Supercar Launch.
import * as THREE from "three";
import { LIGHTS, LOOK, LightName, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { cloudHD } from "./paint";
import { buildSets, makeProp, sightLines, makeCopCar, makeChopper, makeSuperCar, lam } from "./build";
import {
  FPS, SHOTS, ALLEY_ORIG, ROOF_ORIG, DOCK_ORIG, BLVD_ORIG, FOREGROUND, camAt, ShotDef,
  T_FAN_OUT, T_SPOT1_BUSTED, T_CHOPPER, T_SPOT2_SPOTTED,
  T_CONE_PASS, T_BOOTS_ABOVE, T_FLASHLIGHT_WATER, T_STARS_BLINK, T_CAR_TEASE, clamp01, smooth,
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
  private fog = new THREE.Fog("#2b3d66", 35, 220);
  private sun = new THREE.DirectionalLight("#fff4e0", 2.6);
  private hemi = new THREE.HemisphereLight("#8ea8d8", "#3e3a4a", 0.72);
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

  // Dynamic GTA 6 Experiment Vehicles & Search Props
  private cars: ReturnType<typeof makeCopCar>[] = [];
  private chopper: ReturnType<typeof makeChopper>;
  private superCar: THREE.Group;
  private hvacFan: THREE.Group;
  private dockBoots: THREE.Group[] = [];
  private dockFlashlights: { grp: THREE.Group; mat: THREE.MeshBasicMaterial }[] = [];
  private alleyFlashCone: { grp: THREE.Group; mat: THREE.MeshBasicMaterial };

  constructor() {
    const R = this.root;
    this.sky.layers.set(NOINK); R.add(this.sky);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.sun, this.sun.target, this.hemi);

    const discMat = new THREE.SpriteMaterial({ map: softTex([[0, "rgba(255,244,215,1)"], [0.75, "rgba(255,215,160,0.9)"], [1, "rgba(255,200,150,0)"]]), fog: false, depthWrite: false });
    const haloMat = new THREE.SpriteMaterial({ map: softTex([[0, "rgba(255,220,180,0.45)"], [0.35, "rgba(255,180,150,0.18)"], [1, "rgba(255,180,150,0)"]]), fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
    this.sunDisc = new THREE.Sprite(discMat); this.sunHalo = new THREE.Sprite(haloMat);
    this.sunDisc.layers.set(NOINK); this.sunHalo.layers.set(NOINK); R.add(this.sunDisc, this.sunHalo);

    this.cloudMaps = {
      viceDusk: [0, 1, 2, 3].map((i) => cloudHD(`vd_${i}`, LOOK.viceDusk.cloud, i)),
      alley: [0, 1, 2, 3].map((i) => cloudHD(`al_${i}`, LOOK.alley.cloud, i)),
      rooftop: [0, 1, 2, 3].map((i) => cloudHD(`rf_${i}`, LOOK.rooftop.cloud, i)),
      dock: [0, 1, 2, 3].map((i) => cloudHD(`dk_${i}`, LOOK.dock.cloud, i)),
    };
    const cg = new THREE.PlaneGeometry(1, 0.5);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: this.cloudMaps.viceDusk[i % 4], transparent: true, depthWrite: false, fog: false }));
      const a = (i / 8) * Math.PI * 2;
      m.position.set(Math.sin(a) * 340, 68 + (i % 3) * 14, Math.cos(a) * 340); m.scale.setScalar(64); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    buildSets(R, sightLines());

    // 2 Police Cruisers
    for (let i = 0; i < 2; i++) {
      const c = makeCopCar();
      c.g.visible = false;
      this.cars.push(c);
      R.add(c.g);
    }

    // Police Helicopter with sweeping beam
    this.chopper = makeChopper();
    this.chopper.g.visible = false;
    R.add(this.chopper.g);

    // Vice Supercar at Ocean Blvd
    this.superCar = makeSuperCar();
    this.superCar.visible = false;
    R.add(this.superCar);

    // Rooftop HVAC spinning fan on top of AC unit
    this.hvacFan = new THREE.Group();
    this.hvacFan.position.set(ROOF_ORIG[0] + 0.3, 15.38, ROOF_ORIG[2] + 0.92);
    const fanM = lam("fan", () => ({ color: "#222633" }));
    this.hvacFan.add(new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 0.14), fanM));
    this.hvacFan.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.85), fanM));
    R.add(this.hvacFan);

    // Dock Overhead Police Boots & Water-Scanning Flashlight Cones (Spot 3)
    const pantM = lam("dockPant", () => ({ color: "#1c253a" }));
    const bootM = lam("dockBoot", () => ({ color: "#11131a" }));
    for (let i = 0; i < 2; i++) {
      const bg = new THREE.Group();
      for (const lx of [-0.14, 0.14]) {
        bg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.72, 10).translate(lx, 0.44, 0), pantM));
        bg.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.28).translate(lx, 0.07, -0.05), bootM));
      }
      bg.visible = false;
      this.dockBoots.push(bg);
      R.add(bg);

      const fm = new THREE.MeshBasicMaterial({
        color: "#e8faff", transparent: true, opacity: 0.30, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      });
      const fg = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 1.05, 4.2, 16, 1, true).translate(0, -2.1, 0), fm);
      cone.layers.set(NOINK);
      fg.add(cone);
      fg.visible = false;
      this.dockFlashlights.push({ grp: fg, mat: fm });
      R.add(fg);
    }

    // Alley Officer Handheld Flashlight Beam (Shot 3)
    const afMat = new THREE.MeshBasicMaterial({
      color: "#fff4bd", transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const afGrp = new THREE.Group();
    const afCone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.75, 3.6, 14, 1, true).translate(0, -1.8, 0), afMat);
    afCone.layers.set(NOINK);
    afGrp.add(afCone);
    afGrp.visible = false;
    this.alleyFlashCone = { grp: afGrp, mat: afMat };
    R.add(afGrp);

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

    const showSun = s.light === "viceDusk";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 600); this.sunDisc.scale.setScalar(56);
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(190);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.visible = true;
      m.position.x = cam.position.x + Math.sin((i / 8) * Math.PI * 2) * 340;
      m.position.z = cam.position.z + Math.cos((i / 8) * Math.PI * 2) * 340;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // Alternating police siren lightbars
    const flashPhase = Math.floor(t * 7) % 2 === 0;
    this.cars.forEach((car, idx) => {
      car.g.visible = false;
      (car.barRed.material as THREE.MeshBasicMaterial).color.set(flashPhase ? "#ff2e4c" : "#440814");
      (car.barBlue.material as THREE.MeshBasicMaterial).color.set(flashPhase ? "#0b224f" : "#3694ff");
      if (id === 1 && f >= 108) {
        if (idx === 0) {
          car.g.visible = true;
          car.g.position.set(BLVD_ORIG[0] - 8 + ((f - 108) / 56) * 14, 0, BLVD_ORIG[2] + 5.2);
          car.g.rotation.y = 0;
        }
      } else if (id === 2) {
        if (idx === 0) {
          car.g.visible = true;
          car.g.position.set(BLVD_ORIG[0] - 6 + ((f - 164) / 78) * 16, 0, BLVD_ORIG[2] + 5.0);
          car.g.rotation.y = 0;
        }
      } else if (id === 3) {
        if (idx === 0) {
          car.g.visible = true;
          const cx = ALLEY_ORIG[0] - 12 + ((t - 8.0) * 4.5) % 26;
          car.g.position.set(cx, 0, ALLEY_ORIG[2] + 11.2);
          car.g.rotation.y = 0;
        }
      } else if (id === 4) {
        car.g.visible = true;
        const dir = idx === 0 ? 1 : -1;
        const phaseT = t - 24.4;
        const cx = dir * (-9.0 + phaseT * 6.8);
        car.g.position.set(ROOF_ORIG[0] + cx, 0, ROOF_ORIG[2] + (idx === 0 ? 9.8 : 13.4));
        car.g.rotation.y = dir > 0 ? 0 : Math.PI;
      }
    });

    // Rooftop HVAC spin
    this.hvacFan.rotation.y = t * 9.0;

    // Alley Officer Flashlight Cone (Shot 3)
    this.alleyFlashCone.grp.visible = id === 3 && t >= T_FAN_OUT - 0.8;
    if (this.alleyFlashCone.grp.visible) {
      const fanU = smooth((t - (T_FAN_OUT - 1.2)) / 2.2);
      const checkU = smooth((t - T_SPOT1_BUSTED + 1.1) / 1.1);
      const fx = ALLEY_ORIG[0] - 0.35 - fanU * 0.8 - checkU * 0.12;
      const fz = ALLEY_ORIG[2] + 6.0 - fanU * 4.8 - checkU * 1.1;
      this.alleyFlashCone.grp.position.set(fx, 1.35, fz);
      const aimX = t >= T_SPOT1_BUSTED ? 0.55 : Math.sin(t * 2.5) * 0.45;
      this.alleyFlashCone.grp.rotation.set(Math.PI / 2 - 0.25, 0, aimX);
      this.alleyFlashCone.mat.color.set(t >= T_SPOT1_BUSTED ? "#ff687c" : "#fff4bd");
    }

    // Police Helicopter (Shot 4 rooftop spot + Shot 5 overhead search cone pass)
    this.chopper.g.visible = (id === 4 && t >= T_CHOPPER - 0.8) || (id === 5 && t >= T_CONE_PASS - 1.5 && t <= T_CONE_PASS + 2.4);
    if (this.chopper.g.visible) {
      this.chopper.rotor.rotation.y = t * 28.0;
      if (id === 4) {
        const hu = smooth((t - (T_CHOPPER - 0.8)) / 1.8);
        const hx = ROOF_ORIG[0] + 8.5 - hu * 6.5;
        const hy = 21.0 - hu * 1.8 + Math.sin(t * 2.4) * 0.22;
        const hz = ROOF_ORIG[2] + 6.8 - hu * 4.2;
        this.chopper.g.position.set(hx, hy, hz);
        this.chopper.g.rotation.set(0.08, -2.15, 0.06);
        const lockU = smooth((t - T_SPOT2_SPOTTED + 0.6) / 0.6);
        const sweep = (1 - lockU) * Math.sin(t * 3.2) * 0.30;
        this.chopper.beam.rotation.set(0.38 + sweep * 0.15, 0, -0.32 + sweep);
        this.chopper.coneMat.opacity = 0.30 + 0.14 * lockU;
        this.chopper.coneMat.color.set(t >= T_SPOT2_SPOTTED ? "#ff9eab" : "#e6faff");
      } else {
        const pu = clamp01((t - (T_CONE_PASS - 1.5)) / 3.9);
        this.chopper.g.position.set(DOCK_ORIG[0] - 9 + pu * 18, 9.2, DOCK_ORIG[2] + 3.2);
        this.chopper.g.rotation.set(0.05, 0, -0.06);
        this.chopper.beam.rotation.set(0.22, 0, Math.sin(t * 3.0) * 0.25);
        this.chopper.coneMat.opacity = 0.24;
        this.chopper.coneMat.color.set("#e6faff");
      }
    }

    // Dock Overhead Police Boots & Water Flashlights (Shot 5)
    const showBoots = id === 5 && t >= T_BOOTS_ABOVE - 0.4 && t < T_STARS_BLINK + 1.2;
    this.dockBoots.forEach((bg, idx) => {
      bg.visible = showBoots;
      if (showBoots) {
        const bu = clamp01((t - (T_BOOTS_ABOVE - 0.4)) / 5.5);
        const dir = idx === 0 ? 1 : -1;
        bg.position.set(DOCK_ORIG[0] + dir * (-2.6 + bu * 5.2), 1.66, DOCK_ORIG[2] + (idx === 0 ? 0.48 : 1.35));
        bg.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        bg.position.y = 1.66 + Math.abs(Math.sin(t * 6.5 + idx)) * 0.08;
      }
    });
    const showDockFlash = id === 5 && t >= T_FLASHLIGHT_WATER - 0.5 && t < T_STARS_BLINK + 1.8;
    this.dockFlashlights.forEach((df, idx) => {
      df.grp.visible = showDockFlash;
      if (showDockFlash) {
        const sway = Math.sin(t * 2.6 + idx * 1.9) * 0.35;
        df.grp.position.set(DOCK_ORIG[0] + (idx === 0 ? -1.35 : 1.25) + sway * 0.3, 2.05, DOCK_ORIG[2] - 0.05);
        df.grp.rotation.set(0.36, 0, sway * 0.32);
        df.mat.opacity = 0.34;
      }
    });

    // Vice Supercar (Shot 6 outro)
    this.superCar.visible = id === 6;
    if (this.superCar.visible) {
      const launchU = smooth((t - (T_CAR_TEASE + 1.85)) / 1.85);
      const sx = BLVD_ORIG[0] + 1.6 + launchU * launchU * 26;
      this.superCar.position.set(sx, 0, BLVD_ORIG[2] + 3.6);
      this.superCar.rotation.y = 0;
    }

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
