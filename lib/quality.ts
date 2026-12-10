"use client";

import { useSyncExternalStore } from "react";

/**
 * How much of the WebGL scene a device gets.
 * - full: every effect, the large particle cloud and postprocessing.
 * - lite: fewer particles and stars, no postprocessing, capped pixel ratio (phones, weak or busy machines).
 * - static: no WebGL at all — a still CSS backdrop and still device frames (reduced motion, no WebGL,
 *   Save-Data, very weak hardware, or the frame rate kept collapsing at the lite level).
 */
export type QualityTier = "full" | "lite" | "static";

const REDUCED = "(prefers-reduced-motion: reduce)";
const MOBILE = "(max-width: 767px), (pointer: coarse)";
const ORDER: QualityTier[] = ["full", "lite", "static"];

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** `?quality=full|lite|static` forces a tier, which makes each one easy to check by hand. */
function forced(): QualityTier | null {
  const q = new URLSearchParams(window.location.search).get("quality");
  return q === "full" || q === "lite" || q === "static" ? q : null;
}

let webgl: boolean | null = null;
/** Steps taken down at runtime after sustained low frame rates; never undone during the visit. */
let downgrades = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function baseTier(): QualityTier {
  const f = forced();
  if (f) return f;
  if (window.matchMedia(REDUCED).matches) return "static";
  if (webgl === null) webgl = hasWebGL();
  if (!webgl) return "static";
  const nav = navigator as Nav;
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency || 8;
  if (nav.connection?.saveData || memory <= 2 || cores <= 2) return "static";
  if (window.matchMedia(MOBILE).matches || memory <= 4 || cores <= 4) return "lite";
  return "full";
}

export function getQualityTier(): QualityTier {
  if (typeof window === "undefined") return "static";
  const base = baseTier();
  if (forced() || base === "static") return base;
  return ORDER[Math.min(ORDER.indexOf(base) + downgrades, ORDER.length - 1)];
}

/** Called when the scene cannot hold its frame rate even after lowering resolution. */
export function downgradeQuality() {
  if (getQualityTier() === "static") return;
  downgrades++;
  notify();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const queries = [REDUCED, MOBILE].map((q) => window.matchMedia(q));
  queries.forEach((m) => m.addEventListener("change", notify));
  return () => {
    listeners.delete(cb);
    queries.forEach((m) => m.removeEventListener("change", notify));
  };
}

export function useQualityTier(): QualityTier {
  return useSyncExternalStore(subscribe, getQualityTier, () => "static");
}
