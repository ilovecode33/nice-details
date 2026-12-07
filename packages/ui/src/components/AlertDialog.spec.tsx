import { describe, expect, test } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { AlertDialog } from "./AlertDialog";

const snapNoop = () => {};

function dispatchTransformEnd(element: HTMLElement) {
  act(() => {
    const event = new Event("transitionend", { bubbles: true });
    Object.defineProperty(event, "propertyName", { value: "transform" });
    element.dispatchEvent(event);
  });
}

describe("AlertDialog", () => {
  test("renders the message and fires the confirm action", () => {
    let confirmed = false;
    render(
      <AlertDialog
        open
        title="Delete"
        message="Are you sure?"
        onClose={() => {}}
        onConfirm={() => (confirmed = true)}
      />,
    );
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(confirmed).toBe(true);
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
      <AlertDialog
        open
        title="Delete"
        message="Are you sure?"
        onClose={snapNoop}
        onConfirm={snapNoop}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: "Delete" });
    const panel = dialog.querySelector("header")!.parentElement as HTMLDivElement;

    rerender(
      <AlertDialog
        open={false}
        title="Delete"
        message="Are you sure?"
        onClose={snapNoop}
        onConfirm={snapNoop}
      />,
    );
    expect(dialog.getAttribute("data-phase")).toBe("closing");

    dispatchTransformEnd(panel);
    expect(screen.queryByRole("dialog", { name: "Delete" })).toBeNull();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <AlertDialog
        open
        title="Delete"
        message="Are you sure?"
        onClose={snapNoop}
        onConfirm={snapNoop}
      />,
    );
  });
});
