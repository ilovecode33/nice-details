import { describe, expect, it } from "vitest";
import {
  consumeOAuthCode,
  createOAuthClient,
  createOAuthCode,
  createOAuthGrant,
  issueOAuthTokens,
  listOAuthGrants,
  normalizeOAuthScope,
  revokeOAuthGrant,
  rotateOAuthRefreshToken,
  validateOAuthAccessToken,
  verifyClientSecret,
  verifyPkceS256,
} from "./oauthStore";
import type { Env } from "./types";

interface ClientRow {
  client_id: string;
  client_secret_hash: string | null;
  client_name: string;
  redirect_uris: string;
  scope: string | null;
  created_at: string;
}
interface GrantRow {
  id: string;
  client_id: string;
  scope: string;
  created_at: string;
  revoked_at: string | null;
}
interface CodeRow {
  code_hash: string;
  grant_id: string;
  client_id: string;
  redirect_uri: string;
  scope: string;
  code_challenge: string;
  expires_at: string;
  used_at: string | null;
}
interface TokenRow {
  id: string;
  grant_id: string;
  client_id: string;
  scope: string;
  access_token_hash: string;
  refresh_token_hash: string;
  access_expires_at: string;
  refresh_expires_at: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

/** In-memory D1 stub for the OAuth tables (+ admin_sessions for protocol specs). */
export function fakeOAuthDb() {
  const clients = new Map<string, ClientRow>();
  const grants = new Map<string, GrantRow>();
  const codes = new Map<string, CodeRow>();
  const tokens = new Map<string, TokenRow>();
  const sessions = new Map<string, string>();

  const db = {
    prepare(sql: string) {
      const stmt = {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          stmt.args = args;
          return stmt;
        },
        async first() {
          const a = stmt.args;
          if (sql.includes("admin_sessions")) {
            const expires = sessions.get(String(a[0]));
            return expires ? { expires_at: expires } : null;
          }
          if (sql.includes("FROM oauth_clients")) {
            const row = clients.get(String(a[0]));
            return row ? { ...row } : null;
          }
          if (sql.includes("FROM oauth_codes")) {
            const row = codes.get(String(a[0]));
            return row ? { ...row } : null;
          }
          if (sql.includes("JOIN oauth_grants")) {
            const row = [...tokens.values()].find((t) => t.access_token_hash === a[0]);
            return row
              ? {
                  ...row,
                  grant_revoked_at: grants.get(row.grant_id)?.revoked_at ?? null,
                }
              : null;
          }
          if (sql.includes("WHERE refresh_token_hash")) {
            const row = [...tokens.values()].find((t) => t.refresh_token_hash === a[0]);
            return row ? { ...row } : null;
          }
          if (sql.includes("FROM oauth_grants")) {
            const row = grants.get(String(a[0]));
            return row ? { ...row } : null;
          }
          if (sql.includes("FROM oauth_tokens")) {
            const row = [...tokens.values()].find((t) => t.access_token_hash === a[0]);
            return row ? { ...row } : null;
          }
          return null;
        },
        async all() {
          if (sql.includes("FROM oauth_grants")) {
            return {
              results: [...grants.values()].map((g) => {
                const latest = [...tokens.values()].filter((t) => t.grant_id === g.id).at(-1);
                return {
                  ...g,
                  client_name: clients.get(g.client_id)?.client_name ?? "",
                  access_expires_at: latest?.access_expires_at ?? null,
                  refresh_expires_at: latest?.refresh_expires_at ?? null,
                };
              }),
            };
          }
          return { results: [] };
        },
        async run() {
          const a = stmt.args as string[];
          const done = (changes: number) => ({ meta: { changes }, success: true });
          if (sql.includes("admin_sessions")) {
            sessions.set(a[0], a[1]);
            return done(1);
          }
          if (sql.startsWith("INSERT INTO oauth_clients")) {
            const [client_id, client_secret_hash, client_name, redirect_uris, scope, created_at] =
              a;
            clients.set(client_id, {
              client_id,
              client_secret_hash,
              client_name,
              redirect_uris,
              scope,
              created_at,
            });
            return done(1);
          }
          if (sql.startsWith("INSERT INTO oauth_grants")) {
            const [id, client_id, scope, created_at] = a;
            grants.set(id, { id, client_id, scope, created_at, revoked_at: null });
            return done(1);
          }
          if (sql.startsWith("INSERT INTO oauth_codes")) {
            const [
              code_hash,
              grant_id,
              client_id,
              redirect_uri,
              scope,
              code_challenge,
              expires_at,
            ] = a;
            codes.set(code_hash, {
              code_hash,
              grant_id,
              client_id,
              redirect_uri,
              scope,
              code_challenge,
              expires_at,
              used_at: null,
            });
            return done(1);
          }
          if (sql.startsWith("INSERT INTO oauth_tokens")) {
            const [
              id,
              grant_id,
              client_id,
              scope,
              access_token_hash,
              refresh_token_hash,
              access_expires_at,
              refresh_expires_at,
              created_at,
            ] = a;
            tokens.set(id, {
              id,
              grant_id,
              client_id,
              scope,
              access_token_hash,
              refresh_token_hash,
              access_expires_at,
              refresh_expires_at,
              created_at,
              last_used_at: null,
              revoked_at: null,
            });
            return done(1);
          }
          if (sql.includes("UPDATE oauth_codes SET used_at")) {
            const row = codes.get(a[1]);
            if (!row || row.used_at) return done(0);
            row.used_at = a[0];
            return done(1);
          }
          if (sql.includes("UPDATE oauth_grants SET revoked_at")) {
            const row = grants.get(a[1]);
            if (!row || row.revoked_at) return done(0);
            row.revoked_at = a[0];
            return done(1);
          }
          if (sql.includes("UPDATE oauth_tokens SET last_used_at")) {
            const row = tokens.get(a[1]);
            if (row) row.last_used_at = a[0];
            return done(row ? 1 : 0);
          }
          if (sql.includes("UPDATE oauth_tokens SET revoked_at")) {
            if (sql.includes("WHERE access_token_hash")) {
              const row = [...tokens.values()].find(
                (t) => t.access_token_hash === a[1] && !t.revoked_at,
              );
              if (!row) return done(0);
              row.revoked_at = a[0];
              return done(1);
            }
            if (sql.includes("WHERE refresh_token_hash")) {
              const row = [...tokens.values()].find(
                (t) => t.refresh_token_hash === a[1] && !t.revoked_at,
              );
              if (!row) return done(0);
              row.revoked_at = a[0];
              return done(1);
            }
            if (sql.includes("WHERE grant_id")) {
              let changes = 0;
              for (const row of tokens.values()) {
                if (row.grant_id === a[1] && !row.revoked_at) {
                  row.revoked_at = a[0];
                  changes++;
                }
              }
              return done(changes);
            }
            const row = tokens.get(a[1]);
            if (!row || row.revoked_at) return done(0);
            row.revoked_at = a[0];
            return done(1);
          }
          return done(0);
        },
      };
      return stmt;
    },
  };
  return {
    db: db as unknown as Env["DB"],
    clients,
    grants,
    codes,
    tokens,
    sessions,
  };
}

