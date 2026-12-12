// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Summary } from "./api-types";
import {
  negotiateRootFormat,
  normalizeSummary,
  QueryError,
  queryGroup,
  querySummary,
  resolveFormat,
} from "./query";

const summary: Summary = {
  apiVersion: 1,
  generatedAt: "2026-01-01T00:00:00.000Z",
  production: [
    {
      appId: "cat-gallery",
      label: "Cat Gallery",
      kind: "worker",
      url: "https://cat.example/show",
      workflow: "deploy-cat.yml",
    },
    {
      appId: "blog",
      label: "Blog",
      kind: "pages",
      url: "https://blog.example",
      workflow: "deploy-blog.yml",
    },
  ],
  branchGroups: [
    {
      slug: "production",
      label: "Production",
      kind: "production",
      permanent: true,
      workers: [{ name: "cat-gallery" }],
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
      prUrl: "https://github.com/x/pull/42",
      workers: [{ name: "cat-gallery-feat-x" }],
      d1: [],
      r2Buckets: [],
      pagesDeployments: [],
    },
  ],
  unknownWorkers: ["mystery-worker"],
  pullRequests: [
    {
      number: 42,
      title: "Feat X title",
      url: "https://github.com/x/pull/42",
      headRef: "feat/x",
      baseRef: "preview",
      author: "dev",
      updatedAt: "2026-01-01T00:00:00Z",
      checks: "passing",
      linkedIssueNumbers: [199],
    },
    {
      number: 7,
      title: "Other PR",
      url: "https://github.com/x/pull/7",
      headRef: "fix/y",
      baseRef: "preview",
      author: "ops",
      updatedAt: "2026-01-01T00:00:00Z",
      checks: "failing",
      linkedIssueNumbers: [],
    },
  ],
  issues: [
    {
      number: 199,
      title: "Board feature",
      url: "https://github.com/x/issues/199",
      author: "dev",
      labels: ["type:feature", "area:ui"],
      assignees: [],
      comments: 1,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      linkedPrNumbers: [42],
    },
    {
      number: 200,
      title: "Cleanup chore",
      url: "https://github.com/x/issues/200",
      author: "ops",
      labels: ["type:chore"],
      assignees: ["dev"],
      comments: 0,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      linkedPrNumbers: [],
    },
  ],
  insights: [{ id: "failing-checks", tone: "warn", title: "1 PR failing", detail: "#7" }],
  cloudflare: {
    configured: true,
    workersTotal: 4,
    d1Count: 1,
    r2Count: 0,
    pagesCount: 0,
    errors: [],
  },
};

describe("resolveFormat / negotiateRootFormat", () => {
  it("prefers explicit ?format= over Accept, and validates it", () => {
    expect(resolveFormat(new URL("http://x/api/summary?format=md"), "application/json")).toBe(
      "markdown",
    );
    expect(resolveFormat(new URL("http://x/api/summary?format=txt"), null)).toBe("text");
    expect(resolveFormat(new URL("http://x/api/summary?format=json"), "text/markdown")).toBe(
      "json",
    );
    expect(() => resolveFormat(new URL("http://x/api/summary?format=xml"), null)).toThrow(
      QueryError,
    );
  });

  it("negotiates Accept for the API (JSON default) and the root (HTML -> null)", () => {
    expect(resolveFormat(new URL("http://x/api/summary"), "text/markdown, */*")).toBe("markdown");
    expect(resolveFormat(new URL("http://x/api/summary"), "application/json")).toBe("json");
    expect(resolveFormat(new URL("http://x/api/summary"), null)).toBe("json");
    expect(negotiateRootFormat(new URL("http://x/"), "text/html,application/xhtml+xml")).toBeNull();
    expect(negotiateRootFormat(new URL("http://x/"), "text/markdown")).toBe("markdown");
    expect(negotiateRootFormat(new URL("http://x/"), "application/json")).toBe("json");
    expect(negotiateRootFormat(new URL("http://x/?format=md"), "text/html")).toBe("markdown");
  });
});

