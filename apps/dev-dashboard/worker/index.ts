import { createServerLogger } from "@ilovecode33/telemetry";
import type { BranchGroup, Insight, PullRequestSummary, Summary } from "./api-types";
import { classifyWorker, REGISTERED_APPS, slugForResourceName, slugifyBranch } from "./registry";

export interface Env {
  CF_API_TOKEN?: string;
  CF_ACCOUNT_ID?: string;
  /** Optional GitHub token; unauthenticated calls share the egress rate limit. */
  GH_TOKEN?: string;
  /** PostHog project key for server telemetry (secret); unset disables forwarding. */
  POSTHOG_KEY?: string;
  POSTHOG_HOST?: string;
  APP_ENV?: string;
  ASSETS: Fetcher;
}

function serverLogger(env: Env, host: string, waitUntil?: (p: Promise<unknown>) => void) {
  return createServerLogger({
    namespace: "dev-dashboard",
    apiKey: env.POSTHOG_KEY,
    host: env.POSTHOG_HOST,
    environment: env.APP_ENV,
    hostname: host,
    waitUntil,
  });
}

const GITHUB_REPO = "ilovecode33/nice-details";
const CACHE_TTL_MS = 300_000;
/** Observed account limit: preview provisioning starts failing at 10 D1 databases. */
const D1_DATABASE_LIMIT = 10;

interface GhPull {
  number: number;
  title: string;
  html_url: string;
  head: { ref: string; sha: string };
  base: { ref: string };
  user?: { login: string };
  updated_at: string;
}

const etagCache = new Map<string, { etag: string; body: unknown }>();

