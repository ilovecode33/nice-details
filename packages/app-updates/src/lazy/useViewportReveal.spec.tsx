import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { useViewportReveal } from "./useViewportReveal";

function Probe({ initialVisible }: { initialVisible?: boolean }) {
  const { ref, visible } = useViewportReveal({ initialVisible });
  return <div ref={ref}>{visible ? "mounted" : "placeholder"}</div>;
}

describe("useViewportReveal", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("reveals when IntersectionObserver reports an intersection", () => {
    let onEntries!: (entries: Array<{ isIntersecting: boolean }>) => void;
    const disconnect = vi.fn();

    class FakeObserver {
      constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
        onEntries = cb;
      }
      observe = vi.fn();
      disconnect = disconnect;
    }

    vi.stubGlobal("IntersectionObserver", FakeObserver);
    render(<Probe />);
    expect(screen.getByText("placeholder")).toBeInTheDocument();

    act(() => {
      onEntries([{ isIntersecting: true }]);
    });
    expect(screen.getByText("mounted")).toBeInTheDocument();
    expect(disconnect).toHaveBeenCalled();
  });

  test("reveals eagerly when IntersectionObserver is unavailable or initialVisible is true", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Probe />);
    expect(screen.getByText("mounted")).toBeInTheDocument();
  });
});
