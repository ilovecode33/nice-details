import type { BranchGroupKind, Summary } from "./api-types";
import { slugifyBranch } from "./registry";

export class QueryError extends Error {
  readonly code = "invalid-query";
  constructor(message: string) {
    super(message);
    this.name = "QueryError";
  }
}

export type OutputFormat = "json" | "markdown" | "text";

export const SUMMARY_SECTIONS = [
  "production",
  "branchGroups",
  "pullRequests",
  "issues",
  "insights",
  "unknownWorkers",
  "cloudflare",
] as const;
export type SummarySection = (typeof SUMMARY_SECTIONS)[number];

const CHECKS_VALUES = ["passing", "failing", "pending", "none"] as const;

export const API_ENDPOINTS = [
  "/api/summary",
  "/api/pull-requests",
  "/api/issues",
  "/api/production",
  "/api/insights",
  "/api/groups",
  "/api/groups/{slug}",
  "/api/health",
  "/api/openapi.json",
  "/healthz",
  "/llms.txt",
  "/robots.txt",
] as const;

function groupKindOf(slug: string): BranchGroupKind {
  if (slug === "production") return "production";
  if (slug === "preview") return "shared-preview";
  return "branch";
}

/**
 * Fill any missing fields of a (possibly stale, pre-upgrade) cached payload
 * so renderers/filters never crash on shape drift during deploys.
 */
export function normalizeSummary(input: unknown): Summary {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Partial<Summary> &
    Record<string, unknown>;
  const cloudflare = raw.cloudflare ?? {
    configured: false,
    d1Count: 0,
    r2Count: 0,
    pagesCount: 0,
    errors: [] as string[],
  };
  const merged = {
    apiVersion: 1 as const,
    generatedAt: new Date(0).toISOString(),
    production: [],
    branchGroups: [],
    unknownWorkers: [],
    pullRequests: [],
    issues: [],
    insights: [],
    cloudflare,
    ...raw,
  } as Summary;
  merged.apiVersion = 1;
  if (!Array.isArray(merged.production)) merged.production = [];
  if (!Array.isArray(merged.pullRequests)) merged.pullRequests = [];
  if (!Array.isArray(merged.issues)) merged.issues = [];
  if (!Array.isArray(merged.unknownWorkers)) merged.unknownWorkers = [];
  if (!Array.isArray(merged.insights)) merged.insights = [];
  if (!Array.isArray(merged.branchGroups)) merged.branchGroups = [];
  merged.branchGroups = merged.branchGroups.map((g) => ({
    ...g,
    kind: g.kind ?? groupKindOf(g.slug),
    permanent: g.permanent ?? groupKindOf(g.slug) !== "branch",
  }));
  // Stale cached payloads predate the issue↔PR link fields; backfill [] so
  // renderers/filters never crash on shape drift during deploys.
  merged.pullRequests = merged.pullRequests.map((pr) => ({
    ...pr,
    linkedIssueNumbers: Array.isArray(pr.linkedIssueNumbers) ? pr.linkedIssueNumbers : [],
  }));
  merged.issues = merged.issues.map((issue) => ({
    ...issue,
    linkedPrNumbers: Array.isArray(issue.linkedPrNumbers) ? issue.linkedPrNumbers : [],
  }));
  merged.insights = merged.insights.map((insight, i) => ({
    ...insight,
    id: insight.id ?? `insight-${i + 1}`,
  }));
  if (!merged.cloudflare || typeof merged.cloudflare !== "object") {
    merged.cloudflare = cloudflare;
  }
  if (!Array.isArray(merged.cloudflare.errors)) merged.cloudflare.errors = [];
  return merged;
}

/** Explicit `?format=` wins; otherwise negotiate from Accept (API default: JSON). */
export function resolveFormat(url: URL, accept: string | null): OutputFormat {
  const raw = url.searchParams.get("format");
  if (raw !== null) {
    const value = raw.trim().toLowerCase();
    if (value === "json" || value === "application/json") return "json";
    if (value === "md" || value === "markdown" || value === "text/markdown") return "markdown";
    if (value === "txt" || value === "text" || value === "text/plain") return "text";
    throw new QueryError(`Unsupported format "${raw}". Use format=json, format=md, or format=txt.`);
  }
  const accepted = (accept ?? "").toLowerCase();
  if (accepted.includes("text/markdown")) return "markdown";
  if (accepted.includes("text/plain") && !accepted.includes("text/html")) return "text";
  return "json";
}

