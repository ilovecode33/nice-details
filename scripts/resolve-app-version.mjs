import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));
const CHANGESET_DIR = join(REPO_ROOT, ".changeset");
const CHANGESET_BIN = join(REPO_ROOT, "node_modules", ".bin", "changeset");

function hasPendingChangesets() {
  if (!existsSync(CHANGESET_DIR)) return false;
  return readdirSync(CHANGESET_DIR).some((entry) => entry.endsWith(".md") && entry !== "README.md");
}

/**
 * Resolves the effective app version for a build without mutating workspace files.
 * Uses `PUBLIC_APP_VERSION` when provided, otherwise runs a Changesets dry-run
 * (`changeset status --output`) so a merged PR embeds its upcoming release version
 * immediately without waiting for the version-bump commit.
 * @param {URL} packageJsonUrl
 * @returns {string}
 */
export function resolveAppVersion(packageJsonUrl) {
  const pkg = JSON.parse(readFileSync(packageJsonUrl, "utf8"));

  const override = process.env.PUBLIC_APP_VERSION?.trim();
  if (override) return override;

  if (!hasPendingChangesets() || !existsSync(CHANGESET_BIN)) {
    return pkg.version;
  }

  const outputPath = join(tmpdir(), `changeset-status-${process.pid}-${Date.now()}.json`);
  try {
    execFileSync(CHANGESET_BIN, ["status", "--output", outputPath], {
      cwd: REPO_ROOT,
      stdio: "ignore",
    });
    const status = JSON.parse(readFileSync(outputPath, "utf8"));
    const match = status.releases?.find((item) => item.name === pkg.name);
    return match?.newVersion || pkg.version;
  } catch {
    return pkg.version;
  } finally {
    rmSync(outputPath, { force: true });
  }
}
