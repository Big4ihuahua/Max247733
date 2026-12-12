"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { qualityStore, useQuality } from "@/lib/quality";
import { sceneStore } from "@/lib/scene-store";
import { Particles } from "./Particles";
import { Stars } from "./Stars";
import { GlassCore } from "./GlassCore";
import { Devices } from "./Devices";
import { BackgroundTint, CameraRig } from "./Rig";
import { Effects } from "./Effects";
import { StaticBackdrop } from "./StaticBackdrop";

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
 * With reduced motion the scene renders on demand: one frame whenever scrolling, resizing or the
 * active section changes, and nothing in between.
 */
function OnDemand() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const kick = () => invalidate();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    const unsub = sceneStore.subscribe(kick);
    // Textures and fonts arrive asynchronously; pick them up for a few seconds after mount.
    const id = window.setInterval(kick, 500);
    const stop = window.setTimeout(() => window.clearInterval(id), 6000);
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      unsub();
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [invalidate]);
  return null;
}

const COUNTS = {
  full: { particles: [72000, 16000], stars: [2400, 900] },
  lite: { particles: [24000, 9000], stars: [900, 400] },
} as const;

export default function Scene() {
  const mobile = useMediaQuery("(max-width: 767px), (pointer: coarse)");
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const { quality } = useQuality();
  const [dpr, setDpr] = useState(1.5);
  const [effects, setEffects] = useState(true);

  sceneStore.state.reduced = reduced;

  if (quality === "static") return <StaticBackdrop />;

  const lite = quality === "lite";
  const n = COUNTS[quality];
  const i = mobile ? 1 : 0;

  return (
    <div className="webgl" aria-hidden="true">
      <WebGLBoundary fallback={<StaticBackdrop />}>
        <Canvas
          key={`${mobile ? "m" : "d"}-${quality}`}
          frameloop={reduced ? "demand" : "always"}
          dpr={mobile || lite ? [1, 1.5] : [1, dpr]}
          camera={{ position: [0, 0, 8], fov: 45, near: 0.1, far: 120 }}
          gl={{ antialias: false, alpha: false, stencil: false, powerPreference: lite ? "default" : "high-performance" }}
        >
          <color attach="background" args={["#07080b"]} />
          {!reduced && (
            <PerformanceMonitor
              flipflops={3}
              onIncline={() => !lite && setDpr(2)}
              onDecline={() => {
                setDpr(1);
                setEffects(false);
                if (!lite) qualityStore.downgrade("lite");
              }}
              onFallback={() => qualityStore.downgrade(lite ? "static" : "lite")}
            />
          )}
          {reduced && <OnDemand />}
          <BackgroundTint />
          <CameraRig />
          <Stars count={n.stars[i]} />
          <Particles count={n.particles[i]} mobile={mobile} />
          {!lite && <GlassCore />}
          <Devices />
          <Environment resolution={lite ? 128 : 256} frames={1}>
            <Lightformer form="rect" intensity={2.2} color="#7cf5c8" position={[-5, 2, 3]} scale={[4, 8, 1]} />
            <Lightformer form="rect" intensity={2.2} color="#a89bff" position={[5, -1, 2]} scale={[4, 8, 1]} />
            <Lightformer form="ring" intensity={1.6} color="#ffb38a" position={[0, 5, -3]} scale={3} />
            <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 0, 8]} scale={[10, 2, 1]} />
          </Environment>
          {effects && !mobile && !lite && !reduced && <Effects />}
        </Canvas>
      </WebGLBoundary>
    </div>
  );
}
