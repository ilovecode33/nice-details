import { describe, expect, it, vi } from "vitest";
import { createApiKey, revokeApiKey } from "./apiKeys";
import { deriveGatekeeperIssuer, handleMcp } from "./mcp";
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
  // Gatekeeper AS binding stub: validateToken is programmed per-test.
  const gatekeeper = {
    exchangeCode: vi.fn(async () => ({ ok: false })),
    validateToken: vi.fn(async (_resource: string, _token: string) => null),
  };
  const env = {
    ADMIN_TOKEN,
    DB: db,
    GALLERY_BUCKET: gallery,
    ORIGINALS_BUCKET: originals,
    AUTH_GATEKEEPER: gatekeeper,
  } as unknown as Env;
  return { env, photos, keys, gallery, originals, gatekeeper };
}

const fakeCtx = {
  waitUntil: () => undefined,
  passThroughOnException: () => undefined,
  props: {},
} as unknown as ExecutionContext;

function rpcRequest(
  payload: Record<string, unknown>,
  headers: Record<string, string> = {},
  url = "https://cat.example.com/mcp",
): Request {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // Streamable HTTP requires clients to accept both JSON and SSE.
      accept: "application/json, text/event-stream",
      ...headers,
    },
    body: JSON.stringify(payload),
  });
}

const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

async function rpc(
  env: Env,
  payload: Record<string, unknown>,
  headers: Record<string, string>,
  url?: string,
) {
  const res = await handleMcp(rpcRequest(payload, headers, url), env, fakeCtx);
  const text = await res.text();
  // Streamable HTTP replies may be SSE-framed (`event:` + `data:` lines);
  // the JSON-RPC response is the last data payload.
  const dataLines = text
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim());
  const jsonText = dataLines.length > 0 ? dataLines[dataLines.length - 1] : text;
  const body = jsonText ? (JSON.parse(jsonText) as Record<string, any>) : null;
  return { res, body };
}

const initializePayload = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "spec", version: "1" },
  },
};

function toolText(body: Record<string, any> | null): string {
  return body?.result?.content?.[0]?.text ?? "";
}

function toolCall(name: string, args: Record<string, unknown>): Record<string, unknown> {
  return { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name, arguments: args } };
}

describe("deriveGatekeeperIssuer", () => {
  it("pairs production, workers.dev siblings, and localhost dev ports", () => {
    expect(deriveGatekeeperIssuer("https://cat.ilovecode33.fyi")).toBe(
      "https://auth.ilovecode33.fyi",
    );
    expect(deriveGatekeeperIssuer("https://cat-gallery-feat-x.2y6ddt55g7.workers.dev")).toBe(
      "https://auth-gatekeeper-feat-x.2y6ddt55g7.workers.dev",
    );
    expect(deriveGatekeeperIssuer("http://localhost:3203")).toBe("http://localhost:3204");
  });
});

describe("MCP discovery / unauthenticated", () => {
  it("401s unauthenticated calls with a resource_metadata challenge", async () => {
    const { env } = makeEnv();
    const { res } = await rpc(env, { jsonrpc: "2.0", id: 1, method: "tools/list" }, {});
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain("resource_metadata=");
    expect(res.headers.get("www-authenticate")).toContain("/.well-known/oauth-protected-resource");
  });

  it("serves protected-resource metadata pointing at the gatekeeper issuer", async () => {
    const { env } = makeEnv();
    const res = await handleMcp(
      new Request(
        "https://cat-gallery-feat-x.2y6ddt55g7.workers.dev/.well-known/oauth-protected-resource/mcp",
      ),
      env,
      fakeCtx,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.resource).toBe("https://cat-gallery-feat-x.2y6ddt55g7.workers.dev/mcp");
    expect(body.authorization_servers).toEqual([
      "https://auth-gatekeeper-feat-x.2y6ddt55g7.workers.dev",
    ]);
    expect(body.scopes_supported).toContain("upload");
  });
});