async function githubJson<T>(token: string | undefined, path: string): Promise<T> {
  const headers: Record<string, string> = {
    accept: "application/vnd.github+json",
    "user-agent": "dev-dashboard-worker",
  };
  const trimmed = token?.trim();
  if (trimmed) headers.authorization = `Bearer ${trimmed}`;
  const cached = etagCache.get(path);
  if (cached) headers["if-none-match"] = cached.etag;
  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}${path}`, { headers });
  if (response.status === 304 && cached) return cached.body as T;
  if (!response.ok) throw new Error(`GitHub ${path} failed with ${response.status}`);
  const body = (await response.json()) as T;
  const etag = response.headers.get("etag");
  if (etag) etagCache.set(path, { etag, body });
  return body;
}

async function fetchPullRequests(token: string | undefined): Promise<PullRequestSummary[]> {
  const pulls = await githubJson<GhPull[]>(token, "/pulls?state=open&per_page=100");
  return Promise.all(
    pulls.map(async (pr) => {
      let checks: PullRequestSummary["checks"] = "none";
      try {
        const runs = await githubJson<{
          total_count: number;
          check_runs: Array<{ status: string; conclusion: string | null }>;
        }>(token, `/commits/${pr.head.sha}/check-runs?per_page=100`);
        if (runs.total_count > 0) {
          const failed = runs.check_runs.some(
            (r) =>
              r.status === "completed" &&
              r.conclusion !== "success" &&
              r.conclusion !== "skipped" &&
              r.conclusion !== "neutral",
          );
          const pending = runs.check_runs.some((r) => r.status !== "completed");
          checks = failed ? "failing" : pending ? "pending" : "passing";
        }
      } catch {
        checks = "none";
      }
      return {
        number: pr.number,
        title: pr.title,
        url: pr.html_url,
        headRef: pr.head.ref,
        baseRef: pr.base.ref,
        author: pr.user?.login ?? "",
        updatedAt: pr.updated_at,
        checks,
      };
    }),
  );
}

async function cfJson<T>(
  env: Env,
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    method: init?.method,
    headers: {
      authorization: `Bearer ${env.CF_API_TOKEN}`,
      "content-type": "application/json",
    },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const body = (await response.json()) as {
    success: boolean;
    result: T;
    errors?: Array<{ message: string }>;
  };
  if (!response.ok || !body.success) {
    throw new Error(
      body.errors?.[0]?.message ?? `Cloudflare ${path} failed with ${response.status}`,
    );
  }
  return body.result;
}

interface CfWorkerScript {
  id: string;
}
interface CfD1Db {
  uuid: string;
  name: string;
  created_at?: string;
  num_tables?: number;
}
interface CfPagesProject {
  name: string;
  subdomain?: string;
  domains?: string[];
  canonical_domain?: string | null;
}
interface CfWorkerDomain {
  hostname: string;
  service: string;
}
interface CfPagesDeployment {
  url: string;
  environment?: string;
  created_on?: string;
  deployment_trigger?: { metadata?: { branch?: string } };
}

function emptyGroup(slug: string): BranchGroup {
  return { slug, label: slug, workers: [], d1: [], r2Buckets: [], pagesDeployments: [] };
}

/**
 * Derived observations that exist nowhere as documents: they only appear
 * when live GitHub state is joined against live Cloudflare resources and
 * the registry. This — not links to docs the repo already has — is the
 * dashboard's knowledge surface.
 */
function buildInsights(
  groups: BranchGroup[],
  pullRequests: PullRequestSummary[],
  cloudflare: Summary["cloudflare"],
): Insight[] {
  const insights: Insight[] = [];

  const failing = pullRequests.filter((pr) => pr.checks === "failing");
  if (failing.length > 0) {
    insights.push({
      tone: "warn",
      title: `${failing.length} open PR(s) with failing checks`,
      detail: failing.map((pr) => `#${pr.number}`).join(", "),
    });
  }

  if (cloudflare.configured) {
    if (cloudflare.d1Count >= D1_DATABASE_LIMIT - 1) {
      insights.push({
        tone: "warn",
        title: `D1 databases nearly full (${cloudflare.d1Count}/${D1_DATABASE_LIMIT})`,
        detail:
          "New preview databases will fail to provision at the account limit. " +
          "Merge PRs to trigger preview cleanup, or dispatch cleanup-preview.yml for a stale slug.",
      });
    }
    const orphans = groups.filter(
      (g) => g.slug !== "production" && g.slug !== "preview" && !g.prNumber,
    );
    if (orphans.length > 0) {
      insights.push({
        tone: "warn",
        title: `${orphans.length} orphaned preview group(s)`,
        detail:
          orphans.map((g) => g.slug).join(", ") +
          " — resources exist but no open PR matches; candidates for cleanup-preview dispatch.",
      });
    }
    const groupSlugs = new Set(groups.map((g) => g.slug));
    const withoutPreview = pullRequests.filter((pr) => !groupSlugs.has(slugifyBranch(pr.headRef)));
    if (withoutPreview.length > 0) {
      insights.push({
        tone: "info",
        title: `${withoutPreview.length} open PR(s) without preview resources`,
        detail:
          withoutPreview.map((pr) => `#${pr.number}`).join(", ") +
          " — preview skipped as unaffected, still deploying, or failed; check the PR's preview workflow run.",
      });
    }
    const previewedAppIds = new Set(
      groups.flatMap((g) => [
        ...g.workers.map((w) => {
          const classified = classifyWorker(w.name);
          return "app" in classified ? classified.app.id : undefined;
        }),
        ...g.pagesDeployments.map(
          (p) => REGISTERED_APPS.find((a) => a.pagesProject === p.project)?.id,
        ),
      ]),
    );
    const neverPreviewed = REGISTERED_APPS.filter((app) => !previewedAppIds.has(app.id));
    if (neverPreviewed.length > 0 && groups.length > 0) {
      insights.push({
        tone: "info",
        title: `${neverPreviewed.length} registered app(s) have no active preview`,
        detail: neverPreviewed.map((a) => a.label).join(", "),
      });
    }
  }

  return insights;
}

