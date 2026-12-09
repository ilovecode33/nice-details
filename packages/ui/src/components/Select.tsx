import type { SelectProps } from "@ilovecode33/ui-types";
import { Check, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import styles from "./Select.module.css";
import { optionSemantics } from "@ilovecode33/ui-core";
import { Deformable } from "./Deformable";
import { SELECT_LONG_PRESS_MS } from "../press";
import { useMenuExitPhase } from "../hooks/select/useMenuExitPhase";
import { useSelectMenu } from "../hooks/select/useSelectMenu";

/**
 * Custom listbox-style dropdown supporting rich option content (leading nodes,
 * icons) with full keyboard and ARIA combobox behavior.
 * Controlled via `value` or uncontrolled via `defaultValue`; closes on outside
 * pointerdown or Escape (focus returns to the trigger on select and Escape).
 * A vertical-dominant trigger drag opens the menu toward the drag; a
 * horizontal-dominant drag is ignored; a plain click toggles. On touch the drag
 * arms only after a long press, so swiping the page over the trigger scrolls
 * instead of opening the menu.
 * `placeholder` defaults to 'Select...'; labels come from props or children.
 */
export function Select<T extends string = string>({
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "Select...",
  label,
  "aria-label": ariaLabel,
  disabled = false,
  className = "",
  id,
  name,
  deform = true,
  children,
}: SelectProps<T>) {
  const {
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
    menuStyle,
    dispatch,
    choose,
    toggleTrigger,
    onTriggerGesture,
    onMenuPointerDown,
    onTriggerKeyDown,
  } = useSelectMenu({
    options,
    value,
    defaultValue,
    onChange,
    label,
    "aria-label": ariaLabel,
    disabled,
    children,
  });

  const { mounted, phase, onMenuAnimationEnd } = useMenuExitPhase(state.open);
  const leaving = phase === "leaving";

  const menu =
    mounted && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-hidden={leaving || undefined}
            aria-label={accessibleLabel}
            className={[styles["ui-select__menu"], dropUp ? styles["ui-select__menu--up"] : ""]
              .filter(Boolean)
              .join(" ")}
            data-ui={dropUp ? "select__menu select__menu--up" : "select__menu"}
            data-phase={phase}
            style={menuStyle}
            onPointerDown={leaving ? undefined : onMenuPointerDown}
            onAnimationEnd={onMenuAnimationEnd}
          >
            {list.length === 0 && <div className={styles["ui-select__empty"]}>No options</div>}
            {list.map((option, index) => {
              const optionState = optionSemantics(option, state, option.textValue);
              return (
                <button
                  type="button"
                  key={option.value}
                  id={`${listId}-${index}`}
                  data-index={index}
                  role={optionState.role}
                  tabIndex={-1}
                  aria-selected={optionState.selected}
                  aria-disabled={optionState.disabled || undefined}
                  aria-label={optionState.label}
                  className={[
                    styles["ui-select__option"],
                    styles[index === state.activeIndex ? "is-active" : ""] || "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onPointerEnter={() => !option.disabled && dispatch({ type: "setActive", index })}
                  onClick={(event) => {
                    // Never let a surrounding <label> re-open the list through
                    // its activation behavior after choosing an option.
                    event.preventDefault();
                    choose(option);
                  }}
                >
                  {option.leading && (
                    <span className={styles["ui-select__leading"]} aria-hidden="true">
                      {option.leading}
                    </span>
                  )}
                  <span className={styles["ui-select__option-label"]}>{option.label}</span>
                  {option.trailing ??
                    (optionState.selected ? (
                      <span className={styles["ui-select__check"]} aria-hidden="true">
                        <Check />
                      </span>
                    ) : null)}
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <Deformable
        enabled={deform && !disabled}
        touchAction="pan-y"
        longPressMs={SELECT_LONG_PRESS_MS}
        onGesture={onTriggerGesture}
      >
        <div
          ref={wrapRef}
          className={[styles["ui-select__wrap"], className].filter(Boolean).join(" ")}
          data-ui="select__wrap"
        >
          <button
            id={id}
            ref={triggerRef}
            type="button"
            className={[
              styles["ui-select"],
              styles["ui-select--trigger"],
              styles[state.open ? "is-open" : ""] || "",
            ]
              .filter(Boolean)
              .join(" ")}
            data-ui="select"
            role={semantics.role}
            aria-haspopup="listbox"
            aria-expanded={semantics.expanded}
            aria-controls={state.open ? listId : undefined}
            aria-activedescendant={state.open ? `${listId}-${state.activeIndex}` : undefined}
            aria-label={semantics.label}
            aria-disabled={disabled || semantics.disabled || undefined}
            disabled={disabled}
            onClick={toggleTrigger}
            onKeyDown={onTriggerKeyDown}
          >
            <span className={styles["ui-select__value"]}>
              {selected ? (
                <>
                  {selected.leading}
                  <span>{selected.label}</span>
                </>
              ) : (
                <span className={styles["ui-select__placeholder"]}>{placeholder}</span>
              )}
            </span>
            <span className={styles["ui-select__chevron"]} aria-hidden="true">
              <ChevronDown />
            </span>
          </button>

          {name && <input type="hidden" name={name} value={currentValue ?? ""} />}
        </div>
      </Deformable>
      {menu}
    </>
  );
}
