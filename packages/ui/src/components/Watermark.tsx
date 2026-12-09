import type { WatermarkProps } from "@ilovecode33/ui-types";
import styles from "./Watermark.module.css";

/**
 * Non-interactive diagonal repeating text watermark overlay with an optional corner badge.
 * Defaults to filling its nearest positioned parent; pass `fixed` to span the full viewport.
 * Always marked `aria-hidden="true"` and `pointer-events: none` so underlying controls stay usable.
 */
export function Watermark({
  text,
  rows = 3,
  fixed = false,
  badge,
  className = "",
  ...rest
}: WatermarkProps) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const rowCount = Math.max(1, Math.min(8, Math.round(Number.isFinite(rows) ? rows : 3)));
  const classes = [styles.watermark, fixed ? styles.fixed : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <div {...rest} className={classes} data-ui="watermark" aria-hidden="true">
      <div className={styles.grid}>
        {Array.from({ length: rowCount }, (_, index) => (
          <span key={index} className={styles.label}>
            {trimmed}
          </span>
        ))}
      </div>
      {badge !== undefined && badge !== null && badge !== "" && (
        <div className={styles.badge} data-ui="watermark-badge">
          {badge}
        </div>
      )}
    </div>
  );
}
