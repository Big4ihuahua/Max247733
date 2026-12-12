"use client";

import { useSyncExternalStore } from "react";

/**
 * How much of the WebGL scene a device gets.
 * - full: the complete scene with post-processing.
 * - lite: fewer particles and stars, no glass core and no post-processing.
 * - static: no WebGL at all, a CSS backdrop in the same palette.
 */
export type Quality = "full" | "lite" | "static";

const STORAGE_KEY = "lumen-lite";

type State = { quality: Quality; userLite: boolean };

let state: State | null = null;
const listeners = new Set<() => void>();
const SERVER: State = { quality: "static", userLite: false };

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function readUserLite() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Picks a starting tier from what the browser reports; PerformanceMonitor can lower it later. */
function detect(): Quality {
  if (!hasWebGL()) return "static";
  // Manual override for checking each tier: ?quality=full | lite | static
  const forced = new URLSearchParams(location.search).get("quality");
  if (forced === "full" || forced === "lite" || forced === "static") return forced;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return "static";
  const cores = nav.hardwareConcurrency ?? 8;
  const memory = nav.deviceMemory ?? 8;
  if (cores <= 2 || memory <= 2) return "static";
  if (cores <= 4 || memory <= 4) return "lite";
  return "full";
}

let detected: Quality = "full";

function init(): State {
  if (!state) {
    detected = detect();
    const userLite = readUserLite();
    state = { quality: userLite ? "static" : detected, userLite };
  }
  return state;
}

function emit(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

export const qualityStore = {
  get: () => init(),
  /** Steps the tier down when frames drop; never steps back up during a visit. */
  downgrade(to: Quality) {
    const s = init();
    const rank = { full: 2, lite: 1, static: 0 } as const;
    if (rank[to] < rank[s.quality]) emit({ ...s, quality: to });
  },
  /** The visitor's own choice of the light version; remembered between visits. */
  setUserLite(on: boolean) {
    const s = init();
    try {
      if (on) localStorage.setItem(STORAGE_KEY, "1");
      else localStorage.removeItem(STORAGE_KEY);
    } catch {}
    emit({ userLite: on, quality: on ? "static" : detected });
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export function useQuality(): State {
  return useSyncExternalStore(qualityStore.subscribe, qualityStore.get, () => SERVER);
}
