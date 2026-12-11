import { describe, expect, it } from "vitest";
import { consumeLoginCode, issueLoginCode } from "./codes";

/** Minimal D1 stub: records binds; first() serves a canned RETURNING row. */
function fakeDb(returningRow: unknown = null) {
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
          return returningRow;
        },
        async run() {
          return { success: true };
        },
      };
      return stmt;
    },
  };
  return { db: db as unknown as D1Database, calls };
}

describe("login codes", () => {
  it("stores only the SHA-256 hash of the issued code", async () => {
    const { db, calls } = fakeDb();
    const code = await issueLoginCode(db, "cat-gallery", "admin", "/admin");

    expect(code).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const storedHash = calls[0].args[0];
    expect(storedHash).not.toBe(code);
    expect(storedHash).toMatch(/^[a-f0-9]{64}$/);
    expect(calls[0].args.slice(1, 4)).toEqual(["cat-gallery", "admin", "/admin"]);
  });

  it("consumes via one guarded UPDATE ... RETURNING and maps the row", async () => {
    const { db, calls } = fakeDb({
      app_id: "cat-gallery",
      user_handle: "admin",
      return_to: "/admin",
    });
    const consumed = await consumeLoginCode(db, "some-code");
    expect(consumed).toEqual({ appId: "cat-gallery", userHandle: "admin", returnTo: "/admin" });
    expect(calls[0].sql).toContain("used_at IS NULL");
    expect(calls[0].sql).toContain("RETURNING");
  });

  it("returns null when the guarded update matches nothing (unknown/used/expired)", async () => {
    const { db } = fakeDb(null);
    expect(await consumeLoginCode(db, "spent-code")).toBeNull();
  });
});
