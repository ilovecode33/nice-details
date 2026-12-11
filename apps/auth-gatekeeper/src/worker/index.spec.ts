import { describe, expect, it, vi } from "vitest";
import worker from "./index";
import type { Env } from "./env";

function fakeEnv() {
  const assetsFetch = vi.fn(async () => new Response("SPA-BODY", { status: 200 }));
  const env = {
    ASSETS: { fetch: assetsFetch },
    DB: {
      prepare() {
        const stmt = {
          bind() {
            return stmt;
          },
          async first() {
            return null;
          },
          async run() {
            return { success: true };
          },
          async all() {
            return { results: [] };
          },
        };
        return stmt;
      },
    },
  } as unknown as Env;
  return { env, assetsFetch };
}

describe("gatekeeper worker routing", () => {
  it("serves the SPA from assets for page routes (including /login)", async () => {
    const { env, assetsFetch } = fakeEnv();
    const res = await worker.fetch(
      new Request("https://auth.example.com/login?app=cat-gallery"),
      env,
    );
    expect(assetsFetch).toHaveBeenCalledTimes(1);
    expect(await res.text()).toBe("SPA-BODY");
  });

  it("answers /healthz without touching assets", async () => {
    const { env, assetsFetch } = fakeEnv();
    const res = await worker.fetch(new Request("https://auth.example.com/healthz"), env);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
    expect(assetsFetch).not.toHaveBeenCalled();
  });

  it("returns JSON 404 for unknown API paths instead of the SPA", async () => {
    const { env, assetsFetch } = fakeEnv();
    const res = await worker.fetch(new Request("https://auth.example.com/api/nope"), env);
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({ error: "not_found" });
    expect(assetsFetch).not.toHaveBeenCalled();
  });
});
