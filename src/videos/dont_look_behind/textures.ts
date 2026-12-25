// Procedural Canvas2D textures for midnight wet asphalt, puddles, dark brick facades, and mist/breath sprites.
import * as THREE from "three";

function rng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export function makeWetAsphaltMaps(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const W = 512;
  const H = 1024;
  const cCol = document.createElement("canvas");
  cCol.width = W;
  cCol.height = H;
  const ctx = cCol.getContext("2d")!;

  const cRough = document.createElement("canvas");
  cRough.width = W;
  cRough.height = H;
  const rctx = cRough.getContext("2d")!;

  const rnd = rng(404);

  // Base dark damp asphalt
  ctx.fillStyle = "#101319";
  ctx.fillRect(0, 0, W, H);
  // High roughness baseline (damp grainy asphalt)
  rctx.fillStyle = "#b8b8b8";
  rctx.fillRect(0, 0, W, H);

  // Asphalt aggregate speckle
  for (let i = 0; i < 16000; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const v = 12 + Math.floor(rnd() * 24);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Glossy wet puddles (very dark albedo, very low roughness -> crisp orange light streaks!)
  for (let p = 0; p < 18; p++) {
    const px = 45 + rnd() * (W - 90);
    const py = rnd() * H;
    const rx = 28 + rnd() * 68;
    const ry = 55 + rnd() * 140;

    const gCol = ctx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    gCol.addColorStop(0, "rgba(5, 7, 11, 0.88)");
    gCol.addColorStop(1, "rgba(16, 19, 25, 0.0)");
    ctx.fillStyle = gCol;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, (rnd() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();

    const gR = rctx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    gR.addColorStop(0, "rgba(18, 18, 18, 0.96)");
    gR.addColorStop(0.65, "rgba(42, 42, 42, 0.82)");
    gR.addColorStop(1, "rgba(184, 184, 184, 0.0)");
    rctx.fillStyle = gR;
    rctx.beginPath();
    rctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    rctx.fill();
  }

  // Faded worn dashed yellow center line
  ctx.fillStyle = "rgba(128, 98, 42, 0.42)";
  for (let y = 40; y < H; y += 160) {
    ctx.fillRect(W / 2 - 5, y, 10, 74);
  }

  const map = new THREE.CanvasTexture(cCol);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 10);
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 10);

  return { map, roughnessMap };
}

export function makeSidewalkTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const rnd = rng(909);

  ctx.fillStyle = "#1d212b";
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 4500; i++) {
    const v = 22 + Math.floor(rnd() * 20);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(rnd() * 256, rnd() * 512, 2, 2);
  }
  ctx.strokeStyle = "rgba(5, 7, 10, 0.72)";
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeFacadeTexture(seed: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const rnd = rng(seed);

  // Dark midnight brick/concrete (readable under moonlight & sodium bounce)
  const baseR = 28 + Math.floor(rnd() * 14);
  const baseG = 31 + Math.floor(rnd() * 12);
  const baseB = 42 + Math.floor(rnd() * 14);
  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal brick courses
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  for (let y = 0; y < 512; y += 14) {
    ctx.fillRect(0, y, 256, 2);
  }

  // Dark window bays (almost all unlit; 1 in 10 faintly dimly lit inside)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 26 + col * 74;
      const wy = 48 + row * 108;
      ctx.fillStyle = "#080a0f";
      ctx.fillRect(wx - 4, wy - 4, 48, 72);
      const lit = rnd() < 0.11;
      ctx.fillStyle = lit ? "rgba(128, 88, 42, 0.48)" : "#121826";
      ctx.fillRect(wx, wy, 40, 64);
      // Window muntin cross
      ctx.fillStyle = "#07090d";
      ctx.fillRect(wx + 19, wy, 2, 64);
      ctx.fillRect(wx, wy + 30, 40, 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeMistSprite(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  g.addColorStop(0.28, "rgba(225, 232, 245, 0.42)");
  g.addColorStop(0.62, "rgba(155, 175, 205, 0.14)");
  g.addColorStop(1, "rgba(40, 50, 70, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeLockOverlayTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 1024);

  // Faint locked padlock icon & slim dimmed time near top so central reflection stays uncluttered
  ctx.strokeStyle = "rgba(200, 215, 235, 0.20)";
  ctx.lineWidth = 3;
  ctx.strokeRect(245, 58, 22, 17);
  ctx.beginPath();
  ctx.arc(256, 58, 7.5, Math.PI, 0);
  ctx.stroke();

  ctx.fillStyle = "rgba(210, 225, 245, 0.22)";
  ctx.font = "500 84px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("12:14", 256, 158);

  ctx.fillStyle = "rgba(185, 200, 220, 0.16)";
  ctx.font = "500 20px sans-serif";
  ctx.fillText("Tuesday, October 29", 256, 194);

  // Bottom swipe bar
  ctx.fillStyle = "rgba(210, 225, 245, 0.18)";
  ctx.fillRect(186, 985, 140, 7);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
