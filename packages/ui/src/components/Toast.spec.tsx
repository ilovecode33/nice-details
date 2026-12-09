import { describe, expect, test, vi } from "vitest";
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
    const onExited = vi.fn(() => undefined);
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
    vi.useFakeTimers();
    const onExited = vi.fn(() => undefined);
    const { rerender } = render(<Toast visible message="Saved" onExited={onExited} />);

    rerender(<Toast visible={false} message="Saved" onExited={onExited} />);
    expect(screen.getByRole("status").getAttribute("data-phase")).toBe("leaving");

    act(() => vi.advanceTimersByTime(300));
    expect(screen.queryByRole("status")).toBeNull();
    expect(onExited).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  test("auto-dismisses after the default duration when onDismiss is provided", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<Toast visible message="Saved" onDismiss={onDismiss} />);

    act(() => vi.advanceTimersByTime(2999));
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  test("stays open when duration is 0", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<Toast visible message="Pinned" duration={0} onDismiss={onDismiss} />);

    act(() => vi.advanceTimersByTime(10_000));
    expect(onDismiss).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(<Toast visible message="Saved" onDismiss={snapNoop} />);
  });
});
