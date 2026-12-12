import { aiRulesIndex } from "./checkpoints/ai-rules-index";
import { cachingWorkflows } from "./checkpoints/caching-workflows";
import { ciJobGraph } from "./checkpoints/ci-job-graph";
import { cssModules } from "./checkpoints/css-modules";
import { loggingTelemetry } from "./checkpoints/logging-telemetry";
import { designCopy } from "./checkpoints/design-copy";
import { issueTemplates } from "./checkpoints/issue-templates";
import { mobileCss } from "./checkpoints/mobile-css";
import { prTemplate } from "./checkpoints/pr-template";
import { scriptChains } from "./checkpoints/script-chains";
import { turboGraph } from "./checkpoints/turbo-graph";
import { uiLibrary } from "./checkpoints/ui-library";
import { workspaceConventions } from "./checkpoints/workspace-conventions";
import { createContext, findRepoRoot } from "./context";
import {
  CHECKPOINT_IDS,
  type Checkpoint,
  type CheckpointId,
  type RepoCheckOptions,
  type Violation,
} from "./types";

export const CHECKPOINTS: Record<CheckpointId, Checkpoint> = {
  "design-copy": designCopy,
  "mobile-css": mobileCss,
  "css-modules": cssModules,
  "ui-library": uiLibrary,
  "workspace-conventions": workspaceConventions,
  "caching-workflows": cachingWorkflows,
  "turbo-graph": turboGraph,
  "script-chains": scriptChains,
  "ci-job-graph": ciJobGraph,
  "ai-rules-index": aiRulesIndex,
  "logging-telemetry": loggingTelemetry,
  "issue-templates": issueTemplates,
  "pr-template": prTemplate,
};

/**
 * Run repository invariant checkpoints against `root` (default: enclosing
 * repository root). Every checkpoint runs unless explicitly disabled via
 * `options.checks[id] === false`. Unknown checkpoint ids throw so a typo in
 * configuration fails loudly instead of silently skipping a check.
 */
export function runRepoChecks(options: RepoCheckOptions = {}): Violation[] {
  const requested = options.checks ?? {};
  for (const id of Object.keys(requested)) {
    if (!(id in CHECKPOINTS)) {
      throw new Error(
        `unknown repo-rules checkpoint "${id}"; known checkpoints: ${CHECKPOINT_IDS.join(", ")}`,
      );
    }
  }
  const root = options.root ?? findRepoRoot(process.cwd());
  const ctx = createContext(root);
  for (const id of CHECKPOINT_IDS) {
    if (requested[id] === false) continue;
    CHECKPOINTS[id](ctx);
  }
  return ctx.violations;
}
