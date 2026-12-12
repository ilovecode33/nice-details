import { useCallback, useEffect, useState } from "react";
import { Badge, Button } from "@ilovecode33/ui";
import type { BranchGroup, Summary } from "../worker/api-types";
import styles from "./App.module.css";

const CHECK_TONE = {
  passing: "success",
  failing: "danger",
  pending: "accent",
  none: "neutral",
} as const;

function hostLink(url: string) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {url.replace(/^https?:\/\//, "")}
    </a>
  );
}

function GroupCard({ group }: { group: BranchGroup }) {
  return (
    <div className={styles.group}>
      <div className={styles.groupHeader}>
        <span className={styles.groupTitle}>{group.label}</span>
        {group.prNumber ? (
          <a href={group.prUrl} target="_blank" rel="noopener noreferrer">
            <Badge tone="accent">#{group.prNumber}</Badge>
          </a>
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
        <>
          {data.insights.length > 0 ? (
            <section className={styles.section}>
              <h2>Insights</h2>
              <ul className={styles.insightList}>
                {data.insights.map((insight) => (
                  <li key={insight.title} className={styles.insight}>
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

          <section className={styles.section}>
            <h2>Production environments</h2>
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
                    <tr key={app.appId}>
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

          <section className={styles.section}>
            <h2>Resources by branch</h2>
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

          <section className={styles.section}>
            <h2>Open pull requests</h2>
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
                      <tr key={pr.number}>
                        <td>
                          <a href={pr.url} target="_blank" rel="noopener noreferrer">
                            #{pr.number} {pr.title}
                          </a>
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
        </>
      )}
    </div>
  );
}
