import type { AnchorHTMLAttributes, ReactNode } from "react";
import styles from "./Link.module.css";

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /**
   * External destination: opens in a new tab with `rel="noopener noreferrer"`
   * (unless overridden) and shows a suffix arrow icon.
   */
  external?: boolean;
  /** Optional small decorative icon rendered before the label. */
  leadIcon?: ReactNode;
  /**
   * Screen-reader suffix announced after external links. English default;
   * localize at the call site (the library carries no i18n).
   */
  externalLabel?: string;
}

/**
 * Theme-linked anchor: accent color tied to the design tokens, underline
 * that strengthens on hover, and an optional external suffix icon. Native
 * anchor attributes (href, download, target, rel, onClick, ...) pass
 * through, so router-style usage stays a spread away.
 */
export function Link({
  external = false,
  leadIcon,
  externalLabel = "opens in new tab",
  children,
  target,
  rel,
  className,
  ...rest
}: LinkProps) {
  return (
    <a
      {...rest}
      target={target ?? (external ? "_blank" : undefined)}
      rel={rel ?? (external ? "noopener noreferrer" : undefined)}
      className={[styles.link, className].filter(Boolean).join(" ")}
    >
      {leadIcon ? (
        <span className={styles.leadIcon} aria-hidden="true">
          {leadIcon}
        </span>
      ) : null}
      <span>{children}</span>
      {external ? (
        <>
          <span className={styles.externalIcon} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              focusable="false"
            >
              <path d="M7 17L17 7" />
              <path d="M8 7h9v9" />
            </svg>
          </span>
          <span className={styles.visuallyHidden}>({externalLabel})</span>
        </>
      ) : null}
    </a>
  );
}
