import { readFileSync } from "node:fs";
import { basename, relative } from "node:path";
import type { Checkpoint, TurboTaskDef } from "../types";

/**
 * Turborepo task-graph invariants: every `dependsOn` target exists in the
 * merged graph, the same-package task graph is acyclic, and build-consuming
 * tasks keep the `^build` edge in the merged graph. A package override that
 * redeclares `dependsOn` without `^build` silently drops the inherited edge,
 * so the merged view (package tasks layered over the root template per task)
 * is what gets checked.
 */
export const turboGraph: Checkpoint = (ctx) => {
  const rootTasks = (ctx.rootTurbo.tasks ?? {}) as Record<string, TurboTaskDef>;

  function mergedTasks(override: Record<string, TurboTaskDef>): Record<string, TurboTaskDef> {
    const merged: Record<string, TurboTaskDef> = {};
    for (const name of new Set([...Object.keys(rootTasks), ...Object.keys(override)])) {
      merged[name] = { ...rootTasks[name], ...override[name] };
    }
    return merged;
  }

  function checkTaskGraph(label: string, merged: Record<string, TurboTaskDef>) {
    for (const [task, def] of Object.entries(merged)) {
      for (const dep of def.dependsOn ?? []) {
        const target = dep.startsWith("^") ? dep.slice(1) : dep;
        if (!(target in merged)) {
          ctx.fail(
            "task-graph-dangling-edge",
            `${label} task "${task}" dependsOn "${dep}", but no such task exists in the merged graph`,
          );
        }
      }
    }
    // Cycle check over same-package edges. `^name` edges point at dependency
    // packages' tasks (external nodes), so they can never close a local cycle.
    const state = new Map<string, "visiting" | "done">();
    const visit = (task: string, trail: string[]): void => {
      if (state.get(task) === "done") return;
      if (state.get(task) === "visiting") {
        ctx.fail(
          "task-graph-cycle",
          `${label} task graph has a cycle: ${[...trail, task].join(" -> ")}`,
        );
        return;
      }
      state.set(task, "visiting");
      for (const dep of merged[task]?.dependsOn ?? []) {
        if (!dep.startsWith("^") && dep in merged) visit(dep, [...trail, task]);
      }
      state.set(task, "done");
    };
    for (const task of Object.keys(merged)) visit(task, []);

    // Tasks that consume workspace dependencies' built output must keep the
    // `^build` edge in the merged graph; without it they typecheck/test/dev
    // against stale dist/ and fail (or pass) nondeterministically.
    for (const task of ["build", "typecheck", "test", "dev"]) {
      if (task in merged && !(merged[task].dependsOn ?? []).includes("^build")) {
        ctx.fail(
          "task-graph-missing-build-edge",
          `${label} task "${task}" must keep dependsOn "^build" in the merged graph`,
        );
      }
    }
  }

  checkTaskGraph("turbo.json", rootTasks);
  const turboOverrideFiles = [
    ...ctx.appFiles.filter((f) => basename(f) === "turbo.json"),
    ...ctx.pkgFiles.filter((f) => basename(f) === "turbo.json"),
  ];
  for (const file of turboOverrideFiles) {
    const rel = relative(ctx.root, file);
    const pkg = JSON.parse(readFileSync(file, "utf8")) as {
      tasks?: Record<string, TurboTaskDef>;
    };
    checkTaskGraph(rel, mergedTasks(pkg.tasks ?? {}));
  }
};
