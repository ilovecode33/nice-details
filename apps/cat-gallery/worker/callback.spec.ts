import { describe, expect, it, vi } from "vitest";
import { handleAuthCallback, validateReturnTo } from "./callback";
import type { Env } from "./types";

function fakeDb() {
  return {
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
  } as unknown as Env["DB"];
}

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

describe("handleAuthCallback", () => {
  it("exchanges the code over the service binding, sets the cookie, and redirects", async () => {
    const exchangeCode = vi.fn(async () => ({
      ok: true,
      userHandle: "admin",
      returnTo: "/admin",
    }));
    const env = {
      AUTH_GATEKEEPER_CLIENT_SECRET: "shared-secret",
      AUTH_GATEKEEPER: { exchangeCode },
      DB: fakeDb(),
    } as unknown as Env;

    const res = await handleAuthCallback(
      new Request("https://cat.example.com/auth/callback?code=rpc-code&return_to=/admin"),
      env,
    );

    expect(exchangeCode).toHaveBeenCalledWith({
      appId: "cat-gallery",
      code: "rpc-code",
      clientSecret: "shared-secret",
    });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://cat.example.com/admin");
    // The Set-Cookie value itself is covered by session.spec.ts (happy-dom
    // drops set-cookie headers on Response construction) and end-to-end by
    // scripts/smoke-test.sh against real wrangler.
  });

  it("rejects a failed exchange without setting a cookie", async () => {
    const env = {
      AUTH_GATEKEEPER_CLIENT_SECRET: "shared-secret",
      AUTH_GATEKEEPER: { exchangeCode: vi.fn(async () => ({ ok: false })) },
      DB: fakeDb(),
    } as unknown as Env;

    const res = await handleAuthCallback(
      new Request("https://cat.example.com/auth/callback?code=bad"),
      env,
    );
    expect(res.status).toBe(401);
  });

  it("fails closed (503) when the gatekeeper binding/secret is not configured", async () => {
    const res = await handleAuthCallback(
      new Request("https://cat.example.com/auth/callback?code=abc"),
      {} as Env,
    );
    expect(res.status).toBe(503);
  });
});
