import { authorizeDetailed, isAdminConfigured } from "./auth";
import { callMcpTool, MCP_TOOLS, type McpToolResult } from "./mcpTools";
import type { Env } from "./types";

/**
 * Remote MCP endpoint (`POST /mcp`) — stateless Streamable HTTP JSON-RPC
 * 2.0 over the admin catalog API, authenticated by the same credentials
 * as `/api/admin/*` (OAuth access token via `/oauth/*`, primary
 * `ADMIN_TOKEN` Bearer, a temporary scoped `cgk_` API key, or a browser
 * session cookie). Unauthenticated calls answer 401 with an RFC 9728
 * `resource_metadata` pointer so MCP clients can discover the OAuth
 * authorization server and authorize automatically.
 *
 * Deliberately a minimal, dependency-free protocol surface:
 *  - `initialize` → server capabilities + tool list hint
 *  - `notifications/*` → 202, no body (stateless: no session id, no SSE)
 *  - `ping`, `tools/list`, `tools/call`
 * Tool semantics, scopes, and upload admission live in `mcpTools.ts` /
 * `mcpAdmission.ts`. A hand-rolled handler keeps the Worker bundle free
 * of a Node-oriented MCP SDK whose Streamable HTTP transport does not
 * target the Workers runtime; stateless JSON responses are accepted by
 * current MCP clients (Claude Code, generic streamable-HTTP connectors).
 * `GET /mcp` returns 405 — there is no server-initiated SSE stream.
 */

const PROTOCOL_VERSION = "2025-03-26";
/** Versions this minimal surface speaks; anything else negotiates down to PROTOCOL_VERSION. */
const SUPPORTED_PROTOCOL_VERSIONS = ["2024-11-05", "2025-03-26", "2025-06-18"];
const SERVER_INFO = { name: "cat-gallery", version: "1.0.0" };

interface JsonRpcRequest {
  jsonrpc?: unknown;
  id?: string | number | null;
  method?: unknown;
  params?: Record<string, unknown> | null;
}

function rpcResult(id: JsonRpcRequest["id"], result: unknown): Response {
  return Response.json({ jsonrpc: "2.0", id: id ?? null, result });
}

function rpcError(id: JsonRpcRequest["id"], code: number, message: string, status = 200): Response {
  return Response.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, { status });
}

export async function handleMcp(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") {
    return Response.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32000,
          message: "method not allowed: this MCP endpoint is stateless POST-only",
        },
      },
      { status: 405, headers: { allow: "POST" } },
    );
  }

  const authz = await authorizeDetailed(request, env);
  if (!authz.via) {
    if (!isAdminConfigured(env)) {
      return rpcError(
        null,
        -32000,
        "admin_not_configured: set the ADMIN_TOKEN secret, then mint a temporary API key in /admin",
        503,
      );
    }
    // RFC 9728 discovery pointer: MCP clients follow `resource_metadata`
    // to this resource's authorization server and start the OAuth flow
    // (register → authorize in browser → tokens) automatically.
    const origin = new URL(request.url).origin;
    return Response.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32000,
          message:
            "unauthorized: present a Bearer OAuth access token, ADMIN_TOKEN, or cgk_ temporary API key",
        },
      },
      {
        status: 401,
        headers: {
          "www-authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"`,
        },
      },
    );
  }

  const body = (await request.json().catch(() => null)) as JsonRpcRequest | null;
  if (!body || typeof body !== "object" || typeof body.method !== "string") {
    return rpcError(
      body?.id ?? null,
      -32600,
      "invalid request: expected a JSON-RPC object with a method",
    );
  }
  const { id, method, params } = body;

  // Notifications have no id and never get a response body.
  if (id === undefined || id === null) {
    return new Response(null, { status: 202 });
  }

  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion:
          typeof params?.protocolVersion === "string" &&
          SUPPORTED_PROTOCOL_VERSIONS.includes(params.protocolVersion)
            ? params.protocolVersion
            : PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
        instructions:
          "Cat Gallery admin: upload_photo takes ONE client-compressed WebP artifact (base64, admission-capped — see tool schema); there is no purge tool by design.",
      });
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: MCP_TOOLS });
    case "tools/call": {
      const name = typeof params?.name === "string" ? params.name : null;
      if (!name) return rpcError(id, -32602, "tools/call requires params.name");
      if (!MCP_TOOLS.some((tool) => tool.name === name)) {
        return rpcError(id, -32602, `unknown tool: ${name}`);
      }
      const args =
        params?.arguments && typeof params.arguments === "object"
          ? (params.arguments as Record<string, unknown>)
          : {};
      const result: McpToolResult = await callMcpTool(name, args, authz, env).catch(
        (error: unknown): McpToolResult => ({
          text: `tool execution failed: ${error instanceof Error ? error.message : String(error)}`,
          isError: true,
        }),
      );
      return rpcResult(id, {
        content: [{ type: "text", text: result.text }],
        ...(result.data !== undefined ? { structuredContent: result.data } : {}),
        ...(result.isError ? { isError: true } : {}),
      });
    }
    default:
      return rpcError(id, -32601, `method not found: ${method}`);
  }
}
