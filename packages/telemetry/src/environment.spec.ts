import { describe, expect, test } from "vitest";
import {
  isLocalEnvironment,
  isLocalHostname,
  normalizeTelemetryEnvironment,
  resolveTelemetryEnvironment,
} from "./environment";

describe("telemetry environment resolution", () => {
  test("normalizes aliases for local, staging, and production", () => {
    expect(normalizeTelemetryEnvironment("local")).toBe("local");
    expect(normalizeTelemetryEnvironment("DEVELOPMENT")).toBe("local");
    expect(normalizeTelemetryEnvironment("dev")).toBe("local");
    expect(normalizeTelemetryEnvironment("staging")).toBe("staging");
    expect(normalizeTelemetryEnvironment("preview")).toBe("staging");
    expect(normalizeTelemetryEnvironment("test")).toBe("staging");
    expect(normalizeTelemetryEnvironment("production")).toBe("production");
    expect(normalizeTelemetryEnvironment("prod")).toBe("production");
    expect(normalizeTelemetryEnvironment("")).toBeUndefined();
    expect(normalizeTelemetryEnvironment("custom")).toBeUndefined();
  });

  test("identifies local environments and local hostnames", () => {
    expect(isLocalEnvironment("local")).toBe(true);
    expect(isLocalEnvironment("development")).toBe(true);
    expect(isLocalEnvironment("staging")).toBe(false);
    expect(isLocalEnvironment("production")).toBe(false);

    expect(isLocalHostname("localhost")).toBe(true);
    expect(isLocalHostname("127.0.0.1")).toBe(true);
    expect(isLocalHostname("::1")).toBe(true);
    expect(isLocalHostname("dev.local")).toBe(true);
    expect(isLocalHostname("okr.ilovecode33.fyi")).toBe(false);
    expect(isLocalHostname(undefined)).toBe(false);
  });

  test("resolves environment with expected precedence", () => {
    expect(resolveTelemetryEnvironment({ env: "production", isDev: true, prNumber: "42" })).toBe(
      "production",
    );
    expect(resolveTelemetryEnvironment({ env: "preview" })).toBe("staging");
    expect(resolveTelemetryEnvironment({ isDev: true, hostname: "okr.ilovecode33.fyi" })).toBe(
      "local",
    );
    expect(resolveTelemetryEnvironment({ prNumber: "136", hostname: "pr-136.pages.dev" })).toBe(
      "staging",
    );
    expect(resolveTelemetryEnvironment({ hostname: "localhost" })).toBe("local");
    expect(resolveTelemetryEnvironment({ hostname: "okr.ilovecode33.fyi" })).toBe("production");
  });
});
