import { describe, expect, it } from "vitest";
import { handleMcp } from "./mcp";
import {
  derivePortalUrl,
  handleOAuthAuthorize,
  handleOAuthMetadata,
  handleOAuthRegister,
  handleOAuthToken,
  handleProtectedResource,
  isValidRedirectUri,
} from "./oauth";
import { fakeOAuthDb } from "./oauthStore.spec";
import { createSession, SESSION_COOKIE } from "./session";
import type { Env } from "./types";

const REDIRECT = "http://127.0.0.1:8911/callback";
const VERIFIER = "spec-verifier-spec-verifier-spec-verifier-0123456789";

async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return Buffer.from(digest).toString("base64url");
}

function makeEnv() {
  const fake = fakeOAuthDb();
  const env = { ADMIN_TOKEN: "s3cret", DB: fake.db } as unknown as Env;
  return { env, fake };
}

function authorizeUrl(clientId: string, challenge: string): string {
  const url = new URL("http://localhost:3203/oauth/authorize");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", REDIRECT);
  url.searchParams.set("scope", "manage");
  url.searchParams.set("state", "xyz-123");
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

/** happy-dom drops cookie/origin headers on real Requests; stage a request-shaped object. */
function fakeFormRequest(url: string, form: FormData, headers: Record<string, string>): Request {
  return {
    url,
    method: "POST",
    headers: new Headers(headers),
    formData: async () => form,
  } as unknown as Request;
}

async function registerClient(env: Env): Promise<string> {
  const res = await handleOAuthRegister(
    new Request("https://cat.example.com/oauth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_name: "Spec MCP Client",
        redirect_uris: [REDIRECT],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      }),
    }),
    env,
  );
  expect(res.status).toBe(201);
  const body = (await res.json()) as { client_id: string; client_secret?: string };
  expect(body.client_secret).toBeUndefined();
  return body.client_id;
}

describe("OAuth discovery", () => {
  it("publishes authorization-server metadata", async () => {
    const res = handleOAuthMetadata(
      new Request("https://cat.ilovecode33.fyi/.well-known/oauth-authorization-server"),
    );
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.issuer).toBe("https://cat.ilovecode33.fyi");
    expect(body.authorization_endpoint).toBe("https://cat.ilovecode33.fyi/oauth/authorize");
    expect(body.token_endpoint).toBe("https://cat.ilovecode33.fyi/oauth/token");
    expect(body.registration_endpoint).toBe("https://cat.ilovecode33.fyi/oauth/register");
    expect(body.scopes_supported).toEqual(["upload", "manage"]);
    expect(body.code_challenge_methods_supported).toEqual(["S256"]);
  });

  it("publishes protected-resource metadata pointing at this AS", async () => {
    const res = handleProtectedResource(
      new Request("https://cat.example.com/.well-known/oauth-protected-resource/mcp"),
    );
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.resource).toBe("https://cat.example.com/mcp");
    expect(body.authorization_servers).toEqual(["https://cat.example.com"]);
  });

  it("derives portal URLs for prod, workers.dev siblings, and localhost", () => {
    expect(derivePortalUrl("https://cat.ilovecode33.fyi/oauth/authorize")).toBe(
      "https://auth.ilovecode33.fyi",
    );
    expect(
      derivePortalUrl("https://cat-gallery-feat-x.2y6ddt55g7.workers.dev/oauth/authorize"),
    ).toBe("https://auth-gatekeeper-feat-x.2y6ddt55g7.workers.dev");
    expect(derivePortalUrl("http://localhost:3203/oauth/authorize")).toBe("http://localhost:3204");
    expect(derivePortalUrl("https://example.com/oauth/authorize")).toBeUndefined();
  });

  it("validates redirect URIs (https anywhere, http loopback only, no fragments)", () => {
    expect(isValidRedirectUri("https://client.example/cb")).toBe(true);
    expect(isValidRedirectUri("http://127.0.0.1:8911/callback")).toBe(true);
    expect(isValidRedirectUri("http://evil.example/cb")).toBe(false);
    expect(isValidRedirectUri("https://client.example/cb#frag")).toBe(false);
    expect(isValidRedirectUri("/relative/cb")).toBe(false);
  });
});

describe("dynamic client registration", () => {
  it("rejects unregistered-scheme redirect URIs", async () => {
    const { env } = makeEnv();
    const res = await handleOAuthRegister(
      new Request("https://cat.example.com/oauth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ redirect_uris: ["http://evil.example/cb"] }),
      }),
      env,
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toBe("invalid_redirect_uri");
  });

  it("issues a secret only for confidential clients", async () => {
    const { env } = makeEnv();
    const res = await handleOAuthRegister(
      new Request("https://cat.example.com/oauth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          redirect_uris: [REDIRECT],
          token_endpoint_auth_method: "client_secret_post",
        }),
      }),
      env,
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as { client_id: string; client_secret?: string };
    expect(body.client_id).toBeTruthy();
    expect(body.client_secret).toBeTruthy();
  });
});

