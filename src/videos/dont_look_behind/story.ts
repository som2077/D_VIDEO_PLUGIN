// Timeline, POV walking physics, and horror beat choreography for "POV: Don't Look Behind You".

export const FPS = 30;
export const T_CUT = 42.60;
export const CUT_FRAME = Math.round(T_CUT * FPS); // 1278
export const TOTAL = 1290; // 43.00s total (12 frames pure black silence after cut)

// Exact timestamps aligned with voice/words.json & audio/timeline.py
export const T_STOP_START = 13.70;
export const T_EXTRA_STEP = 13.98;
export const T_CREEP_START = 18.65;
export const T_PHONE_START = 23.90;
export const T_PHONE_TILT = 27.60;
export const T_SHADOW_REVEAL = 30.50;
export const T_LEFT_SHOULDER = 35.20;
export const T_BREATH_038 = 38.07;
export const T_FINAL_WHISPER = 41.72;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / Math.max(1e-5, b - a));
  return t * t * (3 - 2 * t);
};

// Integrate forward distance & step phase along t so camera bob matches exact wet footsteps
const STEP_TIMES = [
  0.42, 1.00, 1.58, 2.16, 2.74, 3.32, 3.90, 4.48, 5.06, 5.64, 6.22, 6.80, 7.38, 7.96, 8.54, 9.12,
  11.68, 12.53, 13.40, // "One", "Two", "Three"
];

export type PovPose = {
  camPos: [number, number, number];
  lookAt: [number, number, number];
  roll: number;
  fov: number;
  phoneRaise: number;     // 0 = pocketed, 1 = raised in front of POV
  phoneTilt: number;      // 0 = upright text check, 1 = tilted back catching left-shoulder reflection
  shadowDist: number;     // meters behind player (-Z direction behind player is +Z relative to player!)
  shadowLean: number;     // 0..1 lean toward left shoulder
  breathFog: number;      // 0..1 lens breath condensation
  flicker: number;        // streetlight intensity multiplier
  blackCut: boolean;
};

