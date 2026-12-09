import { afterEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { DateRange, DateRangePreset } from "@ilovecode33/ui-types";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { DateRangePicker } from "./DateRangePicker";

const PRESETS: DateRangePreset[] = [
  { label: "1 week", days: 7 },
  { label: "1 month", months: 1 },
  { label: "2 months", months: 2 },
  { label: "3 months", months: 3 },
];

const snapNoop = () => {};

afterEach(() => {
  vi.useRealTimers();
});

describe("DateRangePicker", () => {
  test("renders placeholder until a range is picked via two clicks", () => {
    const onChange = vi.fn();
    render(
      <DateRangePicker
        aria-label="Campaign window"
        defaultValue={{ start: "2026-04-01", end: "2026-04-05" }}
        onChange={onChange}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Campaign window" });
    fireEvent.click(trigger);

    // First click starts a new draft range without closing.
    const day10 = document.querySelector<HTMLButtonElement>('button[data-date="2026-04-10"]')!;
    const day18 = document.querySelector<HTMLButtonElement>('button[data-date="2026-04-18"]')!;
    fireEvent.click(day10);
    expect(onChange).not.toHaveBeenCalled();
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    // Hovering previews the range, second click commits and closes.
    fireEvent.pointerEnter(day18);
    fireEvent.click(day18);
    expect(onChange).toHaveBeenCalledWith({ start: "2026-04-10", end: "2026-04-18" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  test("normalizes reversed two-click selection (end before start)", () => {
    const onChange = vi.fn();
    render(
      <DateRangePicker
        aria-label="Window"
        defaultValue={{ start: "2026-04-01", end: "2026-04-01" }}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Window" }));
    fireEvent.click(document.querySelector<HTMLButtonElement>('button[data-date="2026-04-20"]')!);
    fireEvent.click(document.querySelector<HTMLButtonElement>('button[data-date="2026-04-12"]')!);
    expect(onChange).toHaveBeenCalledWith({ start: "2026-04-12", end: "2026-04-20" });
  });

  test("applies caller-supplied quick presets (1 week, 1 month, 2 months, 3 months)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 3, 1, 12, 0, 0)); // 2026-04-01
    let latest: DateRange = { start: "", end: "" };
    const { rerender } = render(
      <DateRangePicker
        aria-label="Period"
        value={latest}
        presets={PRESETS}
        onChange={(next) => {
          latest = next;
        }}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Period" });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "1 week" }));
    expect(latest).toEqual({ start: "2026-04-01", end: "2026-04-07" });

    rerender(
      <DateRangePicker
        aria-label="Period"
        value={latest}
        presets={PRESETS}
        onChange={(next) => {
          latest = next;
        }}
      />,
    );
    fireEvent.click(trigger);
    expect(screen.getByRole("button", { name: "1 week" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "3 months" }));
    expect(latest).toEqual({ start: "2026-04-01", end: "2026-06-30" });
  });

  test("clears the selection and emits ISO interval in hidden form input", () => {
    const onChange = vi.fn();
    const { container } = render(
      <DateRangePicker
        aria-label="Sprint"
        name="sprintRange"
        defaultValue={{ start: "2026-04-01", end: "2026-04-07" }}
        onChange={onChange}
      />,
    );
    const hidden = container.querySelector<HTMLInputElement>('input[name="sprintRange"]');
    expect(hidden?.value).toBe("2026-04-01/2026-04-07");

    fireEvent.click(screen.getByRole("button", { name: "Sprint" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenCalledWith({ start: "", end: "" });
    expect(hidden?.value).toBe("");
  });

  test("closes via Escape and outside pointerdown and animates out", () => {
    render(<DateRangePicker aria-label="Schedule" presets={PRESETS} />);
    const trigger = screen.getByRole("button", { name: "Schedule" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const dialog = screen.getByRole("dialog", { name: "Choose date range" });
    expect(dialog).toHaveAttribute("data-phase", "open");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(dialog).toHaveAttribute("data-phase", "leaving");
    act(() => {
      fireEvent.animationEnd(dialog);
    });
    expect(document.body.contains(dialog)).toBe(false);

    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Choose date range" })).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <DateRangePicker
        aria-label="Quarter"
        value={{ start: "2026-04-01", end: "2026-06-30" }}
        presets={PRESETS}
        onChange={snapNoop}
      />,
    );
  });
});
