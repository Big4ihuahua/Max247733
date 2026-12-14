/**
 * Picks how much the WebGL scene may cost on this device. Weak hardware gets fewer particles and no
 * post-processing; devices that cannot afford a live scene at all get a static backdrop instead.
 */
export type SceneTier = "high" | "medium" | "low" | "static";

type Budget = { particles: number; stars: number; maxDpr: number; effects: boolean };

const DESKTOP: Record<Exclude<SceneTier, "static">, Budget> = {
  high: { particles: 72000, stars: 2400, maxDpr: 2, effects: true },
  medium: { particles: 36000, stars: 1500, maxDpr: 1.5, effects: true },
  low: { particles: 14000, stars: 700, maxDpr: 1, effects: false },
};

const MOBILE: Record<Exclude<SceneTier, "static">, Budget> = {
  high: { particles: 16000, stars: 900, maxDpr: 1.5, effects: false },
  medium: { particles: 11000, stars: 650, maxDpr: 1.25, effects: false },
  low: { particles: 7000, stars: 400, maxDpr: 1, effects: false },
};

export const budgetFor = (tier: Exclude<SceneTier, "static">, mobile: boolean) => (mobile ? MOBILE : DESKTOP)[tier];

/** One step cheaper; the cheapest live tier falls back to the static backdrop. */
export const downgrade = (tier: SceneTier): SceneTier =>
  tier === "high" ? "medium" : tier === "medium" ? "low" : "static";

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

export function detectTier(): SceneTier {
  if (typeof window === "undefined") return "static";
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    const c = document.createElement("canvas");
    gl = c.getContext("webgl2") || c.getContext("webgl");
  } catch {
    gl = null;
  }
  if (!gl) return "static";

  const nav = navigator as Nav;
  if (nav.connection?.saveData) return "static";

  let tier: SceneTier = "high";
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  if (memory <= 4 || cores <= 4) tier = "medium";
  if (memory <= 2 || cores <= 2) tier = "low";

  // Software rasterisers (no GPU, remote desktops, some VMs) cannot keep a particle cloud smooth.
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) tier = "low";

  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return tier;
}
