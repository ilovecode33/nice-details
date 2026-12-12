// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Summary } from "./api-types";
import type { Env } from "./index";
import { REGISTERED_APPS } from "./registry";

const fakeAssets = {
  fetch: async () => new Response("asset-body"),
} as unknown as Fetcher;

function envWith(partial: Partial<Env> = {}): Env {
  return { ASSETS: fakeAssets, ...partial };
}

type WorkerModule = typeof import("./index");

async function loadWorker(): Promise<WorkerModule> {
  vi.resetModules();
  return import("./index");
}

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: { "content-type": "application/json", ...init?.headers },
  });
}

function mockFetch(routes: Array<[string, unknown]>) {
  const impl = vi.fn(async (input: unknown) => {
    const url = String(input instanceof Request ? input.url : input);
    for (const [needle, body] of routes) {
      if (url.includes(needle)) return jsonResponse(body);
    }
    return jsonResponse(
      { success: false, errors: [{ message: `unexpected ${url}` }] },
      {
        status: 404,
      },
    );
  });
  vi.stubGlobal("fetch", impl);
  return impl;
}

const GITHUB_ROUTES: Array<[string, unknown]> = [
  [
    "/pulls?",
    [
      {
        number: 42,
        title: "Test PR",
        html_url: "https://github.com/ilovecode33/nice-details/pull/42",
        head: { ref: "feat/x", sha: "abc123" },
        base: { ref: "preview" },
        user: { login: "dev" },
        updated_at: "2026-01-01T00:00:00Z",
        // Keyword variants + duplicate + a bare '#555' (no keyword: ignored)
        // + #999, which has no open issue in the list below.
        body: "Ref #199 — closes #204.\nFix #199 again, Resolves #999.\nRelated: #555",
      },
    ],
  ],
  ["/check-runs", { total_count: 1, check_runs: [{ status: "completed", conclusion: "success" }] }],
  [
    "/issues?",
    [
      {
        number: 199,
        title: "Board feature",
        html_url: "https://github.com/ilovecode33/nice-details/issues/199",
        user: { login: "dev" },
        labels: [{ name: "type:feature" }, { name: "area:ui" }],
        assignees: [{ login: "dev" }],
        comments: 2,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: new Date().toISOString(),
      },
      {
        number: 200,
        title: "Cleanup chore",
        html_url: "https://github.com/ilovecode33/nice-details/issues/200",
        user: { login: "ops" },
        labels: [{ name: "type:chore" }],
        assignees: [],
        comments: 0,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: new Date().toISOString(),
      },
      {
        // The issues API also returns PRs; the worker must exclude them.
        number: 201,
        title: "Actually a PR",
        html_url: "https://github.com/ilovecode33/nice-details/pull/201",
        user: { login: "dev" },
        labels: [],
        assignees: [],
        comments: 0,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
        pull_request: { url: "https://api.github.com/repos/x/pulls/201" },
      },
    ],
  ],
];

