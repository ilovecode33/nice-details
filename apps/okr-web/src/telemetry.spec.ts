import { describe, expect, test } from "vitest";
import { appEnv, appLogger, initTelemetry } from "./telemetry";

describe("okr-web telemetry", () => {
  test("resolves local environment in test/dev and initializes idempotently", () => {
    expect(appEnv).toBe("local");
    expect(typeof appLogger.error).toBe("function");
    expect(() => {
      initTelemetry();
      initTelemetry();
    }).not.toThrow();
  });
});
