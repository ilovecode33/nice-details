import { describe, expect, test } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { RadioGroup } from "./RadioGroup";
import { expectComponentSnapshot } from "../test-utils/snapshot";

const snapNoop = () => {};
const snapSegments = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
];

describe("RadioGroup", () => {
  test("marks the active option and reports changes", () => {
    let value = "day";
    const options = [
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
    ];
    const { rerender } = render(
      <RadioGroup label="Range" options={options} value={value} onChange={(v) => (value = v)} />,
    );
    const group = screen.getByRole("radiogroup", { name: "Range" });
    expect(group).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Week" }));
    expect(value).toBe("week");
    rerender(<RadioGroup label="Range" options={options} value="week" onChange={() => {}} />);
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true");
  });

  test("moves the sliding indicator when the selected option changes", () => {
    const options = [
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
    ];
    const { container, rerender } = render(
      <RadioGroup label="Range" options={options} value="day" onChange={snapNoop} />,
    );
    const [dayBtn, weekBtn] = screen.getAllByRole("radio");
    Object.defineProperty(dayBtn, "offsetTop", { configurable: true, value: 0 });
    Object.defineProperty(dayBtn, "offsetHeight", { configurable: true, value: 44 });
    Object.defineProperty(weekBtn, "offsetTop", { configurable: true, value: 48 });
    Object.defineProperty(weekBtn, "offsetHeight", { configurable: true, value: 44 });

    // First measured layout positions the indicator without sliding in from y=0.
    rerender(<RadioGroup label="Range" options={[...options]} value="day" onChange={snapNoop} />);
    const indicator = container.querySelector(".ui-radio__indicator") as HTMLElement | null;
    expect(indicator).not.toBeNull();
    expect(indicator?.style.getPropertyValue("--radio-y")).toBe("0px");
    expect(indicator?.getAttribute("data-animated")).toBeNull();

    // Switching value animates the indicator to the next option.
    rerender(<RadioGroup label="Range" options={options} value="week" onChange={snapNoop} />);
    expect(indicator?.style.getPropertyValue("--radio-y")).toBe("48px");
    expect(indicator?.getAttribute("data-animated")).toBe("true");
  });

  test("preserves data-animated when ResizeObserver fires without geometry change", () => {
    const callbacks: ResizeObserverCallback[] = [];
    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        callbacks.push(cb);
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    }
    const prevObserver = globalThis.ResizeObserver;
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    try {
      const options = [
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
      ];
      const { container, rerender } = render(
        <RadioGroup label="Range" options={options} value="day" onChange={snapNoop} />,
      );
      const [dayBtn, weekBtn] = screen.getAllByRole("radio");
      Object.defineProperty(dayBtn, "offsetTop", { configurable: true, value: 0 });
      Object.defineProperty(dayBtn, "offsetHeight", { configurable: true, value: 44 });
      Object.defineProperty(weekBtn, "offsetTop", { configurable: true, value: 48 });
      Object.defineProperty(weekBtn, "offsetHeight", { configurable: true, value: 44 });

      rerender(<RadioGroup label="Range" options={[...options]} value="day" onChange={snapNoop} />);
      rerender(<RadioGroup label="Range" options={options} value="week" onChange={snapNoop} />);
      const indicator = container.querySelector(".ui-radio__indicator") as HTMLElement | null;
      expect(indicator?.getAttribute("data-animated")).toBe("true");

      // A ResizeObserver callback with unchanged metrics must not clear data-animated.
      expect(callbacks.length).toBeGreaterThan(0);
      for (const cb of callbacks) cb([], {} as ResizeObserver);
      expect(indicator?.getAttribute("data-animated")).toBe("true");
    } finally {
      globalThis.ResizeObserver = prevObserver;
    }
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <RadioGroup label="Range" options={snapSegments} value="day" onChange={snapNoop} />,
    );
  });
});
