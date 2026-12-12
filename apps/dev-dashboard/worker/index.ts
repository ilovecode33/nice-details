import { createServerLogger } from "@ilovecode33/telemetry";
import type {
  BranchGroup,
  BranchGroupKind,
  Insight,
  IssueSummary,
  PullRequestSummary,
  Summary,
} from "./api-types";
import { LLMS_TXT, ROBOTS_TXT } from "./discovery";
import { bodyResponse, CORS_HEADERS, errorEnvelope, jsonBodyResponse } from "./http";
import { renderSummaryMarkdown } from "./markdown";
import { OPENAPI_SPEC } from "./openapi";
import {
  API_ENDPOINTS,
  negotiateRootFormat,
  normalizeSummary,
  QueryError,
  queryGroup,
  querySummary,
  resolveFormat,
  type OutputFormat,
  type QueryResult,
} from "./query";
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
  /** PR description; the list-pulls API returns it (null when empty). */
  body?: string | null;
}

/**
 * Issue numbers a PR body links to via `Refs`/`Closes`/`Fixes`/`Resolves #<n>`
 * (case-insensitive). Sorted ascending and deduped so the API/UI/Markdown
 * projections are deterministic.
 */
function parseLinkedIssueNumbers(body: string | null | undefined): number[] {
  if (!body) return [];
  const numbers = new Set<number>();
  for (const match of body.matchAll(/(?:refs?|closes?|fixes?|resolves?)\s+#(\d+)/gi)) {
    const n = Number(match[1]);
    if (Number.isInteger(n) && n > 0) numbers.add(n);
  }
  return [...numbers].sort((a, b) => a - b);
}

/**
 * Reverse of `parseLinkedIssueNumbers`: each open issue gains the numbers of
 * the open PRs that reference it. PR-only references to numbers with no open
 * issue stay on the PR side only.
 */
function linkIssuesToPrs(
  pullRequests: PullRequestSummary[],
  issues: IssueSummary[],
): IssueSummary[] {
  const prsByIssue = new Map<number, Set<number>>();
  for (const pr of pullRequests) {
    for (const issueNumber of pr.linkedIssueNumbers ?? []) {
      const prs = prsByIssue.get(issueNumber) ?? new Set<number>();
      prs.add(pr.number);
      prsByIssue.set(issueNumber, prs);
    }
  }
  return issues.map((issue) => ({
    ...issue,
    linkedPrNumbers: [...(prsByIssue.get(issue.number) ?? [])].sort((a, b) => a - b),
  }));
}

interface GhIssue {
  number: number;
  title: string;
  html_url: string;
  user?: { login: string };
  labels?: Array<{ name: string } | string>;
  assignees?: Array<{ login: string }>;
  comments?: number;
  created_at: string;
  updated_at: string;
  /** Present on issues-API entries that are actually pull requests. */
  pull_request?: unknown;
}

const etagCache = new Map<string, { etag: string; body: unknown }>();

async function githubJson<T>(token: string | undefined, path: string): Promise<T> {
  const headers: Record<string, string> = {
    accept: "application/vnd.github+json",
    "user-agent": "dev-dashboard-worker",
  };
  const trimmed = token?.trim();
  if (trimmed) headers.authorization = `Bearer ${trimmed}`;
  // Authenticated and anonymous responses for the same path are cached
  // separately: the check-runs fallback below mixes both for one endpoint.
  const cacheKey = `${trimmed ? "auth" : "anon"}:${path}`;
  const cached = etagCache.get(cacheKey);
  if (cached) headers["if-none-match"] = cached.etag;
  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}${path}`, { headers });
  if (response.status === 304 && cached) return cached.body as T;
  if (!response.ok) throw new Error(`GitHub ${path} failed with ${response.status}`);
  const body = (await response.json()) as T;
  const etag = response.headers.get("etag");
  if (etag) etagCache.set(cacheKey, { etag, body });
  return body;
}

interface GhCheckRuns {
  total_count: number;
  check_runs: Array<{ status: string; conclusion: string | null }>;
}

/**
 * Check-runs with an anonymous fallback: fine-grained PATs have no `Checks`
 * repository permission (that permission exists only for GitHub Apps), so a
 * least-privilege dashboard PAT gets a 403 here despite the repo being
 * public. Retry without the token — public check-runs answer
 * unauthenticated — while the pulls/issues calls keep using the token.
 */
async function fetchCheckRuns(token: string | undefined, sha: string): Promise<GhCheckRuns> {
  const path = `/commits/${sha}/check-runs?per_page=100`;
  try {
    return await githubJson<GhCheckRuns>(token, path);
  } catch {
    return await githubJson<GhCheckRuns>(undefined, path);
  }
}

async function fetchPullRequests(token: string | undefined): Promise<PullRequestSummary[]> {
  const pulls = await githubJson<GhPull[]>(token, "/pulls?state=open&per_page=100");
  return Promise.all(
    pulls.map(async (pr) => {
      let checks: PullRequestSummary["checks"] = "none";
      try {
        const runs = await fetchCheckRuns(token, pr.head.sha);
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
        linkedIssueNumbers: parseLinkedIssueNumbers(pr.body),
      };
    }),
  );
}

/**
 * Open issues = the repo's work queue (requirements/todos/bugs). The GitHub
 * issues API also returns pull requests; those carry `pull_request` and are
 * filtered out here so consumers never need to know.
 */
async function fetchIssues(token: string | undefined): Promise<IssueSummary[]> {
  const issues = await githubJson<GhIssue[]>(
    token,
    "/issues?state=open&per_page=100&sort=updated&direction=desc",
  );
  return issues
    .filter((issue) => !issue.pull_request)
    .map((issue) => ({
      number: issue.number,
      title: issue.title,
      url: issue.html_url,
      author: issue.user?.login ?? "",
      labels: (issue.labels ?? []).map((label) => (typeof label === "string" ? label : label.name)),
      assignees: (issue.assignees ?? []).map((a) => a.login),
      comments: issue.comments ?? 0,
      createdAt: issue.created_at,
      updatedAt: issue.updated_at,
      // Filled in buildSummary once the parallel PR fetch lands (the reverse
      // of each PR's linkedIssueNumbers); fetches stay independent.
      linkedPrNumbers: [],
    }));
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

function groupKindOf(slug: string): BranchGroupKind {
  if (slug === "production") return "production";
  if (slug === "preview") return "shared-preview";
  return "branch";
}

function emptyGroup(slug: string): BranchGroup {
  const kind = groupKindOf(slug);
  return {
    slug,
    label: slug,
    kind,
    // Production and shared-preview surfaces exist independently of any PR
    // (and are never cleanup targets); branch groups are ephemeral previews.
    permanent: kind !== "branch",
    workers: [],
    d1: [],
    r2Buckets: [],
    pagesDeployments: [],
  };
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
  issues: IssueSummary[],
  cloudflare: Summary["cloudflare"],
): Insight[] {
  const insights: Insight[] = [];

  const failing = pullRequests.filter((pr) => pr.checks === "failing");
  if (failing.length > 0) {
    insights.push({
      id: "failing-checks",
      tone: "warn",
      title: `${failing.length} open PR(s) with failing checks`,
      detail: failing.map((pr) => `#${pr.number}`).join(", "),
    });
  }

  // Issue-queue hygiene (issues are the work queue; see the issues workflow
  // in packages/ai-rules): untriaged items need type labels, stale items need
  // a decision (work on, reprioritize, or close).
  const untriaged = issues.filter((issue) => issue.labels.length === 0);
  if (untriaged.length > 0) {
    insights.push({
      id: "untriaged-issues",
      tone: "info",
      title: `${untriaged.length} open issue(s) without labels`,
      detail:
        untriaged.map((issue) => `#${issue.number}`).join(", ") +
        " — triage with a type:* label so the queue stays filterable.",
    });
  }
  const staleBefore = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const stale = issues.filter((issue) => {
    const updated = Date.parse(issue.updatedAt);
    return Number.isFinite(updated) && updated < staleBefore;
  });
  if (stale.length > 0) {
    insights.push({
      id: "stale-issues",
      tone: "warn",
      title: `${stale.length} open issue(s) not updated in 30+ days`,
      detail:
        stale.map((issue) => `#${issue.number}`).join(", ") +
        " — work on, reprioritize, or close them so the queue stays trustworthy.",
    });
  }

  if (cloudflare.configured) {
    if (cloudflare.d1Count >= D1_DATABASE_LIMIT - 1) {
      insights.push({
        id: "d1-quota-pressure",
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
        id: "orphaned-preview-groups",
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
        id: "prs-without-preview",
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
        id: "apps-without-active-preview",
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
  // GitHub and Cloudflare are independent: start the PR fetch now and await
  // it after the Cloudflare inventory, so a cold build is bounded by the
  // slower side instead of their sum (measured ~7s sequential -> ~half that).
  const pullRequestsDone = (async () => {
    try {
      pullRequests = await fetchPullRequests(env.GH_TOKEN);
    } catch (err) {
      githubError = (err as Error).message;
      serverLogger(env, "api.github.com").error("github pulls summary failed", err);
    }
  })();
  let issues: IssueSummary[] = [];
  let issuesError: string | undefined;
  const issuesDone = (async () => {
    try {
      issues = await fetchIssues(env.GH_TOKEN);
    } catch (err) {
      issuesError = (err as Error).message;
      serverLogger(env, "api.github.com").error("github issues summary failed", err);
    }
  })();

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
    // All independent Cloudflare lists in parallel; the grouping loops
    // below run afterwards in their original order, so output ordering is
    // unchanged (only error-string order can vary).
    const [scripts, subdomainResult, domains, dbs, bucketNames, projects] = await Promise.all([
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
      cfSection(
        "workers domains",
        () => cfJson<CfWorkerDomain[]>(env, `/accounts/${account}/workers/domains`),
        [] as CfWorkerDomain[],
      ),
      cfSection(
        "d1 list",
        () => cfJson<CfD1Db[]>(env, `/accounts/${account}/d1/database?per_page=100`),
        [] as CfD1Db[],
      ),
      cfSection(
        "r2 buckets",
        async () =>
          (
            await cfJson<{ buckets: Array<{ name: string }> }>(
              env,
              `/accounts/${account}/r2/buckets`,
            )
          ).buckets.map((b) => b.name),
        [] as string[],
      ),
      cfSection(
        "pages projects",
        () => cfJson<CfPagesProject[]>(env, `/accounts/${account}/pages/projects`),
        [] as CfPagesProject[],
      ),
    ]);
    const subdomain = subdomainResult?.subdomain;
    workersSubdomain = subdomain;
    cloudflare.workersTotal = scripts.length;
    workerDomains = domains;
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

    cloudflare.r2Count = bucketNames.length;
    for (const bucket of bucketNames) {
      groupFor(slugForResourceName(bucket)).r2Buckets.push(bucket);
    }

    pagesProjects = projects;
    cloudflare.pagesCount = projects.length;
    const deploymentsByProject = await Promise.all(
      projects.map((project) =>
        cfSection(
          `pages deployments ${project.name}`,
          () =>
            cfJson<CfPagesDeployment[]>(
              env,
              `/accounts/${account}/pages/projects/${project.name}/deployments?per_page=5`,
            ),
          [] as CfPagesDeployment[],
        ),
      ),
    );
    projects.forEach((project, index) => {
      const latestPreview = deploymentsByProject[index].find((d) => d.environment === "preview");
      if (!latestPreview) return;
      const branch = latestPreview.deployment_trigger?.metadata?.branch;
      const slug = branch ? slugifyBranch(branch) : "preview";
      groupFor(slug).pagesDeployments.push({
        project: project.name,
        url: latestPreview.url,
        branch,
      });
    });
    cloudflare.errors = cfErrors;
  } else {
    cloudflare.error =
      "Cloudflare API token not configured on this deployment (set CF_API_TOKEN / CF_ACCOUNT_ID secrets).";
  }

  await Promise.all([pullRequestsDone, issuesDone]);

  // Both GitHub fetches have landed: derive each issue's linked PRs from the
  // PR bodies' references (issues present in the list only).
  issues = linkIssuesToPrs(pullRequests, issues);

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
    apiVersion: 1,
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
    issues,
    insights: buildInsights(branchGroups, pullRequests, issues, cloudflare),
    githubError,
    issuesError,
    cloudflare,
  };
}

let cache: { at: number; data: Summary } | null = null;

async function getSummary(env: Env, fresh = false): Promise<Summary> {
  const now = Date.now();
  if (!fresh && cache && now - cache.at < CACHE_TTL_MS) return cache.data;
  const data = await buildSummary(env);
  cache = { at: now, data };
  return data;
}

/**
 * Load the canonical full Summary through the two cache layers. The Cache
 * API layer persists per colo: the in-module cache dies with each isolate,
 * and cold isolates re-hitting the unauthenticated GitHub API from shared
 * Cloudflare egress IPs is what produced chronic 403s. GitHub is therefore
 * called at most once per colo per 5-minute window (plus ETag revalidation
 * after expiry). ?fresh=1 bypasses both layers and rebuilds.
 */
async function loadSummary(env: Env, url: URL, ctx?: ExecutionContext): Promise<Summary> {
  const fresh = url.searchParams.has("fresh");
  const cacheApi = typeof caches !== "undefined" ? caches.default : undefined;
  const cacheKey = new Request(`${url.origin}/api/summary`);
  if (cacheApi && !fresh) {
    try {
      const hit = await cacheApi.match(cacheKey);
      if (hit) return normalizeSummary(await hit.json());
    } catch {
      // A corrupt cache entry must never break the dashboard: rebuild below.
    }
  }
  const data = await getSummary(env, fresh).catch((err) => {
    cache = null;
    serverLogger(env, url.hostname, ctx ? (p) => ctx.waitUntil(p) : undefined).error(
      "summary build failed",
      err,
    );
    throw err;
  });
  if (cacheApi) {
    try {
      await cacheApi.put(
        cacheKey,
        new Response(JSON.stringify(data), {
          headers: {
            "content-type": "application/json",
            "cache-control": `public, max-age=${CACHE_TTL_MS / 1000}`,
          },
        }),
      );
    } catch {
      // Cache writes are best-effort; the in-module cache still applies.
    }
  }
  return normalizeSummary(data);
}

function discoveryLinkHeader(origin: string): string {
  return [
    `<${origin}/api/openapi.json>; rel="service-desc"; type="application/json"`,
    `<${origin}/llms.txt>; rel="describedby"; type="text/markdown"`,
    `<${origin}/api/summary?format=md>; rel="alternate"; type="text/markdown"`,
    `<${origin}/api/summary>; rel="alternate"; type="application/json"`,
  ].join(", ");
}

function formatResponse(
  request: Request,
  url: URL,
  result: QueryResult,
  format: OutputFormat,
): Response {
  const headers: Record<string, string> = {
    "cache-control": "public, max-age=60",
    vary: "Accept",
    link: discoveryLinkHeader(url.origin),
  };
  if (format === "json") return jsonBodyResponse(result.payload, { request, headers });
  return bodyResponse(renderSummaryMarkdown(result.view), {
    request,
    contentType:
      format === "markdown" ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8",
    headers,
  });
}

function errorResponse(
  request: Request,
  url: URL,
  status: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>,
  headers?: Record<string, string>,
): Response {
  let format: OutputFormat = "json";
  try {
    format = resolveFormat(url, request.headers.get("accept"));
  } catch {
    format = "json";
  }
  if (format !== "json") {
    return bodyResponse(`# Error ${status} (${code})\n\n${message}\n`, {
      request,
      status,
      contentType:
        format === "markdown" ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8",
      headers: { "cache-control": "no-store", ...headers },
    });
  }
  return jsonBodyResponse(errorEnvelope(code, message, extra), {
    request,
    status,
    headers: { "cache-control": "no-store", ...headers },
  });
}

async function handleSummaryRequest(
  request: Request,
  env: Env,
  ctx: ExecutionContext | undefined,
  url: URL,
  options: { forcedSections?: Parameters<typeof querySummary>[2]; groupSlug?: string },
): Promise<Response> {
  let format: OutputFormat;
  try {
    format = resolveFormat(url, request.headers.get("accept"));
  } catch (err) {
    return errorResponse(request, url, 400, "invalid-query", (err as Error).message);
  }
  let summary: Summary;
  try {
    summary = await loadSummary(env, url, ctx);
  } catch {
    return errorResponse(
      request,
      url,
      500,
      "summary-build-failed",
      "Failed to build the dashboard summary. Upstream sections degrade independently; retry shortly or check /api/health.",
      { endpoints: API_ENDPOINTS },
    );
  }
  if (options.groupSlug !== undefined) {
    const result = queryGroup(summary, options.groupSlug);
    if (!result) {
      return errorResponse(
        request,
        url,
        404,
        "group-not-found",
        `No branch group with slug "${options.groupSlug}".`,
        {
          slug: options.groupSlug,
          availableSlugs: summary.branchGroups.map((g) => g.slug),
          endpoints: API_ENDPOINTS,
        },
      );
    }
    return formatResponse(request, url, result, format);
  }
  try {
    return formatResponse(request, url, querySummary(summary, url, options.forcedSections), format);
  } catch (err) {
    if (err instanceof QueryError) return errorResponse(request, url, 400, err.code, err.message);
    throw err;
  }
}

export default {
  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    if (pathname === "/healthz") return new Response("ok");

    const isApi = pathname.startsWith("/api/");
    const isStatic = pathname === "/llms.txt" || pathname === "/robots.txt";
    if (request.method === "OPTIONS" && (isApi || isStatic || pathname === "/")) {
      return new Response(null, {
        status: 204,
        headers: { ...CORS_HEADERS, "access-control-max-age": "86400" },
      });
    }

    const isRead = request.method === "GET" || request.method === "HEAD";
    const longCache = { "cache-control": "public, max-age=3600" };
    if (isRead && pathname === "/robots.txt") {
      return bodyResponse(ROBOTS_TXT, {
        request,
        contentType: "text/plain; charset=utf-8",
        headers: longCache,
      });
    }
    if (isRead && pathname === "/llms.txt") {
      return bodyResponse(LLMS_TXT, {
        request,
        contentType: "text/markdown; charset=utf-8",
        headers: longCache,
      });
    }
    if (isRead && pathname === "/api/openapi.json") {
      return jsonBodyResponse(OPENAPI_SPEC, { request, headers: longCache });
    }
    if (isRead && pathname === "/api/health") {
      return jsonBodyResponse(
        { status: "ok", service: "dev-dashboard", timestamp: new Date().toISOString() },
        { request, headers: { "cache-control": "no-store" } },
      );
    }

    if (isApi) {
      if (!isRead) {
        return errorResponse(
          request,
          url,
          405,
          "method-not-allowed",
          "This API is read-only: use GET.",
          { endpoints: API_ENDPOINTS },
          { allow: "GET, HEAD, OPTIONS" },
        );
      }
      if (pathname === "/api/summary") return handleSummaryRequest(request, env, ctx, url, {});
      if (pathname === "/api/pull-requests") {
        return handleSummaryRequest(request, env, ctx, url, { forcedSections: ["pullRequests"] });
      }
      if (pathname === "/api/issues") {
        return handleSummaryRequest(request, env, ctx, url, { forcedSections: ["issues"] });
      }
      if (pathname === "/api/production") {
        return handleSummaryRequest(request, env, ctx, url, { forcedSections: ["production"] });
      }
      if (pathname === "/api/insights") {
        return handleSummaryRequest(request, env, ctx, url, { forcedSections: ["insights"] });
      }
      if (pathname === "/api/groups") {
        return handleSummaryRequest(request, env, ctx, url, {
          forcedSections: ["branchGroups", "unknownWorkers"],
        });
      }
      if (pathname.startsWith("/api/groups/")) {
        const rawSlug = pathname.slice("/api/groups/".length);
        let slug: string;
        try {
          slug = decodeURIComponent(rawSlug);
        } catch {
          return errorResponse(request, url, 400, "invalid-query", `Malformed slug "${rawSlug}".`);
        }
        if (!slug || slug.includes("/")) {
          return errorResponse(request, url, 404, "endpoint-not-found", "Unknown API endpoint.", {
            endpoints: API_ENDPOINTS,
          });
        }
        return handleSummaryRequest(request, env, ctx, url, { groupSlug: slug });
      }
      return errorResponse(
        request,
        url,
        404,
        "endpoint-not-found",
        `Unknown API endpoint: ${pathname}`,
        {
          endpoints: API_ENDPOINTS,
        },
      );
    }

    // Non-browser agents hitting the root get the summary directly in the
    // negotiated format; browsers (Accept: text/html) get the SPA shell.
    if (pathname === "/") {
      let rootFormat: OutputFormat | null;
      try {
        rootFormat = negotiateRootFormat(url, request.headers.get("accept"));
      } catch (err) {
        return errorResponse(request, url, 400, "invalid-query", (err as Error).message);
      }
      if (rootFormat !== null) {
        if (!isRead) {
          return errorResponse(
            request,
            url,
            405,
            "method-not-allowed",
            "Use GET for the machine-readable summary.",
            { endpoints: API_ENDPOINTS },
            { allow: "GET, HEAD, OPTIONS" },
          );
        }
        return handleSummaryRequest(request, env, ctx, url, {});
      }
    }
    return env.ASSETS.fetch(request);
  },
};