/**
 * Root-page negotiation: like resolveFormat, but returns null for ordinary
 * browsers (Accept: text/html) so the SPA shell is served instead.
 */
export function negotiateRootFormat(url: URL, accept: string | null): OutputFormat | null {
  if (url.searchParams.has("format")) return resolveFormat(url, accept);
  const accepted = (accept ?? "").toLowerCase();
  if (accepted.includes("text/markdown")) return "markdown";
  if (accepted.includes("text/plain") && !accepted.includes("text/html")) return "text";
  if (accepted.includes("application/json")) return "json";
  return null;
}

function parseSections(url: URL): SummarySection[] | null {
  const raw = url.searchParams.get("sections") ?? url.searchParams.get("section");
  if (raw === null) return null;
  const wanted = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const invalid = wanted.filter((s) => !(SUMMARY_SECTIONS as readonly string[]).includes(s));
  if (invalid.length > 0 || wanted.length === 0) {
    throw new QueryError(
      `Unknown section(s): ${invalid.join(", ") || "(empty)"}. Valid sections: ${SUMMARY_SECTIONS.join(", ")}.`,
    );
  }
  return wanted as SummarySection[];
}

function includesText(haystacks: Array<string | undefined>, needle: string): boolean {
  return haystacks.some((h) => h?.toLowerCase().includes(needle));
}

export interface QueryResult {
  /** JSON body: meta (apiVersion/generatedAt) + the selected sections only. */
  payload: Record<string, unknown>;
  /** Filtered Summary projection used for Markdown rendering. */
  view: Summary;
}

/**
 * Apply the consumer-facing query surface to a full Summary:
 * `?section=`/`?sections=` selection, `?pr=`, `?checks=`, `?app=`,
 * `?slug=`, `?label=`/`?author=` (issues; author also filters PRs), and
 * free-text `?q=` across the textual fields of every array.
 * Throws QueryError on invalid values (mapped to 400 by the Worker).
 */
