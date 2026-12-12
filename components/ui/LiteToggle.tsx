"use client";

import { useQuality } from "@/lib/quality";
import { qualityStore } from "@/lib/quality";

/** Lets visitors on slow machines or metered connections switch the 3D scene off for good. */
export function LiteToggle() {
  const { userLite } = useQuality();
  return (
    <button
      type="button"
      className="lite-toggle mono-label"
      aria-pressed={userLite}
      onClick={() => qualityStore.setUserLite(!userLite)}
    >
      <span className="lite-toggle-dot" aria-hidden="true" />
      Облегчённая версия
    </button>
  );
}
