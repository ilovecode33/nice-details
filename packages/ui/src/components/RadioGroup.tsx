import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { RadioOption } from "@ilovecode33/ui-types";
import styles from "./RadioGroup.module.css";
import { radioSemantics } from "@ilovecode33/ui-core";

interface IndicatorMetrics {
  y: number;
  height: number;
  animated: boolean;
}

/**
 * Controlled radio group: `value` and `onChange` come from the caller, with
 * only the checked option in the tab order. Arrow Up/Down wrap through the
 * options and call `onChange`. Option labels, including the group `label`, are
 * caller-supplied; no English defaults are built in.
 */
export function RadioGroup<T extends string = string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<RadioOption<T>>;
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  const groupRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Map<T, HTMLButtonElement>>(new Map());
  const valueRef = useRef(value);
  valueRef.current = value;
  const measuredOnceRef = useRef(false);
  const [indicator, setIndicator] = useState<IndicatorMetrics | null>(null);

  const measure = (allowAnimation: boolean) => {
    const activeEl = optionRefs.current.get(valueRef.current);
    if (!activeEl) {
      setIndicator(null);
      return;
    }
    const height = activeEl.offsetHeight;
    if (height <= 0) {
      setIndicator(null);
      return;
    }
    const y = activeEl.offsetTop;
    const animated = allowAnimation && measuredOnceRef.current;
    measuredOnceRef.current = true;
    setIndicator((prev) => {
      if (prev && prev.y === y && prev.height === height) return prev;
      return { y, height, animated };
    });
  };

  useLayoutEffect(() => {
    measure(true);
  }, [value, options]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure(false));
    observer.observe(group);
    return () => observer.disconnect();
  }, []);

  const indicatorStyle: CSSProperties | undefined = indicator
    ? ({
        "--radio-y": `${indicator.y}px`,
        "--radio-h": `${indicator.height}px`,
      } as CSSProperties)
    : undefined;

  return (
    <div
      ref={groupRef}
      className={styles["ui-radio"]}
      role="radiogroup"
      aria-label={label}
      data-indicator={indicator ? "true" : undefined}
    >
      {indicator && (
        <span
          className={styles["ui-radio__indicator"]}
          style={indicatorStyle}
          data-animated={indicator.animated ? "true" : undefined}
          aria-hidden="true"
        />
      )}
      {options.map((option) => {
        const checked = option.value === value;
        const semantics = radioSemantics(checked, option.label);
        return (
          <button
            key={option.value}
            ref={(el) => {
              if (el) optionRefs.current.set(option.value, el);
              else optionRefs.current.delete(option.value);
            }}
            type="button"
            role={semantics.role}
            aria-checked={semantics.checked}
            aria-label={semantics.label}
            tabIndex={checked ? 0 : -1}
            className={[styles["ui-radio__option"], styles[checked ? "is-checked" : ""] || ""]
              .filter(Boolean)
              .join(" ")}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              const index = options.findIndex((item) => item.value === value);
              const delta = event.key === "ArrowDown" ? 1 : -1;
              const next = options[(index + delta + options.length) % options.length];
              if (next) {
                onChange(next.value);
                optionRefs.current.get(next.value)?.focus();
              }
            }}
          >
            <span className={styles["ui-radio__dot"]} aria-hidden="true" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
