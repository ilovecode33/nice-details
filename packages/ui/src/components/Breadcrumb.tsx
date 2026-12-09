import type { BreadcrumbProps } from "@ilovecode33/ui-types";
import { ChevronRight } from "lucide-react";
import styles from "./Breadcrumb.module.css";

/**
 * Hierarchical location trail displaying ancestor routes and the current page.
 * Renders links when `href` is provided, buttons when only `onClick` is provided,
 * and marks the final item with `aria-current="page"`.
 */
export function Breadcrumb({
  items,
  label = "Breadcrumb",
  className = "",
  ...rest
}: BreadcrumbProps) {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label={label}
      data-ui="breadcrumb"
      className={[styles["ui-breadcrumb"], className].filter(Boolean).join(" ")}
      {...rest}
    >
      <ol className={styles["ui-breadcrumb__list"]}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const key =
            item.id ?? (typeof item.label === "string" ? `${index}-${item.label}` : index);

          return (
            <li key={key} className={styles["ui-breadcrumb__item"]}>
              {isLast ? (
                <span aria-current="page" className={styles["ui-breadcrumb__current"]}>
                  {item.label}
                </span>
              ) : item.href ? (
                <a
                  href={item.href}
                  className={styles["ui-breadcrumb__link"]}
                  onClick={item.onClick}
                >
                  {item.label}
                </a>
              ) : item.onClick ? (
                <button
                  type="button"
                  className={styles["ui-breadcrumb__link"]}
                  onClick={item.onClick}
                >
                  {item.label}
                </button>
              ) : (
                <span className={styles["ui-breadcrumb__label"]}>{item.label}</span>
              )}
              {!isLast && (
                <span className={styles["ui-breadcrumb__separator"]} aria-hidden="true">
                  <ChevronRight />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
