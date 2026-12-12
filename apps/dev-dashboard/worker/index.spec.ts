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
      },
    ],
  ],
  ["/check-runs", { total_count: 1, check_runs: [{ status: "completed", conclusion: "success" }] }],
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
    expect(summary.production).toHaveLength(REGISTERED_APPS.length);
    expect(summary.pullRequests).toHaveLength(1);
    expect(summary.pullRequests[0].checks).toBe("passing");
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
    expect(production?.workers.map((w) => w.name)).toContain("cat-gallery");
    expect(production?.d1.map((d) => d.name)).toEqual(["cat-gallery"]);
    // List API reports num_tables: 0 for every database; the worker counts
    // real tables per database (mocked query returns c=3).
    expect(production?.d1[0].tables).toBe(3);
    expect(production?.r2Buckets).toEqual(["cat-gallery-originals"]);

    const featX = summary.branchGroups.find((g) => g.slug === "feat-x");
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
    const cachedBody = { generatedAt: "2026-01-01T00:00:00.000Z", fromCacheApi: true };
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
});
