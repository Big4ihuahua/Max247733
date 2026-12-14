"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { sceneStore } from "@/lib/scene-store";
import { SECTION_BG, damp } from "./layouts";

/** Like `damp`, but with reduced motion the value jumps straight to its target. */
export const settle = (current: number, target: number, lambda: number, dt: number, still: boolean) =>
  still ? target : damp(current, target, lambda, dt);

export function CameraRig({ still = false }: { still?: boolean }) {
  useFrame((state, dt) => {
    const s = sceneStore.state;
    const cam = state.camera;
    const live = s.pointerActive && !still;
    const px = live ? s.pointer.x : 0;
    const py = live ? s.pointer.y : 0;
    const dolly = !still && s.section === "hero" ? s.heroExit * 1.4 : 0;
    cam.position.x = settle(cam.position.x, px * 0.35, 2, dt, still);
    cam.position.y = settle(cam.position.y, py * 0.2, 2, dt, still);
    cam.position.z = settle(cam.position.z, 8 + dolly, 3, dt, still);
    cam.lookAt(0, 0, 0);
  });
  return null;
}

/** Eases the clear colour between per-section tints. */
export function BackgroundTint({ still = false }: { still?: boolean }) {
  const target = useMemo(() => new THREE.Color(), []);
  useFrame((state, dt) => {
    const bg = state.scene.background;
    if (!(bg instanceof THREE.Color)) return;
    target.set(SECTION_BG[sceneStore.state.section]);
    if (still) bg.copy(target);
    else bg.lerp(target, 1 - Math.exp(-dt * 1.6));
  });
  return null;
}
