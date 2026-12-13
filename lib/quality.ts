"use client";

/**
 * Rendering budget for the WebGL scene.
 * - high: full particle cloud and post-processing
 * - low: a smaller cloud without post-processing or the glass refraction pass
 * - static: no WebGL at all, a lightweight CSS poster instead
 * Can be forced for testing with `?quality=high|low|static`.
 */
export type Quality = "high" | "low" | "static";

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

export function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function detectQuality(): Quality {
  const forced = new URLSearchParams(window.location.search).get("quality");
  if (forced === "high" || forced === "low" || forced === "static") return forced;

  if (!hasWebGL()) return "static";
  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return "static";
  const cores = nav.hardwareConcurrency ?? 8;
  const memory = nav.deviceMemory ?? 8;
  if (cores <= 2 || memory <= 2) return "static";
  if (cores <= 4 || memory <= 4) return "low";
  return "high";
}

/** Particle and star budgets per quality level. */
export function sceneBudget(quality: Exclude<Quality, "static">, mobile: boolean) {
  if (quality === "high") return mobile ? { particles: 16000, stars: 900, maxDpr: 1.5 } : { particles: 72000, stars: 2400, maxDpr: 2 };
  return mobile ? { particles: 8000, stars: 450, maxDpr: 1.25 } : { particles: 24000, stars: 1000, maxDpr: 1.25 };
}
