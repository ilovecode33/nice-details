/**
 * Manual scroll restoration for the landing page.
 *
 * The component-details chunk is lazy-loaded, so the browser's automatic
 * restoration would jump before the real content (and its height) exists.
 * This module keeps the scroll position and the rendered details height in
 * sessionStorage and restores the position once the real section is mounted.
 */

const SCROLL_Y_PREFIX = "ui-landing.scrollY:";
const HEIGHT_PREFIX = "ui-landing.height:";

function currentRoutePath(): string {
  if (typeof window === "undefined") return "/";
  return window.location.pathname === "/index.html" ? "/" : window.location.pathname;
}

function scrollYKey(path = currentRoutePath()): string {
  return `${SCROLL_Y_PREFIX}${path}`;
}

function heightKey(path = currentRoutePath()): string {
  return `${HEIGHT_PREFIX}${path}`;
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function readPositiveNumber(key: string): number {
  const store = getStorage();
  if (!store) return 0;
  const value = Number(store.getItem(key));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function writeNumber(key: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) return;
  getStorage()?.setItem(key, String(Math.round(value)));
}

/**
 * Drop the early-restore spacer once the real details section provides the
 * document height. Safe to call repeatedly and when no spacer was injected.
 */
export function removeScrollSpacer(): void {
  if (typeof document === "undefined") return;
  document.getElementById("restore-scroll-spacer")?.remove();
}

/**
 * Values from the previous page load, captured at module evaluation time so
 * that in-page scrolling cannot overwrite the target before restoration.
 */
export const initialScrollY = readPositiveNumber(scrollYKey("/"));
export const initialDetailsHeight = readPositiveNumber(heightKey("/"));

/** Cache the height of the rendered details section for the next reload. */
export function saveDetailsHeight(height: number): void {
  writeNumber(heightKey("/"), height);
}

let pendingFrame: number | null = null;
let pendingY = 0;

/** Persist scrollY at most once per animation frame. */
export function scheduleScrollSave(y: number): void {
  if (typeof window === "undefined") return;
  pendingY = y;
  if (pendingFrame !== null) return;

  if (typeof window.requestAnimationFrame !== "function") {
    writeNumber(scrollYKey(), pendingY);
    return;
  }

  pendingFrame = window.requestAnimationFrame(() => {
    pendingFrame = null;
    writeNumber(scrollYKey(), pendingY);
  });
}

/** Flush a pending frame and write the live position synchronously. */
export function flushScrollSave(): void {
  if (typeof window === "undefined") return;
  if (pendingFrame !== null && typeof window.cancelAnimationFrame === "function") {
    window.cancelAnimationFrame(pendingFrame);
    pendingFrame = null;
  }
  writeNumber(scrollYKey(), window.scrollY);
}

/**
 * Install the passive scroll and pagehide listeners that keep sessionStorage
 * in sync with the live scroll position. Returns a cleanup function.
 */
export function installScrollPersistence(): () => void {
  if (typeof window === "undefined") return () => undefined;

  const onScroll = () => scheduleScrollSave(window.scrollY);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pagehide", flushScrollSave);

  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pagehide", flushScrollSave);
  };
}

/**
 * Restore the saved position after layout has settled. Two animation frames
 * give the freshly mounted details section time to lay out before we jump,
 * and the synthetic scroll event lets App recompute its active group/dock.
 */
export function restoreScrollPosition(y: number): void {
  if (typeof window === "undefined") return;

  const apply = () => {
    window.scrollTo(0, y);
    removeScrollSpacer();
    window.dispatchEvent(new Event("scroll"));
  };

  if (typeof window.requestAnimationFrame !== "function") {
    apply();
    return;
  }

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(apply);
  });
}
