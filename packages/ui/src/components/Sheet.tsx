import buttonClasses from "./Button.module.css";
import styles from "./Sheet.module.css";
import { sheetSemantics } from "@ilovecode33/ui-core";
import type { CSSProperties, ReactNode } from "react";
import { X } from "lucide-react";
import { useSheetController } from "../hooks/sheet/useSheetController";
import { renderInPortal } from "./renderInPortal";

/**
 * Modal sheet rendering a scrim, panel, title, close button, and children.
 * Controlled by `open`; the scrim, close button, and Escape call `onClose`.
 * Focus moves to the close button on open and is restored on close.
 * `title` and `closeLabel` come from props; the close label defaults to English.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  style,
  closeLabel = "Close",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
  closeLabel?: string;
}) {
  const {
    mounted,
    phase,
    closeRef,
    sheetRef,
    panelRef,
    bodyRef,
    requestClose,
    handleHandlers,
    onPanelAnimationEnd,
    onPanelTransitionEnd,
  } = useSheetController(open, onClose);

  if (!mounted) return null;
  const semantics = sheetSemantics(
    { presented: open },
    typeof title === "string" ? title : undefined,
  );
  return renderInPortal(
    <div
      ref={sheetRef}
      className={styles["ui-sheet"]}
      data-phase={phase}
      role={semantics.role}
      aria-modal={semantics.modal}
      aria-label={semantics.label}
    >
      <div className={styles["ui-sheet__scrim"]} onClick={requestClose} />
      <div
        ref={panelRef}
        className={styles["ui-sheet__panel"]}
        style={style}
        onAnimationEnd={onPanelAnimationEnd}
        onTransitionEnd={onPanelTransitionEnd}
      >
        <div className={styles["ui-sheet__grabber"]} aria-hidden="true" {...handleHandlers} />
        <header className={styles["ui-sheet__head"]} {...handleHandlers}>
          <h2>{title}</h2>
          <button
            ref={closeRef}
            type="button"
            className={[
              buttonClasses["ui-btn"],
              buttonClasses["ui-btn--plain"],
              buttonClasses["ui-btn--compact"],
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={closeLabel}
            onClick={requestClose}
          >
            <span className={buttonClasses["ui-btn__icon"]} aria-hidden="true">
              <X />
            </span>
          </button>
        </header>
        <div ref={bodyRef} className={styles["ui-sheet__body"]}>
          {children}
        </div>
      </div>
    </div>,
  );
}
