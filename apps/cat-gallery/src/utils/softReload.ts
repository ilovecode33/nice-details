/**
 * In-place frontend hot-swap for a new deployment.
 *
 * A full `location.reload()` would drop true browser fullscreen on the display
 * page. Instead we fetch the freshly deployed index.html, swap the stylesheet,
 * then inject the new hashed entry script. The new entry re-runs main.tsx,
 * which unmounts the old React tree (cleaning up its intervals / sockets) and
 * mounts the new one — new JS *and* new CSS, with no document reload.
 *
 * The Photo Wall's queue + offset live in sessionStorage, so the visible wall
 * is restored by the new tree and does not change during the swap.
 */
import { appLogger } from "../telemetry";

const INDEX_URL = "/index.html";
// Guard lives on window (not module scope) so it survives across the old/new
// module instances created by the swap. Prevents a second deploy tick from
// re-entering softReload while one is already in flight.
const SWAP_GUARD = "__gallerySwapping";
function isSwapping(): boolean {
  return (window as unknown as Record<string, boolean>)[SWAP_GUARD] === true;
}
function setSwapping(v: boolean): void {
  (window as unknown as Record<string, boolean>)[SWAP_GUARD] = v;
}

interface Assets {
  css: string | null;
  entry: string | null;
}

function parseAssets(html: string): Assets {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const css =
    doc.querySelector<HTMLLinkElement>('link[rel="stylesheet"]')?.getAttribute("href") ?? null;
  const entry =
    Array.from(doc.querySelectorAll<HTMLScriptElement>("script[src]"))
      .map((s) => s.getAttribute("src"))
      .filter((s): s is string => !!s && s.includes("/static/js/index."))
      .pop() ?? null;
  return { css, entry };
}

function currentAssets(): { entry: string | null; css: string | null } {
  const entry =
    Array.from(document.querySelectorAll<HTMLScriptElement>("script[src]"))
      .map((s) => s.getAttribute("src"))
      .find((s): s is string => !!s && s.includes("/static/js/index.")) ?? null;
  const css =
    document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]')?.getAttribute("href") ?? null;
  return { entry, css };
}

function loadStylesheet(href: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => resolve();
    link.onerror = () => reject(new Error(`stylesheet ${href} failed`));
    document.head.appendChild(link);
  });
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`entry script ${src} failed`));
    document.head.appendChild(script);
  });
}

export async function softReload(): Promise<boolean> {
  if (isSwapping()) return false;
  setSwapping(true);
  try {
    const res = await fetch(`${INDEX_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`index.html ${res.status}`);
    const { css, entry } = parseAssets(await res.text());
    if (!entry) throw new Error("no entry script in new index.html");

    const current = currentAssets();
    const sameJs = current.entry === entry;
    const sameCss = current.css === css;

    // Nothing to do only if BOTH are byte-identical (e.g. just version.json
    // changed). The badge updates itself from version.json.
    if (sameJs && sameCss) {
      appLogger.info("softReload: same bundle, nothing to swap");
      return false;
    }

    const oldCss = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'));

    if (sameJs && !sameCss) {
      // CSS-only deploy: just swap the stylesheet, no JS re-mount needed.
      if (css) await loadStylesheet(css);
      oldCss.forEach((link) => link.remove());
      appLogger.info("softReload: swapped CSS in place");
      return true;
    }

    // JS changed: load new CSS first, then inject the new entry which re-runs
    // main.tsx and mounts a fresh tree with the new logic.
    if (css && !sameCss) await loadStylesheet(css);
    await loadScript(entry);
    if (!sameCss) oldCss.forEach((link) => link.remove());
    appLogger.info("softReload: swapped JS + CSS in place (no page reload)");
    return true;
  } catch (e) {
    // Last-resort fallback so a broken deploy still recovers.
    appLogger.warn("softReload failed; falling back to full reload", { error: e });
    window.location.reload();
    return false;
  } finally {
    setSwapping(false);
  }
}
