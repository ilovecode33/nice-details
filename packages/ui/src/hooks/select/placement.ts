import { Children, isValidElement, type CSSProperties, type ReactNode } from "react";
import type { SelectOption } from "@ilovecode33/ui-types";

/** Derives `SelectOption[]` from child elements when the `options` prop is omitted. */
export function optionsFromChildren(children: ReactNode): SelectOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return [];
    const props = child.props as {
      value?: string | number;
      children?: ReactNode;
      disabled?: boolean;
    };
    if (props.value === undefined) return [];
    return [
      {
        value: String(props.value),
        label: props.children,
        disabled: props.disabled,
      },
    ];
  });
}

/** Resolves menu placement (`dropUp` and clamped `maxHeight`) from trigger geometry and viewport space. */
export function computeMenuPlacement(
  trigger: HTMLButtonElement,
  optionCount: number,
  preferred?: "up" | "down",
): { dropUp: boolean; maxHeight: number } {
  const rect = trigger.getBoundingClientRect();
  const viewportH = document.documentElement.clientHeight || window.innerHeight;
  const touch = parseFloat(getComputedStyle(trigger).getPropertyValue("--touch")) || 44;
  const estimated = Math.min(optionCount * touch + 8, 280);
  const below = viewportH - rect.bottom - 4;
  const above = rect.top - 4;
  const dropUp = preferred ? preferred === "up" : below < estimated && above > below;
  return {
    dropUp,
    maxHeight: Math.max(touch, Math.min(280, dropUp ? above : below)),
  };
}

/** Computes fixed viewport coordinates anchoring the portalled menu to `trigger`. */
export function computeMenuStyle(
  trigger: HTMLButtonElement,
  dropUp: boolean,
  maxHeight?: number,
): CSSProperties {
  const rect = trigger.getBoundingClientRect();
  const viewportW = document.documentElement.clientWidth || window.innerWidth;
  const viewportH = document.documentElement.clientHeight || window.innerHeight;
  const left = viewportW > 0 ? Math.max(0, Math.min(rect.left, viewportW - rect.width)) : rect.left;
  return {
    left,
    width: rect.width > 0 ? rect.width : undefined,
    top: dropUp ? undefined : rect.bottom + 4,
    bottom: dropUp ? viewportH - rect.top + 4 : undefined,
    maxHeight,
  };
}

/** Resolves the option `[data-index]` under client coordinates `(x, y)` inside `menu`. */
export function optionIndexAtPoint(
  menu: HTMLDivElement | null,
  x: number,
  y: number,
): number | null {
  if (!menu || typeof document.elementFromPoint !== "function") return null;
  const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-index]");
  if (!hit || !menu.contains(hit)) return null;
  const index = Number(hit.dataset.index);
  return Number.isInteger(index) ? index : null;
}
