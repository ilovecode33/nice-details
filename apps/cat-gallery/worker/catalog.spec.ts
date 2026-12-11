import { describe, expect, it, vi } from "vitest";
import { clampGallerySpeed, getSettings, setSettings } from "./catalog";
import type { Env } from "./types";

function fakeEnv(rows: { k: string; v: string }[]) {
  const bound: unknown[][] = [];
  const db = {
    prepare() {
      const stmt = {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          stmt.args = args;
          bound.push(args);
          return stmt;
        },
        async all() {
          return { results: rows };
        },
      };
      return stmt;
    },
    batch: vi.fn(async () => []),
  } as unknown as Env["DB"];
  return { env: { DB: db } as unknown as Env, bound };
}

describe("clampGallerySpeed", () => {
  it("snaps to 0.25 steps within [0.25, 3]", () => {
    expect(clampGallerySpeed(1)).toBe(1);
    expect(clampGallerySpeed(2.7)).toBe(2.75);
    expect(clampGallerySpeed(0)).toBe(0.25);
    expect(clampGallerySpeed(99)).toBe(3);
  });

  it("falls back to 1 for unusable values", () => {
    expect(clampGallerySpeed("fast")).toBe(1);
    expect(clampGallerySpeed(undefined)).toBe(1);
    expect(clampGallerySpeed(Number.NaN)).toBe(1);
  });
});

describe("settings speed persistence", () => {
  it("defaults speed to 1 when unset and clamps stored values on read", async () => {
    expect((await getSettings(fakeEnv([]).env)).speed).toBe(1);
    expect((await getSettings(fakeEnv([{ k: "speed", v: "2" }]).env)).speed).toBe(2);
    expect((await getSettings(fakeEnv([{ k: "speed", v: "99" }]).env)).speed).toBe(3);
    expect((await getSettings(fakeEnv([{ k: "speed", v: "fast" }]).env)).speed).toBe(1);
  });

  it("stores the clamped speed as a settings row", async () => {
    const { env, bound } = fakeEnv([]);
    await setSettings(env, { title: "t", subtitle: "s", speed: 2.7 });
    expect(bound).toContainEqual(["speed", "2.75"]);
  });
});
