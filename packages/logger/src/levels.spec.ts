import { describe, expect, test } from "vitest";
import { LOG_LEVEL_WEIGHT, shouldLog } from "./levels";

describe("levels", () => {
  test("orders severity weights monotonically", () => {
    expect(LOG_LEVEL_WEIGHT.debug).toBeLessThan(LOG_LEVEL_WEIGHT.info);
    expect(LOG_LEVEL_WEIGHT.info).toBeLessThan(LOG_LEVEL_WEIGHT.warn);
    expect(LOG_LEVEL_WEIGHT.warn).toBeLessThan(LOG_LEVEL_WEIGHT.error);
  });

  test("filters records below the minimum level", () => {
    expect(shouldLog("debug", "info")).toBe(false);
    expect(shouldLog("info", "info")).toBe(true);
    expect(shouldLog("warn", "info")).toBe(true);
    expect(shouldLog("error", "error")).toBe(true);
    expect(shouldLog("warn", "error")).toBe(false);
  });
});
