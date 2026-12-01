import glassSurfaceClasses from "./GlassSurface.module.css";
import styles from "./FloatingBar.module.css";
import { floatingReducer, floatingSemantics } from "@ilovecode33/ui-core";
import type { DeformAxis, FloatingState, GestureSnapshot } from "@ilovecode33/ui-types";
import { useReducer, type CSSProperties, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { PressGlow } from "./PressGlow";
import { useDeform } from "../hooks/useDeform";

/**
 * Floating glass surface hosting top/bottom/leading chrome above content (the
 * host reserves scroll space). Optional toggle controls collapse: controlled
 * when `collapsed` is passed, otherwise internal, with `onCollapsedChange`
 * always notified. Deformation is on by default and reduced-motion aware; an
 * owner that also needs the same gesture can subscribe with `onGesture` and pick
 * its own `axis`/`touchAction`. `collapseLabel`/`expandLabel` default to English,
 * `label` is caller-supplied.
 */

export function FloatingBar({
  position = "bottom",
  label,
  className = "",
  collapsible = false,
  collapsed: controlledCollapsed,
  onCollapsedChange,
  collapseLabel = "Collapse",
  expandLabel = "Expand",
  deform = true,
  axis,
  touchAction,
  onGesture,
  children,
}: {
  position?: "top" | "bottom" | "leading";
  label?: string;
  className?: string;
  collapsible?: boolean;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  collapseLabel?: string;
  expandLabel?: string;
  deform?: boolean;
  /** Deform axis; defaults to both. Bars that slide horizontally use `x`. */
  axis?: DeformAxis;
  /** Overrides the axis-derived touch action, e.g. `pan-y` for a horizontal bar. */
  touchAction?: CSSProperties["touchAction"];
  /** Receives each gesture snapshot so another surface can share this gesture. */
  onGesture?: (snapshot: GestureSnapshot) => void;
  children: ReactNode;
}) {
  const motion = useDeform({ enabled: deform, axis, touchAction, onGesture });
  const [state, dispatch] = useReducer(floatingReducer, {
    collapsed: false,
    hidden: false,
  });
  const current: FloatingState = {
    ...state,
    collapsed: controlledCollapsed ?? state.collapsed,
  };
  const semantics = floatingSemantics(current, label);

  const toggle = () => {
    const next = !current.collapsed;
    if (controlledCollapsed === undefined) dispatch({ type: "toggleCollapse" });
    onCollapsedChange?.(next);
  };

  return (
    <div
      data-ui="floating-bar"
      className={[
        styles["ui-floating"],
        styles[`ui-floating--${position}`],
        styles[current.collapsed ? "is-collapsed" : ""] || "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className={[
          glassSurfaceClasses["ui-glass"],
          styles["ui-floating__surface"],
          styles[current.collapsed ? "is-collapsed" : ""] || "",
        ]
          .filter(Boolean)
          .join(" ")}
        role={semantics.role}
        aria-label={semantics.label}
        style={motion.style}
        {...(deform ? motion.handlers : {})}
      >
        {deform && <PressGlow pulse={motion.pulse} />}
        <div className={styles["ui-floating__content"]}>{children}</div>
        {collapsible && (
          <button
            type="button"
            className={styles["ui-floating__toggle"]}
            aria-expanded={semantics.expanded}
            aria-label={current.collapsed ? expandLabel : collapseLabel}
            // The toggle is a control, not part of the drag surface: letting the
            // press reach the surface would start a drag and swallow the click.
            onPointerDown={(event) => event.stopPropagation()}
            onClick={toggle}
          >
            {current.collapsed ? <ChevronUp /> : <ChevronDown />}
          </button>
        )}
      </div>
    </div>
  );
}