const CF_ROUTES: Array<[string, unknown]> = [
  ...GITHUB_ROUTES,
  [
    "/workers/scripts",
    {
      success: true,
      result: [{ id: "cat-gallery" }, { id: "cat-gallery-feat-x" }, { id: "mystery-worker" }],
    },
  ],
  ["/workers/subdomain", { success: true, result: { subdomain: "abc123" } }],
  ["/d1/database/", { success: true, result: [{ results: [{ c: 3 }] }] }],
  [
    "/d1/database",
    {
      success: true,
      result: [
        { uuid: "u-prod", name: "cat-gallery", created_at: "2026-01-01", num_tables: 0 },
        { uuid: "u-feat", name: "cat-gallery-feat-x", created_at: "2026-01-02", num_tables: 0 },
      ],
    },
  ],
  [
    "/r2/buckets",
    {
      success: true,
      result: {
        buckets: [
          { name: "cat-gallery-feat-x" },
          { name: "cat-gallery-originals-feat-x" },
          { name: "cat-gallery-originals" },
        ],
      },
    },
  ],
  [
    "/pages/projects/ilovecode33-ui/deployments",
    {
      success: true,
      result: [
        {
          url: "https://pr-9.ilovecode33-ui.pages.dev",
          environment: "preview",
          created_on: "2026-01-01",
          deployment_trigger: { metadata: { branch: "feat/x" } },
        },
      ],
    },
  ],
  [
    "/pages/projects",
    {
      success: true,
      result: [{ name: "ilovecode33-ui", subdomain: "ilovecode33-ui", domains: [] }],
    },
  ],
];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("dev-dashboard worker", () => {
  it("serves health and falls through to assets for pages", async () => {
    mockFetch([]);
    const worker = await loadWorker();
    const assetsFetch = vi.fn(async () => new Response("asset-body"));
    const env = envWith({ ASSETS: { fetch: assetsFetch } as unknown as Fetcher });
    const health = await worker.default.fetch(new Request("http://localhost/healthz"), env);
    expect(await health.text()).toBe("ok");
    const page = await worker.default.fetch(new Request("http://localhost/"), env);
    expect(await page.text()).toBe("asset-body");
    expect(assetsFetch).toHaveBeenCalled();
  });

  it("aggregates GitHub PRs and degrades Cloudflare when unconfigured", async () => {
    mockFetch(GITHUB_ROUTES);
    const worker = await loadWorker();
    const summary = (await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), envWith())
    ).json()) as Summary;
    expect(summary.apiVersion).toBe(1);
    expect(summary.production).toHaveLength(REGISTERED_APPS.length);
    expect(summary.pullRequests).toHaveLength(1);
    expect(summary.pullRequests[0].checks).toBe("passing");
    // Body keywords (Ref/closes/Fix/Resolves) parsed, deduped, sorted; the
    // bare "#555" without a keyword is ignored.
    expect(summary.pullRequests[0].linkedIssueNumbers).toEqual([199, 204, 999]);
    // Issues feed excludes the PR-shaped entry; labels are flattened to names.
    expect(summary.issues.map((i) => i.number)).toEqual([199, 200]);
    // Reverse direction: only PRs referencing an open issue link back (#204
    // and #999 have no open issue in the list, so they stay PR-side only).
    expect(summary.issues[0].linkedPrNumbers).toEqual([42]);
    expect(summary.issues[1].linkedPrNumbers).toEqual([]);
    expect(summary.issues[0].labels).toEqual(["type:feature", "area:ui"]);
    expect(summary.issues[0].assignees).toEqual(["dev"]);
    expect(summary.issuesError).toBeUndefined();
    expect(summary.cloudflare.configured).toBe(false);
    expect(summary.branchGroups).toEqual([]);
    expect(summary.insights).toEqual([]);
  });

  it("groups Cloudflare resources by branch slug and attaches the matching PR", async () => {
    mockFetch(CF_ROUTES);
    const worker = await loadWorker();
    const summary = (await (
      await worker.default.fetch(
        new Request("http://localhost/api/summary"),
        envWith({ CF_API_TOKEN: "test-token", CF_ACCOUNT_ID: "acct" }),
      )
    ).json()) as Summary;
    expect(summary.cloudflare.configured).toBe(true);
    expect(summary.cloudflare.workersTotal).toBe(3);
    expect(summary.cloudflare.d1Count).toBe(2);
    expect(summary.cloudflare.r2Count).toBe(3);
    expect(summary.unknownWorkers).toEqual(["mystery-worker"]);

    const production = summary.branchGroups.find((g) => g.slug === "production");
    expect(production).toMatchObject({ kind: "production", permanent: true });
    expect(production?.workers.map((w) => w.name)).toContain("cat-gallery");
    expect(production?.d1.map((d) => d.name)).toEqual(["cat-gallery"]);
    // List API reports num_tables: 0 for every database; the worker counts
    // real tables per database (mocked query returns c=3).
    expect(production?.d1[0].tables).toBe(3);
    expect(production?.r2Buckets).toEqual(["cat-gallery-originals"]);

    const featX = summary.branchGroups.find((g) => g.slug === "feat-x");
    expect(featX).toMatchObject({ kind: "branch", permanent: false });
    expect(featX?.prNumber).toBe(42);
    expect(featX?.label).toBe("feat/x");
    expect(featX?.workers).toEqual([
      { name: "cat-gallery-feat-x", url: "https://cat-gallery-feat-x.abc123.workers.dev" },
    ]);
    expect(featX?.d1.map((d) => d.name)).toEqual(["cat-gallery-feat-x"]);
    expect(featX?.r2Buckets).toEqual(["cat-gallery-feat-x", "cat-gallery-originals-feat-x"]);
    expect(featX?.pagesDeployments).toEqual([
      expect.objectContaining({ url: "https://pr-9.ilovecode33-ui.pages.dev" }),
    ]);
    // Production first, then the PR-matched branch group.
    expect(summary.branchGroups[0].slug).toBe("production");
  });

  it("omits table counts when per-database queries fail", async () => {
    mockFetch([
      ...GITHUB_ROUTES,
      ["/workers/scripts", { success: true, result: [] }],
      ["/workers/subdomain", { success: true, result: { subdomain: "abc123" } }],
      ["/d1/database/", { success: false, errors: [{ message: "query failed" }] }],
      [
        "/d1/database",
        { success: true, result: [{ uuid: "u1", name: "cat-gallery", created_at: "2026-01-01" }] },
      ],
      ["/r2/buckets", { success: true, result: { buckets: [] } }],
      ["/pages/projects", { success: true, result: [] }],
    ]);
    const worker = await loadWorker();
    const summary = (await (
      await worker.default.fetch(
        new Request("http://localhost/api/summary"),
        envWith({ CF_API_TOKEN: "test-token", CF_ACCOUNT_ID: "acct" }),
      )
    ).json()) as Summary;
    const production = summary.branchGroups.find((g) => g.slug === "production");
    expect(production?.d1).toHaveLength(1);
    expect(production?.d1[0].tables).toBeUndefined();
  });

  it("surfaces GitHub failures once, as githubError only", async () => {
    mockFetch([]);
    const worker = await loadWorker();
    const summary = (await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), envWith())
    ).json()) as Summary;
    expect(summary.pullRequests).toEqual([]);
    expect(summary.githubError).toContain("failed with 404");
    expect(summary.cloudflare.errors.join(" ")).not.toContain("github pulls");
  });

  it("serves /api/summary from the Cache API without calling GitHub", async () => {
    const cachedBody: Summary = {
      apiVersion: 1,
      generatedAt: "2026-01-01T00:00:00.000Z",
      production: [
        {
          appId: "cat-gallery",
          label: "Cat Gallery",
          kind: "worker",
          url: "https://cached.example/show",
          workflow: "deploy-cat-gallery.yml",
        },
      ],
      branchGroups: [],
      unknownWorkers: [],
      pullRequests: [],
      issues: [],
      insights: [],
      cloudflare: { configured: false, d1Count: 0, r2Count: 0, pagesCount: 0, errors: [] },
    };
    const match = vi.fn(async () =>
      Response.json(cachedBody, { headers: { "cache-control": "public, max-age=300" } }),
    );
    vi.stubGlobal("caches", { default: { match, put: vi.fn(async () => {}) } });
    const fetchSpy = mockFetch(GITHUB_ROUTES);
    const worker = await loadWorker();
    const summary = (await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), envWith())
    ).json()) as Summary;
    expect(summary).toMatchObject(cachedBody);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("bypasses the Cache API read when ?fresh=1 is present", async () => {
    const cachedBody = { generatedAt: "2026-01-01T00:00:00.000Z", fromCacheApi: true };
    vi.stubGlobal("caches", {
      default: {
        match: vi.fn(async () =>
          Response.json(cachedBody, { headers: { "cache-control": "public, max-age=300" } }),
        ),
        put: vi.fn(async () => {}),
      },
    });
    const fetchSpy = mockFetch(GITHUB_ROUTES);
    const worker = await loadWorker();
    const summary = (await (
      await worker.default.fetch(new Request("http://localhost/api/summary?fresh=1"), envWith())
    ).json()) as Summary;
    expect(summary.pullRequests).toHaveLength(1);
    expect(fetchSpy).toHaveBeenCalled();
  });

  it("revalidates GitHub responses with ETag after the summary cache expires", async () => {
    const seenIfNoneMatch: Array<string | null> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown, init?: RequestInit) => {
        const url = String(input instanceof Request ? input.url : input);
        const headers = new Headers(init?.headers);
        if (url.includes("/pulls?")) {
          seenIfNoneMatch.push(headers.get("if-none-match"));
          if (headers.get("if-none-match")) return new Response(null, { status: 304 });
          return jsonResponse(GITHUB_ROUTES[0][1], { headers: { etag: 'W/"abc"' } });
        }
        if (url.includes("/check-runs")) return jsonResponse(GITHUB_ROUTES[1][1]);
        return jsonResponse({}, { status: 404 });
      }),
    );
    const worker = await loadWorker();
    const env = envWith();
    const now = vi.spyOn(Date, "now");
    now.mockReturnValue(1_000_000);
    const first = (await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), env)
    ).json()) as Summary;
    expect(first.pullRequests).toHaveLength(1);
    now.mockReturnValue(1_000_000 + 300_001);
    const second = (await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), env)
    ).json()) as Summary;
    expect(second.pullRequests).toHaveLength(1);
    expect(seenIfNoneMatch).toEqual([null, 'W/"abc"']);
  });

  it("marks the shared-preview group permanent alongside production", async () => {
    mockFetch([
      ...GITHUB_ROUTES,
      [
        "/workers/scripts",
        {
          success: true,
          result: [
            { id: "cat-gallery" },
            { id: "cat-gallery-preview" },
            { id: "cat-gallery-feat-x" },
          ],
        },
      ],
      ["/workers/subdomain", { success: true, result: { subdomain: "abc123" } }],
      ["/d1/database", { success: true, result: [] }],
      ["/r2/buckets", { success: true, result: { buckets: [] } }],
      ["/pages/projects", { success: true, result: [] }],
    ]);
    const worker = await loadWorker();
    const summary = (await (
      await worker.default.fetch(
        new Request("http://localhost/api/summary"),
        envWith({ CF_API_TOKEN: "test-token", CF_ACCOUNT_ID: "acct" }),
      )
    ).json()) as Summary;
    expect(summary.branchGroups.find((g) => g.slug === "preview")).toMatchObject({
      kind: "shared-preview",
      permanent: true,
      label: "Shared preview",
    });
    expect(summary.branchGroups.find((g) => g.slug === "production")).toMatchObject({
      kind: "production",
      permanent: true,
    });
    expect(summary.branchGroups.find((g) => g.slug === "feat-x")).toMatchObject({
      kind: "branch",
      permanent: false,
    });
  });

  it("serves Markdown at /api/summary?format=md and via Accept negotiation (incl. root)", async () => {
    mockFetch(CF_ROUTES);
    const worker = await loadWorker();
    const env = envWith({ CF_API_TOKEN: "test-token", CF_ACCOUNT_ID: "acct" });

    const byParam = await worker.default.fetch(
      new Request("http://localhost/api/summary?format=md"),
      env,
    );
    expect(byParam.headers.get("content-type")).toContain("text/markdown");
    const md = await byParam.text();
    expect(md).toContain("# Dev Dashboard");
    expect(md).toContain("[Permanent]");

    const byAccept = await worker.default.fetch(
      new Request("http://localhost/", { headers: { accept: "text/markdown" } }),
      env,
    );
    expect(byAccept.headers.get("content-type")).toContain("text/markdown");
    expect(await byAccept.text()).toContain("## Open pull requests");

    const byJsonAccept = await worker.default.fetch(
      new Request("http://localhost/", { headers: { accept: "application/json" } }),
      env,
    );
    const rootJson = (await byJsonAccept.json()) as Summary;
    expect(rootJson.pullRequests).toHaveLength(1);
  });

  it("filters /api/summary and serves dedicated section endpoints", async () => {
    mockFetch(CF_ROUTES);
    const worker = await loadWorker();
    const env = envWith({ CF_API_TOKEN: "test-token", CF_ACCOUNT_ID: "acct" });

    const failing = (await (
      await worker.default.fetch(
        new Request("http://localhost/api/pull-requests?checks=failing"),
        env,
      )
    ).json()) as { pullRequests: unknown[] };
    expect(failing.pullRequests).toEqual([]);

    const sections = (await (
      await worker.default.fetch(
        new Request("http://localhost/api/summary?sections=production"),
        env,
      )
    ).json()) as Record<string, unknown>;
    expect(Object.keys(sections).sort()).toEqual(["apiVersion", "generatedAt", "production"]);

    const group = (await (
      await worker.default.fetch(new Request("http://localhost/api/groups/feat-x"), env)
    ).json()) as { group: { slug: string; permanent: boolean } };
    expect(group.group).toMatchObject({ slug: "feat-x", permanent: false });

    const badQuery = await worker.default.fetch(
      new Request("http://localhost/api/summary?checks=green"),
      env,
    );
    expect(badQuery.status).toBe(400);
    expect(((await badQuery.json()) as { error: { code: string } }).error.code).toBe(
      "invalid-query",
    );
  });

  it("returns structured 404s for unknown groups/endpoints and 405 for writes", async () => {
    mockFetch(CF_ROUTES);
    const worker = await loadWorker();
    const env = envWith({ CF_API_TOKEN: "test-token", CF_ACCOUNT_ID: "acct" });

    const missing = await worker.default.fetch(
      new Request("http://localhost/api/groups/nope"),
      env,
    );
    expect(missing.status).toBe(404);
    const missingBody = (await missing.json()) as { availableSlugs: string[] };
    expect(missingBody.availableSlugs).toContain("feat-x");

    const unknown = await worker.default.fetch(new Request("http://localhost/api/nope"), env);
    expect(unknown.status).toBe(404);
    expect(((await unknown.json()) as { error: { code: string } }).error.code).toBe(
      "endpoint-not-found",
    );

    const write = await worker.default.fetch(
      new Request("http://localhost/api/summary", { method: "POST" }),
      env,
    );
    expect(write.status).toBe(405);
    expect(write.headers.get("allow")).toContain("GET");
  });

  it("serves discovery documents (llms.txt, robots.txt, OpenAPI, health) with CORS", async () => {
    mockFetch([]);
    const worker = await loadWorker();
    const env = envWith();

    const llms = await worker.default.fetch(new Request("http://localhost/llms.txt"), env);
    expect(llms.headers.get("content-type")).toContain("text/markdown");
    expect(llms.headers.get("access-control-allow-origin")).toBe("*");
    expect(await llms.text()).toContain("/api/summary?format=md");

    const robots = await worker.default.fetch(new Request("http://localhost/robots.txt"), env);
    expect(await robots.text()).toContain("Allow: /");

    const openapi = (await (
      await worker.default.fetch(new Request("http://localhost/api/openapi.json"), env)
    ).json()) as { openapi: string; paths: Record<string, unknown> };
    expect(openapi.openapi).toBe("3.1.0");
    expect(Object.keys(openapi.paths)).toContain("/api/groups/{slug}");

    const health = (await (
      await worker.default.fetch(new Request("http://localhost/api/health"), env)
    ).json()) as { status: string };
    expect(health.status).toBe("ok");

    const preflight = await worker.default.fetch(
      new Request("http://localhost/api/summary", { method: "OPTIONS" }),
      env,
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("falls back to unauthenticated check-runs when the token lacks Checks permission", async () => {
    const issuesRoute = GITHUB_ROUTES.find(([needle]) => needle === "/issues?");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown, init?: RequestInit) => {
        const url = String(input instanceof Request ? input.url : input);
        if (url.includes("/pulls?")) return jsonResponse(GITHUB_ROUTES[0][1]);
        if (url.includes("/issues?")) return jsonResponse(issuesRoute?.[1] ?? []);
        if (url.includes("/check-runs")) {
          const authorization = new Headers(init?.headers).get("authorization");
          if (authorization) {
            return jsonResponse(
              { message: "Resource not accessible by personal access token" },
              { status: 403 },
            );
          }
          return jsonResponse(GITHUB_ROUTES[1][1]);
        }
        return jsonResponse({}, { status: 404 });
      }),
    );
    const worker = await loadWorker();
    const summary = (await (
      await worker.default.fetch(
        new Request("http://localhost/api/summary"),
        envWith({ GH_TOKEN: "fine-grained-pat-without-checks" }),
      )
    ).json()) as Summary;
    expect(summary.pullRequests).toHaveLength(1);
    expect(summary.pullRequests[0].checks).toBe("passing");
    expect(summary.githubError).toBeUndefined();
  });

  it("answers conditional GETs with 304 when If-None-Match matches", async () => {
    mockFetch(GITHUB_ROUTES);
    const worker = await loadWorker();
    const env = envWith();
    const first = await worker.default.fetch(new Request("http://localhost/api/summary"), env);
    const etag = first.headers.get("etag");
    expect(etag).toBeTruthy();
    expect(first.headers.get("link")).toContain("/api/openapi.json");
    const second = await worker.default.fetch(
      new Request("http://localhost/api/summary", { headers: { "if-none-match": etag! } }),
      env,
    );
    expect(second.status).toBe(304);
    expect(await second.text()).toBe("");
  });

  it("serves /api/issues with label/author filters and untriaged+stale insights", async () => {
    mockFetch([
      ...GITHUB_ROUTES.filter(([needle]) => needle !== "/issues?"),
      [
        "/issues?",
        [
          {
            number: 300,
            title: "Old untriaged todo",
            html_url: "https://github.com/ilovecode33/nice-details/issues/300",
            user: { login: "dev" },
            labels: [],
            assignees: [],
            comments: 0,
            created_at: "2020-01-01T00:00:00Z",
            updated_at: "2020-01-02T00:00:00Z",
          },
          {
            number: 301,
            title: "Fresh bug",
            html_url: "https://github.com/ilovecode33/nice-details/issues/301",
            user: { login: "ops" },
            labels: [{ name: "type:bug" }],
            assignees: [],
            comments: 1,
            created_at: "2026-01-01T00:00:00Z",
            updated_at: new Date().toISOString(),
          },
        ],
      ],
    ]);
    const worker = await loadWorker();
    const env = envWith();

    const all = (await (
      await worker.default.fetch(new Request("http://localhost/api/issues"), env)
    ).json()) as { issues: Array<{ number: number }> };
    expect(all.issues.map((i) => i.number)).toEqual([300, 301]);

    const chores = (await (
      await worker.default.fetch(new Request("http://localhost/api/issues?label=type:bug"), env)
    ).json()) as { issues: Array<{ number: number }> };
    expect(chores.issues.map((i) => i.number)).toEqual([301]);

    const summary = (await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), env)
    ).json()) as Summary;
    expect(summary.insights.map((i) => i.id)).toEqual(
      expect.arrayContaining(["untriaged-issues", "stale-issues"]),
    );
    expect(summary.insights.find((i) => i.id === "stale-issues")?.detail).toContain("#300");

    const md = await (
      await worker.default.fetch(new Request("http://localhost/api/summary?format=md"), env)
    ).text();
    expect(md).toContain("## Open issues");
    expect(md).toContain("Old untriaged todo");
  });

  it("degrades issues independently as issuesError when the issues fetch fails", async () => {
    // No /issues? route: the mock answers 404 for it, like a GitHub outage.
    mockFetch(GITHUB_ROUTES.filter(([needle]) => needle !== "/issues?"));
    const worker = await loadWorker();
    const summary = (await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), envWith())
    ).json()) as Summary;
    expect(summary.issues).toEqual([]);
    expect(summary.issuesError).toContain("failed with 404");
    expect(summary.pullRequests).toHaveLength(1);
    expect(summary.githubError).toBeUndefined();
  });
});
