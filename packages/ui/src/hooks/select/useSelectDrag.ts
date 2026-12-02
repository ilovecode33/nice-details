import type { GestureSnapshot, SelectOption, SelectionEvent } from "@ilovecode33/ui-types";
import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { optionIndexAtPoint } from "./placement";

const DRAG_THRESHOLD = 8;

/** Handles vertical trigger-drag opening and pointer slide-to-select across options. */
export function useSelectDrag<T extends string>({
  open,
  list,
  listRef,
  dispatch,
  placeMenu,
  openList,
  choose,
}: {
  open: boolean;
  list: SelectOption<T>[];
  listRef: RefObject<HTMLDivElement | null>;
  dispatch: (event: SelectionEvent<T>) => void;
  placeMenu: (preferred?: "up" | "down") => void;
  openList: () => void;
  choose: (option: SelectOption<T>) => void;
}) {
  const menuDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const detachMenuDragRef = useRef<(() => void) | null>(null);
  const gestureOpenedRef = useRef(false);
  const gestureVerticalRef = useRef(false);

  const detachMenuDragListeners = () => {
    detachMenuDragRef.current?.();
    detachMenuDragRef.current = null;
  };

  useEffect(() => () => detachMenuDragListeners(), []);

  useEffect(() => {
    if (open) return;
    detachMenuDragListeners();
    menuDragRef.current = null;
  }, [open]);

  const onTriggerGesture = (snapshot: GestureSnapshot) => {
    if (snapshot.previous === "idle" && snapshot.phase !== "idle") {
      gestureOpenedRef.current = false;
      gestureVerticalRef.current = false;
    }

    if (snapshot.phase === "dragging") {
      const { x, y } = snapshot.delta;
      if (Math.abs(y) < DRAG_THRESHOLD || Math.abs(y) <= Math.abs(x) * 1.2) return;
      gestureVerticalRef.current = true;
      if (!gestureOpenedRef.current) {
        gestureOpenedRef.current = true;
        if (!open) {
          placeMenu(y < 0 ? "up" : "down");
          openList();
        }
      }
      const point = snapshot.point;
      if (!point) return;
      const index = optionIndexAtPoint(listRef.current, point.x, point.y);
      if (index !== null) {
        const option = list[index];
        if (option && !option.disabled) dispatch({ type: "setActive", index });
      }
      return;
    }

    if (
      snapshot.phase === "idle" &&
      snapshot.previous === "dragging" &&
      snapshot.committed &&
      gestureVerticalRef.current
    ) {
      gestureOpenedRef.current = false;
      gestureVerticalRef.current = false;
      const point = snapshot.point;
      if (!point) return;
      const index = optionIndexAtPoint(listRef.current, point.x, point.y);
      const option = index !== null ? list[index] : undefined;
      if (option && !option.disabled) choose(option);
    }
  };

  const onMenuPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const hit = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
    if (!hit || !listRef.current?.contains(hit)) return;
    const startIndex = Number(hit.dataset.index);
    if (!Number.isInteger(startIndex) || list[startIndex]?.disabled) return;

    detachMenuDragListeners();
    menuDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };

    const onMove = (moveEvent: PointerEvent) => {
      const drag = menuDragRef.current;
      if (!drag || moveEvent.pointerId !== drag.pointerId) return;
      if (
        !drag.moved &&
        (Math.abs(moveEvent.clientX - drag.startX) > DRAG_THRESHOLD ||
          Math.abs(moveEvent.clientY - drag.startY) > DRAG_THRESHOLD)
      ) {
        drag.moved = true;
      }
      if (!drag.moved) return;
      const index = optionIndexAtPoint(listRef.current, moveEvent.clientX, moveEvent.clientY);
      if (index === null) return;
      const option = list[index];
      if (option && !option.disabled) dispatch({ type: "setActive", index });
    };

    const onUp = (upEvent: PointerEvent) => {
      const drag = menuDragRef.current;
      if (!drag || upEvent.pointerId !== drag.pointerId) return;
      menuDragRef.current = null;
      detachMenuDragListeners();
      if (upEvent.type !== "pointerup" || !drag.moved) return;
      const index = optionIndexAtPoint(listRef.current, upEvent.clientX, upEvent.clientY);
      const option = index !== null ? list[index] : undefined;
      if (option && !option.disabled) choose(option);
    };

    document.addEventListener("pointermove", onMove, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("pointercancel", onUp, true);
    detachMenuDragRef.current = () => {
      document.removeEventListener("pointermove", onMove, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("pointercancel", onUp, true);
    };
  };

  return { onTriggerGesture, onMenuPointerDown };
}
