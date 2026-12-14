"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { sceneStore } from "@/lib/scene-store";
import { budgetFor, detectTier, downgrade, type SceneTier } from "@/lib/scene-quality";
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

/** Lightweight stand-in for the live scene: the same palette as soft glows, drawn once by CSS. */
function StaticBackdrop() {
  return <div className="webgl webgl-static" aria-hidden="true" />;
}

/**
 * With reduced motion the canvas only renders on demand: when the page scrolls (devices stay
 * attached to their placeholders), when it resizes, or when the active section changes.
 */
function StillInvalidator() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const kick = () => invalidate();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    const off = sceneStore.subscribe(kick);
    // Textures arrive asynchronously; a few late frames pick them up without a running loop.
    const timers = [300, 1200, 3000].map((ms) => window.setTimeout(kick, ms));
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      off();
      timers.forEach(clearTimeout);
    };
  }, [invalidate]);
  return null;
}

export default function Scene() {
  const mobile = useMediaQuery("(max-width: 767px), (pointer: coarse)");
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [tier, setTier] = useState<SceneTier>(detectTier);
  const [dpr, setDpr] = useState(1.5);

  useEffect(() => {
    sceneStore.set({ renderMode: tier === "static" ? "static" : "webgl" });
  }, [tier]);

  if (tier === "static") return <StaticBackdrop />;

  const budget = budgetFor(tier, mobile);
  const maxDpr = Math.min(dpr, budget.maxDpr);

  return (
    <div className="webgl" aria-hidden="true">
      <WebGLBoundary onError={() => setTier("static")}>
        <Canvas
          key={mobile ? "m" : "d"}
          dpr={[1, maxDpr]}
          frameloop={still ? "demand" : "always"}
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
                // Resolution goes first; if frames still drop, the scene itself gets cheaper.
                if (dpr > 1) setDpr(1);
                else setTier(downgrade);
              }}
              onFallback={() => {
                setDpr(1);
                setTier((t) => downgrade(downgrade(t)));
              }}
            />
          )}
          <BackgroundTint still={still} />
          <CameraRig still={still} />
          <Stars count={budget.stars} still={still} />
          <Particles count={budget.particles} mobile={mobile} still={still} />
          <GlassCore still={still} />
          <Devices still={still} />
          <Environment resolution={tier === "high" ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.2} color="#7cf5c8" position={[-5, 2, 3]} scale={[4, 8, 1]} />
            <Lightformer form="rect" intensity={2.2} color="#a89bff" position={[5, -1, 2]} scale={[4, 8, 1]} />
            <Lightformer form="ring" intensity={1.6} color="#ffb38a" position={[0, 5, -3]} scale={3} />
            <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 0, 8]} scale={[10, 2, 1]} />
          </Environment>
          {budget.effects && <Effects />}
        </Canvas>
      </WebGLBoundary>
    </div>
  );
}
