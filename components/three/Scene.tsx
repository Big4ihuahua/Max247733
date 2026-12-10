"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { downgradeQuality, useQualityTier, type QualityTier } from "@/lib/quality";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { Particles } from "./Particles";
import { Stars } from "./Stars";
import { GlassCore } from "./GlassCore";
import { Devices } from "./Devices";
import { BackgroundTint, CameraRig } from "./Rig";
import { Effects } from "./Effects";

class WebGLBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Scene budget per tier; phones always get the smaller cloud even on the lite tier. */
function budget(tier: Exclude<QualityTier, "static">, mobile: boolean) {
  if (tier === "full") return { particles: 72000, stars: 2400, maxDpr: 2, effects: true };
  return mobile
    ? { particles: 12000, stars: 700, maxDpr: 1.5, effects: false }
    : { particles: 26000, stars: 1200, maxDpr: 1.25, effects: false };
}

/** Still backdrop used instead of WebGL: same palette and composition, nothing moves. */
function StaticBackdrop() {
  return <div className="scene-static-backdrop" aria-hidden="true" />;
}

export default function Scene() {
  const tier = useQualityTier();
  const mobile = useMediaQuery("(max-width: 767px), (pointer: coarse)");
  const [dpr, setDpr] = useState(1.5);
  const [effects, setEffects] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.quality = tier;
    return () => {
      delete root.dataset.quality;
    };
  }, [tier]);

  if (tier === "static") return <StaticBackdrop />;

  const b = budget(tier, mobile);
  const useEffects = b.effects && effects && !mobile;

  return (
    <div className="webgl" aria-hidden="true">
      <WebGLBoundary onError={downgradeQuality}>
        <Canvas
          key={`${tier}-${mobile ? "m" : "d"}`}
          dpr={[1, Math.min(dpr, b.maxDpr)]}
          camera={{ position: [0, 0, 8], fov: 45, near: 0.1, far: 120 }}
          gl={{ antialias: false, alpha: false, stencil: false, powerPreference: tier === "full" ? "high-performance" : "default" }}
        >
          <color attach="background" args={["#07080b"]} />
          <PerformanceMonitor
            flipflops={3}
            onIncline={() => setDpr(2)}
            onDecline={() => {
              setDpr(1);
              setEffects(false);
            }}
            onFallback={() => {
              // Lower resolution and no postprocessing were not enough: drop to a lighter tier.
              setDpr(1);
              setEffects(false);
              downgradeQuality();
            }}
          />
          <BackgroundTint />
          <CameraRig />
          <Stars count={b.stars} />
          <Particles count={b.particles} mobile={mobile} />
          <GlassCore />
          <Devices />
          <Environment resolution={tier === "full" ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.2} color="#7cf5c8" position={[-5, 2, 3]} scale={[4, 8, 1]} />
            <Lightformer form="rect" intensity={2.2} color="#a89bff" position={[5, -1, 2]} scale={[4, 8, 1]} />
            <Lightformer form="ring" intensity={1.6} color="#ffb38a" position={[0, 5, -3]} scale={3} />
            <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 0, 8]} scale={[10, 2, 1]} />
          </Environment>
          {useEffects && <Effects />}
        </Canvas>
      </WebGLBoundary>
    </div>
  );
}
