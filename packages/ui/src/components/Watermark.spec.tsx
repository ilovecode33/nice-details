import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { Watermark } from "./Watermark";

afterEach(cleanup);

describe("Watermark", () => {
  test("renders repeating diagonal text rows and optional corner badge", () => {
    const { container } = render(
      <Watermark text="PR #134 · preview" badge="PR #134" rows={4} fixed data-test-env="true" />,
    );
    const root = container.querySelector('[data-ui="watermark"]');
    expect(root).not.toBeNull();
    expect(root?.getAttribute("aria-hidden")).toBe("true");
    expect(root?.getAttribute("data-test-env")).toBe("true");
    expect(root?.querySelectorAll("span")).toHaveLength(4);
    expect(container.querySelector('[data-ui="watermark-badge"]')).toHaveTextContent("PR #134");
  });

  test("returns null when text is blank", () => {
    const { container } = render(<Watermark text="   " />);
    expect(container.firstChild).toBeNull();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(<Watermark text="PREVIEW · v1.0" badge="Preview" />);
  });
});