describe("MCP with manual cgk_ keys", () => {
  it("initializes, lists tools (never purge), and reports api-key auth", async () => {
    const { env } = makeEnv();
    const key = await createApiKey(env, { label: "spec", scope: "manage", expiresInHours: 24 });
    const init = await rpc(env, initializePayload, bearer(key.token));
    expect(init.res.status).toBe(200);
    expect(init.body?.result?.serverInfo?.name).toBe("cat-gallery");

    const list = await rpc(env, { jsonrpc: "2.0", id: 2, method: "tools/list" }, bearer(key.token));
    const tools = (list.body?.result?.tools ?? []) as Array<{ name: string }>;
    const names = tools.map((t) => t.name);
    expect(names).toContain("upload_photo");
    expect(names.some((n) => n.includes("purge"))).toBe(false);

    const auth = await rpc(env, toolCall("get_auth_info", {}), bearer(key.token));
    expect(toolText(auth.body)).toContain('"via":"api-key"');
    expect(toolText(auth.body)).toContain('"scope":"manage"');
  });

  it("uploads one compressed artifact with a manage-scoped key", async () => {
    const { env, gallery, photos } = makeEnv();
    const key = await createApiKey(env, { label: "mcp", scope: "manage", expiresInHours: 24 });
    const { body } = await rpc(
      env,
      toolCall("upload_photo", {
        sourceHash: HASH,
        title: "Longan",
        data: toBase64(webpBytes(1600, 1200)),
      }),
      bearer(key.token),
    );
    expect(body?.result?.isError).toBeUndefined();
    const text = toolText(body);
    expect(text).toContain(HASH.slice(0, 16));
    expect(gallery.store.size).toBe(1);
    expect(photos.size).toBe(1);
  });

  it("rejects an oversized artifact at admission, before decode/store", async () => {
    const { env, gallery, photos } = makeEnv();
    const key = await createApiKey(env, { label: "mcp", scope: "upload", expiresInHours: 24 });
    const { body } = await rpc(
      env,
      toolCall("upload_photo", {
        sourceHash: HASH,
        // ~2.25 MiB decoded estimate: over the 2 MiB single-artifact cap.
        data: "A".repeat(3_000_000),
      }),
      bearer(key.token),
    );
    expect(body?.result?.isError).toBe(true);
    expect(toolText(body)).toContain("admission limit");
    expect(gallery.store.size).toBe(0);
    expect(photos.size).toBe(0);
  });

  it("uploads a small artifact exactly like a large one (stored as thumb)", async () => {
    const { env, gallery, photos } = makeEnv();
    const key = await createApiKey(env, { label: "mcp", scope: "upload", expiresInHours: 24 });
    const { body } = await rpc(
      env,
      toolCall("upload_photo", { sourceHash: HASH, data: toBase64(webpBytes(640, 480)) }),
      bearer(key.token),
    );
    expect(body?.result?.isError).toBeUndefined();
    expect(toolText(body)).toContain('"thumb"');
    expect(gallery.store.size).toBe(1);
    expect(photos.size).toBe(1);
  });

  it("denies list_photos to an upload-scoped key", async () => {
    const { env } = makeEnv();
    const key = await createApiKey(env, { label: "up", scope: "upload", expiresInHours: 24 });
    const { body } = await rpc(env, toolCall("list_photos", {}), bearer(key.token));
    expect(body?.result?.isError).toBe(true);
    expect(toolText(body)).toContain("forbidden_scope");
  });

  it("401s after the key is revoked (via the OAuth challenge path)", async () => {
    const { env } = makeEnv();
    const key = await createApiKey(env, { label: "gone", scope: "manage", expiresInHours: 24 });
    await revokeApiKey(env, key.id);
    const { res } = await rpc(env, initializePayload, bearer(key.token));
    expect(res.status).toBe(401);
  });
});

describe("MCP with OAuth tokens (gatekeeper AS via binding)", () => {
  function mockValidate(gatekeeper: ReturnType<typeof makeEnv>["gatekeeper"], scopes: string[]) {
    const mock = gatekeeper.validateToken as unknown as {
      mockImplementation: (fn: (resource: string, token: string) => Promise<unknown>) => void;
    };
    mock.mockImplementation(async (resource: string) =>
      scopes
        ? {
            props: { userId: "admin" },
            audience: resource,
            expiresAt: Date.now() + 3600_000,
            scope: scopes,
            userId: "admin",
            clientId: "client-1",
          }
        : null,
    );
  }

  it("authenticates a manage-scoped OAuth token and reports via=oauth", async () => {
    const { env, gatekeeper } = makeEnv();
    mockValidate(gatekeeper, ["manage"]);
    const { body } = await rpc(env, toolCall("get_auth_info", {}), bearer("good-oauth-token"));
    expect(body?.result?.isError).toBeUndefined();
    expect(toolText(body)).toContain('"via":"oauth"');
    expect(toolText(body)).toContain('"scope":"manage"');
    expect(gatekeeper.validateToken).toHaveBeenCalledWith(
      "https://cat.example.com/mcp",
      "good-oauth-token",
    );
  });

  it("denies manage-only tools to an upload-scoped OAuth token", async () => {
    const { env, gatekeeper } = makeEnv();
    mockValidate(gatekeeper, ["upload"]);
    const { body } = await rpc(env, toolCall("list_photos", {}), bearer("good-oauth-token"));
    expect(body?.result?.isError).toBe(true);
    expect(toolText(body)).toContain("forbidden_scope");
  });

  it("401s when the AS rejects the token", async () => {
    const { env } = makeEnv();
    const { res } = await rpc(env, initializePayload, bearer("bad-token"));
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain("resource_metadata=");
  });
});
