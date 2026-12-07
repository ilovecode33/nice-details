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
import { applyDragStyles, clearDragStyles, isDesktopViewport } from "./dragDom";
import { useSheetBodyTouch } from "./useSheetBodyTouch";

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
  const onCloseRef = useRef(onClose);
  const openRef = useRef(open);
  const reducedMotion = usePrefersReducedMotion();
  const reducedMotionRef = useRef(reducedMotion);
  onCloseRef.current = onClose;
  openRef.current = open;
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
    if (open && (current === "closed" || current === "closing")) {
      if (current === "closing") {
        dispatch({ type: "close" });
        resetDragStyles();
      }
      dispatch({ type: "open", reducedMotion: reducedMotionRef.current });
    } else if (!open && current !== "closed" && current !== "closing") {
      if (reducedMotionRef.current || isDesktopViewport()) {
        dispatch({ type: "close" });
        resetDragStyles();
      } else {
        dispatch({ type: "dismiss", reducedMotion: false });
      }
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
        if (openRef.current) onCloseRef.current();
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

  useSheetBodyTouch({
    open,
    sheetRef,
    panelRef,
    bodyRef,
    machineRef,
    dispatch,
    finishDrag,
  });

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
      if (openRef.current) onCloseRef.current();
    } else if (currentPhase === "settling") {
      dispatch({ type: "settled" });
    }
  };

  return {
    mounted: open || phase !== "closed",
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
