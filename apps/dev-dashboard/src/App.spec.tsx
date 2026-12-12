// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Summary } from "../worker/api-types";
import App from "./App";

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
    {
      appId: "okr-realtime",
      label: "OKR Realtime",
      kind: "worker",
      url: "https://sync.ilovecode33.fyi",
      workflow: "deploy-okr-realtime.yml",
    },
  ],
  branchGroups: [
    {
      slug: "production",
      label: "Production",
      kind: "production",
      permanent: true,
      workers: [{ name: "cat-gallery", url: "https://cat-gallery.abc123.workers.dev" }],
      d1: [{ name: "cat-gallery", tables: 2 }],
      r2Buckets: ["cat-gallery-originals"],
      pagesDeployments: [],
    },
    {
      slug: "preview",
      label: "Shared preview",
      kind: "shared-preview",
      permanent: true,
      workers: [],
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
      workers: [
        { name: "cat-gallery-feat-x", url: "https://cat-gallery-feat-x.abc123.workers.dev" },
      ],
      d1: [{ name: "cat-gallery-feat-x" }],
      r2Buckets: ["cat-gallery-feat-x"],
      pagesDeployments: [],
    },
  ],
  unknownWorkers: ["mystery-worker"],
  pullRequests: [
    {
      number: 42,
      title: "Test PR",
      url: "https://github.com/ilovecode33/nice-details/pull/42",
      headRef: "feat/x",
      baseRef: "preview",
      author: "dev",
      updatedAt: "2026-01-01T00:00:00Z",
      checks: "passing",
      linkedIssueNumbers: [199, 204],
    },
  ],
  issues: [
    {
      number: 199,
      title: "Board feature",
      url: "https://github.com/ilovecode33/nice-details/issues/199",
      author: "dev",
      labels: ["type:feature", "area:ui"],
      assignees: ["dev"],
      comments: 2,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      linkedPrNumbers: [42],
    },
  ],
  insights: [
    {
      id: "d1-quota-pressure",
      tone: "warn",
      title: "D1 databases nearly full (9/10)",
      detail: "Merge PRs to free slots.",
    },
  ],
  cloudflare: {
    configured: true,
    workersTotal: 3,
    d1Count: 2,
    r2Count: 1,
    pagesCount: 0,
    errors: [],
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("renders production URLs, branch groups, insights, and PR checks", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(summary)),
    );
    render(<App />);
    expect(await screen.findByText("Production environments")).toBeTruthy();
    expect(screen.getByText("cat.ilovecode33.fyi/show")).toBeTruthy();
    expect(screen.getByText("sync.ilovecode33.fyi")).toBeTruthy();
    expect(screen.getByText("D1 databases nearly full (9/10)")).toBeTruthy();
    expect(screen.getByText("feat/x")).toBeTruthy();
    // "#42" appears twice now: the branch-group PR badge and the linked-PR
    // chip on issue #199.
    expect(screen.getAllByText("#42")).toHaveLength(2);
    expect(screen.getByText("passing")).toBeTruthy();
    // Linked issue/PR chips under the PR/issue titles point at GitHub.
    expect(screen.getByRole("link", { name: /Linked issue #199/ }).getAttribute("href")).toBe(
      "https://github.com/ilovecode33/nice-details/issues/199",
    );
    expect(screen.getByRole("link", { name: /Linked issue #204/ }).getAttribute("href")).toBe(
      "https://github.com/ilovecode33/nice-details/issues/204",
    );
    expect(screen.getByRole("link", { name: /Linked pull request #42/ }).getAttribute("href")).toBe(
      "https://github.com/ilovecode33/nice-details/pull/42",
    );
    // Production and Shared preview are permanent surfaces and say so; the
    // per-branch group does not get the tag.
    expect(screen.getAllByText("Permanent")).toHaveLength(2);
    expect(screen.getByText(/permanent surfaces/)).toBeTruthy();
    expect(screen.getByText("Open issues")).toBeTruthy();
    expect(screen.getByText(/#199 Board feature/)).toBeTruthy();
    expect(screen.getByText("type:feature")).toBeTruthy();
    expect(screen.getByText("area:ui")).toBeTruthy();
  });

  it("links the machine-readable forms from the footer", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(summary)),
    );
    render(<App />);
    expect(await screen.findByText("Machine-readable:")).toBeTruthy();
    const jsonLink = screen.getByRole("link", { name: "Summary JSON" });
    expect(jsonLink.getAttribute("href")).toBe("/api/summary");
    expect(screen.getByRole("link", { name: "Summary Markdown" }).getAttribute("href")).toBe(
      "/api/summary?format=md",
    );
    expect(screen.getByRole("link", { name: "Issues JSON" }).getAttribute("href")).toBe(
      "/api/issues",
    );
    expect(screen.getByRole("link", { name: "OpenAPI" }).getAttribute("href")).toBe(
      "/api/openapi.json",
    );
    expect(screen.getByRole("link", { name: "llms.txt" }).getAttribute("href")).toBe("/llms.txt");
  });

  it("renders fetch errors, empty states, and unconfigured Cloudflare", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    render(<App />);
    expect(await screen.findByText(/Failed to load summary/)).toBeTruthy();
  });

  it("renders empty groups and unknown workers from a minimal summary", async () => {
    const minimal: Summary = {
      ...summary,
      production: [],
      branchGroups: [],
      unknownWorkers: ["mystery-worker"],
      pullRequests: [],
      issues: [],
      insights: [],
      cloudflare: {
        configured: false,
        error: "Cloudflare API token not configured on this deployment.",
        d1Count: 0,
        r2Count: 0,
        pagesCount: 0,
        errors: [],
      },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(minimal)),
    );
    render(<App />);
    expect(await screen.findByText("No open pull requests.")).toBeTruthy();
    expect(screen.getByText(/No open issues\./)).toBeTruthy();
    expect(screen.getByText(/Other workers/)).toBeTruthy();
    expect(screen.getByText(/mystery-worker/)).toBeTruthy();
  });
});
