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
    const confirmButton = screen.getByRole("button", { name: "Confirm" });
    expect(confirmButton.className).toContain("ui-btn--primary");
    fireEvent.click(confirmButton);
    expect(confirmed).toBe(true);
  });

  test("highlights the confirm button with destructive styling when destructive is true", () => {
    render(
      <AlertDialog
        open
        destructive
        title="Delete album"
        message="This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onClose={snapNoop}
        onConfirm={snapNoop}
      />,
    );
    const deleteButton = screen.getByRole("button", { name: "Delete" });
    const cancelButton = screen.getByRole("button", { name: "Cancel" });
    expect(deleteButton.className).toContain("ui-btn--destructive");
    expect(cancelButton.className).toContain("ui-alertdialog__cancel");
    expect(cancelButton.className).not.toContain("ui-btn--secondary");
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
