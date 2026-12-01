import { describe, expect, test } from "@rstest/core";
import { isNewerVersion, isSemanticVersion } from "./version";

describe("isSemanticVersion", () => {
  test("accepts plain major.minor.patch and rejects anything else", () => {
    expect(isSemanticVersion("1.2.3")).toBe(true);
    expect(isSemanticVersion("0.0.0")).toBe(true);
    expect(isSemanticVersion("1.2")).toBe(false);
    expect(isSemanticVersion("v1.2.3")).toBe(false);
    expect(isSemanticVersion("next")).toBe(false);
    expect(isSemanticVersion("")).toBe(false);
  });
});

describe("isNewerVersion", () => {
  test("compares major, minor, and patch numerically", () => {
    expect(isNewerVersion("0.8.3", "0.8.2")).toBe(true);
    expect(isNewerVersion("0.10.0", "0.9.9")).toBe(true);
    expect(isNewerVersion("1.0.0", "0.99.99")).toBe(true);
    expect(isNewerVersion("0.8.2", "0.8.2")).toBe(false);
    expect(isNewerVersion("0.8.1", "0.8.2")).toBe(false);
  });

  test("treats unparsable values as not newer", () => {
    expect(isNewerVersion("next", "0.8.2")).toBe(false);
    expect(isNewerVersion("0.9.0", "next")).toBe(false);
  });
});
