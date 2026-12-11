import { describe, expect, test } from "vitest";
import { THEME_PREFS, nextThemePref, parseThemePref } from "./themeCycle";

describe("parseThemePref", () => {
  test("accepts every known preference", () => {
    for (const pref of THEME_PREFS) {
      expect(parseThemePref(pref)).toBe(pref);
    }
  });

  test("falls back to system for missing or unknown values", () => {
    expect(parseThemePref(null)).toBe("system");
    expect(parseThemePref("")).toBe("system");
    expect(parseThemePref("sepia")).toBe("system");
  });
});

describe("nextThemePref", () => {
  test("cycles system -> light -> dark -> system", () => {
    expect(nextThemePref("system")).toBe("light");
    expect(nextThemePref("light")).toBe("dark");
    expect(nextThemePref("dark")).toBe("system");
  });
});
