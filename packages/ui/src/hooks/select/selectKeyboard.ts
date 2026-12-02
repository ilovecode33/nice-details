import type { SelectOption, SelectionEvent, SelectionState } from "@ilovecode33/ui-types";

/** Handles combobox keyboard navigation, opening, selection, and dismissal on the trigger. */
export function handleSelectKeyDown<T extends string>(
  event: Pick<KeyboardEvent, "key" | "preventDefault">,
  {
    disabled,
    state,
    enabled,
    list,
    placeMenu,
    openList,
    closeList,
    dispatch,
    setActiveIndex,
    choose,
  }: {
    disabled: boolean;
    state: SelectionState<T>;
    enabled: number[];
    list: SelectOption<T>[];
    placeMenu: (preferred?: "up" | "down") => void;
    openList: () => void;
    closeList: (focusTrigger?: boolean) => void;
    dispatch: (event: SelectionEvent<T>) => void;
    setActiveIndex: (index: number) => void;
    choose: (option: SelectOption<T>) => void;
  },
) {
  if (disabled) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!state.open) {
      placeMenu(event.key === "ArrowUp" ? "up" : "down");
      openList();
      if (event.key === "ArrowUp") setActiveIndex(enabled.at(-1) ?? 0);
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
    setActiveIndex(event.key === "Home" ? (enabled[0] ?? 0) : (enabled.at(-1) ?? 0));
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
}
