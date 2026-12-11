import { describe, expect, it } from "vitest";
import { createD1PasskeyStore } from "./d1Store";

/** Minimal D1 stub recording SQL + binds and serving canned rows. */
function fakeDb(rows: { credential?: unknown; challenge?: unknown; list?: unknown[] } = {}) {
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
          if (sql.includes("passkey_credentials")) return rows.credential ?? null;
          if (sql.includes("auth_challenges")) return rows.challenge ?? null;
          return null;
        },
        async all() {
          return { results: rows.list ?? [] };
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

describe("createD1PasskeyStore", () => {
  it("maps credential rows (including transports JSON) on find/list", async () => {
    const row = {
      id: "cred-1",
      user_handle: "admin",
      public_key: "pub-1",
      counter: 5,
      transports: '["internal","hybrid"]',
      label: "Mac",
      created_at: "2026-01-01T00:00:00Z",
      last_used_at: null,
    };
    const { db, calls } = fakeDb({ credential: row, list: [row] });
    const store = createD1PasskeyStore(db);

    expect(await store.findCredential("cred-1")).toEqual({
      id: "cred-1",
      userHandle: "admin",
      publicKey: "pub-1",
      counter: 5,
      transports: ["internal", "hybrid"],
      label: "Mac",
      createdAt: "2026-01-01T00:00:00Z",
      lastUsedAt: null,
    });
    expect(calls[0].args).toEqual(["cred-1"]);
    expect((await store.listCredentials("admin"))[0].id).toBe("cred-1");
  });

  it("consumes a challenge with one atomic DELETE ... RETURNING statement", async () => {
    const { db, calls } = fakeDb({
      challenge: {
        challenge: "ch-1",
        purpose: "authentication",
        user_handle: null,
        expires_at: "2026-12-11T00:05:00Z",
      },
    });
    const store = createD1PasskeyStore(db);

    const taken = await store.takeChallenge("ch-1");
    expect(taken).toEqual({
      challenge: "ch-1",
      purpose: "authentication",
      userHandle: null,
      expiresAt: "2026-12-11T00:05:00Z",
    });
    expect(calls[0].sql).toContain("DELETE FROM auth_challenges");
    expect(calls[0].sql).toContain("RETURNING");
    expect(calls[0].args).toEqual(["ch-1"]);
  });

  it("returns null when no credential/challenge row exists", async () => {
    const { db } = fakeDb();
    const store = createD1PasskeyStore(db);
    expect(await store.findCredential("missing")).toBeNull();
    expect(await store.takeChallenge("missing")).toBeNull();
  });
});
