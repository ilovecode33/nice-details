import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Checkpoint } from "../types";

/**
 * Root scripts are the verification entrypoints. A `&&` chain asserts a total
 * order; independent checks belong in one parallel wave
 * (scripts/run-parallel.ts when present). Surviving chains must be
 * allowlisted here with the edge justification from the task-graph rule
 * (08-task-graph.md §3), and stale allowlist entries fail too.
 */
export const SERIAL_SCRIPT_ALLOWLIST: Record<string, string> = {
  "test:coverage":
    "data: coverage:check reads the coverage output that test:coverage:collect writes",
  "version:packages":
    "shared-state: format must run after changeset version rewrites versioned files",
};

export const scriptChains: Checkpoint = ({ root, fail }) => {
  const rootPkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
    scripts?: Record<string, string>;
  };
  const rootScripts = rootPkg.scripts ?? {};
  for (const [name, def] of Object.entries(rootScripts)) {
    if (def.includes("&&") && !(name in SERIAL_SCRIPT_ALLOWLIST)) {
      fail(
        "serial-script-chain",
        `package.json script "${name}" chains commands with && without a task-graph justification; ` +
          "run independent checks via scripts/run-parallel.ts or allowlist the edge in the script-chains checkpoint",
      );
    }
  }
  for (const name of Object.keys(SERIAL_SCRIPT_ALLOWLIST)) {
    if (!(rootScripts[name] ?? "").includes("&&")) {
      fail(
        "serial-script-allowlist",
        `SERIAL_SCRIPT_ALLOWLIST entry "${name}" no longer matches a && chain in package.json; remove the stale justification`,
      );
    }
  }
};
