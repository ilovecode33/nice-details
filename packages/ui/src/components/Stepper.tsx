import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./Stepper.module.css";

/**
 * Numeric stepper with decrement/increment buttons and a tappable value that
 * turns into a number input for direct entry. Controlled via `value`/`onChange`;
 * steps are clamped to `min`/`max` (0-99 by default) and buttons disable at the
 * bounds. Enter or blur commits, Escape cancels. `label`, `decreaseLabel` and
 * `increaseLabel` are supplied by props and default to English.
 */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  label,
  decreaseLabel = "Decrease",
  increaseLabel = "Increase",
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  decreaseLabel?: string;
  increaseLabel?: string;
}) {
  const clamp = (n: number) => Math.min(Math.max(n, min), max);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editing]);

  function startEditing() {
    setDraft(String(value));
    setEditing(true);
  }

  function commit() {
    const parsed = Number(draft);
    setEditing(false);
    if (draft.trim() !== "" && Number.isFinite(parsed)) onChange(clamp(parsed));
  }

  return (
    <div className={styles["ui-stepper"]} role="group" aria-label={label}>
      <button
        type="button"
        className={styles["ui-stepper__button"]}
        aria-label={`${decreaseLabel} ${label}`}
        disabled={value <= min}
        onClick={() => onChange(clamp(value - step))}
      >
        <Minus aria-hidden="true" />
      </button>
      {editing ? (
        <input
          ref={inputRef}
          type="number"
          className={styles["ui-stepper__input"]}
          value={draft}
          min={min}
          max={max}
          step={step}
          aria-label={label}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            } else if (event.key === "Escape") {
              event.preventDefault();
              setEditing(false);
            }
          }}
        />
      ) : (
        <button
          type="button"
          className={styles["ui-stepper__value"]}
          aria-label={`${label}: ${value}`}
          onClick={startEditing}
        >
          {value}
        </button>
      )}
      <button
        type="button"
        className={styles["ui-stepper__button"]}
        aria-label={`${increaseLabel} ${label}`}
        disabled={value >= max}
        onClick={() => onChange(clamp(value + step))}
      >
        <Plus aria-hidden="true" />
      </button>
    </div>
  );
}