const T0 = Date.parse("2026-12-12T00:00:00.000Z");
const REDIRECT = "http://127.0.0.1:8911/callback";

async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return Buffer.from(digest).toString("base64url");
}

describe("normalizeOAuthScope", () => {
  it("defaults to upload and promotes manage", () => {
    expect(normalizeOAuthScope(undefined)).toBe("upload");
    expect(normalizeOAuthScope("")).toBe("upload");
    expect(normalizeOAuthScope("upload")).toBe("upload");
    expect(normalizeOAuthScope("manage")).toBe("manage");
    expect(normalizeOAuthScope("upload manage")).toBe("manage");
  });

  it("rejects unknown scope tokens", () => {
    expect(normalizeOAuthScope("admin")).toBeNull();
    expect(normalizeOAuthScope("manage delete")).toBeNull();
  });
});

describe("clients", () => {
  it("registers public clients without secrets and confidential ones with hashed secrets", async () => {
    const { db, clients } = fakeOAuthDb();
    const env = { DB: db } as Env;
    const pub = await createOAuthClient(
      env,
      { clientName: "T3", redirectUris: [REDIRECT], scope: null, confidential: false },
      () => T0,
    );
    expect(pub.clientSecret).toBeNull();
    const conf = await createOAuthClient(
      env,
      { clientName: "Bot", redirectUris: [REDIRECT], scope: "manage", confidential: true },
      () => T0,
    );
    expect(conf.clientSecret).toBeTruthy();
    expect(await verifyClientSecret(env, conf.client.clientId, conf.clientSecret)).toBe(true);
    expect(await verifyClientSecret(env, conf.client.clientId, "wrong")).toBe(false);
    const stored = clients.get(conf.client.clientId);
    expect(stored?.client_secret_hash).not.toBe(conf.clientSecret);
  });
});

