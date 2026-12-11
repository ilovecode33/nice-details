import { describe, expect, it } from "vitest";
import { isBearerAuthorized, timingSafeEqual } from "./auth";
import type { Env } from "./types";

describe("timingSafeEqual", () => {
  it("matches identical strings only", () => {
    expect(timingSafeEqual("s3cret-token", "s3cret-token")).toBe(true);
    expect(timingSafeEqual("s3cret-token", "s3cret-tokem")).toBe(false);
    expect(timingSafeEqual("short", "shorter")).toBe(false);
    expect(timingSafeEqual("", "")).toBe(true);
  });
});

describe("isBearerAuthorized", () => {
  const env = { ADMIN_TOKEN: "s3cret" } as Env;
  const req = (headers: Record<string, string>) =>
    new Request("https://x.test/api/admin/photos", { headers });

  it("accepts Bearer and x-admin-token", () => {
    expect(isBearerAuthorized(req({ authorization: "Bearer s3cret" }), env)).toBe(true);
    expect(isBearerAuthorized(req({ "x-admin-token": "s3cret" }), env)).toBe(true);
  });

  it("rejects wrong or missing tokens", () => {
    expect(isBearerAuthorized(req({ authorization: "Bearer wrong" }), env)).toBe(false);
    expect(isBearerAuthorized(req({}), env)).toBe(false);
  });

  it("fails closed when no token is configured", () => {
    expect(isBearerAuthorized(req({ authorization: "Bearer anything" }), {} as Env)).toBe(false);
  });
});
