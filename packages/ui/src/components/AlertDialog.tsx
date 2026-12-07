import buttonClasses from "./Button.module.css";
import sheetClasses from "./Sheet.module.css";
import styles from "./AlertDialog.module.css";
import { sheetSemantics } from "@ilovecode33/ui-core";
import { type ReactNode } from "react";
import { useEscape } from "../hooks/useEscape";
import { useModalExitPhase } from "../hooks/sheet/useModalExitPhase";

/**
 * Renders a modal confirmation dialog on the shared Sheet surface.
 * Controlled by `open`; Escape, scrim click, and cancel call `onClose`, while confirm
 * runs `onConfirm` first. `destructive` switches the confirm button to the danger style.
 * Labels come from props, with "Confirm" and "Cancel" as English defaults.
 */
export function AlertDialog({
  open,
  onClose,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  useEscape(open, onClose);
  const { mounted, closing, onPanelTransitionEnd } = useModalExitPhase(open);
  if (!mounted) return null;
  const semantics = sheetSemantics({ presented: open }, title);
  return (
    <div
      className={sheetClasses["ui-sheet"]}
      data-phase={closing ? "closing" : undefined}
      role={semantics.role}
      aria-modal={semantics.modal}
      aria-label={semantics.label}
    >
      <div className={sheetClasses["ui-sheet__scrim"]} onClick={onClose} />
      <div
        className={[sheetClasses["ui-sheet__panel"], styles["ui-alertdialog__panel"]]
          .filter(Boolean)
          .join(" ")}
        onTransitionEnd={onPanelTransitionEnd}
      >
        <header className={sheetClasses["ui-sheet__head"]}>
          <h2>{title}</h2>
        </header>
        <div className={styles["ui-alertdialog__body"]}>{message}</div>
        <div className={styles["ui-alertdialog__actions"]} data-ui="row">
          <button
            type="button"
            className={[buttonClasses["ui-btn"], buttonClasses["ui-btn--secondary"]]
              .filter(Boolean)
              .join(" ")}
            onClick={onClose}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={[
              buttonClasses["ui-btn"],
              styles[
                destructive
                  ? buttonClasses["ui-btn--destructive"]
                  : buttonClasses["ui-btn--primary"]
              ] || "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
