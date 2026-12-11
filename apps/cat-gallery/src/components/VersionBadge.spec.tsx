import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VersionBadge } from "./VersionBadge";

describe("VersionBadge", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the current app build version", () => {
    vi.stubGlobal("__APP_VERSION__", "9.9.9-test");

    render(<VersionBadge />);

    const badge = screen.getByLabelText("cat-gallery version 9.9.9-test");
    expect(badge.textContent).toBe("v9.9.9-test");
  });

  it("falls back to unknown when the build version is unavailable", () => {
    render(<VersionBadge />);

    const badge = screen.getByLabelText("cat-gallery version unknown");
    expect(badge.textContent).toBe("vunknown");
  });
});
