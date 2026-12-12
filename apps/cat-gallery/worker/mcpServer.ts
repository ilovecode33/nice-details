import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { Authorization } from "./auth";
import { callMcpTool, MCP_TOOLS } from "./mcpTools";
import type { Env } from "./types";

/**
 * MCP tool registration on the official SDK server (`@modelcontextprotocol/server`).
 *
 * This module is the only place tool *shapes* are defined (zod schemas
 * below double as the advertised JSON Schemas); tool *behavior* stays in
 * `mcpTools.ts` (`callMcpTool`), which is transport-agnostic and keeps
 * the scope gate + admission logic in one place. The factory closes over
 * the per-request authorization + env, so every tool call on this
 * request is authorized identically. Served statelessly per request by
 * `createMcpHandler` from `agents/mcp/server` (see `mcp.ts`).
 */

const TOOL_SCHEMAS = {
  upload_photo: z.object({
    sourceHash: z
      .string()
      .describe("SHA-256 hex (64 chars) of the original file bytes — the dedupe identity."),
    data: z
      .string()
      .describe(
        "The one compressed WebP image as base64 (data URI prefix allowed). Decoded ≤ 2 MiB, width ≤ 2400px, ≤ 8.64 MP.",
      ),
    // Nullish (not just optional): the compressor CLI emits explicit
    // nulls for absent EXIF/title fields, and callMcpTool ignores them.
    title: z.string().nullish().describe("Photo title (defaults to the file-derived id)."),
    description: z.string().nullish(),
    tags: z.array(z.string()).nullish(),
    takenAt: z
      .string()
      .nullish()
      .describe("ISO local datetime `YYYY-MM-DDTHH:MM:SS` from EXIF, or from the compressor."),
    width: z.number().nullish().describe("Source width px (defaults to the artifact width)."),
    height: z.number().nullish().describe("Source height px (defaults to the artifact height)."),
  }),
  list_photos: z.object({
    trashed: z.boolean().optional().describe("List trashed photos instead (default false)."),
  }),
  update_photo: z.object({
    id: z.string(),
    title: z.string().optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
  }),
  trash_photo: z.object({ id: z.string() }),
  restore_photo: z.object({ id: z.string() }),
  get_settings: z.object({}),
  update_settings: z.object({
    title: z.string().optional(),
    subtitle: z.string().optional(),
    speed: z.number().optional(),
  }),
  get_auth_info: z.object({}),
} as const;

type ToolName = keyof typeof TOOL_SCHEMAS;

export function createCatMcpServer(authz: Authorization, env: Env): McpServer {
  const server = new McpServer({ name: "cat-gallery", version: "1.0.0" });
  for (const tool of MCP_TOOLS) {
    const schema = TOOL_SCHEMAS[tool.name as ToolName];
    server.registerTool(
      tool.name,
      { description: tool.description, inputSchema: schema },
      async (args: Record<string, unknown>) => {
        const result = await callMcpTool(tool.name, args, authz, env);
        return {
          content: [{ type: "text" as const, text: result.text }],
          ...(result.isError ? { isError: true } : {}),
        };
      },
    );
  }
  return server;
}
