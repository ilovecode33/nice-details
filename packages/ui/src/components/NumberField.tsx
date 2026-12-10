import styles from "./NumberField.module.css";

import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";

export type NumberFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  decreaseLabel?: string;
  increaseLabel?: string;
  /** Convenience callback fired with the parsed finite number whenever the value changes. */
  onValueChange?: (value: number) => void;
};

function toNumber(value: unknown): number | null {
  if (value === "" || value === undefined || value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Writes a value through the native setter so React's `onChange` fires for it. */
function commitValue(input: HTMLInputElement, next: number) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, String(next));
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Number input with a decrement button on the left and an increment button on
 * the right. The centre is a native `type="number"` input (`inputMode="decimal"`)
 * that receives every forwarded attribute (`value`, `min`, `max`, `step`,
 * `onChange`, …); `className` styles the whole control. Buttons honour `min`,
 * `max` and `step`, disable at the bounds, and fire the same `onChange` event as
 * typing. `decreaseLabel` / `increaseLabel` default to English.
 */
export function NumberField({
  className = "",
  decreaseLabel = "Decrease",
  increaseLabel = "Increase",
  onChange,
  onValueChange,
  disabled,
  ...rest
}: NumberFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState<number | null>(() =>
    toNumber(rest.value ?? rest.defaultValue),
  );

  useEffect(() => {
    if (rest.value !== undefined) setCurrent(toNumber(rest.value));
  }, [rest.value]);

  const min = toNumber(rest.min);
  const max = toNumber(rest.max);
  const step = toNumber(rest.step) ?? 1;
  const atMin = min !== null && current !== null && current <= min;
  const atMax = max !== null && current !== null && current >= max;

  function stepBy(direction: 1 | -1) {
    const input = inputRef.current;
    if (!input) return;
    let next = (toNumber(input.value) ?? 0) + direction * step;
    if (min !== null) next = Math.max(next, min);
    if (max !== null) next = Math.min(next, max);
    // Trim float noise such as 0.1 + 0.2 without changing integer steps.
    commitValue(input, Number(next.toFixed(10)));
  }

  const classes = [styles["ui-numberfield"], className].filter(Boolean).join(" ");

  return (
    <div className={classes} data-disabled={disabled || undefined}>
      <button
        type="button"
        className={styles["ui-numberfield__button"]}
        aria-label={decreaseLabel}
        disabled={disabled || atMin}
        onClick={() => stepBy(-1)}
      >
        <Minus aria-hidden="true" />
      </button>
      <input
        ref={inputRef}
        type="number"
        inputMode="decimal"
        className={styles["ui-numberfield__input"]}
        disabled={disabled}
        {...rest}
        onChange={(event) => {
          const parsed = toNumber(event.target.value);
          setCurrent(parsed);
          onChange?.(event);
          if (parsed !== null) onValueChange?.(parsed);
        }}
      />
      <button
        type="button"
        className={styles["ui-numberfield__button"]}
        aria-label={increaseLabel}
        disabled={disabled || atMax}
        onClick={() => stepBy(1)}
      >
        <Plus aria-hidden="true" />
      </button>
    </div>
  );
}