describe("authorization codes", () => {
  async function setup() {
    const fake = fakeOAuthDb();
    const env = { DB: fake.db } as Env;
    const { client } = await createOAuthClient(
      env,
      { clientName: "T3", redirectUris: [REDIRECT], scope: null, confidential: false },
      () => T0,
    );
    const grantId = await createOAuthGrant(
      env,
      { clientId: client.clientId, scope: "manage" },
      () => T0,
    );
    const verifier = "test-verifier-test-verifier-test-verifier-0123456789";
    const code = await createOAuthCode(
      env,
      {
        grantId,
        clientId: client.clientId,
        redirectUri: REDIRECT,
        scope: "manage",
        codeChallenge: await pkceChallenge(verifier),
      },
      () => T0,
    );
    return { env, client, grantId, verifier, code, fake };
  }

  it("verifies PKCE S256 independently", async () => {
    const verifier = "another-verifier-another-verifier-0123456789abcd";
    expect(await verifyPkceS256(verifier, await pkceChallenge(verifier))).toBe(true);
    expect(await verifyPkceS256("wrong-verifier", await pkceChallenge(verifier))).toBe(false);
  });

  it("consumes a code once with the correct verifier, then refuses replay", async () => {
    const { env, client, grantId, verifier, code } = await setup();
    const consumed = await consumeOAuthCode(
      env,
      { code, clientId: client.clientId, redirectUri: REDIRECT, codeVerifier: verifier },
      () => T0 + 1000,
    );
    expect(consumed).toEqual({ grantId, scope: "manage" });
    const replay = await consumeOAuthCode(
      env,
      { code, clientId: client.clientId, redirectUri: REDIRECT, codeVerifier: verifier },
      () => T0 + 2000,
    );
    expect(replay).toEqual({ error: "code already used" });
  });

  it("rejects wrong verifier, wrong client, wrong redirect, and expired codes", async () => {
    const { env, client, verifier, code } = await setup();
    expect(
      await consumeOAuthCode(
        env,
        { code, clientId: client.clientId, redirectUri: REDIRECT, codeVerifier: "nope" },
        () => T0,
      ),
    ).toEqual({ error: "pkce verification failed" });
    expect(
      await consumeOAuthCode(
        env,
        { code, clientId: "someone-else", redirectUri: REDIRECT, codeVerifier: verifier },
        () => T0,
      ),
    ).toEqual({ error: "client mismatch" });
    expect(
      await consumeOAuthCode(
        env,
        {
          code,
          clientId: client.clientId,
          redirectUri: "http://127.0.0.1:8911/other",
          codeVerifier: verifier,
        },
        () => T0,
      ),
    ).toEqual({ error: "redirect_uri mismatch" });
    expect(
      await consumeOAuthCode(
        env,
        { code, clientId: client.clientId, redirectUri: REDIRECT, codeVerifier: verifier },
        () => T0 + 11 * 60 * 1000,
      ),
    ).toEqual({ error: "code expired" });
  });
});

describe("token issue, validation, rotation, revocation", () => {
  async function setupTokens() {
    const fake = fakeOAuthDb();
    const env = { DB: fake.db } as Env;
    const { client } = await createOAuthClient(
      env,
      { clientName: "T3", redirectUris: [REDIRECT], scope: null, confidential: false },
      () => T0,
    );
    const grantId = await createOAuthGrant(
      env,
      { clientId: client.clientId, scope: "manage" },
      () => T0,
    );
    const issued = await issueOAuthTokens(
      env,
      { grantId, clientId: client.clientId, scope: "manage" },
      () => T0,
    );
    return { env, client, grantId, issued, fake };
  }

  it("validates access tokens until their 1-hour expiry (exclusive)", async () => {
    const { env, issued } = await setupTokens();
    expect(issued.expiresIn).toBe(3600);
    expect(await validateOAuthAccessToken(env, issued.accessToken, () => T0 + 1000)).toMatchObject({
      scope: "manage",
    });
    expect(await validateOAuthAccessToken(env, issued.accessToken, () => T0 + 3600_000)).toBeNull();
  });

  it("rotates refresh tokens and revokes the grant on reuse", async () => {
    const { env, client, issued } = await setupTokens();
    const rotated = await rotateOAuthRefreshToken(
      env,
      { refreshToken: issued.refreshToken, clientId: client.clientId },
      () => T0 + 60_000,
    );
    if ("error" in rotated) throw new Error(rotated.error);
    expect(rotated.accessToken).not.toBe(issued.accessToken);
    // Superseded access token is dead; the fresh pair works.
    expect(await validateOAuthAccessToken(env, issued.accessToken, () => T0 + 61_000)).toBeNull();
    expect(
      await validateOAuthAccessToken(env, rotated.accessToken, () => T0 + 61_000),
    ).not.toBeNull();
    // Reusing the rotated-out refresh token kills the whole grant.
    const reuse = await rotateOAuthRefreshToken(
      env,
      { refreshToken: issued.refreshToken, clientId: client.clientId },
      () => T0 + 62_000,
    );
    expect(reuse).toMatchObject({ error: expect.stringContaining("reuse") });
    expect(await validateOAuthAccessToken(env, rotated.accessToken, () => T0 + 63_000)).toBeNull();
  });

  it("revokes a whole grant (all tokens) and lists it for management", async () => {
    const { env, client, grantId, issued } = await setupTokens();
    const listed = await listOAuthGrants(env);
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({
      id: grantId,
      clientId: client.clientId,
      clientName: "T3",
      scope: "manage",
      revokedAt: null,
    });
    expect(listed[0].refreshExpiresAt).toBe("2027-12-12T00:00:00.000Z"); // 1-year refresh
    expect(await revokeOAuthGrant(env, grantId, () => T0 + 5000)).toBe(true);
    expect(await revokeOAuthGrant(env, grantId, () => T0 + 6000)).toBe(false);
    expect(await validateOAuthAccessToken(env, issued.accessToken, () => T0 + 7000)).toBeNull();
    expect((await listOAuthGrants(env))[0].revokedAt).not.toBeNull();
  });
});
