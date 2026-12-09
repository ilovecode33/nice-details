import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { Calendar } from "./Calendar";

describe("Calendar", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2025, 2, 10, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("renders a month grid with localized title and weekday headers", () => {
    render(<Calendar value="2025-03-14" onSelect={() => {}} locale="en" weekStartsOn={0} />);
    expect(screen.getByText("March 2025")).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")).toHaveLength(7);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Sunday");
    expect(screen.getAllByRole("row")).toHaveLength(7);
    expect(screen.getByRole("button", { name: "Friday, March 14, 2025" })).toBeInTheDocument();
  });

  test("marks the selected day and today, and selects on click", () => {
    const onSelect = vi.fn();
    render(<Calendar value="2025-03-14" onSelect={onSelect} locale="en" />);
    const selected = screen.getByRole("button", { name: "Friday, March 14, 2025" });
    expect(selected.closest('[role="gridcell"]')).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Monday, March 10, 2025" })).toHaveAttribute(
      "aria-current",
      "date",
    );

    fireEvent.click(screen.getByRole("button", { name: "Saturday, March 15, 2025" }));
    expect(onSelect).toHaveBeenCalledWith("2025-03-15");
  });

  test("navigates months and keeps a stable six-week grid", () => {
    render(<Calendar value="2025-03-14" onSelect={() => {}} locale="en" />);
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("April 2025")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(7);
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByText("February 2025")).toBeInTheDocument();
  });

  test("blocks days outside min/max and never reports them", () => {
    const onSelect = vi.fn();
    render(
      <Calendar
        value="2025-03-14"
        onSelect={onSelect}
        locale="en"
        min="2025-03-12"
        max="2025-03-20"
      />,
    );
    const blocked = screen.getByRole("button", { name: "Tuesday, March 11, 2025" });
    expect(blocked).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(blocked);
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Wednesday, March 12, 2025" }));
    expect(onSelect).toHaveBeenCalledWith("2025-03-12");
  });

  test("roving keyboard focus moves by day, week and month", () => {
    render(<Calendar autoFocus value="2025-03-14" onSelect={() => {}} locale="en" />);
    const grid = screen.getByRole("grid");
    const focused = () => document.activeElement?.getAttribute("data-date");

    expect(focused()).toBe("2025-03-14");
    fireEvent.keyDown(grid, { key: "ArrowRight" });
    expect(focused()).toBe("2025-03-15");
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(focused()).toBe("2025-03-22");
    fireEvent.keyDown(grid, { key: "ArrowLeft" });
    fireEvent.keyDown(grid, { key: "ArrowUp" });
    expect(focused()).toBe("2025-03-14");
    fireEvent.keyDown(grid, { key: "PageDown" });
    expect(focused()).toBe("2025-04-14");
    expect(screen.getByText("April 2025")).toBeInTheDocument();
    fireEvent.keyDown(grid, { key: "PageUp", shiftKey: true });
    expect(focused()).toBe("2024-04-14");
  });

  test("keyboard focus cannot leave the min/max range", () => {
    render(
      <Calendar autoFocus value="2025-03-14" onSelect={() => {}} locale="en" max="2025-03-15" />,
    );
    const grid = screen.getByRole("grid");
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(document.activeElement?.getAttribute("data-date")).toBe("2025-03-15");
  });

  test("Today selects the current day and Clear resets, with overridable labels", () => {
    const onSelect = vi.fn();
    const onClear = vi.fn();
    render(
      <Calendar
        value="2025-03-14"
        onSelect={onSelect}
        onClear={onClear}
        locale="en"
        labels={{ today: "Heute", clear: "Löschen" }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Heute" }));
    expect(onSelect).toHaveBeenCalledWith("2025-03-10");
    fireEvent.click(screen.getByRole("button", { name: "Löschen" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  test("disables Clear without a selection and Today outside the range", () => {
    render(
      <Calendar value="" onSelect={() => {}} onClear={() => {}} locale="en" min="2025-04-01" />,
    );
    expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Today" })).toBeDisabled();
  });

  test("localizes names through the locale prop", () => {
    render(<Calendar value="2025-03-14" onSelect={() => {}} locale="de" />);
    expect(screen.getByText("März 2025")).toBeInTheDocument();
    const grid = screen.getByRole("grid");
    expect(
      within(grid).getByRole("button", { name: /Freitag, 14\. März 2025/ }),
    ).toBeInTheDocument();
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <Calendar
        value="2025-03-14"
        onSelect={() => {}}
        onClear={() => {}}
        locale="en"
        weekStartsOn={0}
      />,
    );
  });
});