async function buildSummary(env: Env): Promise<Summary> {
  const cfErrors: string[] = [];
  const cfSection = async <T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch (err) {
      cfErrors.push(`${label}: ${(err as Error).message}`);
      return fallback;
    }
  };

  let pullRequests: PullRequestSummary[] = [];
  let githubError: string | undefined;
  try {
    pullRequests = await fetchPullRequests(env.GH_TOKEN);
  } catch (err) {
    githubError = (err as Error).message;
    serverLogger(env, "api.github.com").error("github pulls summary failed", err);
  }

  const cloudflare: Summary["cloudflare"] = {
    configured: Boolean(env.CF_API_TOKEN && env.CF_ACCOUNT_ID),
    d1Count: 0,
    r2Count: 0,
    pagesCount: 0,
    errors: [],
  };
  let pagesProjects: CfPagesProject[] = [];
  let workerDomains: CfWorkerDomain[] = [];
  let workersSubdomain: string | undefined;

  const groups = new Map<string, BranchGroup>();
  const groupFor = (slug: string): BranchGroup => {
    let group = groups.get(slug);
    if (!group) {
      group = emptyGroup(slug);
      groups.set(slug, group);
    }
    return group;
  };
  const unknownWorkers: string[] = [];

  if (cloudflare.configured) {
    const account = env.CF_ACCOUNT_ID!;
    const [scripts, subdomainResult] = await Promise.all([
      cfSection(
        "workers list",
        () => cfJson<CfWorkerScript[]>(env, `/accounts/${account}/workers/scripts`),
        [] as CfWorkerScript[],
      ),
      cfSection(
        "workers subdomain",
        () => cfJson<{ subdomain: string }>(env, `/accounts/${account}/workers/subdomain`),
        null,
      ),
    ]);
    const subdomain = subdomainResult?.subdomain;
    workersSubdomain = subdomain;
    cloudflare.workersTotal = scripts.length;
    workerDomains = await cfSection(
      "workers domains",
      () => cfJson<CfWorkerDomain[]>(env, `/accounts/${account}/workers/domains`),
      [] as CfWorkerDomain[],
    );
    for (const script of scripts) {
      if (classifyWorker(script.id).kind === "unknown") {
        unknownWorkers.push(script.id);
        continue;
      }
      groupFor(slugForResourceName(script.id)).workers.push({
        name: script.id,
        url: subdomain ? `https://${script.id}.${subdomain}.workers.dev` : undefined,
      });
    }

    const dbs = await cfSection(
      "d1 list",
      () => cfJson<CfD1Db[]>(env, `/accounts/${account}/d1/database?per_page=100`),
      [] as CfD1Db[],
    );
    cloudflare.d1Count = dbs.length;
    // The D1 list API reports num_tables: 0 for every database (verified
    // against production), so count real tables per database instead.
    const enrichedDbs = await Promise.all(
      dbs.map(async (db) => {
        let tables: number | undefined;
        try {
          const rows = await cfJson<Array<{ results?: Array<{ c: number }> }>>(
            env,
            `/accounts/${account}/d1/database/${db.uuid}/query`,
            {
              method: "POST",
              body: {
                sql: "SELECT COUNT(*) AS c FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
              },
            },
          );
          tables = rows[0]?.results?.[0]?.c;
        } catch {
          tables = undefined;
        }
        return { ...db, tables };
      }),
    );
    for (const db of enrichedDbs) {
      groupFor(slugForResourceName(db.name)).d1.push({
        name: db.name,
        createdAt: db.created_at,
        tables: db.tables,
      });
    }

    const buckets = await cfSection(
      "r2 buckets",
      async () =>
        (
          await cfJson<{ buckets: Array<{ name: string }> }>(env, `/accounts/${account}/r2/buckets`)
        ).buckets.map((b) => b.name),
      [] as string[],
    );
    cloudflare.r2Count = buckets.length;
    for (const bucket of buckets) {
      groupFor(slugForResourceName(bucket)).r2Buckets.push(bucket);
    }

    const projects = await cfSection(
      "pages projects",
      () => cfJson<CfPagesProject[]>(env, `/accounts/${account}/pages/projects`),
      [] as CfPagesProject[],
    );
    pagesProjects = projects;
    cloudflare.pagesCount = projects.length;
    for (const project of projects) {
      const deployments = await cfSection(
        `pages deployments ${project.name}`,
        () =>
          cfJson<CfPagesDeployment[]>(
            env,
            `/accounts/${account}/pages/projects/${project.name}/deployments?per_page=5`,
          ),
        [] as CfPagesDeployment[],
      );
      const latestPreview = deployments.find((d) => d.environment === "preview");
      if (!latestPreview) continue;
      const branch = latestPreview.deployment_trigger?.metadata?.branch;
      const slug = branch ? slugifyBranch(branch) : "preview";
      groupFor(slug).pagesDeployments.push({
        project: project.name,
        url: latestPreview.url,
        branch,
      });
    }
    cloudflare.errors = cfErrors;
  } else {
    cloudflare.error =
      "Cloudflare API token not configured on this deployment (set CF_API_TOKEN / CF_ACCOUNT_ID secrets).";
  }

  // Attach open PRs to their branch groups and label every group.
  for (const group of groups.values()) {
    if (group.slug === "production") {
      group.label = "Production";
    } else if (group.slug === "preview") {
      group.label = "Shared preview";
    } else {
      const pr = pullRequests.find((p) => slugifyBranch(p.headRef) === group.slug);
      if (pr) {
        group.prNumber = pr.number;
        group.prUrl = pr.url;
        group.label = pr.headRef;
      }
    }
  }
  const branchGroups = [...groups.values()].sort((a, b) => {
    const rank = (g: BranchGroup) =>
      g.slug === "production" ? 0 : g.slug === "preview" ? 1 : g.prNumber ? 2 : 3;
    const byRank = rank(a) - rank(b);
    if (byRank !== 0) return byRank;
    if (a.prNumber && b.prNumber) return b.prNumber - a.prNumber;
    return a.slug.localeCompare(b.slug);
  });

  // Production URLs are derived live so the table stays complete: registry
  // override (deep links like cat-gallery's /show) wins, then the Worker's
  // custom domain, then the Pages canonical/custom domain, then the
  // platform subdomain.
  const domainByService = new Map(workerDomains.map((d) => [d.service, d.hostname]));
  const prodUrlFor = (app: (typeof REGISTERED_APPS)[number]): string | undefined => {
    if (app.prodUrl) return app.prodUrl;
    if (app.kind === "pages") {
      const project = pagesProjects.find((p) => p.name === app.pagesProject);
      const custom = project?.domains?.find((d) => !d.endsWith(".pages.dev"));
      const host = project?.canonical_domain ?? custom ?? project?.subdomain;
      return host ? `https://${host}` : undefined;
    }
    const custom = app.workerBase ? domainByService.get(app.workerBase) : undefined;
    if (custom) return `https://${custom}`;
    return app.workerBase && workersSubdomain
      ? `https://${app.workerBase}.${workersSubdomain}.workers.dev`
      : undefined;
  };

  return {
    generatedAt: new Date().toISOString(),
    production: REGISTERED_APPS.map((app) => ({
      appId: app.id,
      label: app.label,
      kind: app.kind,
      url: prodUrlFor(app),
      workflow: app.workflow,
    })),
    branchGroups,
    unknownWorkers,
    pullRequests,
    insights: buildInsights(branchGroups, pullRequests, cloudflare),
    githubError,
    cloudflare,
  };
}

