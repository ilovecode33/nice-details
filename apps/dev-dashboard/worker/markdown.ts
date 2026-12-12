import type { BranchGroup, Summary } from "./api-types";

const ORIGIN = "https://dev-dashboard.ilovecode33.fyi";
const GITHUB_REPO = "https://github.com/ilovecode33/nice-details";

function linkedIssuesCell(numbers: readonly number[] | undefined): string {
  const list = numbers ?? [];
  return list.length > 0
    ? list.map((n) => mdLink(`#${n}`, `${GITHUB_REPO}/issues/${n}`)).join(", ")
    : "—";
}

function linkedPrsCell(numbers: readonly number[] | undefined): string {
  const list = numbers ?? [];
  return list.length > 0
    ? list.map((n) => mdLink(`#${n}`, `${GITHUB_REPO}/pull/${n}`)).join(", ")
    : "—";
}

function cell(value: string): string {
  return value.replace(/[\r\n]+/g, " ").replace(/\|/g, "\\|");
}

function mdLink(label: string, url: string | undefined): string {
  return url ? `[${cell(label)}](${url})` : cell(label);
}

/**
 * Plain-Markdown rendering of a Summary for LLM/tool consumers that cannot
 * (or should not) execute the SPA. Pure and deterministic: same input,
 * same text. The JSON form stays canonical (`/api/summary`); this is a
 * lossless-enough projection of the same data (see llms.txt).
 */
export function renderSummaryMarkdown(summary: Summary): string {
  const failing = summary.pullRequests.filter((pr) => pr.checks === "failing");
  const permanentGroups = summary.branchGroups.filter((g) => g.permanent);
  const lines: string[] = [
    "# Dev Dashboard — ilovecode33/nice-details",
    "",
    `Generated at ${summary.generatedAt} (rebuilt at most every 5 minutes; see llms.txt for caching/ETag rules).`,
    "",
    `Machine-readable forms: [JSON](${ORIGIN}/api/summary) · [OpenAPI](${ORIGIN}/api/openapi.json) · [llms.txt](${ORIGIN}/llms.txt)`,
    "",
    "## Status",
    "",
    `- Production apps: ${summary.production.length}`,
    `- Open pull requests: ${summary.pullRequests.length} (${failing.length} with failing checks)`,
    `- Open issues: ${summary.issues.length}`,
    `- Branch groups: ${summary.branchGroups.length} (${permanentGroups.length} permanent)`,
    `- Cloudflare totals: Workers ${summary.cloudflare.workersTotal ?? "unknown"}, D1 ${summary.cloudflare.d1Count}, R2 ${summary.cloudflare.r2Count}, Pages projects ${summary.cloudflare.pagesCount}`,
    `- Insights: ${summary.insights.length}`,
  ];
  if (summary.githubError) lines.push(`- GitHub error: ${cell(summary.githubError)}`);
  if (summary.issuesError) lines.push(`- GitHub issues error: ${cell(summary.issuesError)}`);
  if (summary.cloudflare.error) lines.push(`- Cloudflare error: ${cell(summary.cloudflare.error)}`);
  for (const err of summary.cloudflare.errors) lines.push(`- Cloudflare error: ${cell(err)}`);

  if (summary.insights.length > 0) {
    lines.push("", "## Insights", "");
    for (const insight of summary.insights) {
      lines.push(
        `- [${insight.tone}] \`${insight.id}\` **${cell(insight.title)}** — ${cell(insight.detail)}`,
      );
    }
  }

  lines.push("", "## Production environments", "");
  if (summary.production.length === 0) {
    lines.push("None registered.");
  } else {
    lines.push("| App | Kind | Production URL | Deploy workflow |", "| --- | --- | --- | --- |");
    for (const app of summary.production) {
      lines.push(
        `| ${cell(app.label)} | ${cell(app.kind)} | ${mdLink(app.url ?? "—", app.url)} | \`${cell(app.workflow)}\` |`,
      );
    }
  }

  lines.push("", "## Resources by branch", "");
  if (summary.branchGroups.length === 0) {
    lines.push("No Cloudflare resources discovered.");
  } else {
    for (const group of summary.branchGroups) lines.push(...renderGroup(group), "");
  }
  if (summary.unknownWorkers.length > 0) {
    lines.push(`Other workers (unregistered): ${summary.unknownWorkers.map(cell).join(", ")}`, "");
  }

  lines.push("## Open pull requests", "");
  if (summary.pullRequests.length === 0) {
    lines.push("No open pull requests.");
  } else {
    lines.push(
      "| PR | Title | Branch | Author | Checks | Linked issues | Updated |",
      "| --- | --- | --- | --- | --- | --- | --- |",
    );
    for (const pr of summary.pullRequests) {
      lines.push(
        `| ${mdLink(`#${pr.number}`, pr.url)} | ${cell(pr.title)} | \`${cell(pr.headRef)}\` → \`${cell(pr.baseRef)}\` | ${cell(pr.author)} | ${pr.checks} | ${linkedIssuesCell(pr.linkedIssueNumbers)} | ${pr.updatedAt} |`,
      );
    }
  }
  lines.push("", "## Open issues", "");
  if (summary.issues.length === 0) {
    lines.push("No open issues.");
  } else {
    lines.push(
      "| Issue | Title | Labels | Author | Assignees | Linked PRs | Comments | Updated |",
      "| --- | --- | --- | --- | --- | --- | --- | --- |",
    );
    for (const issue of summary.issues) {
      const labels =
        issue.labels.length > 0 ? issue.labels.map((l) => `\`${cell(l)}\``).join(", ") : "—";
      const assignees = issue.assignees.length > 0 ? issue.assignees.map(cell).join(", ") : "—";
      lines.push(
        `| ${mdLink(`#${issue.number}`, issue.url)} | ${cell(issue.title)} | ${labels} | ${cell(issue.author)} | ${assignees} | ${linkedPrsCell(issue.linkedPrNumbers)} | ${issue.comments} | ${issue.updatedAt.slice(0, 10)} |`,
      );
    }
  }
  lines.push("");
  return lines.join("\n");
}

function renderGroup(group: BranchGroup): string[] {
  const tags = group.permanent ? "Permanent" : `ephemeral (${group.kind})`;
  const pr = group.prNumber
    ? ` — ${mdLink(`PR #${group.prNumber}`, group.prUrl)}`
    : group.kind === "branch"
      ? " — no matching open PR (orphaned preview resources)"
      : "";
  const lines = [`### ${cell(group.label)} (\`${group.slug}\`) [${tags}]${pr}`, ""];
  if (group.workers.length > 0) {
    lines.push(`- Workers: ${group.workers.map((w) => mdLink(w.name, w.url)).join(", ")}`);
  }
  if (group.d1.length > 0) {
    lines.push(
      `- D1: ${group.d1
        .map((d) => `\`${cell(d.name)}\`${d.tables !== undefined ? ` (${d.tables} tables)` : ""}`)
        .join(", ")}`,
    );
  }
  if (group.r2Buckets.length > 0) {
    lines.push(`- R2: ${group.r2Buckets.map((b) => `\`${cell(b)}\``).join(", ")}`);
  }
  if (group.pagesDeployments.length > 0) {
    lines.push(
      `- Pages: ${group.pagesDeployments.map((p) => mdLink(p.project, p.url)).join(", ")}`,
    );
  }
  if (lines.length === 2) lines.push("- (no resources)");
  return lines;
}
