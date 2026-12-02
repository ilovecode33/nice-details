import { comboboxSemantics, enabledIndexes, selectionReducer } from "@ilovecode33/ui-core";
import type {
  GestureSnapshot,
  SelectOption,
  SelectProps,
  SelectionEvent,
  SelectionState,
} from "@ilovecode33/ui-types";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { computeMenuPlacement, optionIndexAtPoint, optionsFromChildren } from "./placement";

const DRAG_THRESHOLD = 8;

/** Encapsulates combobox selection state, menu placement, trigger/menu drags, and keyboard navigation. */
export function useSelectMenu<T extends string = string>({
  options,
  value,
  defaultValue,
  onChange,
  label,
  "aria-label": ariaLabel,
  disabled = false,
  children,
}: Pick<
  SelectProps<T>,
  | "options"
  | "value"
  | "defaultValue"
  | "onChange"
  | "label"
  | "aria-label"
  | "disabled"
  | "children"
>) {
  const list = options ?? (optionsFromChildren(children) as SelectOption<T>[]);
  const [internalValue, setInternalValue] = useState<T | undefined>(defaultValue);
  const currentValue = value !== undefined ? value : internalValue;
  const selected = list.find((o) => o.value === currentValue);

  const [interaction, setInteraction] = useState<Pick<SelectionState<T>, "open" | "activeIndex">>(
    () => ({ open: false, activeIndex: 0 }),
  );
  const [dropUp, setDropUp] = useState(false);
  const [menuMaxHeight, setMenuMaxHeight] = useState<number>();
  const state: SelectionState<T> = {
    options: list.map((o) => ({ value: o.value, disabled: o.disabled })),
    value: currentValue,
    open: interaction.open,
    activeIndex: interaction.activeIndex,
  };
  const enabled = enabledIndexes(state);
  const accessibleLabel = ariaLabel ?? label;
  const semantics = comboboxSemantics(state, accessibleLabel);

  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const menuDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const detachMenuDragRef = useRef<(() => void) | null>(null);
  const gestureOpenedRef = useRef(false);
  const gestureVerticalRef = useRef(false);

  const dispatch = (event: SelectionEvent<T>) => {
    setInteraction((prev) => {
      const next = selectionReducer(
        { ...state, open: prev.open, activeIndex: prev.activeIndex },
        event,
      );
      return { open: next.open, activeIndex: next.activeIndex };
    });
  };

  const openList = () => {
    if (!disabled) dispatch({ type: "open" });
  };

  const placeMenu = (preferred?: "up" | "down") => {
    const placement = computeMenuPlacement(triggerRef.current!, list.length, preferred);
    setDropUp(placement.dropUp);
    setMenuMaxHeight(placement.maxHeight);
  };

  const closeList = (focusTrigger = true) => {
    dispatch({ type: "close" });
    if (focusTrigger) triggerRef.current?.focus();
  };

  const choose = (option: SelectOption<T>) => {
    if (option.disabled) return;
    dispatch({ type: "select", value: option.value });
    if (value === undefined) setInternalValue(option.value);
    onChange?.({ target: { value: option.value } });
    closeList();
  };

  const detachMenuDragListeners = () => {
    detachMenuDragRef.current?.();
    detachMenuDragRef.current = null;
  };

  useEffect(() => () => detachMenuDragListeners(), []);

  useEffect(() => {
    if (state.open) return;
    detachMenuDragListeners();
    menuDragRef.current = null;
  }, [state.open]);

  useEffect(() => {
    if (!state.open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) dispatch({ type: "close" });
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [state.open]);

  useEffect(() => {
    if (!state.open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${state.activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [state.activeIndex, state.open]);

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
        if (!state.open) {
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

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!state.open) {
        placeMenu(event.key === "ArrowUp" ? "up" : "down");
        openList();
        if (event.key === "ArrowUp") {
          setInteraction((prev) => ({ ...prev, activeIndex: enabled.at(-1) ?? 0 }));
        }
      } else {
        dispatch({ type: "move", delta: event.key === "ArrowDown" ? 1 : -1 });
      }
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (!state.open) {
        placeMenu();
        openList();
      }
      setInteraction((prev) => ({
        ...prev,
        activeIndex: event.key === "Home" ? (enabled[0] ?? 0) : (enabled.at(-1) ?? 0),
      }));
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!state.open) {
        placeMenu();
        openList();
      } else {
        const option = list[state.activeIndex];
        if (option) choose(option);
      }
      return;
    }
    if (event.key === "Escape" && state.open) {
      event.preventDefault();
      closeList();
      return;
    }
    if (event.key === "Tab" && state.open) dispatch({ type: "close" });
  };

  return {
    list,
    currentValue,
    selected,
    state,
    accessibleLabel,
    semantics,
    wrapRef,
    triggerRef,
    listRef,
    listId,
    dropUp,
    menuMaxHeight,
    dispatch,
    choose,
    toggleTrigger: () => {
      if (state.open) closeList(false);
      else {
        placeMenu();
        openList();
      }
    },
    onTriggerGesture,
    onMenuPointerDown,
    onTriggerKeyDown,
  };
}
