import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { walk } from "../context";
import type { Checkpoint } from "../types";

const BROWSER_TELEMETRY_APPS = ["blog", "cat-gallery", "dev-dashboard", "okr-web", "ui-landing"];
const WORKER_TELEMETRY_APPS = [
  "auth-gatekeeper",
  "blog-api",
  "cat-gallery",
  "dev-dashboard",
  "okr-realtime",
];

/**
 * Logging/telemetry coverage (see 06-infrastructure-toolchain.md §7):
 * every deployable browser app wires src/telemetry.ts through
 * @ilovecode33/logger + @ilovecode33/telemetry and initializes it from its
 * entry; every deployed Worker logs through createServerLogger (console +
 * PostHog forwarding); libraries must not depend on either package — apps
 * compose them.
 */
export const loggingTelemetry: Checkpoint = ({ root, fail }) => {
  for (const appName of BROWSER_TELEMETRY_APPS) {
    const base = join(root, "apps", appName);
    const telemetryPath = join(base, "src/telemetry.ts");
    if (!existsSync(telemetryPath)) {
      fail(
        "logging-telemetry-coverage",
        `apps/${appName} must have src/telemetry.ts wiring @ilovecode33/logger + @ilovecode33/telemetry`,
      );
      continue;
    }
    const telemetry = readFileSync(telemetryPath, "utf8");
    if (!telemetry.includes('from "@ilovecode33/logger"')) {
      fail(
        "logging-telemetry-coverage",
        `apps/${appName}/src/telemetry.ts must import @ilovecode33/logger`,
      );
    }
    if (!telemetry.includes('from "@ilovecode33/telemetry"')) {
      fail(
        "logging-telemetry-coverage",
        `apps/${appName}/src/telemetry.ts must import @ilovecode33/telemetry`,
      );
    }
    const mainEntry = readFileSync(join(base, "src/main.tsx"), "utf8");
    if (!mainEntry.includes('from "./telemetry"')) {
      fail(
        "logging-telemetry-coverage",
        `apps/${appName}/src/main.tsx must initialize telemetry from ./telemetry`,
      );
    }
    const pkg = JSON.parse(readFileSync(join(base, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };
    for (const dep of ["@ilovecode33/logger", "@ilovecode33/telemetry"]) {
      if (!pkg.dependencies?.[dep]) {
        fail("logging-telemetry-coverage", `apps/${appName}/package.json must depend on ${dep}`);
      }
    }
  }

  for (const appName of WORKER_TELEMETRY_APPS) {
    const appBase = join(root, "apps", appName);
    const hasServerLogger = walk(appBase).some(
      (file) =>
        file.endsWith(".ts") &&
        !file.includes("/node_modules/") &&
        !/\.spec\.tsx?$/.test(file) &&
        readFileSync(file, "utf8").includes("createServerLogger"),
    );
    if (!hasServerLogger) {
      fail(
        "logging-telemetry-coverage",
        `apps/${appName} Worker must log via createServerLogger from @ilovecode33/telemetry`,
      );
    }
    const pkg = JSON.parse(readFileSync(join(appBase, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };
    if (!pkg.dependencies?.["@ilovecode33/telemetry"]) {
      fail(
        "logging-telemetry-coverage",
        `apps/${appName}/package.json must depend on @ilovecode33/telemetry`,
      );
    }
  }

  for (const pkgName of readdirSync(join(root, "packages"))) {
    if (pkgName === "logger" || pkgName === "telemetry") continue;
    const pkgPath = join(root, "packages", pkgName, "package.json");
    if (!existsSync(pkgPath)) continue;
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
      dependencies?: Record<string, string>;
    };
    for (const dep of ["@ilovecode33/logger", "@ilovecode33/telemetry"]) {
      if (pkg.dependencies?.[dep]) {
        fail(
          "logging-telemetry-coverage",
          `packages/${pkgName} must not depend on ${dep}; logging/telemetry composition belongs to apps`,
        );
      }
    }
  }
};
