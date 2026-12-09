#!/usr/bin/env bun
/**
 * Checks whether a workspace package is affected relative to a git base ref
 * (default `origin/main`) using Turborepo's dependency graph, plus optional
 * extra path prefixes (such as `e2e/`).
 *
 * Prints `affected=true` or `affected=false` and exits 0. Fails open
 * (`affected=true`) when git history or Turbo output cannot be determined so CI
 * never skips a check by mistake.
 *
 * Usage:
 *   bun scripts/is-affected.mjs @ilovecode33/ui-landing [--base=origin/main] [--extra-paths=e2e/,scripts/]
 */
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const targetPackage = args.find((arg) => !arg.startsWith("--"));
const baseArg = args.find((arg) => arg.startsWith("--base="))?.slice("--base=".length);
const extraPathsArg = args
  .find((arg) => arg.startsWith("--extra-paths="))
  ?.slice("--extra-paths=".length);

if (!targetPackage) {
  console.error(
    "Usage: bun scripts/is-affected.mjs <package-name> [--base=REF] [--extra-paths=a,b]",
  );
  process.exit(2);
}

const baseRef = baseArg || process.env.TURBO_SCM_BASE || "origin/main";
const extraPaths = extraPathsArg
  ? extraPathsArg
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
  : [];

function run(cmd, cmdArgs, extraEnv) {
  return execFileSync(cmd, cmdArgs, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: extraEnv ? { ...process.env, ...extraEnv } : process.env,
  }).trim();
}

function report(affected, reason) {
  console.log(`affected=${affected}`);
  console.error(`[is-affected] ${targetPackage}: ${affected} (${reason})`);
  process.exit(0);
}

try {
  // Verify the base ref is reachable before running diff/affected queries.
  run("git", ["rev-parse", "--verify", baseRef]);
} catch {
  report(true, `base ref ${baseRef} unavailable — failing open`);
}

if (extraPaths.length > 0) {
  try {
    const changed = run("git", ["diff", "--name-only", `${baseRef}...HEAD`])
      .split("\n")
      .filter(Boolean);
    const matched = changed.find((file) =>
      extraPaths.some((prefix) => file === prefix || file.startsWith(prefix)),
    );
    if (matched) {
      report(true, `matched extra path (${matched})`);
    }
  } catch {
    report(true, "git diff failed — failing open");
  }
}

try {
  const raw = run(
    "bunx",
    ["turbo", "ls", "--affected", "--output=json", `--filter=${targetPackage}`],
    { TURBO_SCM_BASE: baseRef, TURBO_SCM_HEAD: "HEAD" },
  );
  const parsed = JSON.parse(raw);
  const items = parsed?.packages?.items ?? [];
  const affected = items.some((pkg) => pkg?.name === targetPackage);
  report(affected, affected ? "in turbo affected graph" : "not affected by diff");
} catch {
  report(true, "turbo affected query failed — failing open");
}
