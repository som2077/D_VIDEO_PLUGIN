// Main Remotion composition for "POV: Whatever You Hear, Don't Look Behind You".
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Vignette } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { HorrorWorld } from "./world";
import { CUT_FRAME, TOTAL } from "./story";
import { Captions } from "./Captions";

export const DONT_LOOK_BEHIND_FRAMES = TOTAL;

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.65,
    luminanceThreshold: 0.95,
    luminanceSmoothing: 0.28,
    mipmapBlur: true,
    levels: 5,
    radius: 0.72,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const PostReady: React.FC = () => {
  const advance = useThree((s) => s.advance);
  const [handle] = useState(() => delayRender("horror composer"));
  useEffect(() => {
    advance(performance.now());
    continueRender(handle);
    return () => continueRender(handle);
  }, [advance, handle]);
  return null;
};

const SceneInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const world = useMemo(() => new HorrorWorld(), []);
  useEffect(() => () => world.dispose(), [world]);

  const fx = useMemo(
    () => ({
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    }),
    [],
  );

  // Update world poses synchronously, then render mirrorRT inside useFrame before EffectComposer!
  world.update(frame, camera as THREE.PerspectiveCamera);
  useFrame(({ scene, gl }) => {
    world.renderMirror(scene, gl);
  }, 0);

  return (
    <>
      <color attach="background" args={["#070b14"]} />
      <fogExp2 attach="fog" args={["#090f1c", 0.036]} />
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.bloom} dispose={null} />
        <Vignette offset={0.28} darkness={0.58} />
        <primitive object={fx.tone} dispose={null} />
        <PostReady />
      </EffectComposer>
    </>
  );
};

export const DontLookBehindShort: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#05070d" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        gl={{
          antialias: false,
          stencil: false,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 56, near: 0.12, far: 180 }}
      >
        <SceneInner />
      </ThreeCanvas>
      <Captions />
      {frame >= CUT_FRAME && <AbsoluteFill style={{ background: "#000000" }} />}
    </AbsoluteFill>
  );
};
