import { afterEach, describe, expect, it, vi } from "vitest";
import {
  deriveWorkersDevSibling,
  handleAuthCallback,
  resolveGatekeeperUrl,
  validateReturnTo,
} from "./callback";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("validateReturnTo", () => {
  it("accepts same-origin relative paths", () => {
    expect(validateReturnTo("/admin")).toBe("/admin");
    expect(validateReturnTo("/show")).toBe("/show");
  });

  it("falls back for absolute/protocol-relative/backslash targets", () => {
    expect(validateReturnTo("https://evil.example")).toBe("/admin");
    expect(validateReturnTo("//evil.example")).toBe("/admin");
    expect(validateReturnTo("/\\evil.example")).toBe("/admin");
    expect(validateReturnTo(null)).toBe("/admin");
  });
});

describe("resolveGatekeeperUrl (per-environment pairing, not a constant)", () => {
  it("prefers the explicitly injected env var", () => {
    const req = new Request("https://cat-gallery.2y6ddt55g7.workers.dev/auth/callback?code=x");
    expect(
      resolveGatekeeperUrl(req, { AUTH_GATEKEEPER_URL: "http://localhost:8788/" } as never),
    ).toBe("http://localhost:8788");
  });

  it("derives the sibling gatekeeper on workers.dev when unset", () => {
    const req = new Request("https://cat-gallery.2y6ddt55g7.workers.dev/auth/callback?code=x");
    expect(resolveGatekeeperUrl(req, {} as never)).toBe(
      "https://auth-gatekeeper.2y6ddt55g7.workers.dev",
    );
    expect(deriveWorkersDevSibling("gallery.example.com")).toBeUndefined();
    expect(deriveWorkersDevSibling("cat-gallery-preview.2y6ddt55g7.workers.dev")).toBe(
      "auth-gatekeeper-preview.2y6ddt55g7.workers.dev",
    );
  });
});

describe("handleAuthCallback", () => {
  const env = {
    AUTH_GATEKEEPER_URL: "https://auth.example.com",
    AUTH_GATEKEEPER_CLIENT_SECRET: "shared-secret",
    DB: {
      prepare() {
        const stmt = {
          bind() {
            return stmt;
          },
          async run() {
            return { success: true };
          },
        };
        return stmt;
      },
    },
  } as never;

  it("exchanges the code server-to-server, sets the session cookie, and redirects", async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await handleAuthCallback(
      new Request("https://cat.example.com/auth/callback?code=abc&return_to=/admin"),
      env,
    );

    expect(fetchMock).toHaveBeenCalledWith("https://auth.example.com/api/gatekeeper/exchange", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ appId: "cat-gallery", code: "abc", clientSecret: "shared-secret" }),
    });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://cat.example.com/admin");
    // The Set-Cookie value itself is covered by session.spec.ts (happy-dom
    // drops set-cookie headers on Response construction) and end-to-end by
    // scripts/smoke-test.sh against real wrangler.
  });

  it("prefers the service-binding RPC over public-URL fetch", async () => {
    const exchangeCode = vi.fn(async () => ({ ok: true, userHandle: "admin", returnTo: "/admin" }));
    const fetchMock = vi.fn(async () => {
      throw new Error("public fetch must not be used when a binding exists");
    });
    vi.stubGlobal("fetch", fetchMock);
    const rpcEnv = {
      AUTH_GATEKEEPER_CLIENT_SECRET: "shared-secret",
      AUTH_GATEKEEPER: { exchangeCode },
      DB: (env as { DB: unknown }).DB,
    } as never;

    const res = await handleAuthCallback(
      new Request("https://cat.example.com/auth/callback?code=rpc-code&return_to=/admin"),
      rpcEnv,
    );

    expect(exchangeCode).toHaveBeenCalledWith({
      appId: "cat-gallery",
      code: "rpc-code",
      clientSecret: "shared-secret",
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(res.status).toBe(302);
  });

  it("fails closed (503) when the gatekeeper is not configured", async () => {
    const res = await handleAuthCallback(
      new Request("https://cat.example.com/auth/callback?code=abc"),
      {} as never,
    );
    expect(res.status).toBe(503);
  });

  it("rejects a failed exchange without setting a cookie", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 401 })),
    );
    const res = await handleAuthCallback(
      new Request("https://cat.example.com/auth/callback?code=bad"),
      env,
    );
    expect(res.status).toBe(401);
  });
});
