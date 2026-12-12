import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { Link } from "./Link";

describe("Link", () => {
  test("matches its structural snapshot", () => {
    expectComponentSnapshot(<Link href="/docs">Read the docs</Link>);
  });

  test("renders a plain internal anchor without target or rel", () => {
    const { container } = render(<Link href="/docs">Docs</Link>);
    const anchor = container.querySelector("a");
    expect(anchor?.getAttribute("href")).toBe("/docs");
    expect(anchor?.hasAttribute("target")).toBe(false);
    expect(anchor?.hasAttribute("rel")).toBe(false);
    expect(anchor?.textContent).toBe("Docs");
  });

  test("external links open in a new tab with an icon and sr suffix", () => {
    const { container } = render(
      <Link external href="https://example.com">
        Example
      </Link>,
    );
    const anchor = container.querySelector("a");
    expect(anchor?.getAttribute("target")).toBe("_blank");
    expect(anchor?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(anchor?.textContent).toContain("Example");
    expect(anchor?.textContent).toContain("(opens in new tab)");
    expect(anchor?.querySelector("span[aria-hidden='true'] svg")).toBeTruthy();
  });

  test("renders leadIcon before the label and honors caller target/rel overrides", () => {
    const { container } = render(
      <Link
        href="/show"
        target="_blank"
        rel="noreferrer"
        leadIcon={<span data-testid="lead">•</span>}
      >
        Watch
      </Link>,
    );
    const anchor = container.querySelector("a");
    expect(anchor?.getAttribute("target")).toBe("_blank");
    expect(anchor?.getAttribute("rel")).toBe("noreferrer");
    expect(anchor?.querySelector("[data-testid='lead']")).toBeTruthy();
    expect(anchor?.textContent.startsWith("•Watch")).toBe(true);
  });

  test("localizes the external suffix via externalLabel", () => {
    const { container } = render(
      <Link external externalLabel="在新分頁開啟" href="https://example.com">
        範例
      </Link>,
    );
    expect(container.querySelector("a")?.textContent).toContain("(在新分頁開啟)");
  });
});
