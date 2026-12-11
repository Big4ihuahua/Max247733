/** How much of the WebGL scene a device gets. "static" swaps the canvas for a CSS backdrop. */
export type SceneTier = "full" | "lite" | "static";

export type SceneBudget = { particles: number; stars: number; maxDpr: number; effects: boolean };

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

export function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Picks a tier from hardware hints once per page load. `?scene=full|lite|static` overrides it. */
export function detectTier(): SceneTier {
  const forced = new URLSearchParams(window.location.search).get("scene");
  if (forced === "static") return "static";
  if (!hasWebGL()) return "static";
  if (forced === "full" || forced === "lite") return forced;

  const nav = navigator as NavigatorHints;
  const cores = nav.hardwareConcurrency || 8;
  const memory = nav.deviceMemory ?? 8;
  if (nav.connection?.saveData || cores <= 2 || memory <= 2) return "static";
  if (cores <= 4 || memory <= 4) return "lite";
  return "full";
}

export function sceneBudget(tier: Exclude<SceneTier, "static">, mobile: boolean): SceneBudget {
  if (mobile) {
    return tier === "full"
      ? { particles: 16000, stars: 900, maxDpr: 1.5, effects: false }
      : { particles: 9000, stars: 500, maxDpr: 1.25, effects: false };
  }
  return tier === "full"
    ? { particles: 72000, stars: 2400, maxDpr: 2, effects: true }
    : { particles: 28000, stars: 1200, maxDpr: 1.25, effects: false };
}

/** Lowers the tier one step when the frame rate keeps collapsing. */
export const downgrade = (tier: SceneTier): SceneTier => (tier === "full" ? "lite" : "static");
