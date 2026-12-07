import { describe, expect, test } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { ActionSheet } from "./ActionSheet";

const snapNoop = () => {};

function dispatchTransformEnd(element: HTMLElement) {
  act(() => {
    const event = new Event("transitionend", { bubbles: true });
    Object.defineProperty(event, "propertyName", { value: "transform" });
    element.dispatchEvent(event);
  });
}

describe("ActionSheet", () => {
  test("lists actions and reports the selected one", () => {
    let picked = "";
    render(
      <ActionSheet
        open
        title="Share"
        onClose={() => {}}
        actions={[{ label: "Copy link", onSelect: () => (picked = "copy") }]}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Share" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    expect(picked).toBe("copy");
  });

  test("enters closing phase on mobile when open flips false and unmounts on transitionend", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });

    const { rerender } = render(
      <ActionSheet
        open
        title="Share"
        onClose={snapNoop}
        actions={[{ label: "Copy link", onSelect: snapNoop }]}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: "Share" });
    const panel = dialog.querySelector("header")!.parentElement as HTMLDivElement;

    rerender(
      <ActionSheet
        open={false}
        title="Share"
        onClose={snapNoop}
        actions={[{ label: "Copy link", onSelect: snapNoop }]}
      />,
    );
    expect(dialog.getAttribute("data-phase")).toBe("closing");

    dispatchTransformEnd(panel);
    expect(screen.queryByRole("dialog", { name: "Share" })).toBeNull();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <ActionSheet
        open
        title="Share"
        onClose={snapNoop}
        actions={[{ label: "Copy link", onSelect: snapNoop }]}
      />,
    );
  });
});
