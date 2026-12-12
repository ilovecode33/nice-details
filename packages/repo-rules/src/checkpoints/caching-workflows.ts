import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Checkpoint } from "../types";

/**
 * Caching (turbo.json, _headers) and CI / Deploy workflow invariants,
 * including Lighthouse coverage for every browser-facing frontend app.
 */
export const cachingWorkflows: Checkpoint = ({ root, rootTurbo, fail }) => {
  if ((rootTurbo.tasks?.build?.env?.length ?? 0) > 0) {
    fail(
      "turbo-root-env",
      "root turbo.json build task must not declare env keys (use apps/*/turbo.json)",
    );
  }
  if (!rootTurbo.tasks?.build?.outputs?.includes("dist/**")) {
    fail("turbo-build-outputs", 'root turbo.json build task must include "dist/**" in outputs');
  }
  if (rootTurbo.tasks?.dev?.cache !== false || rootTurbo.tasks?.clean?.cache !== false) {
    fail("turbo-no-cache", "root turbo.json dev and clean tasks must set cache: false");
  }

  for (const appName of readdirSync(join(root, "apps"))) {
    const headersPath = join(root, "apps", appName, "public/_headers");
    if (!existsSync(headersPath)) continue;
    const content = readFileSync(headersPath, "utf8");
    if (!/\/static\/\*\s*\n\s*Cache-Control:[^\n]*immutable/.test(content)) {
      fail(
        "cdn-static-immutable",
        `apps/${appName}/public/_headers must cache /static/* as immutable`,
      );
    }
    if (/\/(index\.html|sw\.js)\s*\n\s*Cache-Control:[^\n]*immutable/.test(content)) {
      fail(
        "cdn-no-immutable-html-sw",
        `apps/${appName}/public/_headers must not mark index.html or sw.js immutable`,
      );
    }
  }

  const workflowsDir = join(root, ".github/workflows");
  for (const wf of readdirSync(workflowsDir).filter((f) => f.endsWith(".yml"))) {
    const content = readFileSync(join(workflowsDir, wf), "utf8");
    if (wf.startsWith("deploy-")) {
      if (!content.includes("workflow_dispatch")) {
        fail("deploy-workflow-dispatch", `.github/workflows/${wf} must include workflow_dispatch`);
      }
      if (!content.includes("cancel-in-progress: false")) {
        fail("deploy-non-cancelling", `.github/workflows/${wf} must set cancel-in-progress: false`);
      }
    }
    if (content.includes("turbo run")) {
      for (const key of ["TURBO_TOKEN", "TURBO_TEAM", "TURBO_API"]) {
        if (!content.includes(key)) {
          fail(
            "turbo-remote-cache-env",
            `.github/workflows/${wf} runs turbo without forwarding ${key}`,
          );
        }
      }
    }
  }

  // Every browser-facing frontend app runs the shared Lighthouse action on both
  // its preview and production deploy workflows; the summary lands in the PR
  // preview comment. Dropping the step silently loses performance signal.
  const LIGHTHOUSE_WORKFLOWS = [
    "deploy-blog.yml",
    "deploy-cat-gallery.yml",
    "deploy-okr-web.yml",
    "deploy-ui-landing.yml",
    "preview-blog.yml",
    "preview-cat-auth.yml",
    "preview-okr-web.yml",
    "preview-ui-landing.yml",
  ];
  for (const wf of LIGHTHOUSE_WORKFLOWS) {
    const wfPath = join(workflowsDir, wf);
    if (!existsSync(wfPath)) {
      fail(
        "lighthouse-coverage",
        `.github/workflows/${wf} is missing (expected Lighthouse coverage for a frontend app)`,
      );
    } else if (!readFileSync(wfPath, "utf8").includes("./.github/actions/lighthouse")) {
      fail("lighthouse-coverage", `.github/workflows/${wf} must run ./.github/actions/lighthouse`);
    }
  }

  // The cat preview Lighthouse audit must run against seeded mock content, not
  // an empty gallery: without photos the audit measures only the app shell and
  // its scores are inflated by construction. The seed step must run first.
  const previewCatAuth = readFileSync(join(workflowsDir, "preview-cat-auth.yml"), "utf8");
  const seedAt = previewCatAuth.indexOf("seed-lighthouse-mock");
  const lighthouseAt = previewCatAuth.indexOf("./.github/actions/lighthouse");
  if (seedAt === -1 || lighthouseAt === -1 || seedAt > lighthouseAt) {
    fail(
      "lighthouse-mock-seed",
      ".github/workflows/preview-cat-auth.yml must seed the mock gallery (seed-lighthouse-mock) before running Lighthouse",
    );
  }
};
