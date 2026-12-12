/**
 * CLI for @ilovecode33/repo-rules.
 *
 * Usage: node dist/cli.js [--root=<path>] [--only=<id,id>] [--skip=<id,id>]
 *
 * All checkpoints run by default. `--only` runs exactly the listed
 * checkpoints; `--skip` disables the listed ones. The two flags are mutually
 * exclusive. Exit codes: 0 = no violations, 1 = violations found,
 * 2 = usage/configuration error.
 */
import { runRepoChecks } from "./run-checks";
import { CHECKPOINT_IDS, type CheckpointId, type RepoCheckOptions } from "./types";

function parseIds(value: string, flag: string): CheckpointId[] {
  const ids = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const id of ids) {
    if (!(CHECKPOINT_IDS as readonly string[]).includes(id)) {
      console.error(
        `repo-rules: unknown checkpoint "${id}" in ${flag}; known checkpoints: ${CHECKPOINT_IDS.join(", ")}`,
      );
      process.exit(2);
    }
  }
  return ids as CheckpointId[];
}

const args = process.argv.slice(2);
let root: string | undefined;
let only: CheckpointId[] | undefined;
let skip: CheckpointId[] | undefined;

for (const arg of args) {
  if (arg === "--help" || arg === "-h") {
    console.log(
      "usage: node dist/cli.js [--root=<path>] [--only=<id,id>] [--skip=<id,id>]\n" +
        `checkpoints: ${CHECKPOINT_IDS.join(", ")}`,
    );
    process.exit(0);
  } else if (arg.startsWith("--root=")) {
    root = arg.slice("--root=".length);
  } else if (arg.startsWith("--only=")) {
    only = parseIds(arg.slice("--only=".length), "--only");
  } else if (arg.startsWith("--skip=")) {
    skip = parseIds(arg.slice("--skip=".length), "--skip");
  } else {
    console.error(`repo-rules: unknown argument "${arg}" (try --help)`);
    process.exit(2);
  }
}

if (only && skip) {
  console.error("repo-rules: --only and --skip are mutually exclusive");
  process.exit(2);
}

const checks: RepoCheckOptions["checks"] = {};
if (only) {
  for (const id of CHECKPOINT_IDS) checks[id] = only.includes(id);
} else if (skip) {
  for (const id of skip) checks[id] = false;
}

let violations;
try {
  violations = runRepoChecks({ root, checks });
} catch (err) {
  console.error(`repo-rules: ${(err as Error).message}`);
  process.exit(2);
}

if (violations.length > 0) {
  console.error(
    `Repository rule check failed (${violations.length} violation${violations.length === 1 ? "" : "s"}):\n`,
  );
  for (const v of violations) console.error(`  - [${v.rule}] ${v.detail}`);
  process.exit(1);
}

console.log("Repository rule check passed (0 violations).");
