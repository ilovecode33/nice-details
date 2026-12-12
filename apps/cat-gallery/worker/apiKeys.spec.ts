import { describe, expect, it } from "vitest";
import {
  apiKeySatisfies,
  createApiKey,
  isApiKeyScope,
  listApiKeys,
  revokeApiKey,
  validateApiKey,
} from "./apiKeys";
import { authorizeDetailed } from "./auth";
import type { Env } from "./types";

interface FakeRow {
  id: string;
  token_hash: string;
  label: string;
  scope: string;
  created_at: string;
  expires_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

/** In-memory D1 stub for the `admin_api_keys` statements this module issues. */
function fakeDb() {
  const rows = new Map<string, FakeRow>();
  const db = {
    prepare(sql: string) {
      const stmt = {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          stmt.args = args;
          return stmt;
        },
        async first() {
          if (sql.includes("WHERE token_hash")) {
            const row = rows.get(String(stmt.args[0]));
            return row
              ? {
                  id: row.id,
                  scope: row.scope,
                  expires_at: row.expires_at,
                  revoked_at: row.revoked_at,
                }
              : null;
          }
          return null;
        },
        async all() {
          return { results: [...rows.values()] };
        },
        async run() {
          if (sql.startsWith("INSERT INTO admin_api_keys")) {
            const [id, token_hash, label, scope, created_at, expires_at] = stmt.args as string[];
            rows.set(token_hash, {
              id,
              token_hash,
              label,
              scope,
              created_at,
              expires_at,
              last_used_at: null,
              revoked_at: null,
            });
            return { meta: { changes: 1 } };
          }
          if (sql.includes("SET last_used_at")) {
            const row = [...rows.values()].find((r) => r.id === stmt.args[1]);
            if (row) row.last_used_at = String(stmt.args[0]);
            return { meta: { changes: row ? 1 : 0 } };
          }
          if (sql.includes("SET revoked_at")) {
            const row = [...rows.values()].find((r) => r.id === stmt.args[1]);
            if (!row || row.revoked_at) return { meta: { changes: 0 } };
            row.revoked_at = String(stmt.args[0]);
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        },
      };
      return stmt;
    },
  };
  return { db: db as unknown as Env["DB"], rows };
}

const T0 = Date.parse("2026-12-12T00:00:00.000Z");

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

describe("api key scopes", () => {
  it("manage satisfies upload, upload does not satisfy manage", () => {
    expect(apiKeySatisfies("upload", "upload")).toBe(true);
    expect(apiKeySatisfies("manage", "upload")).toBe(true);
    expect(apiKeySatisfies("manage", "manage")).toBe(true);
    expect(apiKeySatisfies("upload", "manage")).toBe(false);
  });

  it("accepts only the known scope names", () => {
    expect(isApiKeyScope("upload")).toBe(true);
    expect(isApiKeyScope("manage")).toBe(true);
    expect(isApiKeyScope("admin")).toBe(false);
    expect(isApiKeyScope(undefined)).toBe(false);
  });
});

describe("api key store", () => {
  it("stores only the SHA-256 hash, with the cgk_ prefix on the raw key", async () => {
    const { db, rows } = fakeDb();
    const env = { DB: db } as Env;
    const created = await createApiKey(
      env,
      { label: "mcp", scope: "upload", expiresInHours: 24 },
      () => T0,
    );
    expect(created.token).toMatch(/^cgk_[A-Za-z0-9_-]{43}$/);
    expect(created.expiresAt).toBe("2026-12-13T00:00:00.000Z");
    const stored = rows.get(await sha256(created.token));
    expect(stored).toBeDefined();
    expect(stored?.token_hash).not.toBe(created.token);
    expect(stored?.label).toBe("mcp");
  });

  it("validates an unexpired key and stamps last_used_at", async () => {
    const { db, rows } = fakeDb();
    const env = { DB: db } as Env;
    const created = await createApiKey(
      env,
      { label: "", scope: "manage", expiresInHours: 2 },
      () => T0,
    );
    const valid = await validateApiKey(env, created.token, () => T0 + 1000);
    expect(valid).toEqual({ id: created.id, scope: "manage" });
    expect(rows.get(await sha256(created.token))?.last_used_at).toBe("2026-12-12T00:00:01.000Z");
  });

  it("rejects unknown, expired-at-boundary, and revoked keys", async () => {
    const { db } = fakeDb();
    const env = { DB: db } as Env;
    const created = await createApiKey(
      env,
      { label: "", scope: "upload", expiresInHours: 1 },
      () => T0,
    );
    expect(await validateApiKey(env, "cgk_nope", () => T0)).toBeNull();
    // Expiry is exclusive: at exactly expiresAt the key is dead.
    expect(await validateApiKey(env, created.token, () => T0 + 3_600_000)).toBeNull();
    expect(await revokeApiKey(env, created.id, () => T0 + 1000)).toBe(true);
    expect(await revokeApiKey(env, created.id, () => T0 + 2000)).toBe(false);
    expect(await revokeApiKey(env, "missing", () => T0)).toBe(false);
    expect(await validateApiKey(env, created.token, () => T0 + 2000)).toBeNull();
  });

  it("mints long-lived keys up to the 1-year bound", async () => {
    const { db } = fakeDb();
    const env = { DB: db } as Env;
    const created = await createApiKey(
      env,
      { label: "laptop", scope: "manage", expiresInHours: 8760 },
      () => T0,
    );
    expect(created.expiresAt).toBe("2027-12-12T00:00:00.000Z");
  });

  it("lists summaries without any token material", async () => {
    const { db } = fakeDb();
    const env = { DB: db } as Env;
    const created = await createApiKey(
      env,
      { label: "laptop", scope: "upload", expiresInHours: 24 },
      () => T0,
    );
    const listed = await listApiKeys(env);
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ id: created.id, label: "laptop", scope: "upload" });
    expect(JSON.stringify(listed)).not.toContain(created.token);
  });
});

describe("authorizeDetailed with api keys", () => {
  it("resolves a Bearer api key to its scope, ADMIN_TOKEN stays full", async () => {
    const { db } = fakeDb();
    const env = { ADMIN_TOKEN: "s3cret", DB: db } as unknown as Env;
    const created = await createApiKey(
      env,
      { label: "", scope: "manage", expiresInHours: 24 },
      () => T0,
    );
    // authorizeDetailed validates against wall-clock now; T0 is in the
    // recent past relative to the test run only if minted with Date.now.
    const live = await createApiKey(env, { label: "", scope: "upload", expiresInHours: 24 });
    void created;
    const req = (headers: Record<string, string>) =>
      new Request("https://x.test/api/admin/photos", { headers });
    expect(await authorizeDetailed(req({ authorization: `Bearer ${live.token}` }), env)).toEqual({
      via: "api-key",
      apiKeyScope: "upload",
    });
    expect(await authorizeDetailed(req({ authorization: "Bearer s3cret" }), env)).toEqual({
      via: "bearer",
      apiKeyScope: null,
    });
    expect(await authorizeDetailed(req({ authorization: "Bearer cgk_wrong" }), env)).toEqual({
      via: null,
      apiKeyScope: null,
    });
  });
});
