import { describe, expect, it, vi } from "vitest";
import AuthGatekeeper from "./index";

function workerFetch(request: Request, env: Env) {
  return new AuthGatekeeper({} as never, env).fetch(request);
}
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
    const res = await workerFetch(
      new Request("https://auth.example.com/login?app=cat-gallery"),
      env,
    );
    expect(assetsFetch).toHaveBeenCalledTimes(1);
    expect(await res.text()).toBe("SPA-BODY");
  });

  it("answers /healthz without touching assets", async () => {
    const { env, assetsFetch } = fakeEnv();
    const res = await workerFetch(new Request("https://auth.example.com/healthz"), env);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
    expect(assetsFetch).not.toHaveBeenCalled();
  });

  it("exchanges codes over RPC with the app secret (service-binding path)", async () => {
    const { env } = fakeEnv();
    const rpcEnv = {
      ...env,
      AUTH_APPS_JSON: JSON.stringify([
        {
          id: "cat-gallery",
          origin: "https://cat.example.com",
          secretEnv: "APP_SECRET_CAT_GALLERY",
        },
      ]),
      APP_SECRET_CAT_GALLERY: "s3cret",
      DB: {
        prepare() {
          const stmt = {
            bind() {
              return stmt;
            },
            async first() {
              return { app_id: "cat-gallery", user_handle: "admin", return_to: "/admin" };
            },
            async run() {
              return { success: true };
            },
          };
          return stmt;
        },
      },
    } as unknown as Env;
    const gatekeeper = new AuthGatekeeper({} as never, rpcEnv);

    await expect(
      gatekeeper.exchangeCode({ appId: "cat-gallery", code: "abc", clientSecret: "s3cret" }),
    ).resolves.toEqual({ ok: true, userHandle: "admin", returnTo: "/admin" });
    await expect(
      gatekeeper.exchangeCode({ appId: "cat-gallery", code: "abc", clientSecret: "wrong" }),
    ).resolves.toEqual({ ok: false });
  });

  it("returns JSON 404 for unknown API paths instead of the SPA", async () => {
    const { env, assetsFetch } = fakeEnv();
    const res = await workerFetch(new Request("https://auth.example.com/api/nope"), env);
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({ error: "not_found" });
    expect(assetsFetch).not.toHaveBeenCalled();
  });
});
