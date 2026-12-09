import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { DatePicker } from "./DatePicker";

function stubViewport(compact: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: compact && query.includes("max-width"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function Controlled(props: { min?: string; max?: string }) {
  const [value, setValue] = useState("2025-03-14");
  return (
    <>
      <DatePicker
        aria-label="Start date"
        value={value}
        onChange={setValue}
        locale="en"
        {...props}
      />
      <output data-testid="value">{value}</output>
    </>
  );
}

describe("DatePicker", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2025, 2, 10, 12));
    stubViewport(false);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("shows the formatted value, or the placeholder when empty", () => {
    const { rerender } = render(
      <DatePicker aria-label="Start date" value="2025-03-14" locale="en" />,
    );
    expect(screen.getByRole("button", { name: "Start date" })).toHaveTextContent("Mar 14, 2025");

    rerender(<DatePicker aria-label="Start date" value="" locale="en" placeholder="Pick a day" />);
    expect(screen.getByRole("button", { name: "Start date" })).toHaveTextContent("Pick a day");
  });

  test("opens a dialog calendar on desktop and selects a day", () => {
    render(<Controlled />);
    const trigger = screen.getByRole("button", { name: "Start date" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Choose date" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Saturday, March 15, 2025" }));
    expect(screen.getByTestId("value")).toHaveTextContent("2025-03-15");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  test("closes on Escape and on outside press without changing the value", () => {
    render(<Controlled />);
    const trigger = screen.getByRole("button", { name: "Start date" });

    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("value")).toHaveTextContent("2025-03-14");
  });

  test("opens with ArrowDown and does nothing while disabled", () => {
    const { rerender } = render(<DatePicker aria-label="Start date" locale="en" />);
    const trigger = screen.getByRole("button", { name: "Start date" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    rerender(<DatePicker aria-label="Start date" locale="en" disabled />);
    fireEvent.click(screen.getByRole("button", { name: "Start date" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("clears the value, and hides Clear when not clearable", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <DatePicker
        aria-label="Start date"
        defaultValue="2025-03-14"
        onChange={onChange}
        locale="en"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Start date" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenCalledWith("");
    expect(screen.getByRole("button", { name: "Start date" })).toHaveTextContent("Select date");

    rerender(<DatePicker aria-label="Start date" locale="en" clearable={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Start date" }));
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });

  test("respects min and max", () => {
    render(<Controlled min="2025-03-12" max="2025-03-20" />);
    fireEvent.click(screen.getByRole("button", { name: "Start date" }));
    fireEvent.click(screen.getByRole("button", { name: "Tuesday, March 11, 2025" }));
    expect(screen.getByTestId("value")).toHaveTextContent("2025-03-14");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  test("opens in a bottom sheet on compact viewports", () => {
    stubViewport(true);
    render(<Controlled />);
    fireEvent.click(screen.getByRole("button", { name: "Start date" }));

    const sheet = screen.getByRole("dialog", { name: "Choose date" });
    expect(sheet.className).toContain("ui-sheet");
    fireEvent.click(screen.getByRole("button", { name: "Sunday, March 16, 2025" }));
    expect(screen.getByTestId("value")).toHaveTextContent("2025-03-16");
  });

  test("submits the value through a hidden input when named", () => {
    const { container } = render(
      <DatePicker aria-label="Start date" name="startDate" defaultValue="2025-03-14" locale="en" />,
    );
    const hidden = container.querySelector('input[type="hidden"][name="startDate"]');
    expect(hidden).toHaveValue("2025-03-14");
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <DatePicker aria-label="Start date" value="2025-03-14" locale="en" onChange={() => {}} />,
    );
  });
});
