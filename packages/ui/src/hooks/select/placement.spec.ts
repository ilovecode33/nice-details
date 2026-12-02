import { createElement } from "react";
import { describe, expect, test, vi } from "vitest";
import { computeMenuPlacement, optionIndexAtPoint, optionsFromChildren } from "./placement";

describe("select placement helpers", () => {
  test("derives options from valid child elements with values", () => {
    const options = optionsFromChildren([
      createElement("option", { value: "a" }, "Alpha"),
      createElement("option", { value: 2, disabled: true }, "Two"),
      createElement("span", null, "Ignored"),
      "text",
    ]);
    expect(options).toEqual([
      { value: "a", label: "Alpha", disabled: undefined },
      { value: "2", label: "Two", disabled: true },
    ]);
  });

  test("computes downward or upward menu placement from available viewport space", () => {
    const trigger = document.createElement("button");
    trigger.style.setProperty("--touch", "44");
    vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue({
      top: 480,
      bottom: 524,
      left: 0,
      right: 120,
      width: 120,
      height: 44,
      x: 0,
      y: 480,
      toJSON: () => ({}),
    });
    Object.defineProperty(document.documentElement, "clientHeight", {
      value: 600,
      configurable: true,
    });

    expect(computeMenuPlacement(trigger, 5)).toEqual({ dropUp: true, maxHeight: 280 });
    expect(computeMenuPlacement(trigger, 5, "down")).toEqual({ dropUp: false, maxHeight: 72 });
  });

  test("resolves the option index under a pointer point inside the menu", () => {
    const menu = document.createElement("div");
    const item = document.createElement("button");
    item.dataset.index = "3";
    menu.appendChild(item);

    const elementFromPoint = vi.fn().mockReturnValue(item);
    Object.defineProperty(document, "elementFromPoint", {
      value: elementFromPoint,
      configurable: true,
    });

    expect(optionIndexAtPoint(menu, 10, 20)).toBe(3);
    expect(optionIndexAtPoint(null, 10, 20)).toBeNull();
  });
});
