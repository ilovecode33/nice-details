import { describe, expect, it, vi } from "vitest";
import { createApiKey, revokeApiKey } from "./apiKeys";
import { handleMcp } from "./mcp";
import type { Env, PhotoRow } from "./types";

const HASH = "a".repeat(64);
const ADMIN_TOKEN = "s3cret";

/** Minimal VP8X WebP fixture (same construction as photos.spec.ts). */
function webpBytes(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(40);
  const put = (text: string, offset: number) => {
    for (let i = 0; i < text.length; i++) bytes[offset + i] = text.charCodeAt(i);
  };
  put("RIFF", 0);
  put("WEBP", 8);
  put("VP8X", 12);
  const view = new DataView(bytes.buffer);
  view.setUint8(24, (width - 1) & 0xff);
  view.setUint8(25, ((width - 1) >> 8) & 0xff);
  view.setUint8(26, ((width - 1) >> 16) & 0xff);
  view.setUint8(27, (height - 1) & 0xff);
  view.setUint8(28, ((height - 1) >> 8) & 0xff);
  return bytes;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fakeBucket() {
  const store = new Map<string, unknown>();
  return {
    store,
    put: vi.fn(async (key: string, value: unknown) => {
      store.set(key, value);
    }),
    get: vi.fn(async (key: string) => store.get(key) ?? null),
    delete: vi.fn(async (key: string) => {
      store.delete(key);
    }),
  };
}

interface FakeKeyRow {
  id: string;
  token_hash: string;
  label: string;
  scope: string;
  created_at: string;
  expires_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

/** Combined in-memory D1 stub: photos + settings + admin_api_keys. */
function fakeDb() {
  const photos = new Map<string, PhotoRow>();
  const keys = new Map<string, FakeKeyRow>();
  const settings = new Map<string, string>();

  function runStatement(
    sql: string,
    args: unknown[],
  ): { meta: { changes: number }; success: boolean } {
    if (sql.startsWith("INSERT INTO photos")) {
      const [id, sourceHash, title, description, tags, takenAt, width, height, variants] = args as [
        string,
        string,
        string,
        string,
        string,
        string | null,
        number,
        number,
        string,
      ];
      photos.set(id, {
        id,
        source_hash: sourceHash,
        title,
        description,
        tags,
        taken_at: takenAt,
        width,
        height,
        variants,
        original_key: (args[9] as string | null) ?? null,
        created_at: "2026-01-01T00:00:00.000Z",
        deleted_at: null,
      });
      return { meta: { changes: 1 }, success: true };
    }
    if (sql.startsWith("INSERT INTO admin_api_keys")) {
      const [id, token_hash, label, scope, created_at, expires_at] = args as string[];
      keys.set(token_hash, {
        id,
        token_hash,
        label,
        scope,
        created_at,
        expires_at,
        last_used_at: null,
        revoked_at: null,
      });
      return { meta: { changes: 1 }, success: true };
    }
    if (sql.includes("FROM settings") && sql.startsWith("INSERT INTO settings")) {
      settings.set(String(args[0]), String(args[1]));
      return { meta: { changes: 1 }, success: true };
    }
    if (sql.startsWith("UPDATE photos SET deleted_at")) {
      const row = photos.get(String(args[1]));
      if (row) row.deleted_at = args[0] as string | null;
      return { meta: { changes: row ? 1 : 0 }, success: true };
    }
    if (sql.startsWith("UPDATE photos SET original_key")) {
      const row = photos.get(String(args[1]));
      if (row) row.original_key = args[0] as string;
      return { meta: { changes: row ? 1 : 0 }, success: true };
    }
    if (sql.startsWith("UPDATE photos SET")) {
      const columns = [...sql.matchAll(/(\w+) = \?/g)].map((m) => m[1]);
      const row = photos.get(String(args[args.length - 1]));
      if (row) {
        columns.forEach((column, i) => {
          (row as unknown as Record<string, unknown>)[column] =
            column === "tags" ? JSON.stringify(args[i]) : args[i];
        });
      }
      return { meta: { changes: row ? 1 : 0 }, success: true };
    }
    if (sql.includes("SET last_used_at")) {
      const row = [...keys.values()].find((r) => r.id === args[1]);
      if (row) row.last_used_at = String(args[0]);
      return { meta: { changes: row ? 1 : 0 }, success: true };
    }
    if (sql.includes("SET revoked_at")) {
      const row = [...keys.values()].find((r) => r.id === args[1]);
      if (!row || row.revoked_at) return { meta: { changes: 0 }, success: true };
      row.revoked_at = String(args[0]);
      return { meta: { changes: 1 }, success: true };
    }
    return { meta: { changes: 0 }, success: true };
  }

  const db = {
    prepare(sql: string) {
      const stmt = {
        sql,
        args: [] as unknown[],
        bind(...args: unknown[]) {
          stmt.args = args;
          return stmt;
        },
        async first() {
          if (sql.includes("WHERE token_hash")) {
            const row = keys.get(String(stmt.args[0]));
            return row
              ? {
                  id: row.id,
                  scope: row.scope,
                  expires_at: row.expires_at,
                  revoked_at: row.revoked_at,
                }
              : null;
          }
          if (sql.includes("source_hash = ?")) {
            return [...photos.values()].find((r) => r.source_hash === stmt.args[0]) ?? null;
          }
          if (sql.includes("FROM photos")) {
            return photos.get(String(stmt.args[0])) ?? null;
          }
          return null;
        },
        async all() {
          if (sql.includes("FROM photos")) {
            const trashed = sql.includes("deleted_at IS NOT NULL");
            return {
              results: [...photos.values()].filter((r) => (r.deleted_at !== null) === trashed),
            };
          }
          if (sql.includes("FROM settings")) {
            return { results: [...settings.entries()].map(([k, v]) => ({ k, v })) };
          }
          if (sql.includes("FROM admin_api_keys")) {
            return { results: [...keys.values()] };
          }
          return { results: [] };
        },
        async run() {
          return runStatement(sql, stmt.args);
        },
      };
      return stmt;
    },
    async batch(stmts: Array<{ sql: string; args: unknown[] }>) {
      return stmts.map((s) => runStatement(s.sql, s.args));
    },
  };
  return { db: db as unknown as Env["DB"], photos, keys, settings };
}

function makeEnv() {
  const { db, photos, keys } = fakeDb();
  const gallery = fakeBucket();
  const originals = fakeBucket();
  const env = {
    ADMIN_TOKEN,
    DB: db,
    GALLERY_BUCKET: gallery,
    ORIGINALS_BUCKET: originals,
  } as unknown as Env;
  return { env, photos, keys, gallery, originals };
}

function rpcRequest(
  payload: Record<string, unknown>,
  headers: Record<string, string> = {},
): Request {
  return new Request("https://cat.example.com/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
}

const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

async function rpc(env: Env, payload: Record<string, unknown>, headers: Record<string, string>) {
  const res = await handleMcp(rpcRequest(payload, headers), env);
  const body = res.status === 202 ? null : ((await res.json()) as Record<string, any>);
  return { res, body };
}

describe("MCP endpoint", () => {
  it("405s non-POST (stateless, no SSE stream)", async () => {
    const { env } = makeEnv();
    const res = await handleMcp(new Request("https://cat.example.com/mcp"), env);
    expect(res.status).toBe(405);
  });

  it("401s unauthenticated calls", async () => {
    const { env } = makeEnv();
    const { res, body } = await rpc(env, { jsonrpc: "2.0", id: 1, method: "tools/list" }, {});
    expect(res.status).toBe(401);
    expect(body?.error?.message).toContain("unauthorized");
  });

  it("answers initialize and notifications", async () => {
    const { env } = makeEnv();
    const { body } = await rpc(
      env,
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t" } },
      },
      bearer(ADMIN_TOKEN),
    );
    expect(body?.result?.protocolVersion).toBe("2025-06-18");
    const future = await rpc(
      env,
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2999-01-01" },
      },
      bearer(ADMIN_TOKEN),
    );
    expect(future.body?.result?.protocolVersion).toBe("2025-03-26");
    expect(body?.result?.capabilities).toEqual({ tools: {} });
    expect(body?.result?.serverInfo?.name).toBe("cat-gallery");

    const note = await rpc(
      env,
      { jsonrpc: "2.0", method: "notifications/initialized" },
      bearer(ADMIN_TOKEN),
    );
    expect(note.res.status).toBe(202);
  });

  it("lists tools (and never a purge tool)", async () => {
    const { env } = makeEnv();
    const { body } = await rpc(
      env,
      { jsonrpc: "2.0", id: 2, method: "tools/list" },
      bearer(ADMIN_TOKEN),
    );
    const tools = (body?.result?.tools ?? []) as Array<{ name: string }>;
    const names = tools.map((t) => t.name);
    expect(names).toContain("upload_photo");
    expect(names).toContain("list_photos");
    expect(names.some((n) => n.includes("purge"))).toBe(false);
  });

  it("rejects unknown tools/methods with JSON-RPC errors", async () => {
    const { env } = makeEnv();
    const unknownTool = await rpc(
      env,
      {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "purge_photo", arguments: {} },
      },
      bearer(ADMIN_TOKEN),
    );
    expect(unknownTool.body?.error?.code).toBe(-32602);
    const unknownMethod = await rpc(
      env,
      { jsonrpc: "2.0", id: 4, method: "resources/list" },
      bearer(ADMIN_TOKEN),
    );
    expect(unknownMethod.body?.error?.code).toBe(-32601);
  });
});

