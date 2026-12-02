import { describe, expect, test } from "vitest";
import { applyDragStyles, clearDragStyles, hasScrollableAncestor } from "./dragDom";

describe("sheet dragDom helpers", () => {
  test("applies and clears drag CSS custom properties", () => {
    const sheet = document.createElement("div");
    const panel = document.createElement("div");

    applyDragStyles(sheet, panel, 100, 200);
    expect(panel.style.getPropertyValue("--sheet-drag-y")).toBe("100px");
    expect(Number(sheet.style.getPropertyValue("--sheet-scrim-opacity"))).toBeCloseTo(0.625, 3);

    applyDragStyles(sheet, panel, 400, 200);
    expect(sheet.style.getPropertyValue("--sheet-scrim-opacity")).toBe("0.25");

    clearDragStyles(sheet, panel);
    expect(panel.style.getPropertyValue("--sheet-drag-y")).toBe("");
    expect(sheet.style.getPropertyValue("--sheet-scrim-opacity")).toBe("");
  });

  test("detects scrolled ancestors inside the sheet boundary", () => {
    const boundary = document.createElement("div");
    const scroller = document.createElement("div");
    const leaf = document.createElement("span");
    Object.defineProperty(scroller, "scrollHeight", { value: 300 });
    Object.defineProperty(scroller, "clientHeight", { value: 100 });
    Object.defineProperty(scroller, "scrollTop", { value: 24, configurable: true });
    scroller.appendChild(leaf);
    boundary.appendChild(scroller);

    expect(hasScrollableAncestor(leaf, boundary)).toBe(true);

    Object.defineProperty(scroller, "scrollTop", { value: 0, configurable: true });
    expect(hasScrollableAncestor(leaf, boundary)).toBe(false);
    expect(hasScrollableAncestor(null, boundary)).toBe(false);
  });
});