describe("authorize → token → /mcp flow", () => {
  it("redirects unauthenticated browsers to the portal, then completes the whole flow", async () => {
    const { env } = makeEnv();
    const clientId = await registerClient(env);
    const challenge = await pkceChallenge(VERIFIER);
    const url = authorizeUrl(clientId, challenge);

    // Unauthenticated: redirect to the portal login with return_to back here.
    const unauth = await handleOAuthAuthorize(new Request(url), env);
    expect(unauth.status).toBe(302);
    const loginLocation = unauth.headers.get("location") ?? "";
    expect(loginLocation).toContain("http://localhost:3204/login?app=cat-gallery");
    expect(decodeURIComponent(loginLocation)).toContain("/oauth/authorize");

    // Unknown client: answered directly, never redirected.
    const badClient = await handleOAuthAuthorize(new Request(authorizeUrl("nope", challenge)), env);
    expect(badClient.status).toBe(400);

    // Authenticated (admin session cookie): consent page renders.
    const session = await createSession(env);
    const cookie = { cookie: `${SESSION_COOKIE}=${session}` };
    const consent = await handleOAuthAuthorize(
      { url, method: "GET", headers: new Headers(cookie) } as unknown as Request,
      env,
    );
    expect(consent.status).toBe(200);
    const html = await consent.text();
    expect(html).toContain("Spec MCP Client");
    expect(html).toContain('name="decision" value="approve"');

    const consentForm = (decision: string) => {
      const form = new FormData();
      form.set("response_type", "code");
      form.set("client_id", clientId);
      form.set("redirect_uri", REDIRECT);
      form.set("state", "xyz-123");
      form.set("code_challenge", challenge);
      form.set("code_challenge_method", "S256");
      form.set("consent_scope", "manage");
      form.set("decision", decision);
      return form;
    };

    // Deny redirects back with an error, no code.
    const denied = await handleOAuthAuthorize(
      fakeFormRequest(url, consentForm("deny"), { ...cookie, origin: "http://localhost:3203" }),
      env,
    );
    expect(denied.status).toBe(302);
    expect(denied.headers.get("location")).toContain("error=access_denied");

    // Approve issues a code to the registered redirect.
    const approved = await handleOAuthAuthorize(
      fakeFormRequest(url, consentForm("approve"), { ...cookie, origin: "http://localhost:3203" }),
      env,
    );
    expect(approved.status).toBe(302);
    const callback = new URL(approved.headers.get("location") ?? "");
    expect(`${callback.origin}${callback.pathname}`).toBe("http://127.0.0.1:8911/callback");
    expect(callback.searchParams.get("state")).toBe("xyz-123");
    const code = callback.searchParams.get("code") ?? "";
    expect(code).toBeTruthy();

    // Token exchange (public client + PKCE).
    const tokenRes = await handleOAuthToken(
      new Request("https://cat.example.com/oauth/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          client_id: clientId,
          redirect_uri: REDIRECT,
          code_verifier: VERIFIER,
        }),
      }),
      env,
    );
    expect(tokenRes.status).toBe(200);
    const tokens = (await tokenRes.json()) as {
      access_token: string;
      refresh_token: string;
      token_type: string;
      expires_in: number;
      scope: string;
    };
    expect(tokens.token_type).toBe("Bearer");
    expect(tokens.expires_in).toBe(3600);
    expect(tokens.scope).toBe("manage");

    // The access token authenticates /mcp and reports via=oauth + scope.
    const mcpRes = await handleMcp(
      new Request("https://cat.example.com/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${tokens.access_token}`,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: "get_auth_info", arguments: {} },
        }),
      }),
      env,
    );
    const mcpBody = (await mcpRes.json()) as { result: { content: Array<{ text: string }> } };
    expect(mcpBody.result.content[0].text).toContain('"via":"oauth"');
    expect(mcpBody.result.content[0].text).toContain('"scope":"manage"');

    // Refresh rotation, then reuse of the old refresh token kills the grant.
    const refreshRes = await handleOAuthToken(
      new Request("https://cat.example.com/oauth/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: tokens.refresh_token,
          client_id: clientId,
        }),
      }),
      env,
    );
    expect(refreshRes.status).toBe(200);
    const rotated = (await refreshRes.json()) as { access_token: string; refresh_token: string };
    expect(rotated.access_token).not.toBe(tokens.access_token);

    const reuseRes = await handleOAuthToken(
      new Request("https://cat.example.com/oauth/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: tokens.refresh_token,
          client_id: clientId,
        }),
      }),
      env,
    );
    expect(reuseRes.status).toBe(400);
    const afterReuse = await handleMcp(
      new Request("https://cat.example.com/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${rotated.access_token}`,
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      }),
      env,
    );
    expect(afterReuse.status).toBe(401);
    expect(afterReuse.headers.get("www-authenticate")).toContain("resource_metadata=");
  });
});
