import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Checkpoint } from "../types";

/**
 * CI jobs are the parallel-wave layer of the workflow graph. Primary
 * verification jobs must stay independent; only the stable aggregator may
 * `needs` another job, and only to report its result as the required check.
 * Steps inside one job are a setup pipeline and are intentionally not policed
 * here — splitting them into jobs duplicates setup cost and is a measured
 * trade-off (see 08-task-graph.md), not an invariant.
 */
export const CI_AGGREGATOR_JOBS: Record<string, string> = {
  e2e: "stable required-check name aggregating the e2e-suite matrix result",
};

export const ciJobGraph: Checkpoint = ({ root, fail }) => {
  const ciWorkflow = readFileSync(join(root, ".github/workflows/ci.yml"), "utf8");
  const jobNeeds = new Map<string, string[]>();
  {
    let inJobs = false;
    let currentJob: string | null = null;
    let collectingNeeds = false;
    for (const line of ciWorkflow.split("\n")) {
      if (/^jobs:$/.test(line)) {
        inJobs = true;
        continue;
      }
      if (!inJobs) continue;
      const jobMatch = line.match(/^ {2}([\w-]+):$/);
      if (jobMatch) {
        currentJob = jobMatch[1];
        jobNeeds.set(currentJob, []);
        collectingNeeds = false;
        continue;
      }
      if (!currentJob) continue;
      const needsMatch = line.match(/^ {4}needs:\s*(.*)$/);
      if (needsMatch) {
        const value = needsMatch[1].trim();
        const needs = jobNeeds.get(currentJob)!;
        if (value.startsWith("[")) {
          needs.push(
            ...value
              .replace(/[[\]]/g, "")
              .split(",")
              .map((s) => s.trim().replace(/^["']|["']$/g, ""))
              .filter(Boolean),
          );
          collectingNeeds = false;
        } else if (value) {
          needs.push(value.replace(/^["']|["']$/g, ""));
          collectingNeeds = false;
        } else {
          collectingNeeds = true;
        }
        continue;
      }
      if (collectingNeeds) {
        const itemMatch = line.match(/^ {6}-\s*(.+)$/);
        if (itemMatch) {
          jobNeeds.get(currentJob)!.push(itemMatch[1].trim().replace(/^["']|["']$/g, ""));
        } else if (line.trim()) {
          collectingNeeds = false;
        }
      }
    }
  }
  if (jobNeeds.size === 0) {
    fail("ci-job-serialization", "could not parse any jobs from .github/workflows/ci.yml");
  }
  for (const [job, needs] of jobNeeds) {
    for (const target of needs) {
      if (!jobNeeds.has(target)) {
        fail(
          "ci-job-serialization",
          `.github/workflows/ci.yml job "${job}" needs unknown job "${target}"`,
        );
      }
    }
    if (needs.length > 0 && !(job in CI_AGGREGATOR_JOBS)) {
      fail(
        "ci-job-serialization",
        `.github/workflows/ci.yml job "${job}" declares needs (${needs.join(", ")}); ` +
          "verification jobs must stay parallel — only an aggregator job may needs another (see CI_AGGREGATOR_JOBS)",
      );
    }
  }
};
