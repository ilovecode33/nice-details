import {
  createGestureMachine,
  deformReducer,
  type GestureContext,
  type GestureEvent,
} from "@ilovecode33/ui-core";
import type {
  DeformOptions,
  DeformResult,
  GesturePhase,
  GestureSnapshot,
} from "@ilovecode33/ui-types";
import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { usePrefersReducedMotion } from "../usePrefersReducedMotion";
import {
  DEFAULT_DEFORM_MAX,
  buildDeformStyle,
  clampPercent,
  initialDeformState,
  suppressNextClick,
} from "./style";

/** Pointer-drag feedback returning handlers, transform/glow style, state, and press pulse. */
export function useDeform({
  max = DEFAULT_DEFORM_MAX,
  axis = "both",
  enabled = true,
  touchAction,
  longPressMs = 0,
  onGesture,
}: DeformOptions = {}): DeformResult {
  const [state, dispatch] = useReducer(deformReducer, undefined, initialDeformState);
  const [glow, setGlow] = useState({ x: 50, y: 50, pulse: 0 });
  const machine = useMemo(() => createGestureMachine(), []);
  const gesture = useRef<{ phase: GesturePhase; context: GestureContext }>({
    phase: machine.initial,
    context: machine.createContext(),
  });
  const element = useRef<HTMLElement | null>(null);
  const pointerType = useRef("");
  const size = useRef({ width: 0, height: 0 });
  const captured = useRef<number | null>(null);
  const cleanupTouch = useRef<(() => void) | null>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onGestureRef = useRef(onGesture);
  const reduced = usePrefersReducedMotion();
  const feedback = enabled && !reduced;

  onGestureRef.current = onGesture;

  const clearLongPress = () => {
    if (longPressTimer.current !== null) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const stopTouchGuard = () => {
    cleanupTouch.current?.();
    cleanupTouch.current = null;
  };

  const releaseCapture = () => {
    const node = element.current;
    if (node && captured.current !== null) {
      try {
        node.releasePointerCapture?.(captured.current);
      } catch {
        /* already released */
      }
    }
    captured.current = null;
  };

  useEffect(
    () => () => {
      clearLongPress();
      stopTouchGuard();
      releaseCapture();
    },
    [],
  );

  const startTouchGuard = () => {
    const node = element.current;
    if (!node || pointerType.current !== "touch") return;
    stopTouchGuard();
    const preventScroll = (touchEvent: TouchEvent) => {
      const phase = gesture.current.phase;
      if (phase === "armed" || phase === "dragging") touchEvent.preventDefault();
    };
    node.addEventListener("touchmove", preventScroll, { passive: false });
    cleanupTouch.current = () => node.removeEventListener("touchmove", preventScroll);
  };

  const applyPhase = (previous: GesturePhase, next: GesturePhase) => {
    if (next === "armed" && previous !== "armed") {
      startTouchGuard();
      if (feedback) dispatch({ type: "start" });
      return;
    }
    if (next === "dragging" && previous !== "dragging") {
      const node = element.current;
      const pointerId = gesture.current.context.pointerId;
      if (node && pointerId !== null) {
        try {
          node.setPointerCapture?.(pointerId);
          captured.current = pointerId;
        } catch {
          /* capture is best-effort */
        }
      }
      return;
    }
    if (next === "idle" && previous !== "idle") {
      clearLongPress();
      stopTouchGuard();
      releaseCapture();
      if (feedback) dispatch({ type: "end" });
    }
  };

  const send = (event: GestureEvent) => {
    const previous = gesture.current;
    const next = machine.transition(previous.phase, previous.context, event);
    gesture.current = { phase: next.state, context: next.context };

    const origin =
      event.type === "down"
        ? next.context.origin
        : (previous.context.origin ?? next.context.origin);
    const point = "point" in event ? event.point : next.context.point;
    const snapshot: GestureSnapshot = {
      phase: next.state,
      previous: previous.phase,
      pointerId: next.context.pointerId ?? previous.context.pointerId,
      origin,
      point,
      delta: origin && point ? { x: point.x - origin.x, y: point.y - origin.y } : { x: 0, y: 0 },
      committed: previous.phase === "dragging" && event.type === "up",
      pointerType: pointerType.current || "mouse",
      cancelled: event.type === "cancel",
    };

    if (previous.phase !== next.state) applyPhase(previous.phase, next.state);
    onGestureRef.current?.(snapshot);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const node = event.currentTarget;
    element.current = node;
    pointerType.current = event.pointerType;

    const rect = node.getBoundingClientRect();
    size.current = { width: rect.width, height: rect.height };
    const width = rect.width || 1;
    const height = rect.height || 1;
    if (feedback) {
      setGlow((current) => ({
        x: clampPercent(((event.clientX - rect.left) / width) * 100),
        y: clampPercent(((event.clientY - rect.top) / height) * 100),
        pulse: current.pulse + 1,
      }));
    }

    send({
      type: "down",
      pointerId: event.pointerId,
      point: { x: event.clientX, y: event.clientY },
      instant: event.pointerType !== "touch" || longPressMs <= 0,
    });

    if (gesture.current.phase === "pressing") {
      clearLongPress();
      longPressTimer.current = setTimeout(() => {
        longPressTimer.current = null;
        send({ type: "hold" });
      }, longPressMs);
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (gesture.current.phase === "idle") return;
    const point = { x: event.clientX, y: event.clientY };
    send({ type: "move", point });

    if (!feedback || gesture.current.phase !== "dragging") return;
    const origin = gesture.current.context.origin;
    if (!origin) return;
    dispatch({
      type: "move",
      dx: point.x - origin.x,
      dy: point.y - origin.y,
      max,
      axis,
    });
  };

  const end = (event: ReactPointerEvent<HTMLElement>) => {
    if (gesture.current.phase === "idle") return;
    const point = { x: event.clientX, y: event.clientY };
    const wasDragging = gesture.current.phase === "dragging";
    const node = element.current;
    const hit = document.elementFromPoint?.(point.x, point.y);
    const outside = Boolean(node && hit && !node.contains(hit));

    send({ type: event.type === "pointerup" ? "up" : "cancel", point });

    if (event.type === "pointerup" && (wasDragging || outside)) {
      suppressNextClick();
    }
  };

  const style = buildDeformStyle({
    state,
    size: size.current,
    glow,
    axis,
    touchAction,
  });

  return {
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: end,
      onPointerCancel: end,
    },
    style,
    state,
    pulse: glow.pulse,
  };
}
