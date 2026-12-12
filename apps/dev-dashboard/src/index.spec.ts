import { afterEach, describe, expect, it, vi } from "vitest";
import { REGISTERED_APPS } from "./registry";

type WorkerModule = typeof import("./index");

async function loadWorker(): Promise<WorkerModule> {
  vi.resetModules();
  return import("./index");
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function mockFetch(routes: Array<[string, unknown]>) {
  const impl = vi.fn(async (input: unknown) => {
    const url = String(input instanceof Request ? input.url : input);
    for (const [needle, body] of routes) {
      if (url.includes(needle)) return jsonResponse(body);
    }
    return jsonResponse({ success: false, errors: [{ message: `unexpected ${url}` }] }, 404);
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
  [
    "/d1/database",
    {
      success: true,
      result: [{ name: "cat-gallery", created_at: "2026-01-01", num_tables: 2, file_size: 2048 }],
    },
  ],
  ["/r2/buckets", { success: true, result: { buckets: [{ name: "cat-gallery" }] } }],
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
});

describe("dev-dashboard worker", () => {
  it("serves the dashboard page and health check", async () => {
    mockFetch([]);
    const worker = await loadWorker();
    const page = await worker.default.fetch(new Request("http://localhost/"), {});
    expect(page.status).toBe(200);
    expect(await page.text()).toContain("Dev Dashboard");
    const health = await worker.default.fetch(new Request("http://localhost/healthz"), {});
    expect(await health.text()).toBe("ok");
  });

  it("aggregates GitHub PRs and degrades Cloudflare when unconfigured", async () => {
    mockFetch(GITHUB_ROUTES);
    const worker = await loadWorker();
    const summary = await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), {})
    ).json();
    expect(summary.production).toHaveLength(REGISTERED_APPS.length);
    expect(summary.pullRequests).toHaveLength(1);
    expect(summary.pullRequests[0].checks).toBe("passing");
    expect(summary.cloudflare.configured).toBe(false);
    expect(summary.knowledge.length).toBeGreaterThan(0);
  });

  it("classifies Cloudflare workers/pages into previews and inventory", async () => {
    mockFetch(CF_ROUTES);
    const worker = await loadWorker();
    const summary = await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), {
        CF_API_TOKEN: "test-token",
        CF_ACCOUNT_ID: "acct",
      })
    ).json();
    expect(summary.cloudflare.configured).toBe(true);
    expect(summary.cloudflare.workersTotal).toBe(3);
    expect(summary.unknownWorkers).toEqual(["mystery-worker"]);
    expect(summary.previews).toContainEqual(
      expect.objectContaining({
        slug: "feat-x",
        url: "https://cat-gallery-feat-x.abc123.workers.dev",
      }),
    );
    expect(summary.previews).toContainEqual(
      expect.objectContaining({ slug: "feat/x", url: "https://pr-9.ilovecode33-ui.pages.dev" }),
    );
    expect(summary.cloudflare.d1).toHaveLength(1);
    expect(summary.cloudflare.pages[0].latestPreview.url).toBe(
      "https://pr-9.ilovecode33-ui.pages.dev",
    );
  });

  it("surfaces GitHub failures as a section error instead of failing the page", async () => {
    mockFetch([]);
    const worker = await loadWorker();
    const summary = await (
      await worker.default.fetch(new Request("http://localhost/api/summary"), {})
    ).json();
    expect(summary.pullRequests).toEqual([]);
    expect(summary.githubError).toContain("failed with 404");
  });
});
