/** One invariant violation found by a checkpoint. */
export interface Violation {
  rule: string;
  detail: string;
}

/**
 * Checkpoint ids. Every checkpoint runs by default; callers select a subset
 * (or skip individual ids) via {@link RepoCheckOptions.checks}.
 */
export type CheckpointId =
  | "design-copy"
  | "mobile-css"
  | "css-modules"
  | "ui-library"
  | "workspace-conventions"
  | "caching-workflows"
  | "turbo-graph"
  | "script-chains"
  | "ci-job-graph"
  | "ai-rules-index"
  | "logging-telemetry"
  | "issue-templates"
  | "pr-template";

export const CHECKPOINT_IDS: readonly CheckpointId[] = [
  "design-copy",
  "mobile-css",
  "css-modules",
  "ui-library",
  "workspace-conventions",
  "caching-workflows",
  "turbo-graph",
  "script-chains",
  "ci-job-graph",
  "ai-rules-index",
  "logging-telemetry",
  "issue-templates",
  "pr-template",
];

export interface RepoCheckOptions {
  /** Directory to check. Defaults to the enclosing repository root. */
  root?: string;
  /**
   * Per-checkpoint enablement. Omitted entries default to `true`, so
   * `undefined` runs every checkpoint. Unknown ids throw.
   */
  checks?: Partial<Record<CheckpointId, boolean>>;
}

export interface TurboTaskDef {
  dependsOn?: string[];
  env?: string[];
  outputs?: string[];
  cache?: boolean;
}

export interface TurboConfigLike {
  tasks?: Record<string, TurboTaskDef>;
}

/** Shared state handed to every checkpoint during one run. */
export interface CheckContext {
  root: string;
  appFiles: string[];
  pkgFiles: string[];
  allSrcFiles: string[];
  rootTurbo: TurboConfigLike;
  violations: Violation[];
  fail: (rule: string, detail: string) => void;
}

export type Checkpoint = (ctx: CheckContext) => void;
