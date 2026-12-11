import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VersionBadge } from "./VersionBadge";

describe("VersionBadge", () => {
  it("shows the image-gallery-r2 SDK version from the SDK's own package.json", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const pkgPath = join(here, "../../../../packages/image-gallery-r2/package.json");
    const sdkVersion = (JSON.parse(readFileSync(pkgPath, "utf8")) as { version: string }).version;

    render(<VersionBadge />);

    const badge = screen.getByLabelText(`image-gallery-r2 SDK ${sdkVersion}`);
    expect(badge.textContent).toBe(`SDK v${sdkVersion}`);
  });
});
