import { afterEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Select } from "./Select";
import { expectComponentSnapshot } from "../test-utils/snapshot";

const snapNoop = () => {};

// Drag gestures schedule a one-tick click blocker; flush it between tests.
afterEach(async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
});

describe("Select", () => {
  test("opens the list and chooses an option", () => {
    let chosen = "";
    render(
      <Select
        aria-label="Fruit"
        value=""
        options={[{ value: "apple", label: "Apple" }]}
        onChange={(e) => (chosen = e.target.value)}
      />,
    );
    fireEvent.click(screen.getByRole("combobox", { name: "Fruit" }));
    fireEvent.click(screen.getByRole("option", { name: "Apple" }));
    expect(chosen).toBe("apple");
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <Select
        aria-label="Fruit"
        value="apple"
        options={[{ value: "apple", label: "Apple" }]}
        onChange={snapNoop}
      />,
    );
  });

  const renderSelect = () =>
    render(
      <Select
        aria-label="Fruit"
        value=""
        options={[{ value: "apple", label: "Apple" }]}
        onChange={snapNoop}
      />,
    );

  /** The component listens for move/up on document, outside the React tree. */
  const pointer = {
    pointerId: 1,
    pointerType: "mouse",
    button: 0,
  } as const;

  const touch = {
    pointerId: 2,
    pointerType: "touch",
    isPrimary: true,
    button: 0,
  } as const;

  /** Makes hit-testing deterministic; returns a restore function. */
  const stubElementFromPoint = (element: Element | null) => {
    const original = document.elementFromPoint;
    document.elementFromPoint = () => element;
    return () => {
      document.elementFromPoint = original;
    };
  };

  test("a touch swipe scrolls the page instead of opening the list", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...touch, clientY: 150 });
    fireEvent.pointerMove(trigger, { ...touch, clientY: 220 });
    expect(screen.queryByRole("listbox")).toBeNull();

    fireEvent.pointerUp(trigger, { ...touch, clientY: 220 });
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("a held touch then drag opens the list", () => {
    vi.useFakeTimers();
    try {
      renderSelect();
      const trigger = screen.getByRole("combobox", { name: "Fruit" });

      fireEvent.pointerDown(trigger, { ...touch, clientY: 150 });
      act(() => {
        vi.advanceTimersByTime(500);
      });
      fireEvent.pointerMove(trigger, { ...touch, clientY: 220 });

      expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu");
      act(() => {
        vi.advanceTimersByTime(0);
      });
    } finally {
      vi.useRealTimers();
    }
  });

  test("a touch tap still opens the list", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...touch, clientY: 150 });
    fireEvent.pointerUp(trigger, { ...touch, clientY: 150 });
    fireEvent.click(trigger);

    expect(screen.getByRole("listbox")).toBeTruthy();
  });

  test("opens upward when dragged above the trigger", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...pointer, clientY: 200 });
    fireEvent.pointerMove(trigger, { ...pointer, clientY: 150 });
    fireEvent.pointerUp(trigger, { ...pointer, clientY: 150 });

    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu select__menu--up");
  });

  test("opens downward when dragged below the trigger", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...pointer, clientY: 150 });
    fireEvent.pointerMove(trigger, { ...pointer, clientY: 200 });
    fireEvent.pointerUp(trigger, { ...pointer, clientY: 200 });

    const menu = screen.getByRole("listbox");
    expect(menu).toHaveAttribute("data-ui", "select__menu");
    expect(menu.getAttribute("data-ui")).not.toContain("select__menu--up");
  });

  test("the synthetic click after a drag does not close the menu", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...pointer, clientY: 200 });
    fireEvent.pointerMove(trigger, { ...pointer, clientY: 150 });
    fireEvent.pointerUp(trigger, { ...pointer, clientY: 150 });
    fireEvent.click(trigger);

    expect(screen.getByRole("listbox")).not.toBeNull();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  test("a sub-threshold movement still behaves like a plain click", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...pointer, clientY: 150 });
    fireEvent.pointerMove(trigger, { ...pointer, clientY: 154 });
    fireEvent.pointerUp(trigger, { ...pointer, clientY: 154 });

    expect(screen.queryByRole("listbox")).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu");

    fireEvent.click(trigger);
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("a click near the bottom of the viewport opens upward", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    const original = trigger.getBoundingClientRect;
    trigger.getBoundingClientRect = () =>
      ({
        top: 700,
        bottom: 748,
        left: 0,
        right: 100,
        width: 100,
        height: 48,
        x: 0,
        y: 700,
        toJSON: () => ({}),
      }) as DOMRect;

    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu select__menu--up");
    trigger.getBoundingClientRect = original;
  });

  test("ArrowUp opens upward and ArrowDown opens downward", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu select__menu--up");

    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu");
  });

  test("a horizontal drag does not open the list", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...pointer, clientX: 100, clientY: 150 });
    fireEvent.pointerMove(trigger, { ...pointer, clientX: 260, clientY: 150 });
    fireEvent.pointerUp(trigger, { ...pointer, clientX: 260, clientY: 150 });

    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("a mostly-horizontal diagonal drag does not open the list", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...pointer, clientX: 100, clientY: 200 });
    fireEvent.pointerMove(trigger, { ...pointer, clientX: 220, clientY: 160 });
    fireEvent.pointerUp(trigger, { ...pointer, clientX: 220, clientY: 160 });

    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("a mostly-vertical diagonal drag opens upward", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...pointer, clientX: 100, clientY: 200 });
    fireEvent.pointerMove(trigger, { ...pointer, clientX: 130, clientY: 120 });
    fireEvent.pointerUp(trigger, { ...pointer, clientX: 130, clientY: 120 });

    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu select__menu--up");
  });

  test("a horizontal drag does not flip an already-open downward menu", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu");

    fireEvent.pointerDown(trigger, { ...pointer, clientX: 100, clientY: 150 });
    fireEvent.pointerMove(trigger, { ...pointer, clientX: 260, clientY: 150 });
    fireEvent.pointerUp(trigger, { ...pointer, clientX: 260, clientY: 150 });

    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu");
  });

  test("a vertical drag does not flip an already-open downward menu", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu");

    fireEvent.pointerDown(trigger, { ...pointer, clientY: 200 });
    fireEvent.pointerMove(trigger, { ...pointer, clientY: 120 });
    fireEvent.pointerUp(trigger, { ...pointer, clientY: 120 });

    const menu = screen.getByRole("listbox");
    expect(menu).toHaveAttribute("data-ui", "select__menu");
    expect(menu.getAttribute("data-ui")).not.toContain("--up");
  });

  test("a vertical drag does not flip an already-open upward menu", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu select__menu--up");

    fireEvent.pointerDown(trigger, { ...pointer, clientY: 100 });
    fireEvent.pointerMove(trigger, { ...pointer, clientY: 180 });
    fireEvent.pointerUp(trigger, { ...pointer, clientY: 180 });

    expect(screen.getByRole("listbox")).toHaveAttribute("data-ui", "select__menu select__menu--up");
  });

  test("dragging from the trigger onto an option selects it and closes", () => {
    let chosen = "";
    render(
      <Select
        aria-label="Fruit"
        value=""
        options={[
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
        ]}
        onChange={(e) => (chosen = e.target.value)}
      />,
    );
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.pointerDown(trigger, { ...pointer, clientY: 100 });
    fireEvent.pointerMove(trigger, { ...pointer, clientY: 160 });
    const banana = screen.getByRole("option", { name: "Banana" });
    const restore = stubElementFromPoint(banana);
    try {
      fireEvent.pointerMove(trigger, { ...pointer, clientY: 220 });
      fireEvent.pointerUp(trigger, { ...pointer, clientY: 220 });
    } finally {
      restore();
    }

    expect(chosen).toBe("banana");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("sliding inside an open menu selects the option under the pointer", () => {
    let chosen = "";
    render(
      <Select
        aria-label="Fruit"
        value=""
        options={[
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
        ]}
        onChange={(e) => (chosen = e.target.value)}
      />,
    );
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    fireEvent.click(trigger);

    const apple = screen.getByRole("option", { name: "Apple" });
    const banana = screen.getByRole("option", { name: "Banana" });
    fireEvent.pointerDown(apple, { ...pointer, clientX: 100, clientY: 200 });
    const restore = stubElementFromPoint(banana);
    try {
      fireEvent.pointerMove(trigger, { ...pointer, clientX: 100, clientY: 260 });
      fireEvent.pointerUp(trigger, { ...pointer, clientX: 100, clientY: 260 });
    } finally {
      restore();
    }

    expect(chosen).toBe("banana");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("portals the open menu to document.body, stays open on menu pointerdown, and closes on outside pointerdown", () => {
    const { container } = renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    fireEvent.click(trigger);

    const menu = screen.getByRole("listbox");
    expect(container.contains(menu)).toBe(false);
    expect(menu.parentElement).toBe(document.body);

    fireEvent.pointerDown(screen.getByRole("option", { name: "Apple" }), pointer);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.pointerDown(document.body, pointer);
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("animates out in leaving phase on close and unmounts after animationend", () => {
    renderSelect();
    const trigger = screen.getByRole("combobox", { name: "Fruit" });

    fireEvent.click(trigger);
    const menu = screen.getByRole("listbox");
    expect(menu).toHaveAttribute("data-phase", "open");

    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(menu).toHaveAttribute("data-phase", "leaving");
    expect(menu).toHaveAttribute("aria-hidden", "true");
    expect(document.body.contains(menu)).toBe(true);

    act(() => {
      fireEvent.animationEnd(menu);
    });
    expect(document.body.contains(menu)).toBe(false);
  });
});
