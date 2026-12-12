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
}

export interface BranchGroup {
  slug: string;
  label: string;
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
  tone: "warn" | "info";
  title: string;
  detail: string;
}

export interface Summary {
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
  insights: Insight[];
  githubError?: string;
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
