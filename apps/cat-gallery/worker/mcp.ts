import { OAuthResourceServer } from "@cloudflare/workers-oauth-provider";
import { createMcpHandler } from "agents/mcp/server";
import { authorizeDetailed, presentedBearerToken, type Authorization } from "./auth";
import { createCatMcpServer } from "./mcpServer";
import type { Env, OAuthAuthProps } from "./types";

/**
 * Remote MCP endpoint (`POST /mcp`) — resource server over the admin
 * catalog, served statelessly with the official SDK transport stack:
 *
 *  - Transport/tool registration: `agents` `createMcpHandler` +
 *    `@modelcontextprotocol/server` (`mcpServer.ts`); tool behavior and
 *    scope gates stay in `mcpTools.ts`.
 *  - Authorization server: the auth-gatekeeper Worker
 *    (`@cloudflare/workers-oauth-provider` split API). This Worker is
 *    only the resource server: OAuth access tokens are audience-bound
 *    to `<origin>/mcp` and validated over the existing
 *    `AUTH_GATEKEEPER` service binding.
 *
 * Credential composition on `/mcp`:
 *  1. Manual credentials (primary `ADMIN_TOKEN`, `cgk_` API keys,
 *     browser session) via `authorizeDetailed` — unchanged semantics.
 *  2. Bearer OAuth access tokens pre-validated through the gatekeeper
 *     binding, mapped onto the same Authorization shape (`via=oauth`,
 *     scope from the token) so tool scope gates work identically.
 *  3. Anything else is delegated to `OAuthResourceServer`, which
 *     answers with the RFC 9728 discovery challenge (401 +
 *     `resource_metadata`) that lets MCP clients start the OAuth flow,
 *     and serves the protected-resource metadata document itself.
 *
 * The protected-resource metadata path
 * (`/.well-known/oauth-protected-resource*`) is routed here by
 * `index.ts` and always delegated to the resource server.
 */

/** Gatekeeper issuer paired with this origin (mirrors the AS-side pairing in apps/auth-gatekeeper). */
export function deriveGatekeeperIssuer(origin: string): string {
  const url = new URL(origin);
  if (url.hostname === "cat.ilovecode33.fyi") return "https://auth.ilovecode33.fyi";
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    // Canonicalize loopback spelling to match the AS-side pairing.
    const port = url.port === "3203" ? "3204" : url.port;
    return `${url.protocol}//localhost${port ? `:${port}` : ""}`;
  }
  const labels = url.hostname.split(".");
  if (labels.length >= 3 && labels.at(-2) === "workers" && labels.at(-1) === "dev") {
    const index = labels.findIndex(
      (label) => label === "cat-gallery" || label.startsWith("cat-gallery-"),
    );
    if (index !== -1) {
      labels[index] = labels[index].replace("cat-gallery", "auth-gatekeeper");
      return `https://${labels.join(".")}`;
    }
  }
  return url.origin;
}

function serveMcp(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  authz: Authorization,
): Promise<Response> {
  return createMcpHandler(() => createCatMcpServer(authz, env))(request, env, ctx);
}

function oauthChallenge(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  executionCtx: ExecutionContext,
): Promise<Response> {
  const origin = new URL(request.url).origin;
  const resourceServer = new OAuthResourceServer<Env, OAuthAuthProps>({
    resourceMetadata: {
      resource: `${origin}/mcp`,
      authorization_servers: [deriveGatekeeperIssuer(origin)],
    },
    requiredScopes: ["upload"],
    validateToken: (serviceEnv) =>
      serviceEnv.AUTH_GATEKEEPER ? serviceEnv.AUTH_GATEKEEPER.validateToken : async () => null,
    handler: {
      fetch(req, serviceEnv, resourceCtx) {
        // Reached only for tokens the resource server validated itself
        // (the pre-validation fast path in handleMcp handles the usual
        // case with the real ExecutionContext).
        const authz: Authorization = {
          via: "oauth",
          apiKeyScope: resourceCtx.auth.scope.includes("manage") ? "manage" : "upload",
        };
        return serveMcp(req, serviceEnv, executionCtx, authz);
      },
    },
  });
  return resourceServer.fetch(request, env, ctx);
}

export async function handleMcp(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  const url = new URL(request.url);
  // Protected-resource metadata is always the resource server's own page.
  if (url.pathname !== "/mcp") {
    return oauthChallenge(request, env, ctx, ctx);
  }

  const manual = await authorizeDetailed(request, env);
  if (manual.via) {
    return serveMcp(request, env, ctx, manual);
  }

  const presented = presentedBearerToken(request);
  if (presented && env.AUTH_GATEKEEPER) {
    const resource = `${url.origin}/mcp`;
    const validated = await env.AUTH_GATEKEEPER.validateToken(resource, presented).catch(
      () => null,
    );
    if (validated) {
      const authz: Authorization = {
        via: "oauth",
        apiKeyScope: validated.scope.includes("manage") ? "manage" : "upload",
      };
      return serveMcp(request, env, ctx, authz);
    }
  }

  return oauthChallenge(request, env, ctx, ctx);
}