export function evalPov(frame: number): PovPose {
  const t = frame / FPS;
  if (t >= T_CUT) {
    return {
      camPos: [0, 1.66, 0],
      lookAt: [0, 1.66, -10],
      roll: 0,
      fov: 54,
      phoneRaise: 0,
      phoneTilt: 0,
      shadowDist: 0.7,
      shadowLean: 1,
      breathFog: 0,
      flicker: 0,
      blackCut: true,
    };
  }

  // Forward Z travel (walking down -Z street)
  let z = 0;
  if (t < 9.5) {
    z = -1.55 * t;
  } else if (t < 11.4) {
    // Slow to halt while locking eyes on streetlight ("Keep your eyes locked... and listen")
    const u = smooth(9.5, 11.2, t);
    z = -1.55 * 9.5 - 1.2 * u;
  } else if (t < 13.75) {
    // Three distinct deliberate steps ("One. Two. Three.")
    const s1 = smooth(11.64, 12.02, t) * 0.75;
    const s2 = smooth(12.49, 12.88, t) * 0.75;
    const s3 = smooth(13.36, 13.72, t) * 0.75;
    z = -1.55 * 9.5 - 1.2 - (s1 + s2 + s3);
  } else if (t < T_CREEP_START) {
    // Frozen after "Three." as the extra wet step lands behind you!
    z = -1.55 * 9.5 - 1.2 - 2.25;
  } else if (t < T_PHONE_START) {
    // Tense slow creep ("Don't speed up. Don't run.")
    z = -1.55 * 9.5 - 3.45 - 0.85 * (t - T_CREEP_START);
  } else {
    // Very slow guarded steps while pulling out phone, then almost frozen near end
    const slowWalk = smooth(T_PHONE_START, 33.5, t) * 3.6 + smooth(33.5, T_CUT, t) * 0.45;
    z = -1.55 * 9.5 - 3.45 - 0.85 * (T_PHONE_START - T_CREEP_START) - slowWalk;
  }

  // Footstep vertical bob synced to step strikes
  let bobY = 0;
  let swayX = 0;
  for (let i = 0; i < STEP_TIMES.length; i++) {
    const st = STEP_TIMES[i];
    const dt = t - st;
    if (dt >= -0.05 && dt <= 0.42) {
      const pulse = Math.sin(clamp01((dt + 0.05) / 0.47) * Math.PI);
      bobY -= 0.036 * pulse * pulse;
      swayX += (i % 2 === 0 ? -0.018 : 0.018) * pulse;
    }
  }
  if (t >= T_CREEP_START && t < 33.5) {
    const ph = (t - T_CREEP_START) * 2.1;
    bobY -= 0.016 * Math.abs(Math.sin(ph * Math.PI));
    swayX += 0.01 * Math.sin(ph * Math.PI);
  }

  // Subtle startle micro-twitch right when the extra step hits at 13.98s
  const extraTwitch =
    t >= T_EXTRA_STEP && t < T_EXTRA_STEP + 0.35
      ? Math.sin(((t - T_EXTRA_STEP) / 0.35) * Math.PI) * 0.018
      : 0;

  // Breathing micro-sway during frozen suspense
  const breathY = 0.005 * Math.sin(t * 2.2) + 0.003 * Math.sin(t * 4.7);
  const camX = swayX + extraTwitch * 0.4;
  const camY = 1.66 + bobY + breathY;

  // Keep eyes locked dead ahead down the wet street; tiny tense micro-jitter after 30s
  const anxiety = smooth(29.0, 42.0, t);
  const jitterX = anxiety * 0.012 * Math.sin(t * 17.3);
  const jitterY = anxiety * 0.009 * Math.cos(t * 21.1);

  const lookX = camX * 0.4 + jitterX;
  const lookY = 1.54 + bobY * 0.4 + jitterY - 0.06 * smooth(T_PHONE_START, T_PHONE_TILT, t);
  const lookZ = z - 16.0;

  // Roll: gentle walk tilt + nervous micro-cant when tilting phone
  const roll = swayX * 0.6 + extraTwitch * 0.9 - 0.028 * smooth(T_PHONE_TILT, T_LEFT_SHOULDER, t);

  // Phone raise & tilt choreography
  const phoneRaise = smooth(T_PHONE_START, T_PHONE_START + 1.35, t);
  const phoneTilt = smooth(T_PHONE_TILT - 0.4, T_SHADOW_REVEAL + 0.4, t);

  // Entity silhouette starts ~3.2m behind, closes in to 1.08m right behind left shoulder (stays framed inside phone mirror!)
  const shadowDist =
    3.4 - 1.65 * smooth(24.0, T_SHADOW_REVEAL + 1.5, t) - 0.67 * smooth(T_LEFT_SHOULDER, T_CUT - 0.3, t);
  const shadowLean = smooth(T_LEFT_SHOULDER - 0.4, T_CUT - 0.25, t);

  // Breath fog on lens / screen starting at 0:38 & surging on final whisper
  const b1 = smooth(T_BREATH_038 - 0.1, T_BREATH_038 + 0.35, t) * (1 - 0.45 * smooth(T_BREATH_038 + 0.6, T_BREATH_038 + 1.6, t));
  const b2 = smooth(T_FINAL_WHISPER - 0.15, T_CUT - 0.05, t);
  const breathFog = clamp01(0.42 * b1 + 0.78 * b2);

  // Atmospheric flickering sodium streetlight (stronger flicker during hook & extra step)
  const fNoise =
    0.92 +
    0.08 * Math.sin(t * 23.0) * Math.sin(t * 7.3) -
    0.35 * Math.pow(Math.max(0, Math.sin(t * 11.7 + 1.2)), 18) -
    0.45 * (t > 13.8 && t < 15.6 ? Math.pow(Math.max(0, Math.sin(t * 31.0)), 14) : 0);

  // Slight claustrophobic FOV narrowing from 56 -> 50 over the horror escalation
  const fov = 56 - 6 * smooth(14.0, 41.5, t);

  return {
    camPos: [camX, camY, z],
    lookAt: [lookX, lookY, lookZ],
    roll,
    fov,
    phoneRaise,
    phoneTilt,
    shadowDist,
    shadowLean,
    breathFog,
    flicker: Math.max(0.25, fNoise),
    blackCut: false,
  };
}
