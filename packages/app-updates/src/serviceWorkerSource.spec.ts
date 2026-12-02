import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** Guards the contract the page helpers rely on; the worker itself runs in the browser. */
const source = readFileSync(resolve(__dirname, "../sw.js"), "utf8");
/** Comments explain the contract, so assertions only look at executable lines. */
const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("sw.js", () => {
  test("reads caches through its own handle, never the global matcher", () => {
    // `caches.match()` walks every cache on the origin in creation order, so a
    // shell left by an older worker would shadow the fresh copy forever.
    expect(code).not.toContain("caches.match(");
    expect(code).toContain("openCache()");
    expect(code).toContain("cache.match(");
  });

  test("keeps the version-check and refresh markers", () => {
    expect(source).toContain("__version_check");
    expect(source).toContain("__refresh");
    // Quote style belongs to the formatter; the request options do not.
    expect(source).toMatch(/cache:\s*['"]no-store['"]/);
    expect(source).toMatch(/cache:\s*['"]reload['"]/);
  });

  test("takes over as soon as it installs", () => {
    expect(source).toContain("skipWaiting");
    expect(source).toContain("clients.claim");
  });
});
