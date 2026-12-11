import { describe, expect, it } from "vitest";
import {
  createD1SessionStore,
  createSessionManager,
  parseCookie,
  serializeCookie,
  timingSafeEqual,
  type SessionStore,
} from "./session";

class MemorySessionStore implements SessionStore {
  rows = new Map<string, string>();
  async insert(tokenHash: string, expiresAt: string) {
    this.rows.set(tokenHash, expiresAt);
  }
  async findExpiry(tokenHash: string) {
    return this.rows.get(tokenHash) ?? null;
  }
  async delete(tokenHash: string) {
    this.rows.delete(tokenHash);
  }
}

describe("createSessionManager", () => {
  it("creates sessions stored only as hashes and validates them until expiry/revoke", async () => {
    let now = Date.parse("2026-12-11T00:00:00Z");
    const store = new MemorySessionStore();
    const manager = createSessionManager(store, 60_000, () => now);

    const { token, expiresAt } = await manager.create();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(expiresAt).toBe("2026-12-11T00:01:00.000Z");
    expect([...store.rows.keys()]).not.toContain(token);

    expect(await manager.validate(token)).toBe(true);
    now += 61_000;
    expect(await manager.validate(token)).toBe(false);

    now = Date.parse("2026-12-11T00:00:30Z");
    await manager.revoke(token);
    expect(await manager.validate(token)).toBe(false);
    expect(await manager.validate("never-issued")).toBe(false);
  });
});

describe("createD1SessionStore", () => {
  it("rejects unsafe table names and targets the configured table", async () => {
    const calls: string[] = [];
    const db = {
      prepare(sql: string) {
        calls.push(sql);
        const stmt = {
          bind() {
            return stmt;
          },
          async first() {
            return { expires_at: "2999-01-01T00:00:00.000Z" };
          },
          async run() {
            return { success: true };
          },
        };
        return stmt;
      },
    } as unknown as D1Database;

    expect(() => createD1SessionStore(db, "x; DROP TABLE y")).toThrow(/Invalid session table/);

    const store = createD1SessionStore(db, "admin_sessions");
    await store.insert("hash", "2999-01-01T00:00:00.000Z");
    expect(await store.findExpiry("hash")).toBe("2999-01-01T00:00:00.000Z");
    expect(calls.join("\n")).toContain("INSERT INTO admin_sessions");
    expect(calls.join("\n")).toContain("FROM admin_sessions");
  });
});

describe("cookie helpers", () => {
  it("serializes HttpOnly/SameSite cookies and parses them back", () => {
    const cookie = serializeCookie("sess", "abc", { secure: true, maxAgeSec: 60 });
    expect(cookie).toContain("sess=abc");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(parseCookie("other=1; sess=abc; x=y", "sess")).toBe("abc");
    expect(parseCookie(null, "sess")).toBeNull();
  });

  it("timingSafeEqual matches only identical strings", () => {
    expect(timingSafeEqual("s3cret", "s3cret")).toBe(true);
    expect(timingSafeEqual("s3cret", "s3creu")).toBe(false);
    expect(timingSafeEqual("short", "shorter")).toBe(false);
  });
});
