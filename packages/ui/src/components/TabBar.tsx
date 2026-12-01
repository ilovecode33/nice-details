import type { TabItem } from "@ilovecode33/ui-types";
import styles from "./TabBar.module.css";
import { navigationSemantics, tabSemantics } from "@ilovecode33/ui-core";

/**
 * iOS-style navigation tab bar rendering a tab per item in a nav landmark.
 * Controlled via `value`/`onChange`; arrow/Home/End keys move selection.
 * `label` defaults to 'Sections'; item labels, icons, and badges come from props.
 */
export function TabBar<T extends string = string>({
  items,
  value,
  onChange,
  label = "Sections",
  variant = "fixed",
}: {
  items: Array<TabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  label?: string;
  variant?: "inline" | "fixed";
}) {
  const semantics = navigationSemantics({ active: value }, label);
  return (
    <nav
      className={[styles["ui-tabbar"], styles[`ui-tabbar--${variant}`]].filter(Boolean).join(" ")}
      aria-label={semantics.label}
    >
      <div className={styles["ui-tabbar__inner"]} role="tablist">
        {items.map((item) => {
          const tab = tabSemantics({ value: item.value }, value);
          return (
            <button
              key={item.value}
              type="button"
              role={tab.role}
              aria-selected={tab.selected}
              tabIndex={tab.selected ? 0 : -1}
              className={[styles["ui-tabbar__item"], styles[tab.selected ? "is-active" : ""] || ""]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onChange(item.value)}
              onKeyDown={(event) => {
                const index = items.findIndex((candidate) => candidate.value === value);
                let next: number | undefined;
                if (event.key === "ArrowRight") next = (index + 1) % items.length;
                if (event.key === "ArrowLeft") next = (index - 1 + items.length) % items.length;
                if (event.key === "Home") next = 0;
                if (event.key === "End") next = items.length - 1;
                if (next === undefined) return;
                event.preventDefault();
                const candidate = items[next];
                if (candidate) onChange(candidate.value);
              }}
            >
              {item.icon && (
                <span className={styles["ui-tabbar__icon"]} aria-hidden="true">
                  {item.icon}
                </span>
              )}
              <span className={styles["ui-tabbar__label"]}>{item.label}</span>
              {item.badge && (
                <span className={styles["ui-tabbar__badge"]} aria-hidden="true">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
