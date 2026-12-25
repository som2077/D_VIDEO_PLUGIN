// 3D midnight wet street, sodium streetlights, rear mirror reflection phone, tall silhouette, and breath fog.
import * as THREE from "three";
import { evalPov } from "./story";
import {
  makeWetAsphaltMaps,
  makeSidewalkTexture,
  makeFacadeTexture,
  makeMistSprite,
  makeLockOverlayTexture,
} from "./textures";

const PHONE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PHONE_FRAGMENT = /* glsl */ `
  uniform sampler2D uMirror;
  uniform sampler2D uLockOverlay;
  uniform float uTilt;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 mUv = vec2(1.0 - vUv.x, vUv.y);
    mUv.x += 0.0025 * sin(vUv.y * 12.0 + uTime * 1.5);
    vec3 refl = texture2D(uMirror, clamp(mUv, 0.01, 0.99)).rgb;

    // Dark obsidian glass reflection: strong contrast between backlight & silhouette
    refl = pow(max(refl, vec3(0.0)), vec3(0.82)) * mix(0.32, 1.28, uTilt);

    vec2 c = vUv - 0.5;
    float vig = 1.0 - dot(c, c) * 1.05;
    refl *= clamp(vig, 0.28, 1.0);
    refl += vec3(0.03, 0.04, 0.06) * smoothstep(0.35, 0.50, max(abs(c.x), abs(c.y)));

    vec4 lock = texture2D(uLockOverlay, vUv);
    vec3 col = mix(refl, lock.rgb, lock.a * (0.85 - 0.35 * uTilt));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class HorrorWorld {
  root = new THREE.Group();
  mirrorCam = new THREE.PerspectiveCamera(50, 9 / 19.5, 0.15, 85);
  mirrorRT = new THREE.WebGLRenderTarget(360, 780, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.HalfFloatType,
  });

  private phoneGroup = new THREE.Group();
  private armGroup = new THREE.Group();
  private phoneUniforms: {
    uMirror: { value: THREE.Texture };
    uLockOverlay: { value: THREE.Texture };
    uTilt: { value: number };
    uTime: { value: number };
  };

  private silhouette = new THREE.Group();
  private silhouetteHead = new THREE.Group();
  private flickerLights: {
    light: THREE.PointLight;
    bulb: THREE.MeshBasicMaterial;
    halo: THREE.SpriteMaterial;
    base: number;
  }[] = [];
  private mistPoints: THREE.Points;
  private mistBase: Float32Array;
  private breathSprite: THREE.Sprite;
  private breathMat: THREE.SpriteMaterial;
  private mirrorPending = false;
  private disposables: { dispose(): void }[] = [];

  constructor() {
    const asphaltMaps = makeWetAsphaltMaps();
    const sidewalkTex = makeSidewalkTexture();
    const mistTex = makeMistSprite();
    const lockTex = makeLockOverlayTexture();
    this.disposables.push(asphaltMaps.map, asphaltMaps.roughnessMap, sidewalkTex, mistTex, lockTex, this.mirrorRT);

    // Cold moonlight fill so dark brick facades, sidewalks, and iron fences read clearly
    const hemi = new THREE.HemisphereLight(0x2b3e62, 0x0a0d16, 0.95);
    this.root.add(hemi);
    const moon = new THREE.DirectionalLight(0x4b689c, 0.48);
    moon.position.set(10, 22, 8);
    this.root.add(moon);

    // Wet asphalt road (-120m to +25m)
    const roadGeo = new THREE.PlaneGeometry(7.2, 160);
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltMaps.map,
      roughnessMap: asphaltMaps.roughnessMap,
      roughness: 0.72,
      metalness: 0.22,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -52);
    this.root.add(road);
    this.disposables.push(roadGeo, roadMat);

    // Curbs & sidewalks
    const swGeo = new THREE.BoxGeometry(3.4, 0.14, 160);
    const swMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85, metalness: 0.08 });
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(swGeo, swMat);
      sw.position.set(side * 5.3, 0.07, -52);
      this.root.add(sw);
    }
    this.disposables.push(swGeo, swMat);

    // Dark brick row houses lining both sides
    const facadeMats = [0, 1, 2, 3].map((idx) => {
      const tex = makeFacadeTexture(100 + idx * 37);
      const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.05 });
      this.disposables.push(tex, m);
      return m;
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.88 });
    this.disposables.push(darkMetalMat);

    for (let z = 22; z >= -118; z -= 8.2) {
      for (const side of [-1, 1]) {
        const h = 8.8 + ((Math.abs(Math.round(z * 13 + side * 7)) % 5) * 1.1);
        const w = 7.6;
        const bGeo = new THREE.BoxGeometry(6.0, h, w);
        const mat = facadeMats[Math.abs(Math.round(z + side * 3)) % facadeMats.length];
        const b = new THREE.Mesh(bGeo, mat);
        b.position.set(side * 9.8, h * 0.5, z);
        this.root.add(b);
        this.disposables.push(bGeo);

        const fGeo = new THREE.BoxGeometry(0.12, 0.95, 7.6);
        const f = new THREE.Mesh(fGeo, darkMetalMat);
        f.position.set(side * 6.75, 0.55, z);
        this.root.add(f);
        this.disposables.push(fGeo);
      }
    }

    // Sodium streetlights with soft additive Sprite halos (no hard sphere circles!)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.65, metalness: 0.6 });
    const poleGeo = new THREE.CylinderGeometry(0.065, 0.095, 5.4, 10);
    const armGeo = new THREE.BoxGeometry(1.35, 0.07, 0.07);
    const bulbGeo = new THREE.SphereGeometry(0.14, 12, 10);
    this.disposables.push(poleMat, poleGeo, armGeo, bulbGeo);

    const lampPositions: [number, number][] = [
      [-3.55, 6.0],
      [3.55, -5.5],
      [-3.55, -17.8],   // Backlight right behind silhouette during the 30-42s reflection twist!
      [3.55, -30.5],
      [-3.55, -45.0],
      [3.55, -62.0],
      [-3.55, -80.0],
    ];

    for (let i = 0; i < lampPositions.length; i++) {
      const [lx, lz] = lampPositions[i];
      const side = lx < 0 ? -1 : 1;
      const g = new THREE.Group();
      g.position.set(lx, 0, lz);

      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 2.7;
      g.add(pole);

      const arm = new THREE.Mesh(armGeo, poleMat);
      arm.position.set(-side * 0.62, 5.32, 0);
      g.add(arm);

      const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.45, 0.58) });
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(-side * 1.22, 5.2, 0);
      g.add(bulb);

      const haloMat = new THREE.SpriteMaterial({
        map: mistTex,
        color: new THREE.Color(1.0, 0.56, 0.22),
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.copy(bulb.position);
      halo.scale.set(2.4, 2.4, 1);
      g.add(halo);

      const pt = new THREE.PointLight(0xff8e3c, 18, 26, 1.7);
      pt.position.set(-side * 1.22, 5.05, 0);
      g.add(pt);

      this.flickerLights.push({ light: pt, bulb: bulbMat, halo: haloMat, base: 18 });
      this.disposables.push(bulbMat, haloMat);
      this.root.add(g);
    }

    // Tall, gaunt organic cloaked silhouette (seen behind left shoulder in the dark glass reflection)
    const silMat = new THREE.MeshStandardMaterial({ color: 0x040508, roughness: 0.92, metalness: 0.04 });
    this.disposables.push(silMat);

    // Tapered organic trenchcoat lathe profile (smooth slumped shoulders -> narrow waist -> flared hem)
    const coatPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.30, 0.02),
      new THREE.Vector2(0.25, 0.55),
      new THREE.Vector2(0.18, 1.05),
      new THREE.Vector2(0.24, 1.48),
      new THREE.Vector2(0.27, 1.66),
      new THREE.Vector2(0.16, 1.79),
      new THREE.Vector2(0.075, 1.85),
    ];
    const coatGeo = new THREE.LatheGeometry(coatPts, 18);
    const coat = new THREE.Mesh(coatGeo, silMat);
    coat.scale.set(1.08, 1.0, 0.72);
    this.silhouette.add(coat);

    // Long slender arms hanging down from slumped shoulders
    const armCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.23, 1.66, 0),
      new THREE.Vector3(-0.27, 1.25, -0.02),
      new THREE.Vector3(-0.25, 0.82, -0.04),
    ]);
    const armCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.23, 1.66, 0),
      new THREE.Vector3(0.27, 1.25, -0.02),
      new THREE.Vector3(0.25, 0.82, -0.04),
    ]);
    const armTubeL = new THREE.TubeGeometry(armCurveL, 12, 0.052, 10, false);
    const armTubeR = new THREE.TubeGeometry(armCurveR, 12, 0.052, 10, false);
    this.silhouette.add(new THREE.Mesh(armTubeL, silMat));
    this.silhouette.add(new THREE.Mesh(armTubeR, silMat));

    // Gaunt elongated faceless head tilted subtly in shadow (scarier than bright eyes!)
    const headGeo = new THREE.SphereGeometry(0.125, 18, 16);
    const head = new THREE.Mesh(headGeo, silMat);
    head.scale.set(0.86, 1.32, 0.96);
    this.silhouetteHead.add(head);
    this.silhouetteHead.position.set(0, 1.97, -0.03);
    this.silhouette.add(this.silhouetteHead);
    this.disposables.push(coatGeo, armTubeL, armTubeR, headGeo);
    this.root.add(this.silhouette);

    // First-person dark-sleeved hand & slim gloved grip holding the locked smartphone naturally
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x0b0e15, roughness: 0.92 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x15171e, roughness: 0.85 });
    const phoneBodyMat = new THREE.MeshStandardMaterial({ color: 0x07080c, roughness: 0.28, metalness: 0.85 });
    this.phoneUniforms = {
      uMirror: { value: this.mirrorRT.texture },
      uLockOverlay: { value: lockTex },
      uTilt: { value: 0 },
      uTime: { value: 0 },
    };
    const screenMat = new THREE.ShaderMaterial({
      uniforms: this.phoneUniforms,
      vertexShader: PHONE_VERTEX,
      fragmentShader: PHONE_FRAGMENT,
    });
    this.disposables.push(sleeveMat, gloveMat, phoneBodyMat, screenMat);

    const bodyGeo = new THREE.BoxGeometry(0.115, 0.235, 0.012);
    const phoneBody = new THREE.Mesh(bodyGeo, phoneBodyMat);
    this.phoneGroup.add(phoneBody);

    const scrGeo = new THREE.PlaneGeometry(0.104, 0.222);
    const screen = new THREE.Mesh(scrGeo, screenMat);
    screen.position.z = 0.007;
    this.phoneGroup.add(screen);

    // Slim realistic wrist & tucked palm behind phone + sleek thumb resting on right bezel
    const forearmGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.26, 18);
    const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
    forearm.position.set(0.088, -0.215, 0.032);
    forearm.rotation.set(0.32, 0, -0.42);
    this.phoneGroup.add(forearm);

    const palmGeo = new THREE.SphereGeometry(0.032, 16, 12);
    const palm = new THREE.Mesh(palmGeo, gloveMat);
    palm.scale.set(0.55, 1.05, 0.42);
    palm.position.set(0.048, -0.102, -0.014);
    palm.rotation.z = -0.22;
    this.phoneGroup.add(palm);

    const thumbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.056, -0.095, -0.006),
      new THREE.Vector3(0.060, -0.068, 0.009),
      new THREE.Vector3(0.054, -0.042, 0.012),
    ]);
    const thumbGeo = new THREE.TubeGeometry(thumbCurve, 12, 0.009, 10, false);
    const thumb = new THREE.Mesh(thumbGeo, gloveMat);
    this.phoneGroup.add(thumb);

    const thumbTipGeo = new THREE.SphereGeometry(0.009, 10, 10);
    const thumbTip = new THREE.Mesh(thumbTipGeo, gloveMat);
    thumbTip.position.set(0.054, -0.042, 0.012);
    this.phoneGroup.add(thumbTip);

    const phoneGlow = new THREE.PointLight(0x6d84a8, 0.35, 0.65);
    phoneGlow.position.set(0, 0, 0.14);
    this.phoneGroup.add(phoneGlow);

    this.disposables.push(bodyGeo, scrGeo, forearmGeo, palmGeo, thumbGeo, thumbTipGeo);
    this.armGroup.add(this.phoneGroup);
    this.root.add(this.armGroup);

    // Drifting midnight fog particles
    const COUNT = 180;
    const posArr = new Float32Array(COUNT * 3);
    this.mistBase = new Float32Array(COUNT * 3);
    let ms = 1234;
    const mr = () => {
      ms = (ms * 1664525 + 1013904223) | 0;
      return ((ms >>> 0) % 10000) / 10000;
    };
    for (let i = 0; i < COUNT; i++) {
      const x = (mr() - 0.5) * 14;
      const y = 0.25 + mr() * 2.4;
      const z = 12 - mr() * 110;
      posArr[i * 3] = this.mistBase[i * 3] = x;
      posArr[i * 3 + 1] = this.mistBase[i * 3 + 1] = y;
      posArr[i * 3 + 2] = this.mistBase[i * 3 + 2] = z;
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
    const mistMat = new THREE.PointsMaterial({
      map: mistTex,
      color: new THREE.Color(0x889ec2),
      size: 3.0,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    this.mistPoints = new THREE.Points(mistGeo, mistMat);
    this.disposables.push(mistGeo, mistMat);
    this.root.add(this.mistPoints);

    // Cold condensation breath fog sprite near left edge of camera lens & phone glass
    this.breathMat = new THREE.SpriteMaterial({
      map: mistTex,
      color: new THREE.Color(0xc2d4ea),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
    this.breathSprite = new THREE.Sprite(this.breathMat);
    this.root.add(this.breathSprite);
    this.disposables.push(this.breathMat);
  }

  update(frame: number, cam: THREE.PerspectiveCamera) {
    const t = frame / 30;
    const pose = evalPov(frame);

    cam.position.set(...pose.camPos);
    cam.lookAt(...pose.lookAt);
    cam.rotateZ(pose.roll);
    if (cam.fov !== pose.fov) {
      cam.fov = pose.fov;
      cam.updateProjectionMatrix();
    }

    for (let i = 0; i < this.flickerLights.length; i++) {
      const fl = this.flickerLights[i];
      const f = i <= 2 ? pose.flicker : 1.0;
      fl.light.intensity = fl.base * f;
      fl.bulb.color.setRGB(2.6 * f, 1.45 * f, 0.58 * f);
      fl.halo.opacity = 0.42 * f;
    }

    const mAttr = this.mistPoints.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < mAttr.count; i++) {
      mAttr.setX(i, this.mistBase[i * 3] + Math.sin(t * 0.35 + i) * 0.55);
      mAttr.setY(i, this.mistBase[i * 3 + 1] + Math.cos(t * 0.45 + i * 0.7) * 0.15);
    }
    mAttr.needsUpdate = true;

    const [cx, cy, cz] = pose.camPos;
    this.silhouette.position.set(cx - 0.16, 0, cz + pose.shadowDist);
    this.silhouette.rotation.x = -0.08 * pose.shadowLean;
    this.silhouette.rotation.z = -0.06 * pose.shadowLean;
    this.silhouetteHead.rotation.z = 0.16 * pose.shadowLean + 0.025 * Math.sin(t * 2.1);

    this.armGroup.position.copy(cam.position);
    this.armGroup.quaternion.copy(cam.quaternion);

    const raiseY = -0.58 + 0.58 * pose.phoneRaise;
    const raiseX = 0.12 - 0.12 * pose.phoneRaise;
    const tiltRotX = 0.24 - 0.36 * pose.phoneTilt;
    const tiltRotY = 0.06 - 0.13 * pose.phoneTilt;

    this.phoneGroup.visible = pose.phoneRaise > 0.02 && !pose.blackCut;
    this.phoneGroup.position.set(raiseX, raiseY + 0.025, -0.43);
    this.phoneGroup.rotation.set(tiltRotX, tiltRotY, 0.04 * (1 - pose.phoneTilt));

    this.phoneUniforms.uTilt.value = pose.phoneTilt;
    this.phoneUniforms.uTime.value = t;

    if (pose.breathFog > 0.01 && !pose.blackCut) {
      this.breathSprite.visible = true;
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
      const left = new THREE.Vector3(-1, 0, 0).applyQuaternion(cam.quaternion);
      const down = new THREE.Vector3(0, -1, 0).applyQuaternion(cam.quaternion);
      this.breathSprite.position
        .copy(cam.position)
        .addScaledVector(fwd, 0.31)
        .addScaledVector(left, 0.03)
        .addScaledVector(down, 0.02);
      this.breathSprite.scale.set(0.32 + 0.38 * pose.breathFog, 0.36 + 0.44 * pose.breathFog, 1);
      this.breathMat.opacity = 0.56 * pose.breathFog;
    } else {
      this.breathSprite.visible = false;
    }

    this.mirrorPending = this.phoneGroup.visible;
    if (this.mirrorPending) {
      this.mirrorCam.position.set(cx - 0.02, cy - 0.04, cz - 0.22);
      // Keep tall silhouette framed cleanly left-of-center inside phone reflection even at 1.08m close range
      const lookBackX = cx - 0.10;
      const lookBackY = 1.66 + 0.08 * (1 - pose.phoneTilt) - 0.04 * pose.shadowLean;
      this.mirrorCam.lookAt(lookBackX, lookBackY, cz + 4.8);
      this.mirrorCam.updateMatrixWorld();
    }
  }

  renderMirror(scene: THREE.Scene, gl: THREE.WebGLRenderer) {
    if (!this.mirrorPending) return;
    const prevTarget = gl.getRenderTarget();
    const prevPhoneVis = this.phoneGroup.visible;
    const prevBreathVis = this.breathSprite.visible;
    this.phoneGroup.visible = false;
    this.breathSprite.visible = false;

    gl.setRenderTarget(this.mirrorRT);
    gl.clear();
    gl.render(scene, this.mirrorCam);
    gl.setRenderTarget(prevTarget);

    this.phoneGroup.visible = prevPhoneVis;
    this.breathSprite.visible = prevBreathVis;
    this.mirrorPending = false;
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
  }
}
