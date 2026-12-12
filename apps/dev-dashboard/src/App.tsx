import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Link } from "@ilovecode33/ui";
import type { BranchGroup, Summary } from "../worker/api-types";
import styles from "./App.module.css";

const CHECK_TONE = {
  passing: "success",
  failing: "danger",
  pending: "accent",
  none: "neutral",
} as const;

const GITHUB_REPO = "https://github.com/ilovecode33/nice-details";

function hostLink(url: string) {
  return (
    <Link external href={url}>
      {url.replace(/^https?:\/\//, "")}
    </Link>
  );
}

function GroupCard({ group }: { group: BranchGroup }) {
  return (
    <div
      className={styles.group}
      data-slug={group.slug}
      data-kind={group.kind}
      data-permanent={String(group.permanent)}
    >
      <div className={styles.groupHeader}>
        <span className={styles.groupTitle}>{group.label}</span>
        {group.permanent ? <Badge tone="neutral">Permanent</Badge> : null}
        {group.prNumber ? (
          <Link external href={group.prUrl}>
            <Badge tone="accent">#{group.prNumber}</Badge>
          </Link>
        ) : null}
      </div>
      {group.workers.length > 0 ? (
        <div>
          <span className={styles.resourceLabel}>Workers</span>
          <ul className={styles.chips}>
            {group.workers.map((w) => (
              <li key={w.name}>{w.url ? hostLink(w.url) : w.name}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {group.d1.length > 0 ? (
        <div>
          <span className={styles.resourceLabel}>D1</span>
          <ul className={styles.chips}>
            {group.d1.map((d) => (
              <li key={d.name}>
                {d.name}
                {d.tables !== undefined ? ` (${d.tables} tables)` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {group.r2Buckets.length > 0 ? (
        <div>
          <span className={styles.resourceLabel}>R2</span>
          <ul className={styles.chips}>
            {group.r2Buckets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {group.pagesDeployments.length > 0 ? (
        <div>
          <span className={styles.resourceLabel}>Pages</span>
          <ul className={styles.chips}>
            {group.pagesDeployments.map((p) => (
              <li key={p.url}>{hostLink(p.url)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (fresh = false) => {
    try {
      const response = await fetch(fresh ? "/api/summary?fresh=1" : "/api/summary", {
        headers: { accept: "application/json" },
      });
      if (!response.ok) throw new Error(`summary failed: ${response.status}`);
      setData((await response.json()) as Summary);
      setError(null);
    } catch (err) {
      setError(String(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Dev Dashboard</h1>
          {data ? (
            <div className={styles.meta}>
              Generated {new Date(data.generatedAt).toLocaleString()} · cached 5 min server-side
            </div>
          ) : null}
        </div>
        <Button onClick={() => void load(true)}>Refresh</Button>
      </header>

      {error ? <div className={styles.error}>Failed to load summary: {error}</div> : null}
      {data?.githubError ? <div className={styles.error}>GitHub: {data.githubError}</div> : null}
      {data?.issuesError ? (
        <div className={styles.error}>GitHub issues: {data.issuesError}</div>
      ) : null}
      {data?.cloudflare.error ? (
        <div className={styles.error}>Cloudflare: {data.cloudflare.error}</div>
      ) : null}
      {data?.cloudflare.errors.map((e) => (
        <div key={e} className={styles.error}>
          Cloudflare: {e}
        </div>
      ))}

      {!data ? (
        <p className={styles.dim} role="status">
          Loading…
        </p>
      ) : (
        <main>
          {data.insights.length > 0 ? (
            <section id="insights" className={styles.section} aria-labelledby="insights-title">
              <h2 id="insights-title">Insights</h2>
              <ul className={styles.insightList}>
                {data.insights.map((insight) => (
                  <li key={insight.id} className={styles.insight} data-insight-id={insight.id}>
                    <Badge tone={insight.tone === "warn" ? "danger" : "accent"}>
                      {insight.tone === "warn" ? "Warning" : "Info"}
                    </Badge>
                    <span>
                      <strong>{insight.title}</strong>{" "}
                      <span className={styles.insightDetail}>{insight.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section id="production" className={styles.section} aria-labelledby="production-title">
            <h2 id="production-title">Production environments</h2>
            <p className={styles.dim}>
              Production and Shared preview groups below are permanent surfaces — they exist
              independently of any PR. Per-branch groups are ephemeral previews.
            </p>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>App</th>
                    <th>Kind</th>
                    <th>Production URL</th>
                    <th>Deploy workflow</th>
                  </tr>
                </thead>
                <tbody>
                  {data.production.map((app) => (
                    <tr key={app.appId} data-app-id={app.appId}>
                      <td>{app.label}</td>
                      <td>{app.kind}</td>
                      <td>{app.url ? hostLink(app.url) : <span className={styles.dim}>—</span>}</td>
                      <td className={styles.dim}>{app.workflow}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section
            id="branch-groups"
            className={styles.section}
            aria-labelledby="branch-groups-title"
          >
            <h2 id="branch-groups-title">Resources by branch</h2>
            {data.branchGroups.length === 0 ? (
              <p className={styles.dim}>
                {data.cloudflare.configured
                  ? "No Cloudflare resources discovered."
                  : "Cloudflare data not configured on this deployment."}
              </p>
            ) : (
              <div className={styles.groupGrid}>
                {data.branchGroups.map((group) => (
                  <GroupCard key={group.slug} group={group} />
                ))}
              </div>
            )}
            {data.unknownWorkers.length > 0 ? (
              <p className={styles.dim}>Other workers: {data.unknownWorkers.join(", ")}</p>
            ) : null}
          </section>

          <section
            id="pull-requests"
            className={styles.section}
            aria-labelledby="pull-requests-title"
          >
            <h2 id="pull-requests-title">Open pull requests</h2>
            {data.pullRequests.length === 0 ? (
              <p className={styles.dim}>No open pull requests.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>PR</th>
                      <th>Branch</th>
                      <th>Author</th>
                      <th>Checks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.pullRequests.map((pr) => (
                      <tr key={pr.number} data-pr-number={pr.number} data-checks={pr.checks}>
                        <td>
                          <Link external href={pr.url}>
                            #{pr.number} {pr.title}
                          </Link>
                          {(pr.linkedIssueNumbers ?? []).length > 0 ? (
                            <span
                              className={styles.linkedRefs}
                              data-linked-issues={pr.linkedIssueNumbers.join(",")}
                            >
                              <span className={styles.linkedRefLabel}>Issues:</span>
                              {pr.linkedIssueNumbers.map((n) => (
                                <Link
                                  key={n}
                                  external
                                  className={styles.linkedChip}
                                  href={`${GITHUB_REPO}/issues/${n}`}
                                  aria-label={`Linked issue #${n}, opens in new tab`}
                                >
                                  #{n}
                                </Link>
                              ))}
                            </span>
                          ) : null}
                        </td>
                        <td>
                          {pr.headRef} → {pr.baseRef}
                        </td>
                        <td>{pr.author}</td>
                        <td>
                          <Badge tone={CHECK_TONE[pr.checks]}>{pr.checks}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className={styles.dim}>
              Workers {data.cloudflare.workersTotal ?? "—"} total · D1 {data.cloudflare.d1Count} ·
              R2 {data.cloudflare.r2Count} · Pages projects {data.cloudflare.pagesCount}
            </p>
          </section>

          <section id="issues" className={styles.section} aria-labelledby="issues-title">
            <h2 id="issues-title">Open issues</h2>
            {data.issues.length === 0 ? (
              <p className={styles.dim}>
                No open issues.{" "}
                <Link external href="https://github.com/ilovecode33/nice-details/issues/new/choose">
                  Open a new issue
                </Link>
              </p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Issue</th>
                      <th>Labels</th>
                      <th>Author</th>
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.issues.map((issue) => (
                      <tr
                        key={issue.number}
                        data-issue-number={issue.number}
                        data-author={issue.author}
                      >
                        <td>
                          <Link external href={issue.url}>
                            #{issue.number} {issue.title}
                          </Link>
                          {(issue.linkedPrNumbers ?? []).length > 0 ? (
                            <span
                              className={styles.linkedRefs}
                              data-linked-prs={issue.linkedPrNumbers.join(",")}
                            >
                              <span className={styles.linkedRefLabel}>PRs:</span>
                              {issue.linkedPrNumbers.map((n) => (
                                <Link
                                  key={n}
                                  external
                                  className={styles.linkedChip}
                                  href={`${GITHUB_REPO}/pull/${n}`}
                                  aria-label={`Linked pull request #${n}, opens in new tab`}
                                >
                                  #{n}
                                </Link>
                              ))}
                            </span>
                          ) : null}
                        </td>
                        <td>
                          {issue.labels.length > 0 ? (
                            <span className={styles.labelBadges}>
                              {issue.labels.map((label) => (
                                <Badge key={label} tone="neutral">
                                  {label}
                                </Badge>
                              ))}
                            </span>
                          ) : (
                            <span className={styles.dim}>—</span>
                          )}
                        </td>
                        <td>{issue.author}</td>
                        <td className={styles.dim}>{issue.updatedAt.slice(0, 10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      )}

      <footer className={styles.footer}>
        <span className={styles.dim}>Machine-readable:</span>
        <nav className={styles.machineLinks} aria-label="Machine-readable formats">
          <Link href="/api/summary">Summary JSON</Link>
          <Link href="/api/summary?format=md">Summary Markdown</Link>
          <Link href="/api/issues">Issues JSON</Link>
          <Link href="/api/openapi.json">OpenAPI</Link>
          <Link href="/llms.txt">llms.txt</Link>
        </nav>
      </footer>
    </div>
  );
}
