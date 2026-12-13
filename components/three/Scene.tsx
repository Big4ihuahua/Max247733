"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { sceneStore } from "@/lib/scene-store";
import { detectQuality, sceneBudget, type Quality } from "@/lib/quality";
import { Particles } from "./Particles";
import { Stars } from "./Stars";
import { GlassCore } from "./GlassCore";
import { Devices } from "./Devices";
import { BackgroundTint, CameraRig } from "./Rig";
import { Effects } from "./Effects";
import { StaticPoster } from "./StaticPoster";

class WebGLBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * With reduced motion the canvas renders on demand: one frame whenever the layout or the active section changes,
 * so the cloud still sits next to its content but never moves on its own.
 */
function StillFrames() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const kick = () => invalidate();
    const unsub = sceneStore.subscribe(kick);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    // Textures, fonts and the environment map arrive asynchronously.
    const timers = [300, 1000, 2500].map((ms) => window.setTimeout(kick, ms));
    document.fonts?.ready.then(kick);
    return () => {
      unsub();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      timers.forEach(clearTimeout);
    };
  }, [invalidate]);
  return null;
}

export default function Scene() {
  const mobile = useMediaQuery("(max-width: 767px), (pointer: coarse)");
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [quality, setQuality] = useState<Quality>(detectQuality);
  const [dpr, setDpr] = useState(1.5);
  const [effects, setEffects] = useState(true);

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.scene = quality;
    return () => {
      delete html.dataset.scene;
    };
  }, [quality]);

  if (quality === "static") return <StaticPoster />;

  const budget = sceneBudget(quality, mobile);
  const rich = quality === "high";
  sceneStore.state.still = still;

  return (
    <div className="webgl" aria-hidden="true">
      <WebGLBoundary fallback={<StaticPoster />}>
        <Canvas
          key={`${mobile ? "m" : "d"}-${quality}-${still ? "s" : "a"}`}
          frameloop={still ? "demand" : "always"}
          dpr={[1, Math.min(budget.maxDpr, still ? 1.5 : dpr)]}
          camera={{ position: [0, 0, 8], fov: 45, near: 0.1, far: 120 }}
          gl={{ antialias: false, alpha: false, stencil: false, powerPreference: rich ? "high-performance" : "default" }}
        >
          <color attach="background" args={["#07080b"]} />
          {still ? (
            <StillFrames />
          ) : (
            <PerformanceMonitor
              flipflops={3}
              onIncline={() => setDpr(2)}
              onDecline={() => {
                setDpr(1);
                setEffects(false);
              }}
              onFallback={() => setQuality((q) => (q === "high" ? "low" : "static"))}
            />
          )}
          <BackgroundTint />
          <CameraRig />
          <Stars count={budget.stars} />
          <Particles count={budget.particles} mobile={mobile} />
          {rich && <GlassCore />}
          <Devices />
          <Environment resolution={rich ? 256 : 64} frames={1}>
            <Lightformer form="rect" intensity={2.2} color="#7cf5c8" position={[-5, 2, 3]} scale={[4, 8, 1]} />
            <Lightformer form="rect" intensity={2.2} color="#a89bff" position={[5, -1, 2]} scale={[4, 8, 1]} />
            <Lightformer form="ring" intensity={1.6} color="#ffb38a" position={[0, 5, -3]} scale={3} />
            <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 0, 8]} scale={[10, 2, 1]} />
          </Environment>
          {rich && effects && !mobile && <Effects />}
        </Canvas>
      </WebGLBoundary>
    </div>
  );
}
