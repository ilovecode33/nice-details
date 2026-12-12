import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Checkpoint } from "../types";

const REQUIRED_MARKERS = [
  "Entries in this PR (maintained)",
  "Refs #<n>",
  "Closes #<n>",
  "Verification",
] as const;

/**
 * Every PR starts from `.github/pull_request_template.md`, whose maintained
 * entries-comment section is the living index of what the PR contains
 * (09-issues-workflow.md). The template file itself is the structural half
 * of that rule; keeping the comment current is agent discipline.
 */
export const prTemplate: Checkpoint = ({ root, fail }) => {
  const path = join(root, ".github/pull_request_template.md");
  if (!existsSync(path)) {
    fail(
      "pr-template",
      ".github/pull_request_template.md is missing (every PR must start from the maintained-entries template)",
    );
    return;
  }
  const content = readFileSync(path, "utf8");
  for (const marker of REQUIRED_MARKERS) {
    if (!content.includes(marker)) {
      fail(
        "pr-template",
        `.github/pull_request_template.md must contain "${marker}" (maintained entries comment + linking/verification sections)`,
      );
    }
  }
};
