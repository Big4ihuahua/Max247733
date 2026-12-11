"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { sceneStore } from "@/lib/scene-store";
import { Particles } from "./Particles";
import { Stars } from "./Stars";
import { GlassCore } from "./GlassCore";
import { Devices } from "./Devices";
import { BackgroundTint, CameraRig } from "./Rig";
import { Effects } from "./Effects";
import { sceneMotion } from "./layouts";
import { detectTier, downgrade, sceneBudget } from "./quality";

class WebGLBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Lightweight stand-in for the scene: soft glows and a faint star field drawn in CSS. */
function StaticBackdrop() {
  return <div className="webgl webgl-static" aria-hidden="true" />;
}

/**
 * With reduced motion the canvas only renders on demand. Every frame snaps to its target, so one repaint
 * per scroll, resize or section change is enough; a few extra repaints pick up late textures and fonts.
 */
function StillInvalidator() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const kick = () => invalidate();
    const unsubscribe = sceneStore.subscribe(kick);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    document.fonts?.ready.then(kick);
    const interval = window.setInterval(kick, 500);
    const stop = window.setTimeout(() => window.clearInterval(interval), 6000);
    return () => {
      unsubscribe();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      window.clearInterval(interval);
      window.clearTimeout(stop);
    };
  }, [invalidate]);
  return null;
}

export default function Scene() {
  const mobile = useMediaQuery("(max-width: 767px), (pointer: coarse)");
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [tier, setTier] = useState(detectTier);
  const [dpr, setDpr] = useState(1.5);
  const [effects, setEffects] = useState(true);

  // Read every frame by the scene components; kept in sync with the media query.
  sceneMotion.still = still;

  if (tier === "static") return <StaticBackdrop />;
  const budget = sceneBudget(tier, mobile);

  return (
    <div className="webgl" aria-hidden="true">
      <WebGLBoundary fallback={<StaticBackdrop />}>
        <Canvas
          key={`${mobile ? "m" : "d"}-${still ? "still" : "live"}`}
          frameloop={still ? "demand" : "always"}
          dpr={[1, Math.min(dpr, budget.maxDpr)]}
          camera={{ position: [0, 0, 8], fov: 45, near: 0.1, far: 120 }}
          gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }}
        >
          <color attach="background" args={["#07080b"]} />
          {still ? (
            <StillInvalidator />
          ) : (
            <PerformanceMonitor
              flipflops={3}
              onIncline={() => setDpr(2)}
              onDecline={() => {
                setDpr(1);
                setEffects(false);
              }}
              onFallback={() => {
                setDpr(1);
                setEffects(false);
                setTier(downgrade);
              }}
            />
          )}
          <BackgroundTint />
          <CameraRig />
          <Stars count={budget.stars} />
          <Particles count={budget.particles} mobile={mobile} />
          <GlassCore />
          <Devices />
          <Environment resolution={tier === "full" ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.2} color="#7cf5c8" position={[-5, 2, 3]} scale={[4, 8, 1]} />
            <Lightformer form="rect" intensity={2.2} color="#a89bff" position={[5, -1, 2]} scale={[4, 8, 1]} />
            <Lightformer form="ring" intensity={1.6} color="#ffb38a" position={[0, 5, -3]} scale={3} />
            <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 0, 8]} scale={[10, 2, 1]} />
          </Environment>
          {effects && budget.effects && <Effects />}
        </Canvas>
      </WebGLBoundary>
    </div>
  );
}
