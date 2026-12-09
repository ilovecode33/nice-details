import path from "node:path";
import { defineConfig } from "@playwright/test";

const scope = process.env.E2E_SCOPE;
const includeUi = !scope || scope === "ui";
const includeOkr = !scope || scope === "okr";

const projects = [
  ...(includeUi
    ? [
        {
          name: "desktop",
          testMatch: /reference-.*\.spec\.ts/,
          use: {
            browserName: "chromium" as const,
            baseURL: "http://127.0.0.1:4173",
            viewport: { width: 1280, height: 800 },
          },
        },
        {
          name: "mobile",
          testMatch: /reference-.*\.spec\.ts/,
          use: {
            browserName: "chromium" as const,
            baseURL: "http://127.0.0.1:4173",
            viewport: { width: 375, height: 812 },
            hasTouch: true,
            isMobile: true,
          },
        },
      ]
    : []),
  ...(includeOkr
    ? [
        {
          name: "okr-desktop",
          testMatch: /okr-.*\.spec\.ts/,
          use: {
            browserName: "chromium" as const,
            baseURL: "http://127.0.0.1:4175",
            viewport: { width: 1280, height: 800 },
          },
        },
        {
          name: "okr-mobile",
          testMatch: /okr-.*\.spec\.ts/,
          use: {
            browserName: "chromium" as const,
            baseURL: "http://127.0.0.1:4175",
            viewport: { width: 375, height: 812 },
            hasTouch: true,
            isMobile: true,
          },
        },
      ]
    : []),
];

const webServer = [
  ...(includeUi
    ? [
        {
          command: "bun run preview --host 127.0.0.1 --port 4173 --strict-port",
          cwd: path.resolve(__dirname, "../apps/ui-landing"),
          url: "http://127.0.0.1:4173",
          reuseExistingServer: !process.env.CI,
          timeout: 30_000,
        },
      ]
    : []),
  ...(includeOkr
    ? [
        {
          command: "bun run preview --host 127.0.0.1 --port 4175 --strict-port",
          cwd: path.resolve(__dirname, "../apps/okr-web"),
          url: "http://127.0.0.1:4175",
          reuseExistingServer: !process.env.CI,
          timeout: 30_000,
        },
      ]
    : []),
];

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "./playwright-report" }]],
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      maxDiffPixelRatio: 0.015,
    },
  },
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects,
  webServer,
});
