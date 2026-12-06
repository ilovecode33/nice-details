import { describe, expect, test } from "vitest";
import { render } from "@testing-library/react";
import { TestEnvBanner, formatTestEnvLabel } from "./TestEnvBanner";

describe("TestEnvBanner", () => {
  test("formats local dev label with branch and build time", () => {
    expect(
      formatTestEnvLabel({
        isDev: true,
        mode: "development",
        branch: "feat/journal",
        commit: "abc1234567",
        buildTime: "2026-12-06 13:56",
      }),
    ).toBe("DEV · feat/journal · 2026-12-06 13:56");
  });

  test("formats PR preview label with branch, commit short hash, and build time", () => {
    expect(
      formatTestEnvLabel({
        isDev: false,
        mode: "production",
        prNumber: "42",
        branch: "feat/journal",
        commit: "a1b2c3d4e5f6",
        buildTime: "2026-12-06 13:56",
      }),
    ).toBe("PR #42 · feat/journal @ a1b2c3d · 2026-12-06 13:56");
  });

  test("returns null in production without a PR number", () => {
    expect(
      formatTestEnvLabel({
        isDev: false,
        mode: "production",
        branch: "main",
        commit: "a1b2c3d",
        buildTime: "2026-12-06 13:56",
      }),
    ).toBeNull();
  });

  test("renders non-interactive overlay for dev/PR and nothing for prod", () => {
    const prod = render(<TestEnvBanner meta={{ isDev: false, mode: "production" }} />);
    expect(prod.container.firstChild).toBeNull();

    const pr = render(
      <TestEnvBanner
        meta={{
          isDev: false,
          mode: "production",
          prNumber: "19",
          branch: "feat/journal",
          commit: "9f8e7d6c",
          buildTime: "2026-12-06 13:56",
        }}
      />,
    );
    const overlay = pr.container.querySelector('[data-test-env="true"]');
    expect(overlay).not.toBeNull();
    expect(overlay?.getAttribute("aria-hidden")).toBe("true");
    expect(overlay?.textContent).toContain("PR #19 · feat/journal @ 9f8e7d6 · 2026-12-06 13:56");
  });
});
