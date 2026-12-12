// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Summary } from "./api-types";
import { renderSummaryMarkdown } from "./markdown";

const summary: Summary = {
  apiVersion: 1,
  generatedAt: "2026-01-01T00:00:00.000Z",
  production: [
    {
      appId: "cat-gallery",
      label: "Cat Gallery",
      kind: "worker",
      url: "https://cat.ilovecode33.fyi/show",
      workflow: "deploy-cat-gallery.yml",
    },
  ],
  branchGroups: [
    {
      slug: "production",
      label: "Production",
      kind: "production",
      permanent: true,
      workers: [{ name: "cat-gallery", url: "https://cat-gallery.abc123.workers.dev" }],
      d1: [{ name: "cat-gallery", tables: 3 }],
      r2Buckets: ["cat-gallery-originals"],
      pagesDeployments: [],
    },
    {
      slug: "preview",
      label: "Shared preview",
      kind: "shared-preview",
      permanent: true,
      workers: [{ name: "cat-gallery-preview" }],
      d1: [],
      r2Buckets: [],
      pagesDeployments: [],
    },
    {
      slug: "feat-x",
      label: "feat/x",
      kind: "branch",
      permanent: false,
      prNumber: 42,
      prUrl: "https://github.com/ilovecode33/nice-details/pull/42",
      workers: [],
      d1: [],
      r2Buckets: [],
      pagesDeployments: [{ project: "ilovecode33-ui", url: "https://pr-9.pages.dev" }],
    },
  ],
  unknownWorkers: ["mystery-worker"],
  pullRequests: [
    {
      number: 42,
      title: "Add | pipe test",
      url: "https://github.com/ilovecode33/nice-details/pull/42",
      headRef: "feat/x",
      baseRef: "preview",
      author: "dev",
      updatedAt: "2026-01-01T00:00:00Z",
      checks: "failing",
      linkedIssueNumbers: [199, 204],
    },
  ],
  issues: [
    {
      number: 199,
      title: "feat: boards | todo",
      url: "https://github.com/ilovecode33/nice-details/issues/199",
      author: "dev",
      labels: ["type:feature"],
      assignees: ["dev"],
      comments: 2,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      linkedPrNumbers: [42],
    },
    {
      number: 200,
      title: "Untriaged chore",
      url: "https://github.com/ilovecode33/nice-details/issues/200",
      author: "ops",
      labels: [],
      assignees: [],
      comments: 0,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-03T00:00:00Z",
      linkedPrNumbers: [],
    },
  ],
  insights: [{ id: "failing-checks", tone: "warn", title: "1 PR failing", detail: "#42" }],
  cloudflare: {
    configured: true,
    workersTotal: 3,
    d1Count: 1,
    r2Count: 1,
    pagesCount: 1,
    errors: [],
  },
};

describe("renderSummaryMarkdown", () => {
  it("renders headings, status counts, and tables", () => {
    const md = renderSummaryMarkdown(summary);
    expect(md).toContain("# Dev Dashboard");
    expect(md).toContain("## Status");
    expect(md).toContain("Open pull requests: 1 (1 with failing checks)");
    expect(md).toContain("## Production environments");
    expect(md).toContain("[https://cat.ilovecode33.fyi/show](https://cat.ilovecode33.fyi/show)");
    expect(md).toContain("## Open pull requests");
    expect(md).toContain("| failing |");
    expect(md).toContain("- Open issues: 2");
    expect(md).toContain("## Open issues");
    expect(md).toContain("[#199](https://github.com/ilovecode33/nice-details/issues/199)");
    expect(md).toContain("feat: boards \\| todo");
    expect(md).toContain("`type:feature`");
  });

  it("renders linked issues/PRs as links, and — when there are none", () => {
    const md = renderSummaryMarkdown(summary);
    expect(md).toContain("| Linked issues |");
    expect(md).toContain("| Linked PRs |");
    // PR -> issues cell: comma-joined GitHub issue links, in order.
    expect(md).toContain(
      "[#199](https://github.com/ilovecode33/nice-details/issues/199), [#204](https://github.com/ilovecode33/nice-details/issues/204)",
    );
    // Issue -> PRs cell (label differs from the group's "PR #42" link).
    expect(md).toContain("[#42](https://github.com/ilovecode33/nice-details/pull/42)");
    // The unlinked issue (#200, 0 comments, updated 2026-01-03) shows —.
    expect(md).toContain("| — | 0 | 2026-01-03 |");
  });

  it("tags permanent groups and marks branch groups ephemeral", () => {
    const md = renderSummaryMarkdown(summary);
    expect(md).toContain("### Production (`production`) [Permanent]");
    expect(md).toContain("### Shared preview (`preview`) [Permanent]");
    expect(md).toContain("### feat/x (`feat-x`) [ephemeral (branch)]");
    expect(md).toContain("PR #42");
  });

  it("escapes pipes in table cells and lists insights with their stable ids", () => {
    const md = renderSummaryMarkdown(summary);
    expect(md).toContain("Add \\| pipe test");
    expect(md).toContain("- [warn] `failing-checks` **1 PR failing** — #42");
    expect(md).toContain("Other workers (unregistered): mystery-worker");
  });

  it("surfaces section errors in the status block", () => {
    const md = renderSummaryMarkdown({
      ...summary,
      githubError: "GitHub /pulls? failed with 403",
      issuesError: "GitHub /issues? failed with 403",
      cloudflare: { ...summary.cloudflare, errors: ["d1 list: boom"] },
    });
    expect(md).toContain("- GitHub error: GitHub /pulls? failed with 403");
    expect(md).toContain("- GitHub issues error: GitHub /issues? failed with 403");
    expect(md).toContain("- Cloudflare error: d1 list: boom");
  });
});
