import { afterEach, describe, expect, test, vi } from "vitest";
import { SURFACES } from "@ilovecode33/ui-tokens";
import {
  RADIUS_ATTRIBUTE,
  RADIUS_STORAGE_KEY,
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  applyThemeChrome,
  themeBootstrapScript,
} from "./index";

const meta = (name: string) =>
  document.querySelector(`meta[name="${name}"]`)?.getAttribute("content") ?? null;

/** Runs the generated inline script the way a browser would, before React. */
function runBootstrap(script: string) {
  // eslint-disable-next-line no-new-func
  new Function(script)();
}

afterEach(() => {
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  document.documentElement.removeAttribute(RADIUS_ATTRIBUTE);
  document.documentElement.style.removeProperty("background-color");
  document.head.innerHTML = "";
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("themeBootstrapScript", () => {
  test("mentions the shared storage key and both surface backgrounds", () => {
    const script = themeBootstrapScript();
    expect(script).toContain(JSON.stringify(THEME_STORAGE_KEY));
    expect(script).toContain(JSON.stringify(SURFACES.light.bg));
    expect(script).toContain(JSON.stringify(SURFACES.dark.bg));
    expect(script).toContain("data-theme");
    // No dependencies: it runs before any bundle.
    expect(script).not.toContain("import ");
  });

  test("applies a saved dark theme and radius preset before the first paint", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    localStorage.setItem(RADIUS_STORAGE_KEY, "sharp");
    runBootstrap(themeBootstrapScript());

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe("dark");
    expect(document.documentElement.getAttribute(RADIUS_ATTRIBUTE)).toBe("sharp");
    expect(document.documentElement.style.backgroundColor).toBe(SURFACES.dark.bg);
    expect(meta("theme-color")).toBe(SURFACES.dark.bg);
    expect(meta("apple-mobile-web-app-status-bar-style")).toBe("black-translucent");
  });

  test("falls back to system and the OS preference", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "sepia");
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-color-scheme: dark)",
    }));
    runBootstrap(themeBootstrapScript());

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe("system");
    expect(meta("theme-color")).toBe(SURFACES.dark.bg);
    expect(meta("apple-mobile-web-app-status-bar-style")).toBe("black-translucent");
  });

  test("keeps the light base when the user chose light", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    runBootstrap(themeBootstrapScript());

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe("light");
    expect(meta("theme-color")).toBe(SURFACES.light.bg);
    expect(meta("apple-mobile-web-app-status-bar-style")).toBe("default");
  });

  test("never throws when storage is blocked", () => {
    const original = localStorage.getItem;
    localStorage.getItem = () => {
      throw new Error("blocked");
    };
    try {
      expect(() => runBootstrap(themeBootstrapScript())).not.toThrow();
      expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe("system");
    } finally {
      localStorage.getItem = original;
    }
  });
});

describe("applyThemeChrome", () => {
  test("dark theme paints the dark background and a translucent status bar", () => {
    document.head.innerHTML =
      '<meta name="theme-color" content="none"><meta name="apple-mobile-web-app-status-bar-style" content="default">';
    applyThemeChrome("dark");

    expect(meta("theme-color")).toBe(SURFACES.dark.bg);
    expect(meta("apple-mobile-web-app-status-bar-style")).toBe("black-translucent");
    expect(document.documentElement.style.backgroundColor).not.toBe("");
  });

  test("light theme keeps the default status bar", () => {
    document.head.innerHTML =
      '<meta name="theme-color" content="none"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">';
    applyThemeChrome("light");

    expect(meta("theme-color")).toBe(SURFACES.light.bg);
    expect(meta("apple-mobile-web-app-status-bar-style")).toBe("default");
  });
});
