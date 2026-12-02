import {
  createSheetMachine,
  type SheetMachineContext,
  type SheetMachineEvent,
} from "@ilovecode33/ui-core";
import type { SheetPhase } from "@ilovecode33/ui-types";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent as ReactAnimationEvent,
  type PointerEvent as ReactPointerEvent,
  type TransitionEvent as ReactTransitionEvent,
} from "react";
import { usePrefersReducedMotion } from "../usePrefersReducedMotion";
import { useScrollLock } from "../useScrollLock";
import {
  applyDragStyles,
  clearDragStyles,
  hasScrollableAncestor,
  isDesktopViewport,
} from "./dragDom";

const BODY_DRAG_SLOP = 6;
const PHASE_FALLBACK_MS = 300;
const sheetMachine = createSheetMachine();

/** Manages modal sheet animation phases, Escape/focus restoration, body scroll lock, and drag-to-dismiss. */
export function useSheetController(open: boolean, onClose: () => void) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const bodyTouchRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    startTime: number;
    panelHeight: number;
    active: boolean;
  } | null>(null);
  const onCloseRef = useRef(onClose);
  const reducedMotion = usePrefersReducedMotion();
  const reducedMotionRef = useRef(reducedMotion);
  onCloseRef.current = onClose;
  reducedMotionRef.current = reducedMotion;

  const machineRef = useRef<{ state: SheetPhase; context: SheetMachineContext } | null>(null);
  if (machineRef.current === null) {
    const initialContext = sheetMachine.createContext();
    machineRef.current = open
      ? sheetMachine.transition("closed", initialContext, { type: "open", reducedMotion })
      : { state: "closed", context: initialContext };
  }
  const [phase, setPhase] = useState<SheetPhase>(machineRef.current.state);

  const resetDragStyles = useCallback(() => {
    clearDragStyles(sheetRef.current, panelRef.current);
  }, []);

  const dispatch = useCallback((event: SheetMachineEvent) => {
    const current = machineRef.current!;
    const next = sheetMachine.transition(current.state, current.context, event);
    machineRef.current = next;
    if (next.state !== current.state) setPhase(next.state);
    return next;
  }, []);

  useEffect(() => {
    const current = machineRef.current!.state;
    if (open && current === "closed") {
      dispatch({ type: "open", reducedMotion: reducedMotionRef.current });
    } else if (!open && current !== "closed") {
      dispatch({ type: "close" });
      resetDragStyles();
    }
  }, [open, dispatch, resetDragStyles]);

  useEffect(() => {
    if (phase === "open" || phase === "closed") resetDragStyles();
  }, [phase, resetDragStyles]);

  useEffect(() => {
    if (phase !== "opening" && phase !== "settling" && phase !== "closing") return;
    const timer = window.setTimeout(() => {
      if (phase === "opening") dispatch({ type: "entered" });
      else if (phase === "settling") dispatch({ type: "settled" });
      else if (phase === "closing") {
        dispatch({ type: "exited" });
        onCloseRef.current();
      }
    }, PHASE_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [phase, dispatch]);

  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      restoreRef.current?.focus();
    };
  }, [open]);

  const finishDrag = useCallback(
    (y: number, time: number, cancelled: boolean) => {
      const next = cancelled
        ? dispatch({ type: "dragCancel", reducedMotion: reducedMotionRef.current })
        : dispatch({ type: "dragEnd", y, time, reducedMotion: reducedMotionRef.current });

      if (next.state === "closed") {
        resetDragStyles();
        onCloseRef.current();
      } else if (next.state === "open") {
        resetDragStyles();
      }
    },
    [dispatch, resetDragStyles],
  );

  useEffect(() => {
    const body = bodyRef.current;
    if (!open || !body) return;

    const onTouchStart = (event: TouchEvent) => {
      const currentPhase = machineRef.current!.state;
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
  }, [open, dispatch, finishDrag]);

  const onHandlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    const currentPhase = machineRef.current!.state;
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      currentPhase === "closing" ||
      currentPhase === "closed" ||
      isDesktopViewport() ||
      (event.target as HTMLElement).closest("button")
    ) {
      return;
    }
    const panel = panelRef.current;
    if (!panel) return;
    const panelHeight = panel.getBoundingClientRect().height;
    const next = dispatch({
      type: "dragStart",
      startY: event.clientY,
      startTime: event.timeStamp,
      panelHeight,
    });
    if (next.state !== "dragging") return;
    activePointerIdRef.current = event.pointerId;
    applyDragStyles(sheetRef.current, panelRef.current, 0, panelHeight);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const onHandlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    if (machineRef.current!.state !== "dragging") return;
    const next = dispatch({ type: "dragMove", y: event.clientY });
    applyDragStyles(
      sheetRef.current,
      panelRef.current,
      next.context.offset,
      next.context.panelHeight,
    );
  };

  const onHandlePointerEnd = (event: ReactPointerEvent<HTMLElement>, cancelled = false) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    activePointerIdRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    finishDrag(event.clientY, event.timeStamp, cancelled);
  };

  const onPanelAnimationEnd = (event: ReactAnimationEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && machineRef.current!.state === "opening") {
      dispatch({ type: "entered" });
    }
  };

  const onPanelTransitionEnd = (event: ReactTransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
    const currentPhase = machineRef.current!.state;
    if (currentPhase === "closing") {
      dispatch({ type: "exited" });
      onCloseRef.current();
    } else if (currentPhase === "settling") {
      dispatch({ type: "settled" });
    }
  };

  return {
    phase,
    closeRef,
    sheetRef,
    panelRef,
    bodyRef,
    requestClose: () => onCloseRef.current(),
    handleHandlers: {
      onPointerDown: onHandlePointerDown,
      onPointerMove: onHandlePointerMove,
      onPointerUp: (event: ReactPointerEvent<HTMLElement>) => onHandlePointerEnd(event),
      onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => onHandlePointerEnd(event, true),
    },
    onPanelAnimationEnd,
    onPanelTransitionEnd,
  };
}
