import { existsSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { walk } from "../context";
import type { Checkpoint } from "../types";

/**
 * Every ai-rules document must be reachable from the index; an unindexed rule
 * is undiscoverable by agents and therefore unenforced.
 */
export const aiRulesIndex: Checkpoint = ({ root, fail }) => {
  const aiRulesDir = join(root, "packages/ai-rules");
  const aiRulesIndex = readFileSync(join(aiRulesDir, "README.md"), "utf8");
  for (const file of walk(aiRulesDir)) {
    if (!file.endsWith(".md")) continue;
    if (["README.md", "CHANGELOG.md"].includes(basename(file))) continue;
    const rel = relative(aiRulesDir, file);
    if (!aiRulesIndex.includes(`(${rel})`)) {
      fail(
        "ai-rules-index",
        `packages/ai-rules/${rel} is not linked from packages/ai-rules/README.md`,
      );
    }
  }
  for (const link of aiRulesIndex.matchAll(/\]\(([^)]+\.md)\)/g)) {
    const target = join(aiRulesDir, link[1]);
    if (!existsSync(target)) {
      fail("ai-rules-index", `packages/ai-rules/README.md links missing file "${link[1]}"`);
    }
  }
};
