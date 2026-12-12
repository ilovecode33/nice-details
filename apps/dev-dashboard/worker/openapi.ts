/**
 * OpenAPI 3.1 description of the dashboard's public read-only surface,
 * served at /api/openapi.json. Kept hand-maintained next to the routes it
 * describes (worker/index.ts + query.ts); if a route is added, mirror it here.
 */
export const OPENAPI_SPEC = {
  openapi: "3.1.0",
  info: {
    title: "Dev Dashboard API — ilovecode33/nice-details",
    version: "1.0.0",
    description:
      "Public, unauthenticated, read-only view of what is running where: production environments, per-branch preview resources, open PRs with check status, and derived insights. Results are rebuilt server-side at most every 5 minutes; responses carry ETags (conditional GET -> 304) and CORS headers. The root path negotiates formats: Accept: text/markdown or application/json returns the summary without executing the SPA.",
    contact: { url: "https://dev-dashboard.ilovecode33.fyi/llms.txt" },
  },
  servers: [{ url: "https://dev-dashboard.ilovecode33.fyi" }],
  paths: {
    "/api/summary": {
      get: {
        summary: "Full dashboard summary (canonical payload)",
        operationId: "getSummary",
        parameters: [
          { $ref: "#/components/parameters/Format" },
          { $ref: "#/components/parameters/Fresh" },
          { $ref: "#/components/parameters/Sections" },
          { $ref: "#/components/parameters/Pr" },
          { $ref: "#/components/parameters/Checks" },
          { $ref: "#/components/parameters/Label" },
          { $ref: "#/components/parameters/Author" },
          { $ref: "#/components/parameters/App" },
          { $ref: "#/components/parameters/Slug" },
          { $ref: "#/components/parameters/Q" },
        ],
        responses: {
          "200": { $ref: "#/components/responses/Summary" },
          "304": { description: "Not modified (ETag match)" },
          "400": { $ref: "#/components/responses/BadQuery" },
        },
      },
    },
    "/api/pull-requests": {
      get: {
        summary: "Open pull requests with check status",
        operationId: "getPullRequests",
        parameters: [
          { $ref: "#/components/parameters/Format" },
          { $ref: "#/components/parameters/Fresh" },
          { $ref: "#/components/parameters/Checks" },
          { $ref: "#/components/parameters/Q" },
        ],
        responses: {
          "200": {
            description: "Open PRs (optionally filtered)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["apiVersion", "generatedAt", "pullRequests"],
                  properties: {
                    $ref: "#/components/schemas/Meta",
                    pullRequests: {
                      type: "array",
                      items: { $ref: "#/components/schemas/PullRequestSummary" },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadQuery" },
        },
      },
    },
    "/api/issues": {
      get: {
        summary: "Open GitHub issues (the repo work queue; PRs excluded)",
        operationId: "getIssues",
        parameters: [
          { $ref: "#/components/parameters/Format" },
          { $ref: "#/components/parameters/Fresh" },
          { $ref: "#/components/parameters/Label" },
          { $ref: "#/components/parameters/Author" },
          { $ref: "#/components/parameters/Q" },
        ],
        responses: {
          "200": {
            description: "Open issues (optionally filtered by label/author)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["apiVersion", "generatedAt", "issues"],
                  properties: {
                    $ref: "#/components/schemas/Meta",
                    issues: {
                      type: "array",
                      items: { $ref: "#/components/schemas/IssueSummary" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/production": {
      get: {
        summary: "Production environments",
        operationId: "getProduction",
        parameters: [
          { $ref: "#/components/parameters/Format" },
          { $ref: "#/components/parameters/Fresh" },
          { $ref: "#/components/parameters/App" },
          { $ref: "#/components/parameters/Q" },
        ],
        responses: {
          "200": {
            description: "Production environments (optionally filtered by ?app=)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["apiVersion", "generatedAt", "production"],
                  properties: {
                    $ref: "#/components/schemas/Meta",
                    production: {
                      type: "array",
                      items: { $ref: "#/components/schemas/ProductionApp" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/insights": {
      get: {
        summary: "Derived insights (stable id codes)",
        operationId: "getInsights",
        parameters: [
          { $ref: "#/components/parameters/Format" },
          { $ref: "#/components/parameters/Fresh" },
          { $ref: "#/components/parameters/Q" },
        ],
        responses: {
          "200": {
            description: "Insights derived from live state",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["apiVersion", "generatedAt", "insights"],
                  properties: {
                    $ref: "#/components/schemas/Meta",
                    insights: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Insight" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/groups": {
      get: {
        summary: "All branch resource groups",
        operationId: "getGroups",
        parameters: [
          { $ref: "#/components/parameters/Format" },
          { $ref: "#/components/parameters/Fresh" },
          { $ref: "#/components/parameters/Slug" },
          { $ref: "#/components/parameters/Q" },
        ],
        responses: {
          "200": {
            description: "Branch groups (production and shared-preview are permanent)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["apiVersion", "generatedAt", "branchGroups", "unknownWorkers"],
                  properties: {
                    $ref: "#/components/schemas/Meta",
                    branchGroups: {
                      type: "array",
                      items: { $ref: "#/components/schemas/BranchGroup" },
                    },
                    unknownWorkers: { type: "array", items: { type: "string" } },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/groups/{slug}": {
      get: {
        summary: "One branch resource group by slug",
        operationId: "getGroup",
        parameters: [
          {
            name: "slug",
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "Branch group slug, e.g. production, preview, or a branch slug.",
          },
          { $ref: "#/components/parameters/Format" },
          { $ref: "#/components/parameters/Fresh" },
        ],
        responses: {
          "200": {
            description: "The group",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["apiVersion", "generatedAt", "group"],
                  properties: {
                    $ref: "#/components/schemas/Meta",
                    group: { $ref: "#/components/schemas/BranchGroup" },
                  },
                },
              },
            },
          },
          "404": {
            description: "Unknown slug; the error body lists availableSlugs.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/api/health": {
      get: {
        summary: "Liveness (no upstream calls)",
        operationId: "getHealth",
        responses: {
          "200": {
            description: "ok",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["status"],
                  properties: {
                    status: { type: "string", enum: ["ok"] },
                    service: { type: "string" },
                    timestamp: { type: "string", format: "date-time" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/healthz": {
      get: {
        summary: "Plain-text health check",
        responses: {
          "200": {
            description: "ok",
            content: { "text/plain": { schema: { type: "string", example: "ok" } } },
          },
        },
      },
    },
    "/llms.txt": {
      get: {
        summary: "llms.txt discovery index for AI agents",
        responses: {
          "200": {
            description: "Markdown index of the machine-readable surface",
            content: { "text/markdown": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/robots.txt": {
      get: {
        summary: "Crawler policy (allow all)",
        responses: {
          "200": {
            description: "robots.txt",
            content: { "text/plain": { schema: { type: "string" } } },
          },
        },
      },
    },
  },
  components: {
    parameters: {
      Format: {
        name: "format",
        in: "query",
        schema: { type: "string", enum: ["json", "md", "txt"] },
        description:
          "Response format. Equivalent Accept negotiation: text/markdown -> Markdown, text/plain -> plain text, application/json -> JSON.",
      },
      Fresh: {
        name: "fresh",
        in: "query",
        schema: { type: "string" },
        description: "Any value (e.g. ?fresh=1) bypasses the 5-minute server cache and rebuilds.",
      },
      Sections: {
        name: "sections",
        in: "query",
        schema: {
          type: "string",
          example: "production,pullRequests,insights",
        },
        description:
          "Comma-separated subset of: production, branchGroups, pullRequests, issues, insights, unknownWorkers, cloudflare. Alias: section.",
      },
      Pr: {
        name: "pr",
        in: "query",
        schema: { type: "integer", minimum: 1 },
        description: "Restrict to one PR number and its branch group.",
      },
      Checks: {
        name: "checks",
        in: "query",
        schema: { type: "string", enum: ["passing", "failing", "pending", "none"] },
        description: "Filter pull requests by check status.",
      },
      Label: {
        name: "label",
        in: "query",
        schema: { type: "string" },
        description: "Filter issues by exact label name (case-insensitive), e.g. type:chore.",
      },
      Author: {
        name: "author",
        in: "query",
        schema: { type: "string" },
        description: "Filter issues (and PRs on /api/summary) by exact author login.",
      },
      App: {
        name: "app",
        in: "query",
        schema: { type: "string" },
        description: "Filter production environments by appId (or exact label).",
      },
      Slug: {
        name: "slug",
        in: "query",
        schema: { type: "string" },
        description: "Filter branch groups by slug.",
      },
      Q: {
        name: "q",
        in: "query",
        schema: { type: "string" },
        description: "Case-insensitive free-text search across section text fields.",
      },
    },
    responses: {
      Summary: {
        description: "Dashboard summary in the negotiated format",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Summary" },
          },
          "text/markdown": {
            schema: { type: "string", description: "Markdown rendering (format=md)" },
          },
          "text/plain": {
            schema: { type: "string", description: "Markdown rendered as plain text (format=txt)" },
          },
        },
      },
      BadQuery: {
        description: "Invalid query parameter; the message lists valid values.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
          },
        },
      },
    },
    schemas: {
      Meta: {
        type: "object",
        properties: {
          apiVersion: { type: "integer", enum: [1] },
          generatedAt: { type: "string", format: "date-time" },
        },
      },
      ProductionApp: {
        type: "object",
        required: ["appId", "label", "kind", "workflow"],
        properties: {
          appId: { type: "string" },
          label: { type: "string" },
          kind: { type: "string", enum: ["worker", "pages"] },
          url: { type: "string", format: "uri" },
          workflow: { type: "string" },
        },
      },
      BranchGroup: {
        type: "object",
        required: [
          "slug",
          "label",
          "kind",
          "permanent",
          "workers",
          "d1",
          "r2Buckets",
          "pagesDeployments",
        ],
        properties: {
          slug: { type: "string" },
          label: { type: "string" },
          kind: {
            type: "string",
            enum: ["production", "shared-preview", "branch"],
            description:
              "production/shared-preview groups are permanent; branch groups are per-PR previews.",
          },
          permanent: {
            type: "boolean",
            description:
              "True for production and shared-preview groups (UI shows a Permanent tag).",
          },
          prNumber: { type: "integer" },
          prUrl: { type: "string", format: "uri" },
          workers: {
            type: "array",
            items: {
              type: "object",
              required: ["name"],
              properties: {
                name: { type: "string" },
                url: { type: "string", format: "uri" },
              },
            },
          },
          d1: {
            type: "array",
            items: {
              type: "object",
              required: ["name"],
              properties: {
                name: { type: "string" },
                createdAt: { type: "string" },
                tables: { type: "integer" },
              },
            },
          },
          r2Buckets: { type: "array", items: { type: "string" } },
          pagesDeployments: {
            type: "array",
            items: {
              type: "object",
              required: ["project", "url"],
              properties: {
                project: { type: "string" },
                url: { type: "string", format: "uri" },
                branch: { type: "string" },
              },
            },
          },
        },
      },
      IssueSummary: {
        type: "object",
        required: [
          "number",
          "title",
          "url",
          "author",
          "labels",
          "assignees",
          "comments",
          "createdAt",
          "updatedAt",
          "linkedPrNumbers",
        ],
        properties: {
          number: { type: "integer" },
          title: { type: "string" },
          url: { type: "string", format: "uri" },
          author: { type: "string" },
          labels: {
            type: "array",
            items: { type: "string" },
            description: "Label names as-is (e.g. type:feature); empty means untriaged.",
          },
          assignees: { type: "array", items: { type: "string" } },
          comments: { type: "integer" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          linkedPrNumbers: {
            type: "array",
            items: { type: "integer" },
            description:
              "Open PR numbers whose bodies reference this issue via Refs/Closes/Fixes/Resolves #<n> (reverse of PullRequestSummary.linkedIssueNumbers), sorted ascending and deduped; empty when no open PR links here.",
          },
        },
      },
      PullRequestSummary: {
        type: "object",
        required: [
          "number",
          "title",
          "url",
          "headRef",
          "baseRef",
          "author",
          "updatedAt",
          "checks",
          "linkedIssueNumbers",
        ],
        properties: {
          number: { type: "integer" },
          title: { type: "string" },
          url: { type: "string", format: "uri" },
          headRef: { type: "string" },
          baseRef: { type: "string" },
          author: { type: "string" },
          updatedAt: { type: "string", format: "date-time" },
          checks: { type: "string", enum: ["passing", "failing", "pending", "none"] },
          linkedIssueNumbers: {
            type: "array",
            items: { type: "integer" },
            description:
              "Issue numbers referenced in the PR body via Refs/Closes/Fixes/Resolves #<n> (case-insensitive), sorted ascending and deduped; empty when none. May include numbers that are not currently open issues.",
          },
        },
      },
      Insight: {
        type: "object",
        required: ["id", "tone", "title", "detail"],
        properties: {
          id: {
            type: "string",
            examples: [
              "failing-checks",
              "untriaged-issues",
              "stale-issues",
              "d1-quota-pressure",
              "orphaned-preview-groups",
              "prs-without-preview",
              "apps-without-active-preview",
            ],
          },
          tone: { type: "string", enum: ["warn", "info"] },
          title: { type: "string" },
          detail: { type: "string" },
        },
      },
      CloudflareSummary: {
        type: "object",
        required: ["configured", "d1Count", "r2Count", "pagesCount", "errors"],
        properties: {
          configured: { type: "boolean" },
          error: { type: "string" },
          workersTotal: { type: "integer" },
          d1Count: { type: "integer" },
          r2Count: { type: "integer" },
          pagesCount: { type: "integer" },
          errors: { type: "array", items: { type: "string" } },
        },
      },
      Summary: {
        type: "object",
        required: [
          "apiVersion",
          "generatedAt",
          "production",
          "branchGroups",
          "unknownWorkers",
          "pullRequests",
          "issues",
          "insights",
          "cloudflare",
        ],
        properties: {
          apiVersion: { type: "integer", enum: [1] },
          generatedAt: { type: "string", format: "date-time" },
          production: {
            type: "array",
            items: { $ref: "#/components/schemas/ProductionApp" },
          },
          branchGroups: {
            type: "array",
            items: { $ref: "#/components/schemas/BranchGroup" },
          },
          unknownWorkers: { type: "array", items: { type: "string" } },
          pullRequests: {
            type: "array",
            items: { $ref: "#/components/schemas/PullRequestSummary" },
          },
          issues: {
            type: "array",
            items: { $ref: "#/components/schemas/IssueSummary" },
          },
          insights: {
            type: "array",
            items: { $ref: "#/components/schemas/Insight" },
          },
          githubError: {
            type: "string",
            description: "Set when the GitHub section failed; other sections still succeed.",
          },
          issuesError: {
            type: "string",
            description:
              "Set when only the GitHub issues fetch failed; other sections still succeed.",
          },
          cloudflare: { $ref: "#/components/schemas/CloudflareSummary" },
        },
      },
      Error: {
        type: "object",
        required: ["error"],
        properties: {
          error: {
            type: "object",
            required: ["code", "message"],
            properties: {
              code: { type: "string" },
              message: { type: "string" },
            },
          },
        },
      },
    },
  },
} as const;
