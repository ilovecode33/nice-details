import { describe, expect, jest, mock, test } from "bun:test";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { Toast } from "./Toast";

const snapNoop = () => {};

describe("Toast", () => {
  test("shows its message and can be dismissed", () => {
    let dismissed = false;
    render(<Toast visible message="Saved" onDismiss={() => (dismissed = true)} />);
    expect(screen.getByText("Saved")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(dismissed).toBe(true);
  });

  test("renders nothing when it was never shown", () => {
    render(<Toast visible={false} message="Saved" />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  test("animates out, then unmounts and reports it exited", () => {
    const onExited = mock(() => undefined);
    const { rerender } = render(<Toast visible message="Saved" onExited={onExited} />);
    const toast = screen.getByRole("status");
    expect(toast.getAttribute("data-phase")).toBe("shown");

    rerender(<Toast visible={false} message="Saved" onExited={onExited} />);
    const leaving = screen.getByRole("status");
    expect(leaving.getAttribute("data-phase")).toBe("leaving");
    // The message stays readable while it animates out.
    expect(leaving.textContent).toContain("Saved");
    expect(onExited).not.toHaveBeenCalled();

    act(() => {
      fireEvent.animationEnd(leaving);
    });
    expect(screen.queryByRole("status")).toBeNull();
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  test("falls back to a timeout when no animation event arrives", () => {
    jest.useFakeTimers();
    const onExited = mock(() => undefined);
    const { rerender } = render(<Toast visible message="Saved" onExited={onExited} />);

    rerender(<Toast visible={false} message="Saved" onExited={onExited} />);
    expect(screen.getByRole("status").getAttribute("data-phase")).toBe("leaving");

    act(() => jest.advanceTimersByTime(300));
    expect(screen.queryByRole("status")).toBeNull();
    expect(onExited).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(<Toast visible message="Saved" onDismiss={snapNoop} />);
  });
});