let cache: { at: number; data: Summary } | null = null;

async function getSummary(env: Env): Promise<Summary> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_TTL_MS) return cache.data;
  const data = await buildSummary(env);
  cache = { at: now, data };
  return data;
}

export default {
  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/healthz") return new Response("ok");
    if (url.pathname === "/api/summary") {
      // Cross-isolate cache layer: the in-module cache dies with each
      // isolate, and cold isolates re-hitting the unauthenticated GitHub
      // API from shared Cloudflare egress IPs is what produced chronic
      // 403s. The Cache API persists the built summary per colo for the
      // same 5-minute window, so GitHub is called at most once per colo
      // per window (plus ETag revalidation after expiry).
      const cacheApi = typeof caches !== "undefined" ? caches.default : undefined;
      const cacheKey = new Request(`${url.origin}/api/summary`);
      if (cacheApi && !url.searchParams.has("fresh")) {
        const hit = await cacheApi.match(cacheKey);
        if (hit) return hit;
      }
      const data = await getSummary(env).catch((err) => {
        cache = null;
        serverLogger(env, url.hostname, ctx ? (p) => ctx.waitUntil(p) : undefined).error(
          "summary build failed",
          err,
        );
        throw err;
      });
      const response = Response.json(data, {
        headers: { "cache-control": "public, max-age=60" },
      });
      if (cacheApi) {
        const stored = new Response(JSON.stringify(data), {
          headers: {
            "content-type": "application/json",
            "cache-control": `public, max-age=${CACHE_TTL_MS / 1000}`,
          },
        });
        await cacheApi.put(cacheKey, stored);
      }
      return response;
    }
    return env.ASSETS.fetch(request);
  },
};
