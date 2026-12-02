import { comboboxSemantics, enabledIndexes, selectionReducer } from "@ilovecode33/ui-core";
import type {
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
} from "react";
import { computeMenuPlacement, optionsFromChildren } from "./placement";
import { handleSelectKeyDown } from "./selectKeyboard";
import { useSelectDrag } from "./useSelectDrag";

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

  const { onTriggerGesture, onMenuPointerDown } = useSelectDrag({
    open: state.open,
    list,
    listRef,
    dispatch,
    placeMenu,
    openList,
    choose,
  });

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) =>
    handleSelectKeyDown(event, {
      disabled,
      state,
      enabled,
      list,
      placeMenu,
      openList,
      closeList,
      dispatch,
      setActiveIndex: (activeIndex) => setInteraction((prev) => ({ ...prev, activeIndex })),
      choose,
    });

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
