import { useEffect, useRef, type RefObject } from "react";
import type { SheetMachineContext, SheetMachineEvent } from "@ilovecode33/ui-core";
import type { SheetPhase } from "@ilovecode33/ui-types";
import { applyDragStyles, hasScrollableAncestor, isDesktopViewport } from "./dragDom";

const BODY_DRAG_SLOP = 6;

interface BodyTouchState {
  id: number;
  startX: number;
  startY: number;
  startTime: number;
  panelHeight: number;
  active: boolean;
}

/** Wires mobile touch drag-to-dismiss on the scrollable sheet body when scrolled to top. */
export function useSheetBodyTouch({
  open,
  sheetRef,
  panelRef,
  bodyRef,
  machineRef,
  dispatch,
  finishDrag,
}: {
  open: boolean;
  sheetRef: RefObject<HTMLDivElement | null>;
  panelRef: RefObject<HTMLDivElement | null>;
  bodyRef: RefObject<HTMLDivElement | null>;
  machineRef: RefObject<{ state: SheetPhase; context: SheetMachineContext } | null>;
  dispatch: (event: SheetMachineEvent) => { state: SheetPhase; context: SheetMachineContext };
  finishDrag: (y: number, time: number, cancelled: boolean) => void;
}) {
  const bodyTouchRef = useRef<BodyTouchState | null>(null);

  useEffect(() => {
    const body = bodyRef.current;
    if (!open || !body) return;

    const onTouchStart = (event: TouchEvent) => {
      const currentPhase = machineRef.current?.state;
      if (
        event.touches.length !== 1 ||
        currentPhase === "closing" ||
        currentPhase === "closed" ||
        isDesktopViewport() ||
        body.scrollTop > 0 ||
        hasScrollableAncestor(event.target, body)
      ) {
        bodyTouchRef.current = null;
        return;
      }
      const panel = panelRef.current;
      if (!panel) return;
      const touch = event.touches[0];
      bodyTouchRef.current = {
        id: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: event.timeStamp,
        panelHeight: panel.getBoundingClientRect().height,
        active: false,
      };
    };

    const onTouchMove = (event: TouchEvent) => {
      const state = bodyTouchRef.current;
      if (!state) return;
      const touch = Array.from(event.touches).find((item) => item.identifier === state.id);
      if (!touch) return;
      const dx = touch.clientX - state.startX;
      const dy = touch.clientY - state.startY;
      if (!state.active) {
        if (Math.hypot(dx, dy) < BODY_DRAG_SLOP) return;
        if (dy <= 0 || Math.abs(dx) > dy || body.scrollTop > 0) {
          bodyTouchRef.current = null;
          return;
        }
        const entered = dispatch({
          type: "dragStart",
          startY: state.startY,
          startTime: state.startTime,
          panelHeight: state.panelHeight,
        });
        if (entered.state !== "dragging") {
          bodyTouchRef.current = null;
          return;
        }
        state.active = true;
      }
      event.preventDefault();
      const moved = dispatch({ type: "dragMove", y: touch.clientY });
      applyDragStyles(
        sheetRef.current,
        panelRef.current,
        moved.context.offset,
        moved.context.panelHeight,
      );
    };

    const onTouchEnd = (event: TouchEvent) => {
      const state = bodyTouchRef.current;
      if (!state) return;
      const touch = Array.from(event.changedTouches).find((item) => item.identifier === state.id);
      if (!touch) return;
      bodyTouchRef.current = null;
      if (state.active) finishDrag(touch.clientY, event.timeStamp, event.type === "touchcancel");
    };

    body.addEventListener("touchstart", onTouchStart, { passive: true });
    body.addEventListener("touchmove", onTouchMove, { passive: false });
    body.addEventListener("touchend", onTouchEnd, { passive: true });
    body.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      bodyTouchRef.current = null;
      body.removeEventListener("touchstart", onTouchStart);
      body.removeEventListener("touchmove", onTouchMove);
      body.removeEventListener("touchend", onTouchEnd);
      body.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [open, bodyRef, panelRef, sheetRef, machineRef, dispatch, finishDrag]);
}