describe("querySummary", () => {
  it("returns all sections plus meta by default", () => {
    const { payload } = querySummary(summary, new URL("http://x/api/summary"));
    expect(Object.keys(payload)).toEqual(
      expect.arrayContaining([
        "apiVersion",
        "generatedAt",
        "production",
        "branchGroups",
        "pullRequests",
        "insights",
        "cloudflare",
      ]),
    );
  });

  it("selects sections and rejects unknown ones", () => {
    const { payload, view } = querySummary(
      summary,
      new URL("http://x/api/summary?sections=production,pullRequests"),
    );
    expect(payload.production).toHaveLength(2);
    expect(payload).not.toHaveProperty("branchGroups");
    expect(view.branchGroups).toEqual([]);
    expect(() => querySummary(summary, new URL("http://x/api/summary?sections=nope"))).toThrow(
      QueryError,
    );
  });

  it("filters by pr (PR + its group), checks, app, slug, and q", () => {
    const byPr = querySummary(summary, new URL("http://x/api/summary?pr=42"));
    expect((byPr.payload.pullRequests as unknown[]).length).toBe(1);
    expect((byPr.payload.branchGroups as Array<{ slug: string }>).map((g) => g.slug)).toEqual([
      "feat-x",
    ]);

    const failing = querySummary(summary, new URL("http://x/api/summary?checks=failing"));
    expect(
      (failing.payload.pullRequests as Array<{ number: number }>).map((p) => p.number),
    ).toEqual([7]);

    const byApp = querySummary(summary, new URL("http://x/api/summary?app=cat-gallery"));
    expect(byApp.payload.production).toMatchObject([{ appId: "cat-gallery" }]);

    const bySlug = querySummary(summary, new URL("http://x/api/summary?slug=production"));
    expect(bySlug.payload.branchGroups).toMatchObject([{ slug: "production", permanent: true }]);

    const byQ = querySummary(summary, new URL("http://x/api/summary?q=feat%20x"));
    expect(byQ.payload.pullRequests).toMatchObject([{ number: 42 }]);
  });

  it("filters issues by label and author (author also filters PRs)", () => {
    const byLabel = querySummary(summary, new URL("http://x/api/issues?label=type:chore"), [
      "issues",
    ]);
    expect(byLabel.payload.issues).toMatchObject([{ number: 200 }]);

    const byAuthor = querySummary(summary, new URL("http://x/api/issues?author=ops"), ["issues"]);
    expect(byAuthor.payload.issues).toMatchObject([{ number: 200 }]);

    const summaryByAuthor = querySummary(summary, new URL("http://x/api/summary?author=dev"));
    expect(summaryByAuthor.payload.pullRequests).toMatchObject([{ number: 42 }]);
    expect(summaryByAuthor.payload.issues).toMatchObject([{ number: 199 }]);

    const issuesSection = querySummary(summary, new URL("http://x/api/summary?sections=issues"));
    expect(Object.keys(issuesSection.payload).sort()).toEqual([
      "apiVersion",
      "generatedAt",
      "issues",
    ]);
  });

  it("free-text q matches linked issue/PR numbers (#<n>) in both directions", () => {
    const byLinkedIssue = querySummary(summary, new URL("http://x/api/summary?q=%23199"));
    expect(
      (byLinkedIssue.payload.pullRequests as Array<{ number: number }>).map((p) => p.number),
    ).toEqual([42]);

    const byLinkedPr = querySummary(summary, new URL("http://x/api/summary?q=%2342"));
    expect((byLinkedPr.payload.issues as Array<{ number: number }>).map((i) => i.number)).toEqual([
      199,
    ]);

    // A bare number search also hits the "#<n>" linked haystacks.
    const bare = querySummary(summary, new URL("http://x/api/pull-requests?q=199"), [
      "pullRequests",
    ]);
    expect(bare.payload.pullRequests).toMatchObject([{ number: 42 }]);
  });

  it("rejects invalid pr/checks values", () => {
    expect(() => querySummary(summary, new URL("http://x/api/summary?pr=abc"))).toThrow(QueryError);
    expect(() => querySummary(summary, new URL("http://x/api/summary?checks=green"))).toThrow(
      QueryError,
    );
  });

  it("forced sections (dedicated endpoints) keep only that section", () => {
    const { payload } = querySummary(
      summary,
      new URL("http://x/api/pull-requests?checks=failing"),
      ["pullRequests"],
    );
    expect(Object.keys(payload).sort()).toEqual(["apiVersion", "generatedAt", "pullRequests"]);
    expect(payload.pullRequests).toMatchObject([{ number: 7 }]);
  });
});

describe("queryGroup / normalizeSummary", () => {
  it("finds a group by slug and returns null for unknown slugs", () => {
    expect(queryGroup(summary, "feat-x")?.payload.group).toMatchObject({
      slug: "feat-x",
      prNumber: 42,
    });
    expect(queryGroup(summary, "nope")).toBeNull();
  });

  it("backfills kind/permanent/id/apiVersion on stale cached payloads", () => {
    const stale = {
      generatedAt: "2026-01-01T00:00:00.000Z",
      branchGroups: [
        {
          slug: "production",
          label: "Production",
          workers: [],
          d1: [],
          r2Buckets: [],
          pagesDeployments: [],
        },
      ],
      // Pre-link-fields entries (no linked* arrays) alongside an entry that
      // already carries them (must be preserved as-is).
      pullRequests: [{ number: 42, linkedIssueNumbers: [199] }, { number: 7 }],
      issues: [{ number: 199 }],
      insights: [{ tone: "warn", title: "t", detail: "d" }],
    };
    const normalized = normalizeSummary(stale);
    expect(normalized.apiVersion).toBe(1);
    expect(normalized.branchGroups[0]).toMatchObject({ kind: "production", permanent: true });
    expect(normalized.insights[0].id).toBe("insight-1");
    expect(normalized.production).toEqual([]);
    expect(normalized.pullRequests[0].linkedIssueNumbers).toEqual([199]);
    expect(normalized.pullRequests[1].linkedIssueNumbers).toEqual([]);
    expect(normalized.issues[0].linkedPrNumbers).toEqual([]);
    expect(normalized.cloudflare.configured).toBe(false);
  });
});