describe("MCP upload_photo", () => {
  it("uploads one compressed artifact with a manage-scoped key (stored as full)", async () => {
    const { env, gallery, photos } = makeEnv();
    const key = await createApiKey(env, { label: "mcp", scope: "manage", expiresInHours: 24 });
    const { body } = await rpc(
      env,
      {
        jsonrpc: "2.0",
        id: 5,
        method: "tools/call",
        params: {
          name: "upload_photo",
          arguments: {
            sourceHash: HASH,
            title: "Longan",
            data: toBase64(webpBytes(1600, 1200)),
          },
        },
      },
      bearer(key.token),
    );
    const result = body?.result;
    expect(result?.isError).toBeUndefined();
    expect(result?.structuredContent?.photo?.id).toBe(HASH.slice(0, 16));
    expect(Object.keys(result?.structuredContent?.photo?.variants ?? {})).toEqual(["full"]);
    expect(gallery.store.size).toBe(1);
    expect(photos.size).toBe(1);
  });

  it("rejects an oversized artifact at admission, before decode/store", async () => {
    const { env, gallery, photos } = makeEnv();
    const key = await createApiKey(env, { label: "mcp", scope: "upload", expiresInHours: 24 });
    const { body } = await rpc(
      env,
      {
        jsonrpc: "2.0",
        id: 6,
        method: "tools/call",
        params: {
          name: "upload_photo",
          arguments: {
            sourceHash: HASH,
            // ~2.25 MiB decoded estimate: over the 2 MiB single-artifact
            // cap. The length check must fire before base64 decode.
            data: "A".repeat(3_000_000),
          },
        },
      },
      bearer(key.token),
    );
    expect(body?.result?.isError).toBe(true);
    expect(body?.result?.content?.[0]?.text).toContain("admission limit");
    expect(gallery.store.size).toBe(0);
    expect(photos.size).toBe(0);
  });

  it("uploads a small artifact exactly like a large one (stored as thumb)", async () => {
    const { env, gallery, photos } = makeEnv();
    const key = await createApiKey(env, { label: "mcp", scope: "upload", expiresInHours: 24 });
    const { body } = await rpc(
      env,
      {
        jsonrpc: "2.0",
        id: 9,
        method: "tools/call",
        params: {
          name: "upload_photo",
          arguments: {
            sourceHash: HASH,
            data: toBase64(webpBytes(640, 480)),
          },
        },
      },
      bearer(key.token),
    );
    expect(body?.result?.isError).toBeUndefined();
    expect(Object.keys(body?.result?.structuredContent?.photo?.variants ?? {})).toEqual(["thumb"]);
    expect(gallery.store.size).toBe(1);
    expect(photos.size).toBe(1);
  });

  it("rejects an artifact over the width cap (dimension admission)", async () => {
    const { env, gallery, photos } = makeEnv();
    const key = await createApiKey(env, { label: "mcp", scope: "upload", expiresInHours: 24 });
    const { body } = await rpc(
      env,
      {
        jsonrpc: "2.0",
        id: 10,
        method: "tools/call",
        params: {
          name: "upload_photo",
          arguments: {
            sourceHash: HASH,
            data: toBase64(webpBytes(2600, 100)),
          },
        },
      },
      bearer(key.token),
    );
    expect(body?.result?.isError).toBe(true);
    expect(body?.result?.content?.[0]?.text).toContain("2400px");
    expect(gallery.store.size).toBe(0);
    expect(photos.size).toBe(0);
  });

  it("denies list_photos to an upload-scoped key", async () => {
    const { env } = makeEnv();
    const key = await createApiKey(env, { label: "up", scope: "upload", expiresInHours: 24 });
    const { body } = await rpc(
      env,
      {
        jsonrpc: "2.0",
        id: 7,
        method: "tools/call",
        params: { name: "list_photos", arguments: {} },
      },
      bearer(key.token),
    );
    expect(body?.result?.isError).toBe(true);
    expect(body?.result?.content?.[0]?.text).toContain("forbidden_scope");
  });

  it("401s after the key is revoked", async () => {
    const { env } = makeEnv();
    const key = await createApiKey(env, { label: "gone", scope: "manage", expiresInHours: 24 });
    await revokeApiKey(env, key.id);
    const { res } = await rpc(
      env,
      { jsonrpc: "2.0", id: 8, method: "tools/list" },
      bearer(key.token),
    );
    expect(res.status).toBe(401);
  });
});
