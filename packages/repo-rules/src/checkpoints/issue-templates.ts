import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Checkpoint } from "../types";

const REQUIRED_TEMPLATES: ReadonlyArray<{ file: string; label: string }> = [
  { file: "feature.yml", label: "type:feature" },
  { file: "bug.yml", label: "type:bug" },
  { file: "todo.yml", label: "type:chore" },
];

/**
 * The issues workflow (09-issues-workflow.md) is enforced structurally:
 * the feature/bug/todo forms must exist, each applying its `type:*` label,
 * and blank issues must stay disabled so work enters through a template.
 */
export const issueTemplates: Checkpoint = ({ root, fail }) => {
  const dir = join(root, ".github/ISSUE_TEMPLATE");
  for (const { file, label } of REQUIRED_TEMPLATES) {
    const path = join(dir, file);
    if (!existsSync(path)) {
      fail(
        "issue-templates",
        `.github/ISSUE_TEMPLATE/${file} is missing (issues workflow requires the feature/bug/todo forms)`,
      );
      continue;
    }
    if (!readFileSync(path, "utf8").includes(label)) {
      fail("issue-templates", `.github/ISSUE_TEMPLATE/${file} must apply the ${label} label`);
    }
  }
  const configPath = join(dir, "config.yml");
  if (!existsSync(configPath)) {
    fail(
      "issue-templates",
      ".github/ISSUE_TEMPLATE/config.yml is missing (blank_issues_enabled must be false)",
    );
  } else if (!/blank_issues_enabled:\s*false/.test(readFileSync(configPath, "utf8"))) {
    fail(
      "issue-templates",
      ".github/ISSUE_TEMPLATE/config.yml must set blank_issues_enabled: false",
    );
  }
};
