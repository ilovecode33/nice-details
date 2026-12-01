/**
 * `bun test --preload` entry: installs the browser globals component specs need,
 * the Testing Library matchers, and the global-stubbing helpers Bun does not
 * ship. Loaded once per test file.
 */
import { afterAll, afterEach, beforeEach, expect, jest } from "bun:test";
import { plugin } from "bun";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

// `bun test` does not process CSS. Give CSS Module imports a readable identity
// map (the class names assertions and snapshots look for) and swallow plain
// stylesheet imports.
plugin({
  name: "css-modules",
  setup(build) {
    build.onLoad({ filter: /\.module\.css$/ }, async ({ path }) => {
      const css = await Bun.file(path).text();
      const names = [
        ...new Set([...css.matchAll(/\.([A-Za-z_][-A-Za-z0-9_]*)/g)].map((match) => match[1])),
      ];
      return {
        contents: `export default ${JSON.stringify(
          Object.fromEntries(names.map((name) => [name, name])),
        )};`,
        loader: "js",
      };
    });
    build.onLoad({ filter: /\.css$/ }, () => ({
      contents: "export default {};",
      loader: "js",
    }));
  },
});

GlobalRegistrator.register({ url: "http://localhost/" });

// Register IndexedDB after the DOM so storage specs get the fake implementation
// instead of happy-dom's partial one.
await import("fake-indexeddb/auto");

const { cleanup } = await import("@testing-library/react");
const matchers = await import("@testing-library/jest-dom/matchers");
expect.extend(matchers);

const originals = new Map<string, PropertyDescriptor>();
const missing = new Set<string>();

function restore(key: string): void {
  try {
    if (missing.has(key)) {
      delete (globalThis as Record<string, unknown>)[key];
      return;
    }
    const descriptor = originals.get(key);
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
  } catch {
    /* a non-configurable host property cannot be restored; leave it alone */
  }
}

(globalThis as Record<string, unknown>).stubGlobal = (key: string, value: unknown) => {
  if (!originals.has(key) && !missing.has(key)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    if (descriptor) originals.set(key, descriptor);
    else missing.add(key);
  }
  try {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value,
    });
  } catch {
    (globalThis as Record<string, unknown>)[key] = value;
  }
};

(globalThis as Record<string, unknown>).unstubAllGlobals = () => {
  for (const key of [...originals.keys(), ...missing]) restore(key);
  originals.clear();
  missing.clear();
};

beforeEach(() => {
  // Bun runs test files in one process, so persisted preferences from an earlier
  // spec would otherwise leak into the next one.
  window.localStorage.clear();
  window.sessionStorage.clear();
  const root = document.documentElement;
  root.removeAttribute("data-theme");
  root.removeAttribute("data-accent");
  root.removeAttribute("lang");
  root.style.cssText = "";
});

afterEach(() => {
  // A spec that forgets to restore fake timers would freeze every later spec.
  jest.useRealTimers();
  cleanup();
  (globalThis as Record<string, unknown>).unstubAllGlobals?.();
});

// happy-dom keeps window timers and listeners alive; leaving them registered
// stops Bun's test runner from exiting once the last test finishes.
afterAll(async () => {
  await GlobalRegistrator.unregister();
});