export function querySummary(
  summary: Summary,
  url: URL,
  forcedSections?: readonly SummarySection[],
): QueryResult {
  const sections = forcedSections ? [...forcedSections] : parseSections(url);
  const keep = (section: SummarySection) => sections === null || sections.includes(section);

  const prRaw = url.searchParams.get("pr");
  let prNumber: number | undefined;
  if (prRaw !== null) {
    prNumber = Number(prRaw);
    if (!Number.isInteger(prNumber) || prNumber <= 0) {
      throw new QueryError(`Invalid pr "${prRaw}": expected a positive PR number.`);
    }
  }
  const checksRaw = url.searchParams.get("checks");
  if (checksRaw !== null && !(CHECKS_VALUES as readonly string[]).includes(checksRaw)) {
    throw new QueryError(`Invalid checks "${checksRaw}". Use one of: ${CHECKS_VALUES.join(", ")}.`);
  }
  const appRaw = url.searchParams.get("app")?.trim().toLowerCase();
  const slugRaw = url.searchParams.get("slug")?.trim().toLowerCase();
  const labelRaw = url.searchParams.get("label")?.trim().toLowerCase();
  const authorRaw = url.searchParams.get("author")?.trim().toLowerCase();
  const q = url.searchParams.get("q")?.trim().toLowerCase();

  const view: Summary = { ...summary };
  if (!keep("production")) view.production = [];
  if (!keep("branchGroups")) view.branchGroups = [];
  if (!keep("pullRequests")) view.pullRequests = [];
  if (!keep("issues")) view.issues = [];
  if (!keep("insights")) view.insights = [];
  if (!keep("unknownWorkers")) view.unknownWorkers = [];

  if (appRaw) {
    view.production = view.production.filter(
      (app) => app.appId.toLowerCase() === appRaw || app.label.toLowerCase() === appRaw,
    );
  }
  if (slugRaw) {
    view.branchGroups = view.branchGroups.filter((g) => g.slug.toLowerCase() === slugRaw);
  }
  if (prNumber !== undefined) {
    const target = summary.pullRequests.find((pr) => pr.number === prNumber);
    view.pullRequests = view.pullRequests.filter((pr) => pr.number === prNumber);
    view.branchGroups = view.branchGroups.filter(
      (g) =>
        g.prNumber === prNumber ||
        (target !== undefined && g.slug === slugifyBranch(target.headRef)),
    );
  }
  if (checksRaw) {
    view.pullRequests = view.pullRequests.filter((pr) => pr.checks === checksRaw);
  }
  if (labelRaw) {
    view.issues = view.issues.filter((issue) =>
      issue.labels.some((label) => label.toLowerCase() === labelRaw),
    );
  }
  if (authorRaw) {
    const byAuthor = (author: string) => author.toLowerCase() === authorRaw;
    view.issues = view.issues.filter((issue) => byAuthor(issue.author));
    view.pullRequests = view.pullRequests.filter((pr) => byAuthor(pr.author));
  }
  if (q) {
    view.production = view.production.filter((app) =>
      includesText([app.appId, app.label, app.kind, app.url, app.workflow], q),
    );
    view.pullRequests = view.pullRequests.filter((pr) =>
      includesText(
        [
          String(pr.number),
          pr.title,
          pr.headRef,
          pr.baseRef,
          pr.author,
          pr.url,
          pr.checks,
          // "#199" also substring-matches a bare "199" search.
          ...(pr.linkedIssueNumbers ?? []).map((n) => `#${n}`),
        ],
        q,
      ),
    );
    view.issues = view.issues.filter((issue) =>
      includesText(
        [
          String(issue.number),
          issue.title,
          issue.author,
          issue.url,
          ...issue.labels,
          ...issue.assignees,
          ...(issue.linkedPrNumbers ?? []).map((n) => `#${n}`),
        ],
        q,
      ),
    );
    view.branchGroups = view.branchGroups.filter((g) =>
      includesText(
        [
          g.slug,
          g.label,
          g.kind,
          g.prNumber !== undefined ? String(g.prNumber) : undefined,
          ...g.workers.flatMap((w) => [w.name, w.url]),
          ...g.d1.map((d) => d.name),
          ...g.r2Buckets,
          ...g.pagesDeployments.flatMap((p) => [p.project, p.url, p.branch]),
        ],
        q,
      ),
    );
    view.insights = view.insights.filter((insight) =>
      includesText([insight.id, insight.tone, insight.title, insight.detail], q),
    );
    view.unknownWorkers = view.unknownWorkers.filter((w) => w.toLowerCase().includes(q));
  }

  const payload: Record<string, unknown> = {
    apiVersion: summary.apiVersion,
    generatedAt: summary.generatedAt,
  };
  if (keep("production")) payload.production = view.production;
  if (keep("branchGroups")) payload.branchGroups = view.branchGroups;
  if (keep("unknownWorkers")) payload.unknownWorkers = view.unknownWorkers;
  if (keep("pullRequests")) {
    payload.pullRequests = view.pullRequests;
    if (summary.githubError) payload.githubError = summary.githubError;
  }
  if (keep("issues")) {
    payload.issues = view.issues;
    if (summary.issuesError) payload.issuesError = summary.issuesError;
  }
  if (keep("insights")) payload.insights = view.insights;
  if (keep("cloudflare")) payload.cloudflare = view.cloudflare;

  return { payload, view };
}

/** Single-group lookup for `/api/groups/{slug}`; null when the slug is unknown. */
export function queryGroup(summary: Summary, slug: string): QueryResult | null {
  const group = summary.branchGroups.find((g) => g.slug === slug);
  if (!group) return null;
  const view: Summary = {
    ...summary,
    production: [],
    branchGroups: [group],
    unknownWorkers: [],
    pullRequests: group.prNumber
      ? summary.pullRequests.filter((pr) => pr.number === group.prNumber)
      : [],
    issues: [],
    insights: [],
  };
  return {
    payload: {
      apiVersion: summary.apiVersion,
      generatedAt: summary.generatedAt,
      group,
    },
    view,
  };
}
