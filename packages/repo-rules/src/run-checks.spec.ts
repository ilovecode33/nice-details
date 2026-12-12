import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { runRepoChecks } from "./run-checks";
import { CHECKPOINT_IDS, type CheckpointId, type RepoCheckOptions } from "./types";

const fixtures: string[] = [];
afterEach(() => {
  for (const dir of fixtures.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function makeFixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "repo-rules-"));
  fixtures.push(root);
  for (const [rel, content] of Object.entries(files)) {
    const path = join(root, rel);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, content);
  }
  return root;
}

function only(id: CheckpointId): RepoCheckOptions["checks"] {
  return Object.fromEntries(CHECKPOINT_IDS.map((c) => [c, c === id])) as RepoCheckOptions["checks"];
}

function none(): RepoCheckOptions["checks"] {
  return Object.fromEntries(CHECKPOINT_IDS.map((c) => [c, false])) as RepoCheckOptions["checks"];
}

describe("runRepoChecks", () => {
  it("ai-rules-index flags an unindexed document and passes once linked", () => {
    const root = makeFixture({
      "packages/ai-rules/README.md": "# Index\n",
      "packages/ai-rules/04-workflow/08-task-graph.md": "# Task graphs\n",
    });
    const before = runRepoChecks({ root, checks: only("ai-rules-index") });
    expect(before).toHaveLength(1);
    expect(before[0].rule).toBe("ai-rules-index");
    expect(before[0].detail).toContain("08-task-graph.md");

    writeFileSync(
      join(root, "packages/ai-rules/README.md"),
      "# Index\n\n[08 · Task graphs](04-workflow/08-task-graph.md)\n",
    );
    expect(runRepoChecks({ root, checks: only("ai-rules-index") })).toEqual([]);
  });

  it("pr-template flags a missing template and missing maintained-entries markers", () => {
    const empty = makeFixture({});
    const missing = runRepoChecks({ root: empty, checks: only("pr-template") });
    expect(missing).toHaveLength(1);
    expect(missing[0].rule).toBe("pr-template");

    const partial = makeFixture({
      ".github/pull_request_template.md": "# Pull request\n\n## Summary\n",
    });
    const incomplete = runRepoChecks({ root: partial, checks: only("pr-template") });
    expect(incomplete.length).toBeGreaterThan(0);
    expect(incomplete.every((v) => v.rule === "pr-template")).toBe(true);

    const root = makeFixture({
      ".github/pull_request_template.md":
        "## Entries in this PR (maintained)\nRefs #<n> / Closes #<n>\n## Verification\n",
    });
    expect(runRepoChecks({ root, checks: only("pr-template") })).toEqual([]);
  });

  it("issue-templates flags missing forms and enabled blank issues", () => {
    const empty = makeFixture({});
    const missing = runRepoChecks({ root: empty, checks: only("issue-templates") });
    expect(missing.length).toBeGreaterThan(0);
    expect(missing.every((v) => v.rule === "issue-templates")).toBe(true);

    const root = makeFixture({
      ".github/ISSUE_TEMPLATE/feature.yml": 'name: Feature\nlabels: ["type:feature"]\n',
      ".github/ISSUE_TEMPLATE/bug.yml": 'name: Bug\nlabels: ["type:bug"]\n',
      ".github/ISSUE_TEMPLATE/todo.yml": 'name: Todo\nlabels: ["type:chore"]\n',
      ".github/ISSUE_TEMPLATE/config.yml": "blank_issues_enabled: true\n",
    });
    const blankEnabled = runRepoChecks({ root, checks: only("issue-templates") });
    expect(blankEnabled).toHaveLength(1);
    expect(blankEnabled[0].detail).toContain("blank_issues_enabled");

    writeFileSync(join(root, ".github/ISSUE_TEMPLATE/config.yml"), "blank_issues_enabled: false\n");
    expect(runRepoChecks({ root, checks: only("issue-templates") })).toEqual([]);
  });

  it("script-chains flags unjustified && chains and stale allowlist entries", () => {
    const root = makeFixture({
      "package.json": JSON.stringify({
        name: "fixture",
        scripts: { lint: "bun run a && bun run b", ok: "bun run a" },
      }),
    });
    const violations = runRepoChecks({ root, checks: only("script-chains") });
    expect(violations.some((v) => v.rule === "serial-script-chain")).toBe(true);
    expect(violations.some((v) => v.rule === "serial-script-allowlist")).toBe(true);

    expect(runRepoChecks({ root, checks: none() })).toEqual([]);
  });

  it("turbo-graph flags dangling dependsOn targets in the merged graph", () => {
    const root = makeFixture({
      "turbo.json": JSON.stringify({
        tasks: {
          build: { dependsOn: ["^nope"] },
          typecheck: { dependsOn: ["^build"] },
          test: { dependsOn: ["^build"] },
          dev: { dependsOn: ["^build"] },
          clean: { cache: false },
        },
      }),
    });
    const violations = runRepoChecks({ root, checks: only("turbo-graph") });
    expect(violations.some((v) => v.rule === "task-graph-dangling-edge")).toBe(true);
  });

  it("throws on unknown checkpoint ids so typos cannot silently skip checks", () => {
    expect(() =>
      runRepoChecks({ checks: { bogus: true } as unknown as RepoCheckOptions["checks"] }),
    ).toThrow(/unknown repo-rules checkpoint "bogus"/);
  });

  // The real repository must pass every checkpoint individually; this also
  // guards against a checkpoint being dropped from the registry by accident.
  const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
  for (const id of CHECKPOINT_IDS) {
    it(`checkpoint ${id} passes on this repository`, () => {
      expect(runRepoChecks({ root: repoRoot, checks: only(id) })).toEqual([]);
    });
  }
});
