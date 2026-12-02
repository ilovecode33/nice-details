/**
 * Pixel geometry captured before a collapse or expand. Using pixel frames
 * instead of a percentage transform avoids resolving widths mid-morph.
 */
export interface DockGeometry {
  left: number;
  width: number;
  height: number;
}

/**
 * Reads a CSS duration custom property from the root element and normalises
 * seconds to milliseconds. Returns `fallback` on the server or if unparsable.
 */
export function durationMs(variable: string, fallback: number): number {
  if (typeof window === "undefined") return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return fallback;
  return raw.endsWith("ms") ? value : value * 1000;
}

/** Returns the `--morph-dur` duration in milliseconds, defaulting to 260. */
export function morphDurationMs(): number {
  return durationMs("--morph-dur", 260);
}

/** Returns the `--dock-scroll-dur` duration in milliseconds, defaulting to 240. */
export function dockScrollDurationMs(): number {
  return durationMs("--dock-scroll-dur", 240);
}

/**
 * Returns the `--morph-ease` value from the root element, or the standard
 * material curve when unset or when there is no window.
 */
export function morphEasing(): string {
  if (typeof window === "undefined") return "cubic-bezier(0.4, 0, 0.2, 1)";
  return (
    getComputedStyle(document.documentElement).getPropertyValue("--morph-ease").trim() ||
    "cubic-bezier(0.4, 0, 0.2, 1)"
  );
}

/**
 * Captures the bar's left edge and width plus the dock's height in pixels as
 * the starting frame of a morph, so the end frame can be measured against it.
 */
export function measureDock(bar: HTMLElement, dock: HTMLElement): DockGeometry {
  const rect = bar.getBoundingClientRect();
  return {
    left: rect.left,
    width: rect.width,
    height: dock.getBoundingClientRect().height,
  };
}

/** Reports the `prefers-reduced-motion: reduce` media query; false on the server. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
