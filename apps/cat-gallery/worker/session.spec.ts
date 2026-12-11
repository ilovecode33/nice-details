import { describe, expect, it } from "vitest";
import { authorize } from "./auth";
import {
  clearSessionCookie,
  createSession,
  hasForeignOrigin,
  isSessionValid,
  sessionCookie,
  sessionTokenFromRequest,
} from "./session";
import type { Env } from "./types";

/** Minimal D1 stub keyed by the SQL it receives; records binds. */
function fakeDb(expiresAt: string | null, validHash?: string) {
  const calls: Array<{ sql: string; args: unknown[] }> = [];
  const db = {
    prepare(sql: string) {
      const stmt = {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          stmt.args = args;
          calls.push({ sql, args });
          return stmt;
        },
        async first() {
          if (sql.includes("admin_sessions") && expiresAt && stmt.args[0] === validHash) {
            return { expires_at: expiresAt };
          }
          return null;
        },
        async run() {
          return { success: true };
        },
      };
      return stmt;
    },
  };
  return { db: db as unknown as Env["DB"], calls };
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * happy-dom's Request drops forbidden headers (cookie/origin), so build a
 * minimal request-shaped object for the pure helpers under test. Real
 * Worker requests carry these headers from the incoming HTTP request.
 */
function fakeRequest(url: string, headers: Record<string, string>): Request {
  return { url, headers: new Headers(headers) } as unknown as Request;
}

describe("session cookies", () => {
  it("serializes HttpOnly cookie attributes and parses tokens back out", () => {
    const cookie = sessionCookie("tok-123", true);
    expect(cookie).toContain("cat_admin_session=tok-123");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
    expect(sessionCookie("tok-123", false)).not.toContain("Secure");

    const req = fakeRequest("https://x.test/api/admin/photos", {
      cookie: `other=1; cat_admin_session=tok-123`,
    });
    expect(sessionTokenFromRequest(req)).toBe("tok-123");
    expect(clearSessionCookie(true)).toContain("Max-Age=0");
  });

  it("flags cross-origin mutations for the CSRF guard", () => {
    const foreign = fakeRequest("https://x.test/api/admin/photos", {
      origin: "https://evil.example",
    });
    const same = fakeRequest("https://x.test/api/admin/photos", { origin: "https://x.test" });
    const none = fakeRequest("https://x.test/api/admin/photos", {});
    expect(hasForeignOrigin(foreign)).toBe(true);
    expect(hasForeignOrigin(same)).toBe(false);
    expect(hasForeignOrigin(none)).toBe(false);
  });
});

describe("session store", () => {
  it("stores only the SHA-256 hash of a created session token", async () => {
    const { db, calls } = fakeDb(null);
    const token = await createSession({ DB: db } as Env);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(calls[0].args[0]).toBe(await sha256(token));
    expect(calls[0].args[0]).not.toBe(token);
  });

  it("validates unexpired sessions and rejects expired/unknown ones", async () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    const past = new Date(Date.now() - 60_000).toISOString();
    const tokHash = await sha256("tok");
    const envFuture = { DB: fakeDb(future, tokHash).db } as unknown as Env;
    const envPast = { DB: fakeDb(past, tokHash).db } as unknown as Env;
    const envMissing = { DB: fakeDb(future, "other-hash").db } as unknown as Env;

    expect(await isSessionValid(envFuture, "tok")).toBe(true);
    expect(await isSessionValid(envPast, "tok")).toBe(false);
    expect(await isSessionValid(envMissing, "tok")).toBe(false);
  });

  it("authorize() accepts a valid session cookie without a Bearer token", async () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    const env = {
      ADMIN_TOKEN: "s3cret",
      DB: fakeDb(future, await sha256("tok")).db,
    } as unknown as Env;
    const req = fakeRequest("https://x.test/api/admin/photos", {
      cookie: "cat_admin_session=tok",
    });
    expect(await authorize(req, env)).toBe("session");
    expect(await authorize(new Request("https://x.test/api/admin/photos"), env)).toBeNull();
  });
});
