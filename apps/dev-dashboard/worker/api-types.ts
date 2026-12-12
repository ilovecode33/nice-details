/** Shared API contract between the dashboard Worker and its React client. */

export interface PullRequestSummary {
  number: number;
  title: string;
  url: string;
  headRef: string;
  baseRef: string;
  author: string;
  updatedAt: string;
  checks: "passing" | "failing" | "pending" | "none";
  /**
   * Issue numbers referenced in the PR body via `Refs`/`Closes`/`Fixes`/
   * `Resolves #<n>` (case-insensitive), sorted ascending and deduped. May
   * include numbers that are not currently open issues; empty when none.
   */
  linkedIssueNumbers: number[];
}

/**
 * One open GitHub issue (the repo's work queue for requirements/todos).
 * Pull requests are excluded by the Worker fetch, never by consumers.
 */
export interface IssueSummary {
  number: number;
  title: string;
  url: string;
  author: string;
  /** Label names as-is (e.g. "type:feature", "area:ui"); empty = untriaged. */
  labels: string[];
  assignees: string[];
  comments: number;
  createdAt: string;
  updatedAt: string;
  /**
   * Open PR numbers whose bodies reference this issue (see
   * `PullRequestSummary.linkedIssueNumbers`), sorted ascending and deduped;
   * empty when no open PR links here.
   */
  linkedPrNumbers: number[];
}

export type BranchGroupKind = "production" | "shared-preview" | "branch";

export interface BranchGroup {
  slug: string;
  label: string;
  /**
   * Group class: the always-on production and shared-preview surfaces versus
   * per-branch previews tied to an open PR. Machine-readable counterpart of
   * the UI's "Permanent" tag.
   */
  kind: BranchGroupKind;
  /** True for production/shared-preview groups, which exist independently of any PR. */
  permanent: boolean;
  prNumber?: number;
  prUrl?: string;
  workers: Array<{ name: string; url?: string }>;
  d1: Array<{ name: string; createdAt?: string; tables?: number }>;
  r2Buckets: string[];
  pagesDeployments: Array<{ project: string; url: string; branch?: string }>;
}

/**
 * A derived observation that exists nowhere in the repo as a document:
 * computed server-side by joining live GitHub + Cloudflare state against
 * the registry (quota pressure, orphaned previews, PRs with no preview,
 * failing checks). This is the dashboard's "knowledge" — the repo docs
 * stay in the repo and are deliberately not duplicated here.
 */
export interface Insight {
  /** Stable machine-readable code (e.g. "d1-quota-pressure") for citation/dedup by API consumers. */
  id: string;
  tone: "warn" | "info";
  title: string;
  detail: string;
}

export interface Summary {
  /** Payload contract version; bump on breaking shape changes. */
  apiVersion: 1;
  generatedAt: string;
  production: Array<{
    appId: string;
    label: string;
    kind: string;
    url?: string;
    workflow: string;
  }>;
  branchGroups: BranchGroup[];
  unknownWorkers: string[];
  pullRequests: PullRequestSummary[];
  issues: IssueSummary[];
  insights: Insight[];
  githubError?: string;
  /** Set when only the issues fetch failed; PR/Cloudflare sections still succeed. */
  issuesError?: string;
  cloudflare: {
    configured: boolean;
    error?: string;
    workersTotal?: number;
    d1Count: number;
    r2Count: number;
    pagesCount: number;
    errors: string[];
  };
}
