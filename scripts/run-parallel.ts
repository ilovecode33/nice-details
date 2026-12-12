#!/usr/bin/env bun
/**
 * Run one wave of independent verification commands concurrently.
 *
 * Usage: bun scripts/run-parallel.ts <command> [...]
 *
 * Each argument is either a root package.json script name (run via
 * `bun run <name>`) or a shell command containing spaces. Every command runs
 * to completion — there is no fail-fast, so one invocation reports all
 * failures in the wave. Exits 1 when any command failed.
 *
 * Precondition (see packages/ai-rules/04-workflow/08-task-graph.md): the
 * commands form one wave, i.e. none of them depends on another's output and
 * none writes state another one reads. Read-only checks on a frozen tree
 * satisfy this; build/test phases with producer-consumer edges do not and
 * belong in a single Turborepo invocation instead.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const rootPkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
  scripts?: Record<string, string>;
};
const knownScripts = new Set(Object.keys(rootPkg.scripts ?? {}));

const commands = process.argv.slice(2);
if (commands.length === 0) {
  console.error("usage: bun scripts/run-parallel.ts <script-or-command> [...]");
  process.exit(2);
}
for (const command of commands) {
  if (!command.includes(" ") && !knownScripts.has(command)) {
    console.error(`run-parallel: unknown root script "${command}"`);
    process.exit(2);
  }
}

function run(command: string): Promise<{ label: string; code: number }> {
  const isScript = !command.includes(" ");
  const [file, args] = isScript
    ? ["bun", ["run", command]]
    : [process.env.SHELL ?? "/bin/sh", ["-c", command]];
  return new Promise((resolve) => {
    const child = spawn(file, args, { cwd: ROOT, stdio: "inherit" });
    child.on("error", (err) => {
      console.error(`run-parallel: failed to start "${command}": ${err.message}`);
      resolve({ label: command, code: 1 });
    });
    child.on("close", (code) => resolve({ label: command, code: code ?? 1 }));
  });
}

console.log(`run-parallel: running ${commands.length} command(s) concurrently`);
const results = await Promise.all(commands.map(run));
const failed = results.filter((r) => r.code !== 0);
if (failed.length > 0) {
  console.error(
    `run-parallel: ${failed.length} of ${results.length} command(s) failed: ${failed
      .map((r) => r.label)
      .join(", ")}`,
  );
  process.exit(1);
}
console.log(`run-parallel: all ${results.length} command(s) passed`);
